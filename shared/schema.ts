import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  isAdmin: boolean("is_admin").default(false),
  mgsUsername: text("mgs_username"),
  phoneNumber: text("phone_number"), // MGS Messages phone number for transfer verification
  balance: real("balance").default(0),
  // Settings
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  twoFactorSecret: text("two_factor_secret"),
  twoFactorType: text("two_factor_type").default("totp"), // 'totp' or 'picture'
  notificationsEnabled: boolean("notifications_enabled").default(true),
  // Tracking
  lastStorePayoutDate: text("last_store_payout_date"), // YYYY-MM-DD format
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  mgsUsername: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const transactions = pgTable("transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  type: text("type").notNull(), // 'deposit', 'withdrawal', 'transfer_in', 'transfer_out', 'investment', 'store_income'
  amount: real("amount").notNull(),
  description: text("description"),
  recipientId: varchar("recipient_id"),
  createdAt: text("created_at").default(sql`now()`),
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
});

export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactions.$inferSelect;

export const stores = pgTable("stores", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  price: real("price").notNull(),
  dailyIncome: real("daily_income").notNull(),
  category: text("category").notNull(),
  ownerId: varchar("owner_id"),
  imageUrl: text("image_url"),
  isBlocked: boolean("is_blocked").default(false),
  blockReason: text("block_reason"),
});

export const insertStoreSchema = createInsertSchema(stores).omit({
  id: true,
});

export type InsertStore = z.infer<typeof insertStoreSchema>;
export type Store = typeof stores.$inferSelect;

export const investments = pgTable("investments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  name: text("name").notNull(),
  amount: real("amount").notNull(),
  returnRate: real("return_rate").notNull(), // percentage
  status: text("status").default("active"), // 'active', 'completed', 'cancelled'
  createdAt: text("created_at").default(sql`now()`),
});

export const insertInvestmentSchema = createInsertSchema(investments).omit({
  id: true,
  createdAt: true,
});

export type InsertInvestment = z.infer<typeof insertInvestmentSchema>;
export type Investment = typeof investments.$inferSelect;

// Transfer verification codes for MGS Messages 2FA
export const transferVerificationCodes = pgTable("transfer_verification_codes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  code: text("code").notNull(),
  recipientUsername: text("recipient_username").notNull(),
  amount: real("amount").notNull(),
  description: text("description"),
  toMgsBank: boolean("to_mgs_bank").default(false),
  expiresAt: text("expires_at").notNull(),
  used: boolean("used").default(false),
  createdAt: text("created_at").default(sql`now()`),
});

export const insertTransferVerificationCodeSchema = createInsertSchema(transferVerificationCodes).omit({
  id: true,
  createdAt: true,
});

export type InsertTransferVerificationCode = z.infer<typeof insertTransferVerificationCodeSchema>;
export type TransferVerificationCode = typeof transferVerificationCodes.$inferSelect;

// Login schema
export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export type LoginCredentials = z.infer<typeof loginSchema>;

// MGS Payment schema
export const mgsPaymentSchema = z.object({
  mgsUsername: z.string().min(1, "MGS username is required"),
  mgsPassword: z.string().min(1, "MGS password is required"),
});

export type MGSPayment = z.infer<typeof mgsPaymentSchema>;

// Transfer schema
export const transferSchema = z.object({
  recipientUsername: z.string().min(1, "Recipient is required"),
  amount: z.number().positive("Amount must be positive"),
  description: z.string().optional(),
  toMgsBank: z.boolean().default(false),
});

export type TransferData = z.infer<typeof transferSchema>;
