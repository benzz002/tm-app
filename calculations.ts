/**
 * حسابات مالية مشتركة بين الواجهة والخادم
 * -------------------------------------------------
 * هذا الملف يحوّل حاسبات ملف Excel ("الحسبة والصافي") إلى دوال TypeScript خالصة
 * (بلا اتصال بقاعدة بيانات) تُستخدم في مكانين:
 *   1) الواجهة (client) لعرض معاينة حيّة أثناء تعبئة نموذج المعاملة.
 *   2) الخادم (server) لإعادة حساب القيم بشكل موثوق قبل الحفظ في قاعدة البيانات،
 *      بدل الاعتماد فقط على ما يرسله المتصفح.
 *
 * كل الدوال تتعامل مع أرقام (number) وتُعيد أرقاماً مقرَّبة لمنزلتين عشريتين.
 * القيم الفارغة/غير الصالحة تُعامل كصفر.
 */

// ---------- أدوات مساعدة ----------

export function toNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const n = typeof value === "number" ? value : parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

// ---------- 1) سعر البيع شامل الضريبة (يُستخدم مع الحقول الموجودة أصلاً في المعاملة) ----------

export type PriceCalcInput = {
  priceBeforeTax: string | number | null | undefined;
  taxRate: string | number | null | undefined; // نسبة مئوية، مثال: 15
};

export type PriceCalcResult = {
  taxAmount: number;
  finalPrice: number;
};

/** يطابق صيغة الشيت: G4 = السعر × النسبة، G5 = G2 + G4 (بدون رسوم إضافية هنا؛ أي رسوم تُدخل ضمن "السعر قبل الضريبة") */
export function computePriceAndTax(input: PriceCalcInput): PriceCalcResult {
  const price = toNumber(input.priceBeforeTax);
  const rate = toNumber(input.taxRate);
  const taxAmount = round2((price * rate) / 100);
  const finalPrice = round2(price + taxAmount);
  return { taxAmount, finalPrice };
}

// ---------- 2) حاسبة التمويل بالتقسيط (دفعة أولى + أقساط شهرية + دفعة أخيرة/بالون) ----------

export type FinancingCalcInput = {
  /** السعر الأساسي المموَّل، غالباً السعر النهائي شامل الضريبة للمعاملة */
  financedBasePrice: string | number | null | undefined;
  /** الدفعة الأولى */
  downPayment: string | number | null | undefined;
  /** مدة التمويل بالأشهر */
  durationMonths: string | number | null | undefined;
  /** نسبة الفائدة السنوية (%) */
  annualInterestRate: string | number | null | undefined;
  /** إجمالي مبلغ التأمين لكامل مدة التمويل */
  insuranceAmount: string | number | null | undefined;
  /** نسبة الدفعة الأخيرة (البالون) من السعر الأساسي (%) */
  balloonRate: string | number | null | undefined;
};

export type FinancingCalcResult = {
  totalInterest: number;
  balloonAmount: number;
  monthlyInstallment: number;
  totalRepayment: number;
};

/**
 * يطابق صيغ الشيت:
 *   الفوائد   = السعر × المدة × (النسبة السنوية / 12)
 *   الدفعة الأخيرة = السعر × نسبة الدفعة الأخيرة
 *   القسط     = (السعر - الدفعة الأولى - الدفعة الأخيرة + الفوائد + التأمين) / المدة
 *   الإجمالي  = القسط × المدة + الدفعة الأخيرة
 */
export function computeFinancing(input: FinancingCalcInput): FinancingCalcResult {
  const price = toNumber(input.financedBasePrice);
  const downPayment = toNumber(input.downPayment);
  const durationMonths = toNumber(input.durationMonths);
  const annualRate = toNumber(input.annualInterestRate);
  const insurance = toNumber(input.insuranceAmount);
  const balloonRate = toNumber(input.balloonRate);

  if (durationMonths <= 0) {
    return { totalInterest: 0, balloonAmount: 0, monthlyInstallment: 0, totalRepayment: 0 };
  }

  const totalInterest = round2(price * durationMonths * (annualRate / 100 / 12));
  const balloonAmount = round2(price * (balloonRate / 100));
  const monthlyInstallment = round2(
    (price - downPayment - balloonAmount + totalInterest + insurance) / durationMonths
  );
  const totalRepayment = round2(monthlyInstallment * durationMonths + balloonAmount);

  return { totalInterest, balloonAmount, monthlyInstallment, totalRepayment };
}

// ---------- 3) حاسبة صافي الربح (سعر الشراء مقابل سعر الرفع/البيع والمصاريف) ----------

export type NetProfitCalcInput = {
  /** سعر شراء السيارة (تكلفة المعرض) */
  purchasePrice: string | number | null | undefined;
  /** سعر الرفع/البيع؛ إن كان فارغاً يُستخدم السعر النهائي للمعاملة بدلاً منه */
  sellingPrice: string | number | null | undefined;
  /** نسبة الضريبة المستخدمة لاستبعادها من السعرين، افتراضي 15 */
  taxRate: string | number | null | undefined;
  /** نسبة عمولة البيع (%)، افتراضي 6 */
  saleCommissionRate: string | number | null | undefined;
  /** قيمة ثابتة تُضاف لعمولة البيع، افتراضي 1500 */
  saleCommissionFixed: string | number | null | undefined;
  exceptionAmount: string | number | null | undefined; // استثناء
  plateFees: string | number | null | undefined; // مصاريف لوحات
  shippingFees: string | number | null | undefined; // مصاريف شحن ونقل
  followUpFees: string | number | null | undefined; // تعقيب
  registrationFees: string | number | null | undefined; // رسوم تسجيل
  externalCommission: string | number | null | undefined; // عمولة خارجية
  violationsFees: string | number | null | undefined; // مخالفات
};

export type NetProfitCalcResult = {
  sellingPriceExclTax: number;
  purchasePriceExclTax: number;
  saleCommissionAmount: number;
  totalCosts: number;
  netProfit: number;
};

/**
 * يطابق صيغة الشيت (L11 = L2 - L3 - L5 - L6 - L7 - L8 - L9 - L10) مع تعميم بسيط:
 * يُخصم من السعر النهائي (بدون ضريبة) كل من: عمولة البيع، سعر الشراء (بدون ضريبة)،
 * وكل بنود المصاريف المُدخلة (استثناء، لوحات، شحن، تعقيب، تسجيل، عمولة خارجية، مخالفات).
 */
export function computeNetProfit(input: NetProfitCalcInput): NetProfitCalcResult {
  const taxRate = toNumber(input.taxRate) || 15;
  const taxDivisor = 1 + taxRate / 100;

  const sellingPrice = toNumber(input.sellingPrice);
  const purchasePrice = toNumber(input.purchasePrice);

  const sellingPriceExclTax = round2(sellingPrice / taxDivisor);
  const purchasePriceExclTax = round2(purchasePrice / taxDivisor);

  const commissionRate = input.saleCommissionRate === null || input.saleCommissionRate === undefined || input.saleCommissionRate === ""
    ? 6
    : toNumber(input.saleCommissionRate);
  const commissionFixed = input.saleCommissionFixed === null || input.saleCommissionFixed === undefined || input.saleCommissionFixed === ""
    ? 1500
    : toNumber(input.saleCommissionFixed);
  const saleCommissionAmount = round2((sellingPriceExclTax * commissionRate) / 100 + commissionFixed);

  const extraCosts =
    toNumber(input.exceptionAmount) +
    toNumber(input.plateFees) +
    toNumber(input.shippingFees) +
    toNumber(input.followUpFees) +
    toNumber(input.registrationFees) +
    toNumber(input.externalCommission) +
    toNumber(input.violationsFees);

  const totalCosts = round2(saleCommissionAmount + purchasePriceExclTax + extraCosts);
  const netProfit = round2(sellingPriceExclTax - totalCosts);

  return { sellingPriceExclTax, purchasePriceExclTax, saleCommissionAmount, totalCosts, netProfit };
}
