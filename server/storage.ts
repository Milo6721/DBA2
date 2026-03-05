// Database storage implementation using PostgreSQL
import { users, transactions, stores, investments, transferVerificationCodes, type User, type InsertUser, type Transaction, type InsertTransaction, type Store, type InsertStore, type Investment, type InsertInvestment, type TransferVerificationCode, type InsertTransferVerificationCode } from "@shared/schema";
import { db } from "./db";
import { eq, desc, isNull, sql, and, lt } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserBalance(id: string, balance: number): Promise<User | undefined>;
  updateUserMgsUsername(id: string, mgsUsername: string | null): Promise<User | undefined>;
  updateUserSettings(id: string, settings: { twoFactorEnabled?: boolean; twoFactorSecret?: string | null; twoFactorType?: string; notificationsEnabled?: boolean }): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  getAllUsers(): Promise<User[]>;

  // Transactions
  getTransactions(userId: string): Promise<Transaction[]>;
  getRecentTransactions(userId: string, limit?: number): Promise<Transaction[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;

  // Stores
  getAvailableStores(): Promise<Store[]>;
  getOwnedStores(userId: string): Promise<Store[]>;
  getAllStores(): Promise<Store[]>;
  getStore(id: string): Promise<Store | undefined>;
  createStore(store: InsertStore): Promise<Store>;
  updateStoreOwner(storeId: string, ownerId: string): Promise<Store | undefined>;
  updateStore(storeId: string, data: Partial<InsertStore>): Promise<Store | undefined>;
  deleteStore(storeId: string): Promise<boolean>;
  blockStore(storeId: string, isBlocked: boolean, blockReason?: string): Promise<Store | undefined>;

  // Investments
  getInvestments(userId: string): Promise<Investment[]>;
  getAllActiveInvestments(): Promise<Investment[]>;
  createInvestment(investment: InsertInvestment): Promise<Investment>;
  updateInvestmentStatus(id: string, status: string): Promise<Investment | undefined>;

  // Transfer Verification Codes
  createTransferVerificationCode(code: InsertTransferVerificationCode): Promise<TransferVerificationCode>;
  getTransferVerificationCode(userId: string, code: string): Promise<TransferVerificationCode | undefined>;
  markTransferVerificationCodeUsed(id: string): Promise<void>;
  cleanupExpiredCodes(): Promise<void>;

  // User phone number
  updateUserPhoneNumber(id: string, phoneNumber: string | null): Promise<User | undefined>;

  // Init
  initializeData(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(sql`LOWER(${users.username}) = LOWER(${username})`);
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        ...insertUser,
        isAdmin: false,
        balance: 100, // Starting balance
      })
      .returning();
    return user;
  }

  async updateUserBalance(id: string, balance: number): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ balance })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async updateUserMgsUsername(id: string, mgsUsername: string | null): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ mgsUsername })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id));
    return true;
  }

  async updateUserSettings(id: string, settings: { twoFactorEnabled?: boolean; twoFactorSecret?: string | null; twoFactorType?: string; notificationsEnabled?: boolean }): Promise<User | undefined> {
    const updateData: any = {};
    if (settings.twoFactorEnabled !== undefined) updateData.twoFactorEnabled = settings.twoFactorEnabled;
    if (settings.twoFactorSecret !== undefined) updateData.twoFactorSecret = settings.twoFactorSecret;
    if (settings.twoFactorType !== undefined) updateData.twoFactorType = settings.twoFactorType;
    if (settings.notificationsEnabled !== undefined) updateData.notificationsEnabled = settings.notificationsEnabled;

    const [user] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async updateLastStorePayoutDate(id: string, date: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ lastStorePayoutDate: date })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users);
  }

  // Transactions
  async getTransactions(userId: string): Promise<Transaction[]> {
    return db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.createdAt));
  }

  async getRecentTransactions(userId: string, limit: number = 5): Promise<Transaction[]> {
    return db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.createdAt))
      .limit(limit);
  }

  async createTransaction(insertTransaction: InsertTransaction): Promise<Transaction> {
    const [transaction] = await db
      .insert(transactions)
      .values(insertTransaction)
      .returning();
    return transaction;
  }

  // Stores
  async getAvailableStores(): Promise<Store[]> {
    return db.select().from(stores).where(isNull(stores.ownerId));
  }

  async getOwnedStores(userId: string): Promise<Store[]> {
    return db.select().from(stores).where(eq(stores.ownerId, userId));
  }

  async getAllStores(): Promise<Store[]> {
    return db.select().from(stores);
  }

  async getStore(id: string): Promise<Store | undefined> {
    const [store] = await db.select().from(stores).where(eq(stores.id, id));
    return store || undefined;
  }

  async createStore(insertStore: InsertStore): Promise<Store> {
    const [store] = await db
      .insert(stores)
      .values(insertStore)
      .returning();
    return store;
  }

  async updateStoreOwner(storeId: string, ownerId: string): Promise<Store | undefined> {
    const [store] = await db
      .update(stores)
      .set({ ownerId })
      .where(eq(stores.id, storeId))
      .returning();
    return store || undefined;
  }

  async updateStore(storeId: string, data: Partial<InsertStore>): Promise<Store | undefined> {
    const [store] = await db
      .update(stores)
      .set(data)
      .where(eq(stores.id, storeId))
      .returning();
    return store || undefined;
  }

  async deleteStore(storeId: string): Promise<boolean> {
    await db.delete(stores).where(eq(stores.id, storeId));
    return true;
  }

  async blockStore(storeId: string, isBlocked: boolean, blockReason?: string): Promise<Store | undefined> {
    const [store] = await db
      .update(stores)
      .set({ isBlocked, blockReason: blockReason || null })
      .where(eq(stores.id, storeId))
      .returning();
    return store || undefined;
  }

  // Investments
  async getInvestments(userId: string): Promise<Investment[]> {
    return db
      .select()
      .from(investments)
      .where(eq(investments.userId, userId))
      .orderBy(desc(investments.createdAt));
  }

  async createInvestment(insertInvestment: InsertInvestment): Promise<Investment> {
    const [investment] = await db
      .insert(investments)
      .values(insertInvestment)
      .returning();
    return investment;
  }

  async updateInvestmentStatus(id: string, status: string): Promise<Investment | undefined> {
    const [investment] = await db
      .update(investments)
      .set({ status })
      .where(eq(investments.id, id))
      .returning();
    return investment || undefined;
  }

  async getAllActiveInvestments(): Promise<Investment[]> {
    return db
      .select()
      .from(investments)
      .where(eq(investments.status, "active"));
  }

  // Transfer Verification Codes
  async createTransferVerificationCode(insertCode: InsertTransferVerificationCode): Promise<TransferVerificationCode> {
    const [code] = await db
      .insert(transferVerificationCodes)
      .values(insertCode)
      .returning();
    return code;
  }

  async getTransferVerificationCode(userId: string, code: string): Promise<TransferVerificationCode | undefined> {
    const [verification] = await db
      .select()
      .from(transferVerificationCodes)
      .where(
        and(
          eq(transferVerificationCodes.userId, userId),
          eq(transferVerificationCodes.code, code),
          eq(transferVerificationCodes.used, false)
        )
      );
    return verification || undefined;
  }

  async markTransferVerificationCodeUsed(id: string): Promise<void> {
    await db
      .update(transferVerificationCodes)
      .set({ used: true })
      .where(eq(transferVerificationCodes.id, id));
  }

  async cleanupExpiredCodes(): Promise<void> {
    const now = new Date().toISOString();
    await db
      .delete(transferVerificationCodes)
      .where(lt(transferVerificationCodes.expiresAt, now));
  }

  // User phone number
  async updateUserPhoneNumber(id: string, phoneNumber: string | null): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ phoneNumber })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  // Initialize default data
  async initializeData(): Promise<void> {
    // Check if admin exists
    const existingAdmin = await this.getUserByUsername("milosz");
    if (!existingAdmin) {
      // Create admin user with 100,000 MGS
      await db.insert(users).values({
        username: "milosz",
        password: "admin",
        isAdmin: true,
        balance: 100000,
        mgsUsername: null,
      });
    }

    // Check if stores exist
    const existingStores = await this.getAllStores();
    if (existingStores.length === 0) {
      // Create sample stores
      const sampleStores: InsertStore[] = [
        {
          name: "Supermarket Premium",
          description: "Duży sklep spożywczy z szerokim asortymentem",
          price: 500,
          dailyIncome: 25,
          category: "Spożywczy",
          ownerId: null,
          imageUrl: null,
        },
        {
          name: "TechWorld",
          description: "Sklep z elektroniką i gadżetami",
          price: 800,
          dailyIncome: 40,
          category: "Elektronika",
          ownerId: null,
          imageUrl: null,
        },
        {
          name: "Fashion House",
          description: "Butik z modną odzieżą",
          price: 350,
          dailyIncome: 18,
          category: "Odzież",
          ownerId: null,
          imageUrl: null,
        },
        {
          name: "Apteka Zdrowie",
          description: "Apteka z lekami i suplementami",
          price: 600,
          dailyIncome: 30,
          category: "Zdrowie",
          ownerId: null,
          imageUrl: null,
        },
        {
          name: "Kawiarnia Relax",
          description: "Przytulna kawiarnia w centrum",
          price: 250,
          dailyIncome: 12,
          category: "Gastronomia",
          ownerId: null,
          imageUrl: null,
        },
        {
          name: "AutoParts Plus",
          description: "Sklep z częściami samochodowymi",
          price: 450,
          dailyIncome: 22,
          category: "Motoryzacja",
          ownerId: null,
          imageUrl: null,
        },
      ];

      for (const store of sampleStores) {
        await db.insert(stores).values(store);
      }
    }
  }
}

export const storage = new DatabaseStorage();
