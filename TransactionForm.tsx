import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { ArrowRight, Save, Loader2, Calculator, PiggyBank, Wallet } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { Link, useLocation, useParams } from "wouter";
import { toast } from "sonner";
import {
  FINANCING_ENTITIES,
  POPULAR_SHOWROOMS,
  CAMPAIGNS,
  DEFAULT_FINANCING_DURATION_MONTHS,
  DEFAULT_FINANCING_ANNUAL_RATE,
  DEFAULT_FINANCING_BALLOON_RATE,
  DEFAULT_SALE_COMMISSION_RATE,
  DEFAULT_SALE_COMMISSION_FIXED,
} from "@shared/const";
import { computeFinancing, computeNetProfit } from "@shared/calculations";
import { useSalesRep } from "@/contexts/SalesRepContext";

const STATUS_OPTIONS = [
  { value: "in_progress", label: "قيد التنفيذ" },
  { value: "approved", label: "موافق" },
  { value: "delivered", label: "تم التسليم" },
  { value: "rejected", label: "مرفوض" },
];

export default function TransactionForm() {
  const [, navigate] = useLocation();
  const params = useParams<{ id?: string }>();
  const isEditing = !!params.id;
  const transactionId = params.id ? parseInt(params.id) : null;

  const utils = trpc.useUtils();

  // Basic form state
  const [transactionDate, setTransactionDate] = useState(new Date().toISOString().split('T')[0]);
  const [customerName, setCustomerName] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [vehicleVIN, setVehicleVIN] = useState("");
  
  // Showroom and pricing
  const [showroomName, setShowroomName] = useState("");
  const [showroomLocation, setShowroomLocation] = useState("");
  const [priceBeforeTax, setPriceBeforeTax] = useState("");
  const [taxRate, setTaxRate] = useState("15");
  const [taxAmount, setTaxAmount] = useState("");
  const [finalPrice, setFinalPrice] = useState("");
  const [financedAmount, setFinancedAmount] = useState("");
  const [downPayment, setDownPayment] = useState("");
  
  // Financing
  const [financingEntity, setFinancingEntity] = useState("");
  const [financingRepresentative, setFinancingRepresentative] = useState("");
  const [requestStatus, setRequestStatus] = useState("in_progress");
  const [campaign, setCampaign] = useState("");
  const [notes, setNotes] = useState("");
  const [hasFinancialImpact, setHasFinancialImpact] = useState(false);
  const [financialAmount, setFinancialAmount] = useState("");

  // حاسبة التمويل بالتقسيط (دفعة أولى + أقساط + دفعة أخيرة)
  const [financingDurationMonths, setFinancingDurationMonths] = useState(String(DEFAULT_FINANCING_DURATION_MONTHS));
  const [financingAnnualRate, setFinancingAnnualRate] = useState(DEFAULT_FINANCING_ANNUAL_RATE);
  const [financingInsuranceAmount, setFinancingInsuranceAmount] = useState("");
  const [financingBalloonRate, setFinancingBalloonRate] = useState(DEFAULT_FINANCING_BALLOON_RATE);

  // حاسبة الشراء والصافي (تكاليف المعرض وصافي الربح)
  const { isAdmin } = useSalesRep();
  const [purchasePrice, setPurchasePrice] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [saleCommissionRate, setSaleCommissionRate] = useState(DEFAULT_SALE_COMMISSION_RATE);
  const [saleCommissionFixed, setSaleCommissionFixed] = useState(DEFAULT_SALE_COMMISSION_FIXED);
  const [exceptionAmount, setExceptionAmount] = useState("");
  const [plateFees, setPlateFees] = useState("");
  const [shippingFees, setShippingFees] = useState("");
  const [followUpFees, setFollowUpFees] = useState("");
  const [registrationFees, setRegistrationFees] = useState("");
  const [externalCommission, setExternalCommission] = useState("");
  const [violationsFees, setViolationsFees] = useState("");

  // Auto-calculate tax and final price
  useEffect(() => {
    if (priceBeforeTax && taxRate) {
      const price = parseFloat(priceBeforeTax);
      const rate = parseFloat(taxRate);
      if (!isNaN(price) && !isNaN(rate)) {
        const tax = (price * rate) / 100;
        const final = price + tax;
        setTaxAmount(tax.toFixed(2));
        setFinalPrice(final.toFixed(2));
      }
    } else {
      setTaxAmount("");
      setFinalPrice("");
    }
  }, [priceBeforeTax, taxRate]);

  // معاينة حيّة لحاسبة التمويل بالتقسيط (القيمة المعتمدة نهائياً تُحسب على الخادم عند الحفظ)
  const financingPreview = useMemo(() => computeFinancing({
    financedBasePrice: finalPrice,
    downPayment,
    durationMonths: financingDurationMonths,
    annualInterestRate: financingAnnualRate,
    insuranceAmount: financingInsuranceAmount,
    balloonRate: financingBalloonRate,
  }), [finalPrice, downPayment, financingDurationMonths, financingAnnualRate, financingInsuranceAmount, financingBalloonRate]);

  // معاينة حيّة لحاسبة صافي الربح (سعر الرفع يُستبدل بالسعر النهائي إن تُرك فارغاً)
  const netProfitPreview = useMemo(() => computeNetProfit({
    purchasePrice,
    sellingPrice: sellingPrice || finalPrice,
    taxRate,
    saleCommissionRate,
    saleCommissionFixed,
    exceptionAmount,
    plateFees,
    shippingFees,
    followUpFees,
    registrationFees,
    externalCommission,
    violationsFees,
  }), [purchasePrice, sellingPrice, finalPrice, taxRate, saleCommissionRate, saleCommissionFixed, exceptionAmount, plateFees, shippingFees, followUpFees, registrationFees, externalCommission, violationsFees]);

  // Fetch existing transaction for editing
  const { data: existingTransaction, isLoading: loadingTransaction } = trpc.transactions.getById.useQuery(
    { id: transactionId! },
    { enabled: isEditing && !!transactionId }
  );

  // Populate form when editing
  useEffect(() => {
    if (existingTransaction) {
      setTransactionDate(new Date(existingTransaction.transactionDate).toISOString().split('T')[0]);
      setCustomerName(existingTransaction.customerName);
      setCustomerId(existingTransaction.customerId || "");
      setCustomerPhone(existingTransaction.customerPhone || "");
      setVehicleType(existingTransaction.vehicleType);
      setVehicleVIN(existingTransaction.vehicleVIN || "");
      setShowroomName(existingTransaction.showroomName || "");
      setShowroomLocation(existingTransaction.showroomLocation || "");
      setPriceBeforeTax(existingTransaction.priceBeforeTax || "");
      setTaxRate(existingTransaction.taxRate || "15");
      setTaxAmount(existingTransaction.taxAmount || "");
      setFinalPrice(existingTransaction.finalPrice || "");
      setFinancedAmount(existingTransaction.financedAmount || "");
      setDownPayment(existingTransaction.downPayment || "");
      setFinancingEntity(existingTransaction.financingEntity);
      setFinancingRepresentative(existingTransaction.financingRepresentative || "");
      setRequestStatus(existingTransaction.requestStatus);
      setCampaign(existingTransaction.campaign || "");
      setNotes(existingTransaction.notes || "");
      setHasFinancialImpact(existingTransaction.hasFinancialImpact === "yes");
      setFinancialAmount(existingTransaction.financialAmount || "");

      setFinancingDurationMonths(
        existingTransaction.financingDurationMonths != null
          ? String(existingTransaction.financingDurationMonths)
          : String(DEFAULT_FINANCING_DURATION_MONTHS)
      );
      setFinancingAnnualRate(existingTransaction.financingAnnualRate || DEFAULT_FINANCING_ANNUAL_RATE);
      setFinancingInsuranceAmount(existingTransaction.financingInsuranceAmount || "");
      setFinancingBalloonRate(existingTransaction.financingBalloonRate || DEFAULT_FINANCING_BALLOON_RATE);

      setPurchasePrice(existingTransaction.purchasePrice || "");
      setSellingPrice(existingTransaction.sellingPrice || "");
      setSaleCommissionRate(existingTransaction.saleCommissionRate || DEFAULT_SALE_COMMISSION_RATE);
      setSaleCommissionFixed(existingTransaction.saleCommissionFixed || DEFAULT_SALE_COMMISSION_FIXED);
      setExceptionAmount(existingTransaction.exceptionAmount || "");
      setPlateFees(existingTransaction.plateFees || "");
      setShippingFees(existingTransaction.shippingFees || "");
      setFollowUpFees(existingTransaction.followUpFees || "");
      setRegistrationFees(existingTransaction.registrationFees || "");
      setExternalCommission(existingTransaction.externalCommission || "");
      setViolationsFees(existingTransaction.violationsFees || "");
    }
  }, [existingTransaction]);

  const createMutation = trpc.transactions.create.useMutation({
    onSuccess: () => {
      toast.success("تم إضافة المعاملة بنجاح");
      utils.transactions.list.invalidate();
      utils.transactions.stats.invalidate();
      navigate("/transactions");
    },
    onError: (error) => {
      toast.error("حدث خطأ أثناء إضافة المعاملة");
      console.error(error);
    },
  });

  const updateMutation = trpc.transactions.update.useMutation({
    onSuccess: () => {
      toast.success("تم تحديث المعاملة بنجاح");
      utils.transactions.list.invalidate();
      utils.transactions.stats.invalidate();
      navigate("/transactions");
    },
    onError: (error) => {
      toast.error("حدث خطأ أثناء تحديث المعاملة");
      console.error(error);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName || !vehicleType || !financingEntity) {
      toast.error("يرجى ملء جميع الحقول المطلوبة");
      return;
    }

    const data = {
      transactionDate: new Date(transactionDate),
      customerName,
      customerId: customerId || undefined,
      customerPhone: customerPhone || undefined,
      vehicleType,
      vehicleVIN: vehicleVIN || undefined,
      showroomName: showroomName || undefined,
      showroomLocation: showroomLocation || undefined,
      priceBeforeTax: priceBeforeTax || undefined,
      taxRate: taxRate || undefined,
      taxAmount: taxAmount || undefined,
      finalPrice: finalPrice || undefined,
      financedAmount: financedAmount || undefined,
      downPayment: downPayment || undefined,
      financingEntity,
      financingRepresentative: financingRepresentative || undefined,
      requestStatus: requestStatus as "delivered" | "in_progress" | "approved" | "rejected",
      campaign: campaign || undefined,
      notes: notes || undefined,
      hasFinancialImpact: hasFinancialImpact ? "yes" as const : "no" as const,
      financialAmount: hasFinancialImpact ? financialAmount : undefined,

      financingDurationMonths: financingDurationMonths ? parseInt(financingDurationMonths) : undefined,
      financingAnnualRate: financingAnnualRate || undefined,
      financingInsuranceAmount: financingInsuranceAmount || undefined,
      financingBalloonRate: financingBalloonRate || undefined,

      purchasePrice: purchasePrice || undefined,
      sellingPrice: sellingPrice || undefined,
      saleCommissionRate: saleCommissionRate || undefined,
      saleCommissionFixed: saleCommissionFixed || undefined,
      exceptionAmount: exceptionAmount || undefined,
      plateFees: plateFees || undefined,
      shippingFees: shippingFees || undefined,
      followUpFees: followUpFees || undefined,
      registrationFees: registrationFees || undefined,
      externalCommission: externalCommission || undefined,
      violationsFees: violationsFees || undefined,
    };

    if (isEditing && transactionId) {
      updateMutation.mutate({ id: transactionId, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  if (isEditing && loadingTransaction) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-50">
        <div className="container py-4">
          <div className="flex items-center gap-3">
            <Link href="/transactions">
              <Button variant="ghost" size="icon">
                <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-foreground">
                {isEditing ? "تعديل المعاملة" : "إضافة معاملة جديدة"}
              </h1>
              <p className="text-sm text-muted-foreground">
                {isEditing ? "تحديث بيانات المعاملة" : "أدخل بيانات المعاملة الجديدة"}
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container py-8 max-w-4xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Customer & Vehicle Info */}
          <Card className="card-elegant">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-sm font-bold">1</span>
                معلومات العميل والسيارة
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date">التاريخ *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={transactionDate}
                    onChange={(e) => setTransactionDate(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="customerName">اسم العميل *</Label>
                  <Input
                    id="customerName"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="أدخل اسم العميل الكامل"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="customerId">رقم هوية العميل</Label>
                  <Input
                    id="customerId"
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    placeholder="رقم الهوية الوطنية أو الإقامة"
                    dir="ltr"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="customerPhone">رقم جوال العميل</Label>
                  <Input
                    id="customerPhone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="05XXXXXXXX"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="vehicleType">نوع السيارة *</Label>
                  <Input
                    id="vehicleType"
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    placeholder="مثال: تويوتا كامري 2024"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="vehicleVIN">رقم هيكل السيارة (VIN)</Label>
                  <Input
                    id="vehicleVIN"
                    value={vehicleVIN}
                    onChange={(e) => setVehicleVIN(e.target.value.toUpperCase())}
                    placeholder="17حرف ورقم"
                    maxLength={17}
                    dir="ltr"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section 2: Showroom & Pricing */}
          <Card className="card-elegant">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-sm font-bold">2</span>
                معلومات المعرض والأسعار
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="showroomName">اسم المعرض</Label>
                  <Input
                    id="showroomName"
                    value={showroomName}
                    onChange={(e) => setShowroomName(e.target.value)}
                    placeholder="مثال: معرض عبدالسلام"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="showroomLocation">موقع المعرض</Label>
                  <Input
                    id="showroomLocation"
                    value={showroomLocation}
                    onChange={(e) => setShowroomLocation(e.target.value)}
                    placeholder="مثال: القادسية، الرياض"
                  />
                </div>
              </div>

              <Separator />

              <div className="bg-muted/30 p-4 rounded-lg space-y-4">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Calculator className="w-4 h-4" />
                  حاسبة الضريبة التلقائية
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="priceBeforeTax">السعر قبل الضريبة (ريال)</Label>
                    <Input
                      id="priceBeforeTax"
                      type="number"
                      step="0.01"
                      value={priceBeforeTax}
                      onChange={(e) => setPriceBeforeTax(e.target.value)}
                      placeholder="80000"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="taxRate">نسبة الضريبة (%)</Label>
                    <Input
                      id="taxRate"
                      type="number"
                      step="0.01"
                      value={taxRate}
                      onChange={(e) => setTaxRate(e.target.value)}
                      placeholder="15"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>قيمة الضريبة (ريال)</Label>
                    <Input
                      value={taxAmount}
                      readOnly
                      className="bg-muted"
                      placeholder="محسوبة تلقائياً"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>السعر النهائي (شامل الضريبة)</Label>
                  <Input
                    value={finalPrice}
                    readOnly
                    className="bg-primary/5 font-bold text-lg"
                    placeholder="محسوب تلقائياً"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="financedAmount">المبلغ الممول (ريال)</Label>
                  <Input
                    id="financedAmount"
                    type="number"
                    step="0.01"
                    value={financedAmount}
                    onChange={(e) => setFinancedAmount(e.target.value)}
                    placeholder="قد يختلف عن السعر النهائي"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="downPayment">الدفعة المقدمة (ريال)</Label>
                  <Input
                    id="downPayment"
                    type="number"
                    step="0.01"
                    value={downPayment}
                    onChange={(e) => setDownPayment(e.target.value)}
                    placeholder="إن وجدت"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section 3: Financing Info */}
          <Card className="card-elegant">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-sm font-bold">3</span>
                معلومات التمويل
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="financingEntity">جهة التمويل *</Label>
                  <Select value={financingEntity} onValueChange={setFinancingEntity}>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر جهة التمويل" />
                    </SelectTrigger>
                    <SelectContent>
                      {FINANCING_ENTITIES.map((entity) => (
                        <SelectItem key={entity} value={entity}>
                          {entity}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="financingRepresentative">مندوب التمويل</Label>
                  <Input
                    id="financingRepresentative"
                    value={financingRepresentative}
                    onChange={(e) => setFinancingRepresentative(e.target.value)}
                    placeholder="اسم المندوب (اختياري)"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="campaign">الحملة</Label>
                  <Select value={campaign} onValueChange={setCampaign}>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الحملة (اختياري)" />
                    </SelectTrigger>
                    <SelectContent>
                      {CAMPAIGNS.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="requestStatus">حالة الطلب *</Label>
                  <Select value={requestStatus} onValueChange={setRequestStatus}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section 4: Notes & Financial Impact */}
          <Card className="card-elegant">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-sm font-bold">4</span>
                ملاحظات وأثر مالي
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="notes">ملاحظات</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="أي ملاحظات إضافية (استثناءات، خصومات، إلخ)"
                  rows={3}
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                <div className="space-y-0.5">
                  <Label>أثر مالي (خصم / مصروف / استثناء)</Label>
                  <p className="text-sm text-muted-foreground">
                    فعّل هذا الخيار إذا كانت المعاملة تتضمن خصم أو مصروف
                  </p>
                </div>
                <Switch
                  checked={hasFinancialImpact}
                  onCheckedChange={setHasFinancialImpact}
                />
              </div>

              {hasFinancialImpact && (
                <div className="space-y-2 animate-fade-in">
                  <Label htmlFor="financialAmount">قيمة الأثر المالي (ريال)</Label>
                  <Input
                    id="financialAmount"
                    type="number"
                    value={financialAmount}
                    onChange={(e) => setFinancialAmount(e.target.value)}
                    placeholder="أدخل المبلغ"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Section 5: Installment Financing Calculator */}
          <Card className="card-elegant">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-sm font-bold">5</span>
                حاسبة التمويل بالتقسيط
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                تُحسب هذه الحاسبة على أساس السعر النهائي شامل الضريبة (القسم 2). عدّل المدة والفائدة والدفعة الأخيرة حسب اتفاق التمويل.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="financingDurationMonths">مدة التمويل (بالأشهر)</Label>
                  <Input
                    id="financingDurationMonths"
                    type="number"
                    value={financingDurationMonths}
                    onChange={(e) => setFinancingDurationMonths(e.target.value)}
                    placeholder="60"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="financingAnnualRate">نسبة الفائدة السنوية (%)</Label>
                  <Input
                    id="financingAnnualRate"
                    type="number"
                    step="0.01"
                    value={financingAnnualRate}
                    onChange={(e) => setFinancingAnnualRate(e.target.value)}
                    placeholder="6.5"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="financingInsuranceAmount">التأمين (إجمالي لكامل المدة)</Label>
                  <Input
                    id="financingInsuranceAmount"
                    type="number"
                    step="0.01"
                    value={financingInsuranceAmount}
                    onChange={(e) => setFinancingInsuranceAmount(e.target.value)}
                    placeholder="مثال: 27420"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="financingBalloonRate">نسبة الدفعة الأخيرة (%)</Label>
                  <Input
                    id="financingBalloonRate"
                    type="number"
                    step="0.01"
                    value={financingBalloonRate}
                    onChange={(e) => setFinancingBalloonRate(e.target.value)}
                    placeholder="40"
                  />
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>القسط الشهري (تقديري)</Label>
                  <Input
                    readOnly
                    className="bg-muted font-semibold"
                    value={financingPreview.monthlyInstallment.toLocaleString("ar-SA")}
                  />
                </div>
                <div className="space-y-2">
                  <Label>الدفعة الأخيرة (بالون)</Label>
                  <Input
                    readOnly
                    className="bg-muted"
                    value={financingPreview.balloonAmount.toLocaleString("ar-SA")}
                  />
                </div>
                <div className="space-y-2">
                  <Label>إجمالي المسدد على كامل المدة</Label>
                  <Input
                    readOnly
                    className="bg-primary/5 font-bold"
                    value={financingPreview.totalRepayment.toLocaleString("ar-SA")}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section 6: Purchase Cost & Net Profit Calculator (admin only — بيانات هامش الربح حساسة) */}
          {isAdmin && (
            <Card className="card-elegant border-r-4 border-emerald-500">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-sm font-bold">6</span>
                  <PiggyBank className="w-5 h-5 text-emerald-600" />
                  حاسبة الشراء والصافي
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  هذا القسم مخصص للإدارة فقط لتتبع تكلفة الشراء والمصاريف وصافي الربح لكل معاملة. غير مرئي لحسابات المناديب.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="purchasePrice">سعر الشراء (تكلفة المعرض)</Label>
                    <Input
                      id="purchasePrice"
                      type="number"
                      step="0.01"
                      value={purchasePrice}
                      onChange={(e) => setPurchasePrice(e.target.value)}
                      placeholder="85000"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sellingPrice">سعر الرفع/البيع</Label>
                    <Input
                      id="sellingPrice"
                      type="number"
                      step="0.01"
                      value={sellingPrice}
                      onChange={(e) => setSellingPrice(e.target.value)}
                      placeholder={finalPrice || "يُستخدم السعر النهائي تلقائياً إن تُرك فارغاً"}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="saleCommissionRate">نسبة عمولة البيع (%)</Label>
                    <Input
                      id="saleCommissionRate"
                      type="number"
                      step="0.01"
                      value={saleCommissionRate}
                      onChange={(e) => setSaleCommissionRate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="saleCommissionFixed">عمولة بيع ثابتة (ريال)</Label>
                    <Input
                      id="saleCommissionFixed"
                      type="number"
                      step="0.01"
                      value={saleCommissionFixed}
                      onChange={(e) => setSaleCommissionFixed(e.target.value)}
                    />
                  </div>
                </div>

                <Separator />
                <p className="text-sm font-medium text-muted-foreground">مصاريف إضافية (تُخصم من صافي الربح)</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="exceptionAmount">استثناء</Label>
                    <Input id="exceptionAmount" type="number" step="0.01" value={exceptionAmount} onChange={(e) => setExceptionAmount(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="plateFees">مصاريف لوحات</Label>
                    <Input id="plateFees" type="number" step="0.01" value={plateFees} onChange={(e) => setPlateFees(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shippingFees">مصاريف شحن ونقل</Label>
                    <Input id="shippingFees" type="number" step="0.01" value={shippingFees} onChange={(e) => setShippingFees(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="followUpFees">تعقيب</Label>
                    <Input id="followUpFees" type="number" step="0.01" value={followUpFees} onChange={(e) => setFollowUpFees(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="registrationFees">رسوم تسجيل</Label>
                    <Input id="registrationFees" type="number" step="0.01" value={registrationFees} onChange={(e) => setRegistrationFees(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="externalCommission">عمولة خارجية</Label>
                    <Input id="externalCommission" type="number" step="0.01" value={externalCommission} onChange={(e) => setExternalCommission(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="violationsFees">مخالفات</Label>
                    <Input id="violationsFees" type="number" step="0.01" value={violationsFees} onChange={(e) => setViolationsFees(e.target.value)} />
                  </div>
                </div>

                <Separator />

                <div className={`flex items-center justify-between p-4 rounded-lg ${netProfitPreview.netProfit >= 0 ? "bg-emerald-500/10 border border-emerald-500/20" : "bg-destructive/10 border border-destructive/20"}`}>
                  <div className="flex items-center gap-2">
                    <Wallet className={`w-5 h-5 ${netProfitPreview.netProfit >= 0 ? "text-emerald-600" : "text-destructive"}`} />
                    <span className="font-medium">صافي الربح (تقديري)</span>
                  </div>
                  <span className={`text-xl font-bold ${netProfitPreview.netProfit >= 0 ? "text-emerald-600" : "text-destructive"}`}>
                    {netProfitPreview.netProfit.toLocaleString("ar-SA")} ريال
                  </span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Submit Buttons */}
          <div className="flex gap-3">
            <Button type="submit" className="flex-1" size="lg" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                  جاري الحفظ...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 ml-2" />
                  {isEditing ? "تحديث المعاملة" : "حفظ المعاملة"}
                </>
              )}
            </Button>
            <Link href="/transactions">
              <Button type="button" variant="outline" size="lg">
                إلغاء
              </Button>
            </Link>
          </div>
        </form>
      </main>
    </div>
  );
}
