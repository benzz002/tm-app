import { COOKIE_NAME } from "@shared/const";
import { salesRepRouter } from "./salesRepRouter";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { 
  createTransaction, 
  updateTransaction, 
  deleteTransaction, 
  getTransactionById,
  getTransactionsByMonth,
  getTransactionsWithFilters,
  getMonthlyStats,
  getAllTransactions,
  createDocument,
  getDocumentsByTransaction,
  deleteDocument,
  getDocumentCountByTransaction
} from "./db";
import { storagePut } from "./storage";
import { nanoid } from "nanoid";
import { notifyOwner } from "./_core/notification";
import { invokeLLM } from "./_core/llm";
import { computeFinancing, computeNetProfit } from "@shared/calculations";

// Validation schemas
const transactionInput = z.object({
  transactionDate: z.date(),
  customerName: z.string().min(1),
  customerId: z.string().optional(),
  customerPhone: z.string().optional(),
  vehicleType: z.string().min(1),
  vehicleVIN: z.string().optional(),
  showroomName: z.string().optional(),
  showroomLocation: z.string().optional(),
  priceBeforeTax: z.string().optional(),
  taxRate: z.string().optional(),
  taxAmount: z.string().optional(),
  finalPrice: z.string().optional(),
  financedAmount: z.string().optional(),
  downPayment: z.string().optional(),
  financingEntity: z.string().min(1),
  financingRepresentative: z.string().optional(),
  requestStatus: z.enum(["delivered", "in_progress", "approved", "rejected"]),
  campaign: z.string().optional(),
  notes: z.string().optional(),
  financialAmount: z.string().optional(),
  hasFinancialImpact: z.enum(["yes", "no"]).optional(),
  salesRepId: z.number().optional(),

  // حاسبة التمويل بالتقسيط (المدخلات الخام فقط؛ القيم المحسوبة تُشتق على الخادم)
  financingDurationMonths: z.number().optional(),
  financingAnnualRate: z.string().optional(),
  financingInsuranceAmount: z.string().optional(),
  financingBalloonRate: z.string().optional(),

  // حاسبة الشراء والصافي (المدخلات الخام فقط؛ netProfit يُحسب على الخادم)
  purchasePrice: z.string().optional(),
  sellingPrice: z.string().optional(),
  saleCommissionRate: z.string().optional(),
  saleCommissionFixed: z.string().optional(),
  exceptionAmount: z.string().optional(),
  plateFees: z.string().optional(),
  shippingFees: z.string().optional(),
  followUpFees: z.string().optional(),
  registrationFees: z.string().optional(),
  externalCommission: z.string().optional(),
  violationsFees: z.string().optional(),
});

/**
 * يحسب على الخادم (وليس اعتماداً على المتصفح) القيم المشتقة الخاصة بحاسبتي
 * "التمويل بالتقسيط" و"الشراء والصافي"، ويعيدها جاهزة للدمج مع بيانات الإدخال
 * قبل الحفظ في قاعدة البيانات. يتعامل مع تحديثات جزئية عبر دمج القيم الجديدة
 * مع القيم الحالية عند توفرها.
 */
function computeDerivedTransactionFields(
  input: Partial<z.infer<typeof transactionInput>>,
  existing?: Partial<z.infer<typeof transactionInput>> | null
) {
  const merged = { ...existing, ...input };

  const financing = computeFinancing({
    financedBasePrice: merged.finalPrice,
    downPayment: merged.downPayment,
    durationMonths: merged.financingDurationMonths,
    annualInterestRate: merged.financingAnnualRate,
    insuranceAmount: merged.financingInsuranceAmount,
    balloonRate: merged.financingBalloonRate,
  });

  const netProfitInput = {
    purchasePrice: merged.purchasePrice,
    sellingPrice: merged.sellingPrice || merged.finalPrice,
    taxRate: merged.taxRate,
    saleCommissionRate: merged.saleCommissionRate,
    saleCommissionFixed: merged.saleCommissionFixed,
    exceptionAmount: merged.exceptionAmount,
    plateFees: merged.plateFees,
    shippingFees: merged.shippingFees,
    followUpFees: merged.followUpFees,
    registrationFees: merged.registrationFees,
    externalCommission: merged.externalCommission,
    violationsFees: merged.violationsFees,
  };
  const { netProfit } = computeNetProfit(netProfitInput);

  return {
    financingBalloonAmount: String(financing.balloonAmount),
    financingMonthlyInstallment: String(financing.monthlyInstallment),
    financingTotalRepayment: String(financing.totalRepayment),
    netProfit: String(netProfit),
  };
}

const documentInput = z.object({
  transactionId: z.number(),
  documentType: z.enum([
    "national_id_front",
    "national_id_back",
    "driving_license",
    "financing_contract",
    "vehicle_invoice",
    "customs_card",
    "approval_letter",
    "bank_statement",
    "salary_certificate",
    "other"
  ]),
  documentName: z.string(),
  fileData: z.string(), // base64 encoded file
  mimeType: z.string(),
});

const filterInput = z.object({
  year: z.number().optional(),
  month: z.number().optional(),
  status: z.string().optional(),
  search: z.string().optional(),
  salesRepId: z.number().optional(),
});

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  transactions: router({
    // Create a new transaction
    create: protectedProcedure
      .input(transactionInput)
      .mutation(async ({ ctx, input }) => {
        const derived = computeDerivedTransactionFields(input);

        const transaction = await createTransaction({
          userId: ctx.user.id,
          transactionDate: input.transactionDate,
          customerName: input.customerName,
          customerId: input.customerId || null,
          customerPhone: input.customerPhone || null,
          vehicleType: input.vehicleType,
          vehicleVIN: input.vehicleVIN || null,
          showroomName: input.showroomName || null,
          showroomLocation: input.showroomLocation || null,
          priceBeforeTax: input.priceBeforeTax || null,
          taxRate: input.taxRate || "15.00",
          taxAmount: input.taxAmount || null,
          finalPrice: input.finalPrice || null,
          financedAmount: input.financedAmount || null,
          downPayment: input.downPayment || null,
          financingEntity: input.financingEntity,
          financingRepresentative: input.financingRepresentative || null,
          requestStatus: input.requestStatus,
          campaign: input.campaign || null,
          notes: input.notes || null,
          financialAmount: input.financialAmount || null,
          hasFinancialImpact: input.hasFinancialImpact || "no",
          salesRepId: input.salesRepId || null,

          financingDurationMonths: input.financingDurationMonths || null,
          financingAnnualRate: input.financingAnnualRate || null,
          financingInsuranceAmount: input.financingInsuranceAmount || null,
          financingBalloonRate: input.financingBalloonRate || null,
          financingBalloonAmount: derived.financingBalloonAmount,
          financingMonthlyInstallment: derived.financingMonthlyInstallment,
          financingTotalRepayment: derived.financingTotalRepayment,

          purchasePrice: input.purchasePrice || null,
          sellingPrice: input.sellingPrice || null,
          saleCommissionRate: input.saleCommissionRate || null,
          saleCommissionFixed: input.saleCommissionFixed || null,
          exceptionAmount: input.exceptionAmount || null,
          plateFees: input.plateFees || null,
          shippingFees: input.shippingFees || null,
          followUpFees: input.followUpFees || null,
          registrationFees: input.registrationFees || null,
          externalCommission: input.externalCommission || null,
          violationsFees: input.violationsFees || null,
          netProfit: derived.netProfit,
        });

        // Send notification if financial impact exceeds threshold (500 SAR)
        if (input.hasFinancialImpact === "yes" && input.financialAmount) {
          const amount = parseFloat(input.financialAmount);
          if (amount >= 500) {
            await notifyOwner({
              title: "🚨 معاملة جديدة بأثر مالي كبير",
              content: `تم إضافة معاملة جديدة للعميل "${input.customerName}" بقيمة ${amount} ريال سعودي.\n\nالسيارة: ${input.vehicleType}\nالملاحظات: ${input.notes || "لا توجد"}`,
            });
          }
        }

        // Also notify for exceptions
        if (input.notes && input.notes.includes("استثناء")) {
          await notifyOwner({
            title: "📋 معاملة جديدة تحتوي على استثناء",
            content: `تم إضافة معاملة جديدة للعميل "${input.customerName}".\n\nالسيارة: ${input.vehicleType}\nالملاحظات: ${input.notes}`,
          });
        }

        return transaction;
      }),

    // Update an existing transaction
    update: protectedProcedure
      .input(z.object({ id: z.number(), data: transactionInput.partial() }))
      .mutation(async ({ ctx, input }) => {
        const existing = await getTransactionById(input.id, ctx.user.id);
        const derived = computeDerivedTransactionFields(input.data, existing || undefined);

        return await updateTransaction(input.id, ctx.user.id, {
          ...input.data,
          financingBalloonAmount: derived.financingBalloonAmount,
          financingMonthlyInstallment: derived.financingMonthlyInstallment,
          financingTotalRepayment: derived.financingTotalRepayment,
          netProfit: derived.netProfit,
        });
      }),

    // Delete a transaction
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        return await deleteTransaction(input.id, ctx.user.id);
      }),

    // Get a single transaction
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        return await getTransactionById(input.id, ctx.user.id);
      }),

    // Get transactions by month
    getByMonth: protectedProcedure
      .input(z.object({ year: z.number(), month: z.number() }))
      .query(async ({ ctx, input }) => {
        return await getTransactionsByMonth(ctx.user.id, input.year, input.month);
      }),

    // Get transactions with filters
    list: protectedProcedure
      .input(filterInput)
      .query(async ({ ctx, input }) => {
        // Pass salesRepId from context to filter transactions
        return await getTransactionsWithFilters(ctx.user.id, {
          ...input,
          salesRepId: ctx.user.role === 'admin' ? input.salesRepId : ctx.user.id
        });
      }),

    // Get monthly statistics
    stats: protectedProcedure
      .input(z.object({ year: z.number(), month: z.number() }))
      .query(async ({ ctx, input }) => {
        return await getMonthlyStats(ctx.user.id, input.year, input.month);
      }),

    // Get all transactions for export
    getAll: protectedProcedure.query(async ({ ctx }) => {
      return await getAllTransactions(ctx.user.id);
    }),
  }),

  // AI Analysis endpoint
  analysis: router({
    getInsights: protectedProcedure
      .input(z.object({ year: z.number(), month: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const transactions = await getTransactionsByMonth(ctx.user.id, input.year, input.month);
        
        if (transactions.length === 0) {
          return {
            insights: "لا توجد بيانات كافية للتحليل في هذا الشهر.",
            recommendations: [],
            trends: [],
          };
        }

        // Prepare data summary for AI
        const campaignStats = transactions.reduce((acc, t) => {
          const camp = t.campaign || "مباشر";
          acc[camp] = (acc[camp] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        const repStats = transactions.reduce((acc, t) => {
          const rep = t.financingRepresentative || "غير محدد";
          acc[rep] = (acc[rep] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        const statusStats = {
          delivered: transactions.filter(t => t.requestStatus === "delivered").length,
          inProgress: transactions.filter(t => t.requestStatus === "in_progress").length,
          approved: transactions.filter(t => t.requestStatus === "approved").length,
          rejected: transactions.filter(t => t.requestStatus === "rejected").length,
        };

        const prompt = `أنت محلل بيانات متخصص في قطاع تمويل السيارات. قم بتحليل البيانات التالية وتقديم رؤى وتوصيات باللغة العربية:

إحصائيات الشهر:
- إجمالي المعاملات: ${transactions.length}
- تم التسليم: ${statusStats.delivered}
- قيد التنفيذ: ${statusStats.inProgress}
- موافق (بانتظار): ${statusStats.approved}
- مرفوض: ${statusStats.rejected}

أداء الحملات:
${Object.entries(campaignStats).map(([k, v]) => `- ${k}: ${v} معاملة`).join('\n')}

أداء المندوبين:
${Object.entries(repStats).map(([k, v]) => `- ${k}: ${v} معاملة`).join('\n')}

قدم تحليلاً مختصراً يتضمن:
1. ملخص الأداء العام
2. أفضل حملة وأفضل مندوب
3. توصيات لتحسين الأداء
4. توقعات للشهر القادم

اجعل الرد مختصراً ومفيداً.`;

        try {
          const response = await invokeLLM({
            messages: [
              { role: "system", content: "أنت مساعد ذكي متخصص في تحليل بيانات المبيعات والتمويل. قدم إجاباتك باللغة العربية بشكل مختصر ومفيد." },
              { role: "user", content: prompt },
            ],
          });

          const aiResponse = response.choices[0]?.message?.content || "لم يتم الحصول على تحليل.";

          return {
            insights: aiResponse,
            campaignStats,
            repStats,
            statusStats,
          };
        } catch (error) {
          console.error("AI Analysis error:", error);
          return {
            insights: "حدث خطأ أثناء التحليل. يرجى المحاولة مرة أخرى.",
            campaignStats,
            repStats,
            statusStats,
          };
        }
      }),
  }),

  documents: router({
    // Upload a new document
    upload: protectedProcedure
      .input(documentInput)
      .mutation(async ({ ctx, input }) => {
        try {
          // Decode base64 file data
          const buffer = Buffer.from(input.fileData, 'base64');
          const fileSize = buffer.length;
          
          // Generate unique file key
          const fileExt = input.mimeType.split('/')[1] || 'bin';
          const fileKey = `transactions/${input.transactionId}/documents/${nanoid()}.${fileExt}`;
          
          // Upload to S3
          const { url } = await storagePut(fileKey, buffer, input.mimeType);
          
          // Save document metadata to database
          const document = await createDocument({
            transactionId: input.transactionId,
            documentType: input.documentType,
            documentName: input.documentName,
            fileUrl: url,
            fileKey: fileKey,
            fileSize: fileSize,
            mimeType: input.mimeType,
            uploadedBy: ctx.user.id,
          });
          
          return { success: true, document };
        } catch (error) {
          console.error("Document upload error:", error);
          throw new Error("فشل رفع الملف. يرجى المحاولة مرة أخرى.");
        }
      }),

    // Get all documents for a transaction
    list: protectedProcedure
      .input(z.object({ transactionId: z.number() }))
      .query(async ({ input }) => {
        return await getDocumentsByTransaction(input.transactionId);
      }),

    // Delete a document
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const success = await deleteDocument(input.id);
        return { success };
      }),

    // Get document count for a transaction
    count: protectedProcedure
      .input(z.object({ transactionId: z.number() }))
      .query(async ({ input }) => {
        return await getDocumentCountByTransaction(input.transactionId);
      }),
  }),

  // Sales representatives authentication and management
  salesRep: salesRepRouter,
});

export type AppRouter = typeof appRouter;
