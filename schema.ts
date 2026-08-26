import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Transactions table for automotive financing operations
 */
export const transactions = mysqlTable("transactions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  
  // Transaction date
  transactionDate: timestamp("transactionDate").notNull(),
  
  // Customer information
  customerName: varchar("customerName", { length: 255 }).notNull(),
  customerId: varchar("customerId", { length: 20 }), // رقم هوية العميل
  customerPhone: varchar("customerPhone", { length: 20 }), // رقم جوال العميل
  
  // Vehicle information
  vehicleType: varchar("vehicleType", { length: 255 }).notNull(),
  vehicleVIN: varchar("vehicleVIN", { length: 50 }), // رقم هيكل السيارة (VIN)
  
  // Showroom information
  showroomName: varchar("showroomName", { length: 255 }),
  showroomLocation: varchar("showroomLocation", { length: 255 }),
  
  // Vehicle pricing (before tax)
  priceBeforeTax: decimal("priceBeforeTax", { precision: 12, scale: 2 }),
  taxRate: decimal("taxRate", { precision: 5, scale: 2 }).default("15.00"), // Default 15% VAT
  taxAmount: decimal("taxAmount", { precision: 12, scale: 2 }),
  finalPrice: decimal("finalPrice", { precision: 12, scale: 2 }),
  
  // Financing amounts
  financedAmount: decimal("financedAmount", { precision: 12, scale: 2 }),
  downPayment: decimal("downPayment", { precision: 12, scale: 2 }),
  
  // Financing information
  financingEntity: varchar("financingEntity", { length: 255 }).notNull(),
  financingRepresentative: varchar("financingRepresentative", { length: 255 }),
  
  // Request status: تم التسليم، قيد التنفيذ، موافق، مرفوض
  requestStatus: mysqlEnum("requestStatus", ["delivered", "in_progress", "approved", "rejected"]).default("in_progress").notNull(),
  
  // Campaign: سنابل، ثقة، مباشر
  campaign: varchar("campaign", { length: 100 }),
  
  // Notes for expenses/exceptions
  notes: text("notes"),
  
  // Financial impact amount (for expenses/discounts)
  financialAmount: decimal("financialAmount", { precision: 10, scale: 2 }),
  
  // Flag for financial impact (discount, expense, exception)
  hasFinancialImpact: mysqlEnum("hasFinancialImpact", ["yes", "no"]).default("no"),
  
  // Sales representative who created this transaction
  salesRepId: int("salesRepId"),

  // ---------------- Installment financing calculator (حاسبة التمويل بالتقسيط) ----------------
  financingDurationMonths: int("financingDurationMonths"), // المدة بالأشهر
  financingAnnualRate: decimal("financingAnnualRate", { precision: 5, scale: 2 }), // نسبة الفائدة السنوية %
  financingInsuranceAmount: decimal("financingInsuranceAmount", { precision: 12, scale: 2 }), // التأمين (إجمالي)
  financingBalloonRate: decimal("financingBalloonRate", { precision: 5, scale: 2 }), // نسبة الدفعة الأخيرة %
  financingBalloonAmount: decimal("financingBalloonAmount", { precision: 12, scale: 2 }), // قيمة الدفعة الأخيرة (محسوبة)
  financingMonthlyInstallment: decimal("financingMonthlyInstallment", { precision: 12, scale: 2 }), // القسط الشهري (محسوب)
  financingTotalRepayment: decimal("financingTotalRepayment", { precision: 12, scale: 2 }), // إجمالي المسدد (محسوب)

  // ---------------- Purchase cost & net profit calculator (حاسبة الشراء والصافي) ----------------
  purchasePrice: decimal("purchasePrice", { precision: 12, scale: 2 }), // سعر الشراء (تكلفة المعرض)
  sellingPrice: decimal("sellingPrice", { precision: 12, scale: 2 }), // سعر الرفع/البيع (افتراضياً = السعر النهائي)
  saleCommissionRate: decimal("saleCommissionRate", { precision: 5, scale: 2 }), // نسبة عمولة البيع %، افتراضي 6
  saleCommissionFixed: decimal("saleCommissionFixed", { precision: 12, scale: 2 }), // قيمة ثابتة تُضاف لعمولة البيع، افتراضي 1500
  exceptionAmount: decimal("exceptionAmount", { precision: 12, scale: 2 }), // استثناء
  plateFees: decimal("plateFees", { precision: 12, scale: 2 }), // مصاريف لوحات
  shippingFees: decimal("shippingFees", { precision: 12, scale: 2 }), // مصاريف شحن ونقل
  followUpFees: decimal("followUpFees", { precision: 12, scale: 2 }), // تعقيب
  registrationFees: decimal("registrationFees", { precision: 12, scale: 2 }), // رسوم تسجيل
  externalCommission: decimal("externalCommission", { precision: 12, scale: 2 }), // عمولة خارجية
  violationsFees: decimal("violationsFees", { precision: 12, scale: 2 }), // مخالفات
  netProfit: decimal("netProfit", { precision: 12, scale: 2 }), // صافي الربح (محسوب)

  // Timestamps
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = typeof transactions.$inferInsert;

/**
 * Documents table for storing transaction-related files
 */
export const documents = mysqlTable("documents", {
  id: int("id").autoincrement().primaryKey(),
  transactionId: int("transactionId").notNull(),
  
  // Document information
  documentType: mysqlEnum("documentType", [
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
  ]).notNull(),
  
  documentName: varchar("documentName", { length: 255 }).notNull(),
  
  // S3 storage information
  fileUrl: text("fileUrl").notNull(),
  fileKey: varchar("fileKey", { length: 500 }).notNull(),
  fileSize: int("fileSize"), // in bytes
  mimeType: varchar("mimeType", { length: 100 }),
  
  // Metadata
  uploadedBy: int("uploadedBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Document = typeof documents.$inferSelect;
export type InsertDocument = typeof documents.$inferInsert;

/**
 * Sales representatives table for authentication and tracking
 */
export const salesReps = mysqlTable("salesReps", {
  id: int("id").autoincrement().primaryKey(),
  
  // Authentication
  username: varchar("username", { length: 50 }).notNull().unique(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  
  // Personal information
  employeeId: varchar("employeeId", { length: 50 }).notNull().unique(), // رقم تعريفي
  fullName: varchar("fullName", { length: 255 }).notNull(),
  
  // Role: admin or sales_rep
  role: mysqlEnum("role", ["admin", "sales_rep"]).default("sales_rep").notNull(),
  
  // Status
  isActive: mysqlEnum("isActive", ["yes", "no"]).default("yes").notNull(),
  
  // Timestamps
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastLogin: timestamp("lastLogin"),
});

export type SalesRep = typeof salesReps.$inferSelect;
export type InsertSalesRep = typeof salesReps.$inferInsert;
