import { describe, expect, it, beforeAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { createSalesRep, getSalesRepByUsername, getDb } from "./db";
import { salesReps } from "../drizzle/schema";
import { eq } from "drizzle-orm";

describe("Sales Rep Authentication", () => {
  let testSalesRepId: number;

  beforeAll(async () => {
    // Delete any existing test sales rep first
    const db = await getDb();
    if (db) {
      await db.delete(salesReps).where(eq(salesReps.username, "test_rep"));
    }
    
    // Create a test sales rep
    const salesRep = await createSalesRep({
      username: "test_rep",
      password: "test123",
      employeeId: "TEST001",
      fullName: "Test Sales Rep",
      role: "sales_rep",
    });

    if (!salesRep) {
      throw new Error("Failed to create test sales rep in beforeAll");
    }
    
    testSalesRepId = salesRep.id;
    
    // Wait a bit to ensure database commit
    await new Promise(resolve => setTimeout(resolve, 100));
  });

  it("should create a sales rep with hashed password", async () => {
    const salesRep = await getSalesRepByUsername("test_rep");
    
    expect(salesRep).toBeDefined();
    expect(salesRep?.username).toBe("test_rep");
    expect(salesRep?.employeeId).toBe("TEST001");
    expect(salesRep?.fullName).toBe("Test Sales Rep");
    expect(salesRep?.role).toBe("sales_rep");
    // Password should be hashed, not plain text
    expect(salesRep?.passwordHash).not.toBe("test123");
    expect(salesRep?.passwordHash).toMatch(/^\$2[aby]\$/); // bcrypt hash format
  });

  it("should login with correct credentials", async () => {
    const mockContext: TrpcContext = {
      user: null,
      req: {
        protocol: "https",
        headers: {},
        cookies: {},
      } as TrpcContext["req"],
      res: {
        cookie: () => {},
        clearCookie: () => {},
      } as TrpcContext["res"],
    };

    const caller = appRouter.createCaller(mockContext);
    
    const result = await caller.salesRep.login({
      username: "test_rep",
      password: "test123",
    });

    expect(result).toBeDefined();
    expect(result.username).toBe("test_rep");
    expect(result.employeeId).toBe("TEST001");
    expect(result.fullName).toBe("Test Sales Rep");
    // Should not return password hash
    expect((result as any).passwordHash).toBeUndefined();
  });

  it("should reject login with incorrect password", async () => {
    const mockContext: TrpcContext = {
      user: null,
      req: {
        protocol: "https",
        headers: {},
        cookies: {},
      } as TrpcContext["req"],
      res: {
        cookie: () => {},
        clearCookie: () => {},
      } as TrpcContext["res"],
    };

    const caller = appRouter.createCaller(mockContext);
    
    await expect(
      caller.salesRep.login({
        username: "test_rep",
        password: "wrong_password",
      })
    ).rejects.toThrow();
  });

  it("should reject login with non-existent username", async () => {
    const mockContext: TrpcContext = {
      user: null,
      req: {
        protocol: "https",
        headers: {},
        cookies: {},
      } as TrpcContext["req"],
      res: {
        cookie: () => {},
        clearCookie: () => {},
      } as TrpcContext["res"],
    };

    const caller = appRouter.createCaller(mockContext);
    
    await expect(
      caller.salesRep.login({
        username: "non_existent",
        password: "test123",
      })
    ).rejects.toThrow();
  });
});
