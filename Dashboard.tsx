import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Car, 
  CheckCircle2, 
  Clock, 
  FileCheck, 
  TrendingUp,
  Plus,
  FileSpreadsheet,
  Sparkles,
  LogOut,
  Moon,
  Sun,
  PiggyBank
} from "lucide-react";
import { useState, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { useSalesRep } from "@/contexts/SalesRepContext";
import { useTheme } from "@/contexts/ThemeContext";
import { toast } from "sonner";

const MONTHS_AR = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
];

export default function Dashboard() {
  const [, navigate] = useLocation();
  const { salesRep, isAdmin } = useSalesRep();
  const { theme, toggleTheme } = useTheme();
  const now = new Date();
  const [selectedYear] = useState(now.getFullYear());
  const [selectedMonth] = useState(now.getMonth() + 1);

  const logoutMutation = trpc.salesRep.logout.useMutation({
    onSuccess: () => {
      toast.success("تم تسجيل الخروج بنجاح");
      navigate("/login");
    },
  });

  const { data: stats, isLoading: statsLoading } = trpc.transactions.stats.useQuery({
    year: selectedYear,
    month: selectedMonth,
  });

  const { data: recentTransactions, isLoading: txLoading } = trpc.transactions.list.useQuery({
    year: selectedYear,
    month: selectedMonth,
  });

  const statCards = useMemo(() => [
    {
      title: "إجمالي العمليات",
      value: stats?.total || 0,
      icon: Car,
      gradient: "from-blue-500 to-blue-600",
      textColor: "text-white",
    },
    {
      title: "تم التسليم",
      value: stats?.delivered || 0,
      icon: CheckCircle2,
      gradient: "from-emerald-500 to-emerald-600",
      textColor: "text-white",
    },
    {
      title: "قيد التنفيذ",
      value: stats?.inProgress || 0,
      icon: Clock,
      gradient: "from-amber-500 to-amber-600",
      textColor: "text-white",
    },
    {
      title: "بانتظار التسليم",
      value: stats?.approved || 0,
      icon: FileCheck,
      gradient: "from-purple-500 to-purple-600",
      textColor: "text-white",
    },
  ], [stats]);

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; class: string }> = {
      delivered: { label: "تم التسليم", class: "status-delivered" },
      in_progress: { label: "قيد التنفيذ", class: "status-in-progress" },
      approved: { label: "موافق", class: "status-approved" },
      rejected: { label: "مرفوض", class: "status-rejected" },
    };
    const s = statusMap[status] || { label: status, class: "bg-gray-100" };
    return <span className={`px-3 py-1 rounded-full text-xs font-medium ${s.class}`}>{s.label}</span>;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-50">
        <div className="container py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                <Car className="w-5 h-5 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-xl font-bold text-foreground">نظام إدارة معاملات تمويل السيارات</h1>
                <p className="text-sm text-muted-foreground">تتبع وإدارة معاملات التمويل</p>
              </div>
              <div className="sm:hidden">
                <h1 className="text-lg font-bold text-foreground">نظام إدارة التمويل</h1>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              {salesRep && (
                <div className="text-right hidden md:block">
                  <p className="text-sm font-medium text-foreground">{salesRep.fullName}</p>
                  <p className="text-xs text-muted-foreground">{salesRep.employeeId}</p>
                </div>
              )}
              <Button 
                variant="outline" 
                size="icon"
                onClick={toggleTheme}
                title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </Button>
              <Link href="/transactions/new">
                <Button className="gap-2">
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">معاملة جديدة</span>
                  <span className="sm:hidden">جديد</span>
                </Button>
              </Link>
              <Button 
                variant="outline" 
                size="icon"
                onClick={() => logoutMutation.mutate()}
                disabled={logoutMutation.isPending}
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container py-8">
        {/* Month Title */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground">
            ملخص شهر {MONTHS_AR[selectedMonth - 1]} {selectedYear}
          </h2>
          <p className="text-muted-foreground mt-1">نظرة عامة على أداء المعاملات والعمليات</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statsLoading ? (
            Array(4).fill(0).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))
          ) : (
            statCards.map((card, index) => (
              <div
                key={index}
                className={`stat-card bg-gradient-to-br ${card.gradient} animate-fade-in`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className={`text-sm ${card.textColor} opacity-90`}>{card.title}</p>
                    <p className={`text-4xl font-bold ${card.textColor} mt-2`}>{card.value}</p>
                  </div>
                  <div className={`p-3 rounded-xl bg-white/20`}>
                    <card.icon className={`w-6 h-6 ${card.textColor}`} />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Financial Summary */}
        {stats && stats.withFinancialImpact > 0 && (
          <Card className="card-elegant mb-8 border-r-4 border-amber-500">
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                    <TrendingUp className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="font-medium">معاملات ذات أثر مالي</p>
                    <p className="text-sm text-muted-foreground">
                      {stats.withFinancialImpact} معاملة بإجمالي {stats.totalFinancialAmount.toLocaleString()} ريال
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Net Profit Summary — admin only, بيانات هامش ربح حساسة */}
        {isAdmin && stats && typeof stats.totalNetProfit === "number" && stats.totalNetProfit !== 0 && (
          <Card className={`card-elegant mb-8 border-r-4 ${stats.totalNetProfit >= 0 ? "border-emerald-500" : "border-destructive"}`}>
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${stats.totalNetProfit >= 0 ? "bg-emerald-100 dark:bg-emerald-900/30" : "bg-destructive/10"}`}>
                    <PiggyBank className={`w-5 h-5 ${stats.totalNetProfit >= 0 ? "text-emerald-600" : "text-destructive"}`} />
                  </div>
                  <div>
                    <p className="font-medium">صافي الربح هذا الشهر</p>
                    <p className="text-sm text-muted-foreground">مجموع صافي ربح كل المعاملات المُسعَّرة هذا الشهر</p>
                  </div>
                </div>
                <p className={`text-2xl font-bold ${stats.totalNetProfit >= 0 ? "text-emerald-600" : "text-destructive"}`}>
                  {stats.totalNetProfit.toLocaleString()} ريال
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Quick Actions */}
        <div className="mb-4">
          <h2 className="text-xl font-semibold text-foreground mb-4">الإجراءات السريعة</h2>
        </div>
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${salesRep?.role === 'admin' ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4 mb-8`}>
          <Link href="/transactions">
            <Card className="card-elegant cursor-pointer hover:border-primary/50 transition-colors">
              <CardContent className="py-6 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-blue-100 dark:bg-blue-900/30">
                  <Car className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="font-semibold">عرض المعاملات</p>
                  <p className="text-sm text-muted-foreground">استعراض وإدارة جميع المعاملات</p>
                </div>
              </CardContent>
            </Card>
          </Link>
          
          <Link href="/export">
            <Card className="card-elegant cursor-pointer hover:border-primary/50 transition-colors">
              <CardContent className="py-6 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-900/30">
                  <FileSpreadsheet className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <p className="font-semibold">تصدير التقارير</p>
                  <p className="text-sm text-muted-foreground">Excel أو PDF احترافي</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/analysis">
            <Card className="card-elegant cursor-pointer hover:border-primary/50 transition-colors">
              <CardContent className="py-6 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-purple-100 dark:bg-purple-900/30">
                  <Sparkles className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <p className="font-semibold">تحليلات AI</p>
                  <p className="text-sm text-muted-foreground">رؤى وتوصيات ذكية</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          {salesRep?.role === 'admin' && (
            <Link href="/analytics">
              <Card className="card-elegant cursor-pointer hover:border-primary/50 transition-colors">
                <CardContent className="py-6 flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-amber-100 dark:bg-amber-900/30">
                    <TrendingUp className="w-6 h-6 text-amber-600" />
                  </div>
                  <div>
                    <p className="font-semibold">تحليلات المناديب</p>
                    <p className="text-sm text-muted-foreground">مقارنة أداء الفريق</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="mb-4">
          <h2 className="text-xl font-semibold text-foreground">أحدث المعاملات</h2>
        </div>
        <Card className="card-elegant">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg sr-only">أحدث المعاملات</CardTitle>
            <Link href="/transactions">
              <Button variant="ghost" size="sm">عرض الكل</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {txLoading ? (
              <div className="space-y-3">
                {Array(5).fill(0).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : recentTransactions && recentTransactions.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="table-elegant">
                  <thead>
                    <tr>
                      <th>التاريخ</th>
                      <th>العميل</th>
                      <th>السيارة</th>
                      <th>الحالة</th>
                      <th>الملاحظات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentTransactions.slice(0, 5).map((tx) => (
                      <tr 
                        key={tx.id} 
                        className={tx.hasFinancialImpact === "yes" ? "financial-highlight" : ""}
                      >
                        <td className="text-sm">
                          {new Date(tx.transactionDate).toLocaleDateString("ar-SA")}
                        </td>
                        <td className="font-medium">{tx.customerName}</td>
                        <td className="text-muted-foreground">{tx.vehicleType}</td>
                        <td>{getStatusBadge(tx.requestStatus)}</td>
                        <td className="text-sm text-muted-foreground max-w-[200px] truncate">
                          {tx.notes || "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12">
                <Car className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">لا توجد معاملات في هذا الشهر</p>
                <Link href="/transactions/new">
                  <Button className="mt-4" variant="outline">
                    <Plus className="w-4 h-4 ml-2" />
                    إضافة معاملة جديدة
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
