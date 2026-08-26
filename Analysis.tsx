import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { 
  ArrowRight, 
  Sparkles,
  Loader2,
  TrendingUp,
  Users,
  Target,
  BarChart3
} from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { Streamdown } from "streamdown";

const MONTHS_AR = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
];

export default function Analysis() {
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i);

  const { data: stats } = trpc.transactions.stats.useQuery({
    year: selectedYear,
    month: selectedMonth,
  });

  const analysisMutation = trpc.analysis.getInsights.useMutation({
    onSuccess: (data) => {
      setAnalysisResult(data);
    },
  });

  const runAnalysis = () => {
    analysisMutation.mutate({ year: selectedYear, month: selectedMonth });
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
              <h1 className="text-xl font-bold text-foreground">تحليلات AI</h1>
              <p className="text-sm text-muted-foreground">رؤى وتوصيات ذكية لأداء المعاملات</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container py-8 max-w-4xl">
        {/* Month Selection */}
        <Card className="card-elegant mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-500" />
              تحليل الأداء
            </CardTitle>
            <CardDescription>اختر الشهر للحصول على تحليل ذكي لأداء المعاملات</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4 items-end">
              <div className="space-y-2">
                <Label>الشهر</Label>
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
              </div>
              <div className="space-y-2">
                <Label>السنة</Label>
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
              </div>
              <Button 
                onClick={runAnalysis} 
                disabled={analysisMutation.isPending}
                className="gap-2"
              >
                {analysisMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    جاري التحليل...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    تحليل الأداء
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <Card className="card-elegant">
              <CardContent className="py-4 text-center">
                <BarChart3 className="w-6 h-6 mx-auto mb-2 text-blue-500" />
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs text-muted-foreground">إجمالي العمليات</p>
              </CardContent>
            </Card>
            <Card className="card-elegant">
              <CardContent className="py-4 text-center">
                <Target className="w-6 h-6 mx-auto mb-2 text-emerald-500" />
                <p className="text-2xl font-bold">{stats.delivered}</p>
                <p className="text-xs text-muted-foreground">تم التسليم</p>
              </CardContent>
            </Card>
            <Card className="card-elegant">
              <CardContent className="py-4 text-center">
                <TrendingUp className="w-6 h-6 mx-auto mb-2 text-amber-500" />
                <p className="text-2xl font-bold">{stats.withFinancialImpact}</p>
                <p className="text-xs text-muted-foreground">ذات أثر مالي</p>
              </CardContent>
            </Card>
            <Card className="card-elegant">
              <CardContent className="py-4 text-center">
                <Users className="w-6 h-6 mx-auto mb-2 text-purple-500" />
                <p className="text-2xl font-bold">{stats.inProgress + stats.approved}</p>
                <p className="text-xs text-muted-foreground">قيد المتابعة</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Analysis Result */}
        {analysisResult && (
          <div className="space-y-6 animate-fade-in">
            {/* AI Insights */}
            <Card className="card-elegant border-r-4 border-purple-500">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-purple-500" />
                  تحليل الذكاء الاصطناعي
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <Streamdown>{analysisResult.insights}</Streamdown>
                </div>
              </CardContent>
            </Card>

            {/* Campaign Stats */}
            {analysisResult.campaignStats && Object.keys(analysisResult.campaignStats).length > 0 && (
              <Card className="card-elegant">
                <CardHeader>
                  <CardTitle className="text-base">أداء الحملات</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {Object.entries(analysisResult.campaignStats).map(([campaign, count]) => (
                      <div key={campaign} className="flex items-center justify-between">
                        <span className="font-medium">{campaign}</span>
                        <div className="flex items-center gap-3">
                          <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-l from-purple-500 to-purple-400 rounded-full"
                              style={{ 
                                width: `${((count as number) / Math.max(...Object.values(analysisResult.campaignStats) as number[])) * 100}%` 
                              }}
                            />
                          </div>
                          <span className="text-sm text-muted-foreground w-12 text-left">
                            {count as number} معاملة
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Representative Stats */}
            {analysisResult.repStats && Object.keys(analysisResult.repStats).length > 0 && (
              <Card className="card-elegant">
                <CardHeader>
                  <CardTitle className="text-base">أداء المندوبين</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {Object.entries(analysisResult.repStats)
                      .sort(([,a], [,b]) => (b as number) - (a as number))
                      .slice(0, 5)
                      .map(([rep, count]) => (
                      <div key={rep} className="flex items-center justify-between">
                        <span className="font-medium">{rep}</span>
                        <div className="flex items-center gap-3">
                          <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-l from-blue-500 to-blue-400 rounded-full"
                              style={{ 
                                width: `${((count as number) / Math.max(...Object.values(analysisResult.repStats) as number[])) * 100}%` 
                              }}
                            />
                          </div>
                          <span className="text-sm text-muted-foreground w-12 text-left">
                            {count as number} معاملة
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Empty State */}
        {!analysisResult && !analysisMutation.isPending && (
          <Card className="card-elegant">
            <CardContent className="py-12 text-center">
              <Sparkles className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">ابدأ التحليل</h3>
              <p className="text-sm text-muted-foreground mb-4">
                اضغط على زر "تحليل الأداء" للحصول على رؤى وتوصيات ذكية
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
