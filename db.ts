import { eq, and, gte, lte, like, or, desc, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, transactions, InsertTransaction, Transaction, documents, InsertDocument, Document, salesReps, InsertSalesRep, SalesRep } from "../drizzle/schema";
import bcrypt from "bcryptjs";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============ Transaction Functions ============

export async function createTransaction(data: InsertTransaction): Promise<Transaction | null> {
  const db = await getDb();
  if (!db) return null;

  const result = await db.insert(transactions).values(data);
  const insertId = result[0].insertId;
  
  const created = await db.select().from(transactions).where(eq(transactions.id, insertId)).limit(1);
  return created[0] || null;
}

export async function updateTransaction(id: number, userId: number, data: Partial<InsertTransaction>): Promise<Transaction | null> {
  const db = await getDb();
  if (!db) return null;

  await db.update(transactions)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)));

  const updated = await db.select().from(transactions).where(eq(transactions.id, id)).limit(1);
  return updated[0] || null;
}

export async function deleteTransaction(id: number, userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  const result = await db.delete(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)));

  return result[0].affectedRows > 0;
}

export async function getTransactionById(id: number, userId: number): Promise<Transaction | null> {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .limit(1);

  return result[0] || null;
}

export async function getTransactionsByMonth(userId: number, year: number, month: number): Promise<Transaction[]> {
  const db = await getDb();
  if (!db) return [];

  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59);

  const result = await db.select().from(transactions)
    .where(and(
      eq(transactions.userId, userId),
      gte(transactions.transactionDate, startDate),
      lte(transactions.transactionDate, endDate)
    ))
    .orderBy(desc(transactions.transactionDate));

  return result;
}

export async function getTransactionsWithFilters(
  userId: number,
  filters: {
    year?: number;
    month?: number;
    status?: string;
    search?: string;
    salesRepId?: number;
  }
): Promise<Transaction[]> {
  const db = await getDb();
  if (!db) return [];

  const conditions = [];

  // Filter by sales rep (required for non-admin users)
  if (filters.salesRepId) {
    conditions.push(eq(transactions.salesRepId, filters.salesRepId));
  }

  if (filters.year && filters.month) {
    const startDate = new Date(filters.year, filters.month - 1, 1);
    const endDate = new Date(filters.year, filters.month, 0, 23, 59, 59);
    conditions.push(gte(transactions.transactionDate, startDate));
    conditions.push(lte(transactions.transactionDate, endDate));
  }

  if (filters.status && filters.status !== 'all') {
    conditions.push(eq(transactions.requestStatus, filters.status as any));
  }

  const result = await db.select().from(transactions)
    .where(and(...conditions))
    .orderBy(desc(transactions.transactionDate));

  // Apply search filter in memory for flexibility
  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    return result.filter(t => 
      t.customerName.toLowerCase().includes(searchLower) ||
      (t.customerId && t.customerId.toLowerCase().includes(searchLower)) ||
      (t.customerPhone && t.customerPhone.toLowerCase().includes(searchLower)) ||
      t.vehicleType.toLowerCase().includes(searchLower) ||
      (t.vehicleVIN && t.vehicleVIN.toLowerCase().includes(searchLower)) ||
      t.financingEntity.toLowerCase().includes(searchLower) ||
      (t.notes && t.notes.toLowerCase().includes(searchLower))
    );
  }

  return result;
}

export async function getMonthlyStats(userId: number, year: number, month: number) {
  const db = await getDb();
  if (!db) return null;

  const txns = await getTransactionsByMonth(userId, year, month);

  return {
    total: txns.length,
    delivered: txns.filter(t => t.requestStatus === 'delivered').length,
    inProgress: txns.filter(t => t.requestStatus === 'in_progress').length,
    approved: txns.filter(t => t.requestStatus === 'approved').length,
    rejected: txns.filter(t => t.requestStatus === 'rejected').length,
    withFinancialImpact: txns.filter(t => t.hasFinancialImpact === 'yes').length,
    totalFinancialAmount: txns
      .filter(t => t.financialAmount)
      .reduce((sum, t) => sum + parseFloat(t.financialAmount || '0'), 0),
    totalNetProfit: txns
      .filter(t => t.netProfit)
      .reduce((sum, t) => sum + parseFloat(t.netProfit || '0'), 0),
  };
}

export async function getAllTransactions(userId: number): Promise<Transaction[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(transactions)
    .where(eq(transactions.userId, userId))
    .orderBy(desc(transactions.transactionDate));
}

// ==================== Document Functions ====================

export async function createDocument(doc: InsertDocument): Promise<Document | null> {
  const db = await getDb();
  if (!db) return null;

  const result = await db.insert(documents).values(doc);
  const insertedId = Number(result[0].insertId);
  
  return await getDocumentById(insertedId);
}

export async function getDocumentById(id: number): Promise<Document | null> {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getDocumentsByTransaction(transactionId: number): Promise<Document[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(documents)
    .where(eq(documents.transactionId, transactionId))
    .orderBy(desc(documents.createdAt));
}

export async function deleteDocument(id: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  await db.delete(documents).where(eq(documents.id, id));
  return true;
}

export async function getDocumentCountByTransaction(transactionId: number): Promise<number> {
  const db = await getDb();
  if (!db) return 0;

  const result = await db.select({ count: sql<number>`count(*)` })
    .from(documents)
    .where(eq(documents.transactionId, transactionId));
  
  return result[0]?.count || 0;
}

// ==================== Sales Representatives Authentication ====================

/**
 * Create a new sales representative with hashed password
 */
export async function createSalesRep(data: {
  username: string;
  password: string;
  employeeId: string;
  fullName: string;
  role?: "admin" | "sales_rep";
}): Promise<SalesRep | null> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create sales rep: database not available");
    return null;
  }

  try {
    const passwordHash = await bcrypt.hash(data.password, 10);
    
    const result = await db.insert(salesReps).values({
      username: data.username,
      passwordHash,
      employeeId: data.employeeId,
      fullName: data.fullName,
      role: data.role || "sales_rep",
      isActive: "yes",
    });

    // Fetch the created sales rep by username
    const [salesRep] = await db
      .select()
      .from(salesReps)
      .where(eq(salesReps.username, data.username))
      .limit(1);

    return salesRep || null;
  } catch (error) {
    console.error("[Database] Failed to create sales rep:", error);
    return null;
  }
}

/**
 * Authenticate sales representative by username and password
 */
export async function authenticateSalesRep(
  username: string,
  password: string
): Promise<SalesRep | null> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot authenticate: database not available");
    return null;
  }

  try {
    const [salesRep] = await db
      .select()
      .from(salesReps)
      .where(and(
        eq(salesReps.username, username),
        eq(salesReps.isActive, "yes")
      ))
      .limit(1);

    if (!salesRep) {
      return null;
    }

    const isValid = await bcrypt.compare(password, salesRep.passwordHash);
    if (!isValid) {
      return null;
    }

    // Update last login timestamp
    await db
      .update(salesReps)
      .set({ lastLogin: new Date() })
      .where(eq(salesReps.id, salesRep.id));

    return salesRep;
  } catch (error) {
    console.error("[Database] Failed to authenticate sales rep:", error);
    return null;
  }
}

/**
 * Get sales representative by ID
 */
export async function getSalesRepById(id: number): Promise<SalesRep | null> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get sales rep: database not available");
    return null;
  }

  try {
    const [salesRep] = await db
      .select()
      .from(salesReps)
      .where(eq(salesReps.id, id))
      .limit(1);

    return salesRep || null;
  } catch (error) {
    console.error("[Database] Failed to get sales rep:", error);
    return null;
  }
}

/**
 * Get sales representative by username
 */
export async function getSalesRepByUsername(username: string): Promise<SalesRep | null> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get sales rep: database not available");
    return null;
  }

  try {
    const [salesRep] = await db
      .select()
      .from(salesReps)
      .where(eq(salesReps.username, username))
      .limit(1);

    return salesRep || null;
  } catch (error) {
    console.error("[Database] Failed to get sales rep:", error);
    return null;
  }
}

/**
 * Get all active sales representatives
 */
export async function getAllSalesReps(): Promise<SalesRep[]> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get sales reps: database not available");
    return [];
  }

  try {
    const reps = await db
      .select()
      .from(salesReps)
      .where(eq(salesReps.isActive, "yes"))
      .orderBy(desc(salesReps.createdAt));

    return reps;
  } catch (error) {
    console.error("[Database] Failed to get sales reps:", error);
    return [];
  }
}
