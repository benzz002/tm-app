import { router, publicProcedure } from "./_core/trpc";
import { z } from "zod";
import { 
  authenticateSalesRep,
  getSalesRepById,
  createSalesRep,
  getAllSalesReps
} from "./db";
import { TRPCError } from "@trpc/server";

const SALES_REP_COOKIE_NAME = "sales_rep_session";

export const salesRepRouter = router({
  /**
   * Login endpoint for sales representatives
   */
  login: publicProcedure
    .input(
      z.object({
        username: z.string().min(1, "اسم المستخدم مطلوب"),
        password: z.string().min(1, "كلمة السر مطلوبة"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const salesRep = await authenticateSalesRep(input.username, input.password);

      if (!salesRep) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "اسم المستخدم أو كلمة السر غير صحيحة",
        });
      }

      // Set session cookie
      const cookieOptions = {
        httpOnly: true,
        secure: ctx.req.protocol === "https",
        sameSite: "lax" as const,
        path: "/",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      };

      ctx.res.cookie(
        SALES_REP_COOKIE_NAME,
        JSON.stringify({ id: salesRep.id }),
        cookieOptions
      );

      // Return sales rep data without password hash
      return {
        id: salesRep.id,
        username: salesRep.username,
        employeeId: salesRep.employeeId,
        fullName: salesRep.fullName,
        role: salesRep.role,
      };
    }),

  /**
   * Logout endpoint
   */
  logout: publicProcedure.mutation(({ ctx }) => {
    ctx.res.clearCookie(SALES_REP_COOKIE_NAME, { path: "/" });
    return { success: true };
  }),

  /**
   * Get current logged-in sales rep
   */
  me: publicProcedure.query(async ({ ctx }) => {
    try {
      const cookie = ctx.req.cookies?.[SALES_REP_COOKIE_NAME];
      if (!cookie) {
        return null;
      }

      const session = JSON.parse(cookie);
      if (!session?.id) {
        return null;
      }

      const salesRep = await getSalesRepById(session.id);
      if (!salesRep || salesRep.isActive !== "yes") {
        return null;
      }

      // Return sales rep data without password hash
      return {
        id: salesRep.id,
        username: salesRep.username,
        employeeId: salesRep.employeeId,
        fullName: salesRep.fullName,
        role: salesRep.role,
      };
    } catch (error) {
      console.error("[SalesRep] Failed to get current user:", error);
      return null;
    }
  }),

  /**
   * Create a new sales representative (admin only)
   */
  create: publicProcedure
    .input(
      z.object({
        username: z.string().min(3, "اسم المستخدم يجب أن يكون 3 أحرف على الأقل"),
        password: z.string().min(6, "كلمة السر يجب أن تكون 6 أحرف على الأقل"),
        employeeId: z.string().min(1, "الرقم التعريفي مطلوب"),
        fullName: z.string().min(1, "الاسم الكامل مطلوب"),
        role: z.enum(["admin", "sales_rep"]).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const salesRep = await createSalesRep(input);

      if (!salesRep) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "فشل إنشاء المندوب",
        });
      }

      return {
        id: salesRep.id,
        username: salesRep.username,
        employeeId: salesRep.employeeId,
        fullName: salesRep.fullName,
        role: salesRep.role,
      };
    }),

  /**
   * Get all sales representatives
   */
  list: publicProcedure.query(async () => {
    const reps = await getAllSalesReps();
    
    // Return without password hashes
    return reps.map(rep => ({
      id: rep.id,
      username: rep.username,
      employeeId: rep.employeeId,
      fullName: rep.fullName,
      role: rep.role,
      isActive: rep.isActive,
      createdAt: rep.createdAt,
      lastLogin: rep.lastLogin,
    }));
  }),

  /**
   * Get all sales representatives (alias for analytics)
   */
  listAll: publicProcedure.query(async () => {
    const reps = await getAllSalesReps();
    
    // Return without password hashes
    return reps.map(rep => ({
      id: rep.id,
      username: rep.username,
      employeeId: rep.employeeId,
      fullName: rep.fullName,
      role: rep.role,
      isActive: rep.isActive,
      createdAt: rep.createdAt,
      lastLogin: rep.lastLogin,
    }));
  }),
});
