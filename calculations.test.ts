import { describe, expect, it } from "vitest";
import { computeFinancing, computeNetProfit, computePriceAndTax } from "../shared/calculations";

// أرقام هذه الاختبارات مأخوذة مباشرة من ملف Excel الأصلي ("الحسبة والصافي")
// للتحقق من أن التطبيق يعيد إنتاج نفس النتائج التي كان صاحب العمل يحسبها يدوياً.

describe("computePriceAndTax", () => {
  it("يحسب الضريبة والسعر النهائي بنسبة 15%", () => {
    const result = computePriceAndTax({ priceBeforeTax: "95000", taxRate: "15" });
    expect(result.taxAmount).toBeCloseTo(14250, 2);
    expect(result.finalPrice).toBeCloseTo(109250, 2);
  });

  it("يعيد صفراً عند عدم توفر سعر", () => {
    const result = computePriceAndTax({ priceBeforeTax: "", taxRate: "15" });
    expect(result.taxAmount).toBe(0);
    expect(result.finalPrice).toBe(0);
  });
});

describe("computeFinancing", () => {
  it("يطابق مثال الشيت: سعر 109650، مدة 60 شهراً، فائدة 6.5%، تأمين 27420، دفعة أخيرة 40%", () => {
    const result = computeFinancing({
      financedBasePrice: "109650",
      downPayment: "0",
      durationMonths: "60",
      annualInterestRate: "6.5",
      insuranceAmount: "27420",
      balloonRate: "40",
    });

    expect(result.totalInterest).toBeCloseTo(35636.25, 1);
    expect(result.balloonAmount).toBeCloseTo(43860, 2);
    expect(result.monthlyInstallment).toBeCloseTo(2147.44, 1);
    expect(result.totalRepayment).toBeCloseTo(172706.25, 1);
  });

  it("يعيد أصفاراً إن كانت المدة صفراً أو غير محددة (تفادي القسمة على صفر)", () => {
    const result = computeFinancing({
      financedBasePrice: "100000",
      downPayment: "0",
      durationMonths: "",
      annualInterestRate: "6.5",
      insuranceAmount: "0",
      balloonRate: "0",
    });
    expect(result.monthlyInstallment).toBe(0);
    expect(result.totalRepayment).toBe(0);
  });
});

describe("computeNetProfit", () => {
  it("يطابق مثال الشيت: بيع 109650، شراء 85000، استثناء 3000، تعقيب 500، رسوم تسجيل 450", () => {
    const result = computeNetProfit({
      purchasePrice: "85000",
      sellingPrice: "109650",
      taxRate: "15",
      saleCommissionRate: "6",
      saleCommissionFixed: "1500",
      exceptionAmount: "3000",
      plateFees: "",
      shippingFees: "",
      followUpFees: "500",
      registrationFees: "450",
      externalCommission: "",
      violationsFees: "",
    });

    expect(result.sellingPriceExclTax).toBeCloseTo(95347.83, 1);
    expect(result.purchasePriceExclTax).toBeCloseTo(73913.04, 1);
    expect(result.saleCommissionAmount).toBeCloseTo(7220.87, 1);
    expect(result.netProfit).toBeCloseTo(10263.91, 1);
  });

  it("يستخدم النسب الافتراضية (6% + 1500) عند عدم إدخال نسبة عمولة البيع", () => {
    const result = computeNetProfit({
      purchasePrice: "85000",
      sellingPrice: "109650",
      taxRate: "15",
      saleCommissionRate: "",
      saleCommissionFixed: "",
      exceptionAmount: "",
      plateFees: "",
      shippingFees: "",
      followUpFees: "",
      registrationFees: "",
      externalCommission: "",
      violationsFees: "",
    });
    expect(result.saleCommissionAmount).toBeCloseTo(7220.87, 1);
  });

  it("يمكن أن يكون صافي الربح سالباً إذا تجاوزت التكاليف سعر البيع", () => {
    const result = computeNetProfit({
      purchasePrice: "150000",
      sellingPrice: "100000",
      taxRate: "15",
      saleCommissionRate: "6",
      saleCommissionFixed: "1500",
      exceptionAmount: "0",
      plateFees: "0",
      shippingFees: "0",
      followUpFees: "0",
      registrationFees: "0",
      externalCommission: "0",
      violationsFees: "0",
    });
    expect(result.netProfit).toBeLessThan(0);
  });
});
