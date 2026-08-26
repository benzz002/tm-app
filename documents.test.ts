import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return { ctx };
}

describe("documents API", () => {
  it("should have upload endpoint defined", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    expect(caller.documents.upload).toBeDefined();
  });

  it("should have list endpoint defined", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    expect(caller.documents.list).toBeDefined();
  });

  it("should have delete endpoint defined", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    expect(caller.documents.delete).toBeDefined();
  });

  it("should have count endpoint defined", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    expect(caller.documents.count).toBeDefined();
  });

  it("should return empty list for non-existent transaction", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    const documents = await caller.documents.list({ transactionId: 99999 });
    expect(documents).toEqual([]);
  });

  it("should return zero count for non-existent transaction", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    const count = await caller.documents.count({ transactionId: 99999 });
    expect(count).toBe(0);
  });
});

describe("transactions API with new fields", () => {
  it("should accept showroom and pricing fields", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    const transaction = await caller.transactions.create({
      transactionDate: new Date(),
      customerName: "أحمد محمد",
      vehicleType: "تويوتا كامري 2024",
      showroomName: "معرض عبدالسلام",
      showroomLocation: "القادسية، الرياض",
      priceBeforeTax: "80000",
      taxRate: "15.00",
      taxAmount: "12000",
      finalPrice: "92000",
      financedAmount: "90000",
      downPayment: "2000",
      financingEntity: "الراجحي",
      financingRepresentative: "خالد أحمد",
      requestStatus: "in_progress",
      campaign: "سنابل",
      notes: "معاملة عادية",
      hasFinancialImpact: "no",
    });
    
    expect(transaction).toBeDefined();
    expect(transaction?.showroomName).toBe("معرض عبدالسلام");
    expect(transaction?.priceBeforeTax).toBe("80000.00");
  });
});
