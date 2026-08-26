import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import DocumentUploader from "@/components/DocumentUploader";
import DocumentGallery from "@/components/DocumentGallery";
import {
  ArrowRight,
  Edit,
  Trash2,
  FileText,
  DollarSign,
  Building2,
  User,
  Calendar,
  Car,
  Loader2,
  AlertCircle,
  Wallet,
  PiggyBank,
} from "lucide-react";
import { Link, useLocation, useParams } from "wouter";
import { toast } from "sonner";
import { useSalesRep } from "@/contexts/SalesRepContext";

const STATUS_LABELS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  delivered: { label: "تم التسليم", variant: "default" },
  in_progress: { label: "قيد التنفيذ", variant: "secondary" },
  approved: { label: "موافق", variant: "outline" },
  rejected: { label: "مرفوض", variant: "destructive" },
};

export default function TransactionDetail() {
  const [, navigate] = useLocation();
  const params = useParams<{ id: string }>();
  const transactionId = parseInt(params.id);
  const { isAdmin } = useSalesRep();

  const utils = trpc.useUtils();

  const { data: transaction, isLoading } = trpc.transactions.getById.useQuery({ id: transactionId });
  const { data: documents = [] } = trpc.documents.list.useQuery({ transactionId });
  const { data: documentCount = 0 } = trpc.documents.count.useQuery({ transactionId });

  const deleteMutation = trpc.transactions.delete.useMutation({
    onSuccess: () => {
      toast.success("تم حذف المعاملة بنجاح");
      utils.transactions.list.invalidate();
      utils.transactions.stats.invalidate();
      navigate("/transactions");
    },
    onError: () => {
      toast.error("حدث خطأ أثناء حذف المعاملة");
    },
  });

  const handleDelete = () => {
    if (confirm("هل أنت متأكد من حذف هذه المعاملة؟ لا يمكن التراجع عن هذا الإجراء.")) {
      deleteMutation.mutate({ id: transactionId });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!transaction) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <AlertCircle className="w-16 h-16 text-muted-foreground mx-auto" />
          <h2 className="text-2xl font-bold">المعاملة غير موجودة</h2>
          <Link href="/transactions">
            <Button>العودة إلى قائمة المعاملات</Button>
          </Link>
        </div>
      </div>
    );
  }

  const statusInfo = STATUS_LABELS[transaction.requestStatus] || STATUS_LABELS.in_progress;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-50">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/transactions">
                <Button variant="ghost" size="icon">
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-xl font-bold text-foreground">تفاصيل المعاملة</h1>
                <p className="text-sm text-muted-foreground">معاملة رقم #{transaction.id}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link href={`/transactions/edit/${transaction.id}`}>
                <Button variant="outline" size="sm">
                  <Edit className="w-4 h-4 ml-2" />
                  تعديل
                </Button>
              </Link>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? (
                  <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4 ml-2" />
                )}
                حذف
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container py-8 max-w-6xl">
        <Tabs defaultValue="info" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="info">المعلومات الأساسية</TabsTrigger>
            <TabsTrigger value="documents">
              المستندات
              {documentCount > 0 && (
                <Badge variant="secondary" className="mr-2">
                  {documentCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="history">السجل</TabsTrigger>
          </TabsList>

          {/* Tab 1: Basic Info */}
          <TabsContent value="info" className="space-y-6">
            {/* Customer & Vehicle */}
            <Card className="card-elegant">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  معلومات العميل والسيارة
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">اسم العميل</p>
                  <p className="font-semibold">{transaction.customerName}</p>
                </div>

                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">نوع السيارة</p>
                  <p className="font-semibold flex items-center gap-2">
                    <Car className="w-4 h-4" />
                    {transaction.vehicleType}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">تاريخ المعاملة</p>
                  <p className="font-semibold flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    {new Date(transaction.transactionDate).toLocaleDateString("ar-SA")}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">حالة الطلب</p>
                  <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                </div>
              </CardContent>
            </Card>

            {/* Showroom & Pricing */}
            {(transaction.showroomName || transaction.priceBeforeTax) && (
              <Card className="card-elegant">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="w-5 h-5" />
                    معلومات المعرض والأسعار
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {transaction.showroomName && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">اسم المعرض</p>
                        <p className="font-semibold">{transaction.showroomName}</p>
                      </div>

                      {transaction.showroomLocation && (
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">موقع المعرض</p>
                          <p className="font-semibold">{transaction.showroomLocation}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {transaction.priceBeforeTax && (
                    <>
                      <Separator />
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">السعر قبل الضريبة</p>
                          <p className="font-semibold text-lg">
                            {parseFloat(transaction.priceBeforeTax).toLocaleString("ar-SA")} ريال
                          </p>
                        </div>

                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">الضريبة ({transaction.taxRate}%)</p>
                          <p className="font-semibold text-lg">
                            {transaction.taxAmount
                              ? parseFloat(transaction.taxAmount).toLocaleString("ar-SA")
                              : "0"}{" "}
                            ريال
                          </p>
                        </div>

                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">السعر النهائي</p>
                          <p className="font-bold text-xl text-primary">
                            {transaction.finalPrice
                              ? parseFloat(transaction.finalPrice).toLocaleString("ar-SA")
                              : "0"}{" "}
                            ريال
                          </p>
                        </div>
                      </div>

                      {(transaction.financedAmount || transaction.downPayment) && (
                        <>
                          <Separator />
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {transaction.financedAmount && (
                              <div className="space-y-1">
                                <p className="text-sm text-muted-foreground">المبلغ الممول</p>
                                <p className="font-semibold text-lg">
                                  {parseFloat(transaction.financedAmount).toLocaleString("ar-SA")} ريال
                                </p>
                              </div>
                            )}

                            {transaction.downPayment && (
                              <div className="space-y-1">
                                <p className="text-sm text-muted-foreground">الدفعة المقدمة</p>
                                <p className="font-semibold text-lg">
                                  {parseFloat(transaction.downPayment).toLocaleString("ar-SA")} ريال
                                </p>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Financing Info */}
            <Card className="card-elegant">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5" />
                  معلومات التمويل
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">جهة التمويل</p>
                  <p className="font-semibold">{transaction.financingEntity}</p>
                </div>

                {transaction.financingRepresentative && (
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">مندوب التمويل</p>
                    <p className="font-semibold">{transaction.financingRepresentative}</p>
                  </div>
                )}

                {transaction.campaign && (
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">الحملة</p>
                    <Badge variant="outline">{transaction.campaign}</Badge>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Notes & Financial Impact */}
            {(transaction.notes || transaction.hasFinancialImpact === "yes") && (
              <Card className="card-elegant">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    ملاحظات وأثر مالي
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {transaction.notes && (
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">الملاحظات</p>
                      <p className="text-foreground whitespace-pre-wrap">{transaction.notes}</p>
                    </div>
                  )}

                  {transaction.hasFinancialImpact === "yes" && (
                    <>
                      {transaction.notes && <Separator />}
                      <div className="flex items-center justify-between p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                        <div className="space-y-1">
                          <p className="font-semibold text-amber-700 dark:text-amber-400">
                            ⚠️ معاملة ذات أثر مالي
                          </p>
                          {transaction.financialAmount && (
                            <p className="text-sm text-muted-foreground">
                              القيمة: {parseFloat(transaction.financialAmount).toLocaleString("ar-SA")} ريال
                            </p>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Installment Financing Breakdown */}
            {transaction.financingMonthlyInstallment && (
              <Card className="card-elegant">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Wallet className="w-5 h-5" />
                    حاسبة التمويل بالتقسيط
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">مدة التمويل</p>
                    <p className="font-semibold">{transaction.financingDurationMonths || "-"} شهراً</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">القسط الشهري</p>
                    <p className="font-semibold text-lg">
                      {parseFloat(transaction.financingMonthlyInstallment).toLocaleString("ar-SA")} ريال
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">الدفعة الأخيرة (بالون)</p>
                    <p className="font-semibold">
                      {transaction.financingBalloonAmount
                        ? parseFloat(transaction.financingBalloonAmount).toLocaleString("ar-SA")
                        : "0"}{" "}
                      ريال
                    </p>
                  </div>
                  <div className="space-y-1 md:col-span-3">
                    <p className="text-sm text-muted-foreground">إجمالي المسدد على كامل مدة التمويل</p>
                    <p className="font-bold text-xl text-primary">
                      {transaction.financingTotalRepayment
                        ? parseFloat(transaction.financingTotalRepayment).toLocaleString("ar-SA")
                        : "0"}{" "}
                      ريال
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Purchase Cost & Net Profit — admin only, بيانات هامش ربح حساسة */}
            {isAdmin && (transaction.purchasePrice || transaction.netProfit) && (
              <Card className="card-elegant border-r-4 border-emerald-500">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PiggyBank className="w-5 h-5 text-emerald-600" />
                    الشراء والصافي (للإدارة فقط)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">سعر الشراء</p>
                      <p className="font-semibold">
                        {transaction.purchasePrice ? parseFloat(transaction.purchasePrice).toLocaleString("ar-SA") : "-"} ريال
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">سعر الرفع/البيع</p>
                      <p className="font-semibold">
                        {(transaction.sellingPrice
                          ? parseFloat(transaction.sellingPrice)
                          : transaction.finalPrice
                            ? parseFloat(transaction.finalPrice)
                            : 0
                        ).toLocaleString("ar-SA")}{" "}
                        ريال
                      </p>
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    {[
                      ["استثناء", transaction.exceptionAmount],
                      ["مصاريف لوحات", transaction.plateFees],
                      ["مصاريف شحن ونقل", transaction.shippingFees],
                      ["تعقيب", transaction.followUpFees],
                      ["رسوم تسجيل", transaction.registrationFees],
                      ["عمولة خارجية", transaction.externalCommission],
                      ["مخالفات", transaction.violationsFees],
                    ].map(([label, value]) => (
                      <div key={label as string} className="space-y-1">
                        <p className="text-muted-foreground">{label}</p>
                        <p className="font-medium">{value ? parseFloat(value as string).toLocaleString("ar-SA") : "0"}</p>
                      </div>
                    ))}
                  </div>

                  <Separator />

                  <div
                    className={`flex items-center justify-between p-4 rounded-lg ${
                      transaction.netProfit && parseFloat(transaction.netProfit) >= 0
                        ? "bg-emerald-500/10 border border-emerald-500/20"
                        : "bg-destructive/10 border border-destructive/20"
                    }`}
                  >
                    <span className="font-medium">صافي الربح</span>
                    <span
                      className={`text-xl font-bold ${
                        transaction.netProfit && parseFloat(transaction.netProfit) >= 0
                          ? "text-emerald-600"
                          : "text-destructive"
                      }`}
                    >
                      {transaction.netProfit ? parseFloat(transaction.netProfit).toLocaleString("ar-SA") : "0"} ريال
                    </span>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Tab 2: Documents */}
          <TabsContent value="documents" className="space-y-6">
            <Card className="card-elegant">
              <CardHeader>
                <CardTitle>رفع المستندات</CardTitle>
              </CardHeader>
              <CardContent>
                <DocumentUploader 
                  transactionId={transactionId}
                  onUploadComplete={() => {
                    utils.documents.list.invalidate();
                    utils.documents.count.invalidate();
                  }}
                />
              </CardContent>
            </Card>

            <Card className="card-elegant">
              <CardHeader>
                <CardTitle>
                  المستندات المرفقة
                  {documentCount > 0 && (
                    <Badge variant="secondary" className="mr-2">
                      {documentCount} مستند
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <DocumentGallery 
                  documents={documents}
                  onDelete={(id) => {
                    // Will be implemented with delete mutation
                    toast.success("تم حذف المستند بنجاح");
                    utils.documents.list.invalidate();
                    utils.documents.count.invalidate();
                  }}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 3: History */}
          <TabsContent value="history">
            <Card className="card-elegant">
              <CardHeader>
                <CardTitle>سجل التعديلات</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                    <div className="flex-1 space-y-1">
                      <p className="font-semibold">تم إنشاء المعاملة</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(transaction.createdAt).toLocaleString("ar-SA")}
                      </p>
                    </div>
                  </div>

                  {transaction.updatedAt &&
                    new Date(transaction.updatedAt).getTime() !==
                      new Date(transaction.createdAt).getTime() && (
                      <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
                        <div className="w-2 h-2 rounded-full bg-secondary mt-2" />
                        <div className="flex-1 space-y-1">
                          <p className="font-semibold">آخر تحديث</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(transaction.updatedAt).toLocaleString("ar-SA")}
                          </p>
                        </div>
                      </div>
                    )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
