import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { getSalesRepById } from "../db";

// Auth note: هذا المشروع أصلاً كان يعتمد على نظامي دخول منفصلين — تسجيل دخول
// المندوبين (salesRepRouter، الكوكي sales_rep_session) وهو ما تستخدمه الواجهة
// فعلياً، ومنصّة OAuth خارجية تابعة لمنصة "Manus" (sdk.ts/oauth.ts) لم تكن
// مربوطة بالواجهة أصلاً وتتطلب سيرفر OAuth خاص غير متاح خارج تلك المنصة.
// تم توحيد السياق هنا على نظام تسجيل دخول المندوبين وحده حتى يعمل الموقع
// بشكل مستقل تماماً عند الاستضافة خارج Manus. ملفات sdk.ts/oauth.ts تُركت
// كما هي دون استخدام فعلي، لتفادي أي تغيير غير ضروري.
const SALES_REP_COOKIE_NAME = "sales_rep_session";

export type ContextUser = { id: number; role: string };

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: ContextUser | null;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: ContextUser | null = null;

  try {
    const cookie = (opts.req as any).cookies?.[SALES_REP_COOKIE_NAME];
    if (cookie) {
      const session = JSON.parse(cookie);
      if (session?.id) {
        const salesRep = await getSalesRepById(session.id);
        if (salesRep && salesRep.isActive === "yes") {
          user = { id: salesRep.id, role: salesRep.role };
        }
      }
    }
  } catch (error) {
    // Authentication is optional for public procedures.
    user = null;
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}
