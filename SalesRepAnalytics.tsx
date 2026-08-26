import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Car, 
  CheckCircle2, 
  Clock, 
  TrendingUp,
  Users,
  ArrowLeft,
  Crown,
  Trophy,
  Target,
  DollarSign,
  Moon,
  Sun
} from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { useSalesRep } from "@/contexts/SalesRepContext";
import { useTheme } from "@/contexts/ThemeContext";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";

const MONTHS_AR = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
];

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4'];

export default function SalesRepAnalytics() {
  const { salesRep } = useSalesRep();
  const { theme, toggleTheme } = useTheme();
  const now = new Date();
  const [selectedYear] = useState(now.getFullYear());
  const [selectedMonth] = useState(now.getMonth() + 1);

  // Redirect if not admin
  if (salesRep?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>غير مصرح</CardTitle>
            <CardDescription>هذه الصفحة متاحة للمديرين فقط</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/">
              <Button className="w-full">العودة للرئيسية</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Fetch all transactions for analytics
  const { data: allTransactions, isLoading: txLoading } = trpc.transactions.list.useQuery({
    year: selectedYear,
    month: selectedMonth,
  });

  // Fetch all sales reps
  const { data: salesReps, isLoading: repsLoading } = trpc.salesRep.listAll.useQuery();

  // Calculate analytics
  const analytics = salesReps?.map(rep => {
    const repTransactions = allTransactions?.filter(tx => tx.salesRepId === rep.id) || [];
    const delivered = repTransactions.filter(tx => tx.requestStatus === 'delivered').length;
    const inProgress = repTransactions.filter(tx => tx.requestStatus === 'in_progress').length;
    const approved = repTransactions.filter(tx => tx.requestStatus === 'approved').length;
    const rejected = repTransactions.filter(tx => tx.requestStatus === 'rejected').length;
    
    const totalFinanced = repTransactions.reduce((sum, tx) => 
      sum + (parseFloat(tx.financedAmount || '0')), 0
    );

    return {
      id: rep.id,
      name: rep.fullName,
      employeeId: rep.employeeId,
      total: repTransactions.length,
      delivered,
      inProgress,
      approved,
      rejected,
      totalFinanced,
      successRate: repTransactions.length > 0 
        ? ((delivered + approved) / repTransactions.length * 100).toFixed(1)
        : 0
    };
  }).sort((a, b) => b.total - a.total) || [];

  const totalTransactions = analytics.reduce((sum, rep) => sum + rep.total, 0);
  const totalFinanced = analytics.reduce((sum, rep) => sum + rep.totalFinanced, 0);
  const avgPerRep = analytics.length > 0 ? (totalTransactions / analytics.length).toFixed(1) : 0;

  // Data for charts
  const barChartData = analytics.map(rep => ({
    name: rep.name.split(' ')[0], // First name only for chart
    'تم التسليم': rep.delivered,
    'قيد التنفيذ': rep.inProgress,
    'موافق': rep.approved,
    'مرفوض': rep.rejected,
  }));

  const pieChartData = analytics.map(rep => ({
    name: rep.name.split(' ')[0],
    value: rep.total
  }));

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-50">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/">
                <Button variant="outline" size="icon">
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </Link>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
                <Users className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">تحليلات أداء المناديب</h1>
                <p className="text-sm text-muted-foreground">نظرة شاملة على أداء فريق المبيعات</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {salesRep && (
                <div className="text-right">
                  <p className="text-sm font-medium text-foreground flex items-center gap-1 justify-end">
                    <Crown className="w-4 h-4 text-amber-500" />
                    {salesRep.fullName}
                  </p>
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
            </div>
          </div>
        </div>
      </header>

      <main className="container py-8">
        {/* Period Title */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground">
            تحليلات شهر {MONTHS_AR[selectedMonth - 1]} {selectedYear}
          </h2>
          <p className="text-muted-foreground mt-1">مقارنة شاملة لأداء جميع المناديب</p>
        </div>

        {/* Overall Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-blue-100 flex items-center gap-2">
                <Car className="w-4 h-4" />
                إجمالي المعاملات
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{totalTransactions}</div>
              <p className="text-xs text-blue-100 mt-1">في هذا الشهر</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-emerald-100 flex items-center gap-2">
                <Users className="w-4 h-4" />
                عدد المناديب
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{analytics.length}</div>
              <p className="text-xs text-emerald-100 mt-1">نشطين حالياً</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-amber-500 to-amber-600 text-white border-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-amber-100 flex items-center gap-2">
                <Target className="w-4 h-4" />
                المتوسط لكل مندوب
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{avgPerRep}</div>
              <p className="text-xs text-amber-100 mt-1">معاملة / مندوب</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-purple-100 flex items-center gap-2">
                <DollarSign className="w-4 h-4" />
                إجمالي التمويل
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{(totalFinanced / 1000).toFixed(0)}K</div>
              <p className="text-xs text-purple-100 mt-1">ريال سعودي</p>
            </CardContent>
          </Card>
        </div>

        {/* Top Performers */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              أفضل 3 مناديب
            </CardTitle>
            <CardDescription>الأعلى أداءً في هذا الشهر</CardDescription>
          </CardHeader>
          <CardContent>
            {txLoading || repsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {analytics.slice(0, 3).map((rep, index) => (
                  <div 
                    key={rep.id}
                    className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg
                        ${index === 0 ? 'bg-gradient-to-br from-amber-400 to-amber-500 text-white' : ''}
                        ${index === 1 ? 'bg-gradient-to-br from-gray-300 to-gray-400 text-gray-700' : ''}
                        ${index === 2 ? 'bg-gradient-to-br from-orange-400 to-orange-500 text-white' : ''}
                      `}>
                        #{index + 1}
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{rep.name}</p>
                        <p className="text-sm text-muted-foreground">{rep.employeeId}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-foreground">{rep.total}</p>
                      <p className="text-xs text-muted-foreground">معاملة</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>توزيع المعاملات حسب الحالة</CardTitle>
              <CardDescription>مقارنة حالات المعاملات لكل مندوب</CardDescription>
            </CardHeader>
            <CardContent>
              {txLoading || repsLoading ? (
                <Skeleton className="h-80 w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={barChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="تم التسليم" fill="#10b981" />
                    <Bar dataKey="قيد التنفيذ" fill="#f59e0b" />
                    <Bar dataKey="موافق" fill="#8b5cf6" />
                    <Bar dataKey="مرفوض" fill="#ef4444" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>نسبة المساهمة</CardTitle>
              <CardDescription>نسبة مساهمة كل مندوب من إجمالي المعاملات</CardDescription>
            </CardHeader>
            <CardContent>
              {txLoading || repsLoading ? (
                <Skeleton className="h-80 w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={pieChartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {pieChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Detailed Table */}
        <Card>
          <CardHeader>
            <CardTitle>تفاصيل الأداء</CardTitle>
            <CardDescription>جدول شامل لأداء جميع المناديب</CardDescription>
          </CardHeader>
          <CardContent>
            {txLoading || repsLoading ? (
              <Skeleton className="h-96 w-full" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-right p-3 font-semibold text-sm">#</th>
                      <th className="text-right p-3 font-semibold text-sm">المندوب</th>
                      <th className="text-right p-3 font-semibold text-sm">الرقم الوظيفي</th>
                      <th className="text-center p-3 font-semibold text-sm">الإجمالي</th>
                      <th className="text-center p-3 font-semibold text-sm">تم التسليم</th>
                      <th className="text-center p-3 font-semibold text-sm">قيد التنفيذ</th>
                      <th className="text-center p-3 font-semibold text-sm">موافق</th>
                      <th className="text-center p-3 font-semibold text-sm">مرفوض</th>
                      <th className="text-center p-3 font-semibold text-sm">معدل النجاح</th>
                      <th className="text-right p-3 font-semibold text-sm">إجمالي التمويل</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.map((rep, index) => (
                      <tr key={rep.id} className="border-b hover:bg-muted/50 transition-colors">
                        <td className="p-3 text-sm text-muted-foreground">{index + 1}</td>
                        <td className="p-3 text-sm font-medium">{rep.name}</td>
                        <td className="p-3 text-sm text-muted-foreground">{rep.employeeId}</td>
                        <td className="p-3 text-center">
                          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 font-semibold text-sm">
                            {rep.total}
                          </span>
                        </td>
                        <td className="p-3 text-center text-sm">{rep.delivered}</td>
                        <td className="p-3 text-center text-sm">{rep.inProgress}</td>
                        <td className="p-3 text-center text-sm">{rep.approved}</td>
                        <td className="p-3 text-center text-sm">{rep.rejected}</td>
                        <td className="p-3 text-center">
                          <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium
                            ${parseFloat(rep.successRate as string) >= 75 ? 'bg-emerald-100 dark:bg-emerald-900 text-emerald-600 dark:text-emerald-300' : ''}
                            ${parseFloat(rep.successRate as string) >= 50 && parseFloat(rep.successRate as string) < 75 ? 'bg-amber-100 dark:bg-amber-900 text-amber-600 dark:text-amber-300' : ''}
                            ${parseFloat(rep.successRate as string) < 50 ? 'bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-300' : ''}
                          `}>
                            {rep.successRate}%
                          </span>
                        </td>
                        <td className="p-3 text-sm font-medium text-right">
                          {rep.totalFinanced.toLocaleString('ar-SA')} ر.س
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
