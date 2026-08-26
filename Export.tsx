import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { 
  ArrowRight, 
  FileSpreadsheet, 
  FileText, 
  Download,
  Loader2,
  CheckCircle2
} from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import * as XLSX from "xlsx";

const MONTHS_AR = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
];

const STATUS_LABELS: Record<string, string> = {
  delivered: "تم التسليم",
  in_progress: "قيد التنفيذ",
  approved: "موافق",
  rejected: "مرفوض",
};

export default function Export() {
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [exporting, setExporting] = useState<"excel" | "pdf" | null>(null);

  const { data: transactions } = trpc.transactions.list.useQuery({
    year: selectedYear,
    month: selectedMonth,
  });

  const { data: stats } = trpc.transactions.stats.useQuery({
    year: selectedYear,
    month: selectedMonth,
  });

  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i);

  const exportToExcel = async () => {
    if (!transactions || transactions.length === 0) {
      toast.error("لا توجد بيانات للتصدير");
      return;
    }

    setExporting("excel");

    try {
      const wb = XLSX.utils.book_new();

      // Sheet 1: Overview
      const overviewData = [
        ["ملخص معاملات شهر " + MONTHS_AR[selectedMonth - 1] + " " + selectedYear],
        [],
        ["إجمالي العمليات", stats?.total || 0],
        ["تم التسليم", stats?.delivered || 0],
        ["قيد التنفيذ", stats?.inProgress || 0],
        ["موافق (بانتظار)", stats?.approved || 0],
        ["مرفوض", stats?.rejected || 0],
        [],
        ["معاملات ذات أثر مالي", stats?.withFinancialImpact || 0],
        ["إجمالي الأثر المالي (ريال)", stats?.totalFinancialAmount || 0],
      ];
      const wsOverview = XLSX.utils.aoa_to_sheet(overviewData);
      wsOverview["!cols"] = [{ wch: 25 }, { wch: 15 }];
      XLSX.utils.book_append_sheet(wb, wsOverview, "نظرة عامة");

      // Sheet 2: Detailed Data
      const detailHeaders = [
        "#",
        "التاريخ",
        "اسم العميل",
        "نوع السيارة",
        "جهة التمويل",
        "المندوب",
        "الحملة",
        "الحالة",
        "أثر مالي",
        "المبلغ",
        "الملاحظات"
      ];
      const detailData = transactions.map((tx, index) => [
        index + 1,
        new Date(tx.transactionDate).toLocaleDateString("ar-SA"),
        tx.customerName,
        tx.vehicleType,
        tx.financingEntity,
        tx.financingRepresentative || "-",
        tx.campaign || "-",
        STATUS_LABELS[tx.requestStatus] || tx.requestStatus,
        tx.hasFinancialImpact === "yes" ? "نعم" : "لا",
        tx.financialAmount || "-",
        tx.notes || "-"
      ]);
      const wsDetail = XLSX.utils.aoa_to_sheet([detailHeaders, ...detailData]);
      wsDetail["!cols"] = [
        { wch: 5 }, { wch: 12 }, { wch: 25 }, { wch: 20 },
        { wch: 15 }, { wch: 15 }, { wch: 10 }, { wch: 12 },
        { wch: 10 }, { wch: 10 }, { wch: 30 }
      ];
      XLSX.utils.book_append_sheet(wb, wsDetail, "بيانات المعاملات");

      // Sheet 3: Analytics
      const campaignStats: Record<string, number> = {};
      const entityStats: Record<string, number> = {};
      transactions.forEach(tx => {
        const camp = tx.campaign || "مباشر";
        campaignStats[camp] = (campaignStats[camp] || 0) + 1;
        entityStats[tx.financingEntity] = (entityStats[tx.financingEntity] || 0) + 1;
      });

      const analyticsData = [
        ["تحليلات شهر " + MONTHS_AR[selectedMonth - 1] + " " + selectedYear],
        [],
        ["أداء الحملات"],
        ["الحملة", "عدد المعاملات"],
        ...Object.entries(campaignStats).map(([k, v]) => [k, v]),
        [],
        ["أداء جهات التمويل"],
        ["الجهة", "عدد المعاملات"],
        ...Object.entries(entityStats).map(([k, v]) => [k, v]),
      ];
      const wsAnalytics = XLSX.utils.aoa_to_sheet(analyticsData);
      wsAnalytics["!cols"] = [{ wch: 20 }, { wch: 15 }];
      XLSX.utils.book_append_sheet(wb, wsAnalytics, "التحليلات");

      // Download
      const fileName = `معاملات_${MONTHS_AR[selectedMonth - 1]}_${selectedYear}.xlsx`;
      XLSX.writeFile(wb, fileName);
      toast.success("تم تصدير الملف بنجاح");
    } catch (error) {
      console.error(error);
      toast.error("حدث خطأ أثناء التصدير");
    } finally {
      setExporting(null);
    }
  };

  const exportToPDF = async () => {
    if (!transactions || transactions.length === 0) {
      toast.error("لا توجد بيانات للتصدير");
      return;
    }

    setExporting("pdf");

    try {
      // Create HTML content for PDF
      const financialTransactions = transactions.filter(tx => 
        tx.hasFinancialImpact === "yes" || 
        (tx.notes && (tx.notes.includes("استثناء") || tx.notes.includes("خصم") || tx.notes.includes("مصروف")))
      );

      const htmlContent = `
        <!DOCTYPE html>
        <html dir="rtl" lang="ar">
        <head>
          <meta charset="UTF-8">
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap');
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Cairo', sans-serif; padding: 20px; font-size: 12px; }
            h1 { text-align: center; margin-bottom: 20px; font-size: 18px; color: #1e40af; }
            .summary { display: flex; justify-content: space-around; margin-bottom: 20px; padding: 10px; background: #f8fafc; border-radius: 8px; }
            .summary-item { text-align: center; }
            .summary-value { font-size: 24px; font-weight: bold; color: #1e40af; }
            .summary-label { font-size: 11px; color: #64748b; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th { background: #1e40af; color: white; padding: 8px; text-align: right; font-size: 11px; }
            td { padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-size: 11px; }
            tr:nth-child(even) { background: #f8fafc; }
            .highlight { background: #fef3c7 !important; border-right: 3px solid #f59e0b; }
            .footer { margin-top: 20px; text-align: center; font-size: 10px; color: #94a3b8; }
          </style>
        </head>
        <body>
          <h1>تقرير معاملات شهر ${MONTHS_AR[selectedMonth - 1]} ${selectedYear}</h1>
          
          <div class="summary">
            <div class="summary-item">
              <div class="summary-value">${stats?.total || 0}</div>
              <div class="summary-label">إجمالي العمليات</div>
            </div>
            <div class="summary-item">
              <div class="summary-value">${stats?.delivered || 0}</div>
              <div class="summary-label">تم التسليم</div>
            </div>
            <div class="summary-item">
              <div class="summary-value">${stats?.inProgress || 0}</div>
              <div class="summary-label">قيد التنفيذ</div>
            </div>
            <div class="summary-item">
              <div class="summary-value">${financialTransactions.length}</div>
              <div class="summary-label">ذات أثر مالي</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>التاريخ</th>
                <th>العميل</th>
                <th>السيارة</th>
                <th>الحالة</th>
                <th>الملاحظات (المصاريف/الاستثناءات)</th>
              </tr>
            </thead>
            <tbody>
              ${transactions.map((tx, i) => `
                <tr class="${tx.hasFinancialImpact === "yes" ? "highlight" : ""}">
                  <td>${i + 1}</td>
                  <td>${new Date(tx.transactionDate).toLocaleDateString("ar-SA")}</td>
                  <td>${tx.customerName}</td>
                  <td>${tx.vehicleType}</td>
                  <td>${STATUS_LABELS[tx.requestStatus] || tx.requestStatus}</td>
                  <td>${tx.notes || "-"}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>

          <div class="footer">
            تم إنشاء هذا التقرير بواسطة نظام إدارة المعاملات - ${new Date().toLocaleDateString("ar-SA")}
          </div>
        </body>
        </html>
      `;

      // Create blob and download
      const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      
      // Open in new window for printing
      const printWindow = window.open(url, "_blank");
      if (printWindow) {
        printWindow.onload = () => {
          printWindow.print();
        };
      }
      
      toast.success("تم فتح نافذة الطباعة - اختر حفظ كـ PDF");
    } catch (error) {
      console.error(error);
      toast.error("حدث خطأ أثناء التصدير");
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-50">
        <div className="container py-4">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="ghost" size="icon">
                <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-foreground">تصدير التقارير</h1>
              <p className="text-sm text-muted-foreground">تصدير البيانات بصيغة Excel أو PDF</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container py-8 max-w-2xl">
        {/* Month Selection */}
        <Card className="card-elegant mb-6">
          <CardHeader>
            <CardTitle>اختر الشهر</CardTitle>
            <CardDescription>حدد الشهر والسنة للتصدير</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <div className="flex-1 space-y-2">
                <Label>الشهر</Label>
                <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS_AR.map((month, index) => (
                      <SelectItem key={index} value={(index + 1).toString()}>
                        {month}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 space-y-2">
                <Label>السنة</Label>
                <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map((year) => (
                      <SelectItem key={year} value={year.toString()}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {transactions && (
              <div className="mt-4 p-3 bg-muted/50 rounded-lg text-sm">
                <span className="text-muted-foreground">عدد المعاملات المتاحة: </span>
                <span className="font-semibold">{transactions.length} معاملة</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Export Options */}
        <div className="grid gap-4">
          {/* Excel Export */}
          <Card className="card-elegant cursor-pointer hover:border-emerald-500/50 transition-colors"
                onClick={exportToExcel}>
            <CardContent className="py-6">
              <div className="flex items-center gap-4">
                <div className="p-4 rounded-xl bg-emerald-100 dark:bg-emerald-900/30">
                  <FileSpreadsheet className="w-8 h-8 text-emerald-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg">تصدير Excel</h3>
                  <p className="text-sm text-muted-foreground">
                    ملف Excel احترافي يحتوي على 3 أوراق: نظرة عامة، بيانات تفصيلية، وتحليلات
                  </p>
                </div>
                <Button 
                  variant="outline" 
                  className="gap-2"
                  disabled={exporting === "excel" || !transactions?.length}
                  onClick={(e) => { e.stopPropagation(); exportToExcel(); }}
                >
                  {exporting === "excel" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  تصدير
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* PDF Export */}
          <Card className="card-elegant cursor-pointer hover:border-red-500/50 transition-colors"
                onClick={exportToPDF}>
            <CardContent className="py-6">
              <div className="flex items-center gap-4">
                <div className="p-4 rounded-xl bg-red-100 dark:bg-red-900/30">
                  <FileText className="w-8 h-8 text-red-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg">تصدير PDF</h3>
                  <p className="text-sm text-muted-foreground">
                    تقرير PDF مختصر في صفحة واحدة يوضح المعاملات والمصاريف والاستثناءات
                  </p>
                </div>
                <Button 
                  variant="outline" 
                  className="gap-2"
                  disabled={exporting === "pdf" || !transactions?.length}
                  onClick={(e) => { e.stopPropagation(); exportToPDF(); }}
                >
                  {exporting === "pdf" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  تصدير
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Info */}
        <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-blue-600 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-blue-800 dark:text-blue-200">ملاحظة</p>
              <p className="text-blue-700 dark:text-blue-300">
                سيتم تمييز المعاملات ذات الأثر المالي (خصومات، مصاريف، استثناءات) بلون مميز في التقارير.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
