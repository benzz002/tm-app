export const COOKIE_NAME = "app_session_id";
export const ONE_YEAR_MS = 1000 * 60 * 60 * 24 * 365;
export const AXIOS_TIMEOUT_MS = 30_000;
export const UNAUTHED_ERR_MSG = 'Please login (10001)';
export const NOT_ADMIN_ERR_MSG = 'You do not have required permission (10002)';

// Financing Entities (جهات التمويل)
export const FINANCING_ENTITIES = [
  "البنك الأهلي السعودي",
  "بنك الراجحي",
  "بنك الرياض",
  "بنك البلاد",
  "البنك السعودي للاستثمار",
  "البنك السعودي الفرنسي",
  "بنك ساب",
  "بنك الجزيرة",
  "مصرف الإنماء",
  "البنك العربي الوطني",
  "شركة التمويل السعودي",
  "شركة الراجحي للتمويل",
  "شركة تيسير للتمويل",
  "شركة الأمثل للتمويل",
  "شركة عبداللطيف جميل للتمويل",
  "أخرى"
] as const;

// Popular Showrooms (معارض شائعة)
export const POPULAR_SHOWROOMS = [
  "الجميح للسيارات",
  "عبد اللطيف جميل للسيارات",
  "محمد يوسف ناغي للسيارات",
  "الحاج حسين علي رضا",
  "سيارات الجفالي",
  "شركة السيارات البافارية",
  "الوعلان للسيارات",
  "مجموعة صالح للسيارات",
  "معرض آخر"
] as const;

// Vehicle Campaigns (الحملات)
export const CAMPAIGNS = [
  "سنابل",
  "ثقة",
  "مباشر",
  "أخرى"
] as const;

// Defaults for the installment-financing calculator (حاسبة التمويل بالتقسيط)
export const DEFAULT_FINANCING_DURATION_MONTHS = 60;
export const DEFAULT_FINANCING_ANNUAL_RATE = "6.50"; // %
export const DEFAULT_FINANCING_BALLOON_RATE = "40.00"; // %

// Defaults for the purchase-cost & net-profit calculator (حاسبة الشراء والصافي)
export const DEFAULT_SALE_COMMISSION_RATE = "6.00"; // %
export const DEFAULT_SALE_COMMISSION_FIXED = "1500.00"; // ريال
