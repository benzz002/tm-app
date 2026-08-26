import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { 
  Car, 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  ArrowRight,
  Filter,
  AlertTriangle
} from "lucide-react";
import { useState, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { useSalesRep } from "@/contexts/SalesRepContext";

const MONTHS_AR = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
];

const STATUS_OPTIONS = [
  { value: "all", label: "جميع الحالات" },
  { value: "delivered", label: "تم التسليم" },
  { value: "in_progress", label: "قيد التنفيذ" },
  { value: "approved", label: "موافق" },
  { value: "rejected", label: "مرفوض" },
];

export default function Transactions() {
  const [, navigate] = useLocation();
  const { isAdmin } = useSalesRep();
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [transactionToDelete, setTransactionToDelete] = useState<number | null>(null);

  const utils = trpc.useUtils();

  const { data: transactions, isLoading } = trpc.transactions.list.useQuery({
    year: selectedYear,
    month: selectedMonth,
    status: selectedStatus,
    search: searchQuery,
  });

  const deleteMutation = trpc.transactions.delete.useMutation({
    onSuccess: () => {
      toast.success("تم حذف المعاملة بنجاح");
      utils.transactions.list.invalidate();
      utils.transactions.stats.invalidate();
      setDeleteDialogOpen(false);
      setTransactionToDelete(null);
    },
    onError: () => {
      toast.error("حدث خطأ أثناء حذف المعاملة");
    },
  });

  const handleDelete = (id: number) => {
    setTransactionToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (transactionToDelete) {
      deleteMutation.mutate({ id: transactionToDelete });
    }
  };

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

  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, i) => currentYear - i);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-50">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/">
                <Button variant="ghost" size="icon">
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-xl font-bold text-foreground">سجل المعاملات</h1>
                <p className="text-sm text-muted-foreground">إدارة وعرض جميع المعاملات</p>
              </div>
            </div>
            <Link href="/transactions/new">
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                معاملة جديدة
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="container py-8">
        {/* Filters */}
        <Card className="card-elegant mb-6">
          <CardContent className="py-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">تصفية:</span>
              </div>
              
              <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
                <SelectTrigger className="w-[140px]">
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

              <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
                <SelectTrigger className="w-[100px]">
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

              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-[150px]">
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

              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="بحث بالاسم، رقم الهوية، الجوال، أو السيارة..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pr-10"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Transactions Table */}
        <Card className="card-elegant">
          <CardHeader>
            <CardTitle className="text-lg flex items-center justify-between">
              <span>المعاملات ({transactions?.length || 0})</span>
              <span className="text-sm font-normal text-muted-foreground">
                {MONTHS_AR[selectedMonth - 1]} {selectedYear}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {Array(5).fill(0).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : transactions && transactions.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="table-elegant">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>التاريخ</th>
                      <th>العميل</th>
                      <th>السيارة</th>
                      <th>جهة التمويل</th>
                      <th>المندوب</th>
                      <th>الحملة</th>
                      <th>الحالة</th>
                      <th>الملاحظات</th>
                      {isAdmin && <th>الصافي</th>}
                      <th>إجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx, index) => (
                      <tr 
                        key={tx.id} 
                        className={`animate-fade-in ${tx.hasFinancialImpact === "yes" ? "financial-highlight" : ""}`}
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <td className="text-muted-foreground">{index + 1}</td>
                        <td className="text-sm whitespace-nowrap">
                          {new Date(tx.transactionDate).toLocaleDateString("ar-SA")}
                        </td>
                        <td className="font-medium">
                          <Link href={`/transactions/${tx.id}`} className="text-primary hover:underline cursor-pointer">
                            {tx.customerName}
                          </Link>
                        </td>
                        <td>{tx.vehicleType}</td>
                        <td className="text-sm">{tx.financingEntity}</td>
                        <td className="text-sm text-muted-foreground">{tx.financingRepresentative || "-"}</td>
                        <td className="text-sm">{tx.campaign || "-"}</td>
                        <td>{getStatusBadge(tx.requestStatus)}</td>
                        <td className="text-sm max-w-[200px]">
                          <div className="flex items-center gap-1">
                            {tx.hasFinancialImpact === "yes" && (
                              <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                            )}
                            <span className="truncate">{tx.notes || "-"}</span>
                          </div>
                        </td>
                        {isAdmin && (
                          <td className="text-sm font-medium">
                            {tx.netProfit ? (
                              <span className={parseFloat(tx.netProfit) >= 0 ? "text-emerald-600" : "text-destructive"}>
                                {parseFloat(tx.netProfit).toLocaleString("ar-SA")}
                              </span>
                            ) : (
                              "-"
                            )}
                          </td>
                        )}
                        <td>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => navigate(`/transactions/edit/${tx.id}`)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => handleDelete(tx.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12">
                <Car className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">لا توجد معاملات مطابقة للبحث</p>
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

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تأكيد الحذف</DialogTitle>
            <DialogDescription>
              هل أنت متأكد من حذف هذه المعاملة؟ لا يمكن التراجع عن هذا الإجراء.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              إلغاء
            </Button>
            <Button 
              variant="destructive" 
              onClick={confirmDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "جاري الحذف..." : "حذف"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
