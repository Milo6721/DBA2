import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, loginSchema, transferSchema, users } from "@shared/schema";
import { authenticator } from "otplib";
import * as QRCode from "qrcode";
import { db } from "./db";
import { eq } from "drizzle-orm";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Auth routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const result = loginSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid credentials" });
      }

      const { username, password } = result.data;
      const totpCode = req.body.totpCode;
      const pictureSequence = req.body.pictureSequence;
      const user = await storage.getUserByUsername(username);

      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Invalid username or password" });
      }

      // Check 2FA if enabled
      if (user.twoFactorEnabled) {
        const twoFactorType = user.twoFactorType || "totp";
        
        if (twoFactorType === "totp" && user.twoFactorSecret) {
          if (!totpCode) {
            return res.status(200).json({ requires2FA: true, twoFactorType: "totp", userId: user.id });
          }
          const isValid = authenticator.verify({ token: totpCode, secret: user.twoFactorSecret });
          if (!isValid) {
            return res.status(401).json({ message: "Nieprawidłowy kod 2FA" });
          }
        } else if (twoFactorType === "picture") {
          if (!pictureSequence) {
            return res.status(200).json({ requires2FA: true, twoFactorType: "picture", userId: user.id });
          }
          // Verify picture sequence - correct order is: dog, chatbot, rose, chocolate (1,2,3,4)
          const correctSequence = "1,2,3,4";
          if (pictureSequence !== correctSequence) {
            return res.status(401).json({ message: "Nieprawidłowa kolejność obrazków" });
          }
        }
      }

      // Don't send password or secret to client
      const { password: _, twoFactorSecret: __, ...safeUser } = user;
      res.json({ user: safeUser });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/auth/register", async (req, res) => {
    try {
      const result = insertUserSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid data" });
      }

      const existing = await storage.getUserByUsername(result.data.username);
      if (existing) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const user = await storage.createUser(result.data);
      const { password: _, ...safeUser } = user;
      res.json({ user: safeUser });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Get current user from session
  app.get("/api/auth/me", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      const { password: _, twoFactorSecret: __, ...safeUser } = user;
      res.json({ user: safeUser });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // 2FA Setup - Generate secret and QR code
  app.post("/api/auth/2fa/setup", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Generate new secret
      const secret = authenticator.generateSecret();
      const otpauth = authenticator.keyuri(user.username, "DBA Bank", secret);
      
      // Generate QR code as data URL
      const qrCodeDataUrl = await QRCode.toDataURL(otpauth);

      res.json({ secret, qrCodeDataUrl });
    } catch (error) {
      console.error("2FA setup error:", error);
      res.status(500).json({ message: "Server error" });
    }
  });

  // 2FA Enable - Verify and save
  app.post("/api/auth/2fa/enable", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { secret, code } = req.body;
      if (!secret || !code) {
        return res.status(400).json({ message: "Secret and code required" });
      }

      // Verify the code
      const isValid = authenticator.verify({ token: code, secret });
      if (!isValid) {
        return res.status(400).json({ message: "Nieprawidłowy kod. Spróbuj ponownie." });
      }

      // Save secret and enable 2FA
      const user = await storage.updateUserSettings(userId, {
        twoFactorEnabled: true,
        twoFactorSecret: secret,
      });

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password: _, twoFactorSecret: __, ...safeUser } = user;
      res.json({ success: true, user: safeUser });
    } catch (error) {
      console.error("2FA enable error:", error);
      res.status(500).json({ message: "Server error" });
    }
  });

  // 2FA Disable
  app.post("/api/auth/2fa/disable", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.updateUserSettings(userId, {
        twoFactorEnabled: false,
        twoFactorSecret: null,
        twoFactorType: "totp",
      });

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password: _, twoFactorSecret: __, ...safeUser } = user;
      res.json({ success: true, user: safeUser });
    } catch (error) {
      console.error("2FA disable error:", error);
      res.status(500).json({ message: "Server error" });
    }
  });

  // Picture Password 2FA Enable
  app.post("/api/auth/2fa/picture/enable", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.updateUserSettings(userId, {
        twoFactorEnabled: true,
        twoFactorType: "picture",
        twoFactorSecret: null,
      });

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password: _, twoFactorSecret: __, ...safeUser } = user;
      res.json({ success: true, user: safeUser });
    } catch (error) {
      console.error("Picture 2FA enable error:", error);
      res.status(500).json({ message: "Server error" });
    }
  });

  // Change password
  app.post("/api/auth/change-password", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Wymagane aktualne i nowe hasło" });
      }

      if (newPassword.length < 4) {
        return res.status(400).json({ message: "Nowe hasło musi mieć minimum 4 znaki" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Verify current password
      if (user.password !== currentPassword) {
        return res.status(400).json({ message: "Nieprawidłowe aktualne hasło" });
      }

      // Update password
      await db.update(users).set({ password: newPassword }).where(eq(users.id, userId));

      res.json({ success: true, message: "Hasło zostało zmienione" });
    } catch (error) {
      console.error("Change password error:", error);
      res.status(500).json({ message: "Server error" });
    }
  });

  // Update user settings (notifications)
  app.post("/api/settings/notifications", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { enabled } = req.body;
      if (typeof enabled !== "boolean") {
        return res.status(400).json({ message: "Invalid value" });
      }

      const user = await storage.updateUserSettings(userId, {
        notificationsEnabled: enabled,
      });

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password: _, twoFactorSecret: __, ...safeUser } = user;
      res.json({ success: true, user: safeUser });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Update phone number for MGS Messages
  app.post("/api/settings/phone", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { phoneNumber } = req.body;
      
      // Validate phone number (allow null to remove, but if provided must be valid)
      if (phoneNumber !== null && phoneNumber !== undefined) {
        const cleanPhone = String(phoneNumber).trim();
        if (cleanPhone.length === 0) {
          return res.status(400).json({ message: "Numer telefonu nie może być pusty" });
        }
        // Basic validation: must contain only digits and be 6-15 chars
        if (!/^\d{6,15}$/.test(cleanPhone)) {
          return res.status(400).json({ message: "Nieprawidłowy format numeru telefonu (tylko cyfry, 6-15 znaków)" });
        }
      }
      
      const user = await storage.updateUserPhoneNumber(userId, phoneNumber ? String(phoneNumber).trim() : null);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password: _, twoFactorSecret: __, ...safeUser } = user;
      res.json({ success: true, user: safeUser });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // MGS Messages - Initiate transfer verification (send code)
  app.post("/api/transfers/initiate", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { recipientUsername, amount, description, toMgsBank } = req.body;
      
      if (!recipientUsername || !amount || amount <= 0) {
        return res.status(400).json({ message: "Invalid transfer data" });
      }

      const sender = await storage.getUser(userId);
      if (!sender) {
        return res.status(401).json({ message: "User not found" });
      }

      if ((sender.balance || 0) < amount) {
        return res.status(400).json({ message: "Niewystarczające środki" });
      }

      // Verify recipient exists (if internal transfer)
      let recipient = null;
      if (!toMgsBank) {
        recipient = await storage.getUserByUsername(recipientUsername);
        if (!recipient) {
          return res.status(404).json({ message: "Nie znaleziono odbiorcy" });
        }
        if (recipient.id === sender.id) {
          return res.status(400).json({ message: "Nie możesz przelać do siebie" });
        }
      }

      // Admin users (Bank) skip MGS Messages verification - execute transfer directly
      if (sender.isAdmin) {
        // Execute internal transfer
        if (!toMgsBank && recipient) {
          await storage.updateUserBalance(sender.id, (sender.balance || 0) - amount);
          await storage.updateUserBalance(recipient.id, (recipient.balance || 0) + amount);
          
          await storage.createTransaction({
            userId: sender.id,
            type: "transfer",
            amount: -amount,
            description: description || `Przelew do ${recipientUsername}`,
            recipientId: recipient.id,
          });
          
          await storage.createTransaction({
            userId: recipient.id,
            type: "transfer",
            amount: amount,
            description: `Przelew od ${sender.username}`,
            recipientId: sender.id,
          });
        } else if (toMgsBank) {
          // Transfer to external MGS Bank
          await storage.updateUserBalance(sender.id, (sender.balance || 0) - amount);
          
          await storage.createTransaction({
            userId: sender.id,
            type: "withdrawal",
            amount: -amount,
            description: description || `Przelew do MGS Bank: ${recipientUsername}`,
          });
        }
        
        return res.json({ 
          success: true, 
          skipVerification: true,
          message: "Przelew wykonany (konto administratora)" 
        });
      }

      // Check if user has phone number configured
      if (!sender.phoneNumber) {
        return res.status(400).json({ 
          message: "Musisz najpierw skonfigurować numer telefonu MGS Messages w ustawieniach",
          noPhone: true
        });
      }

      // Generate 6-digit code
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Set expiration to 5 minutes from now
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

      // First check if user exists in MGS Messages
      const MGS_MESSAGES_URL = process.env.MGS_MESSAGES_URL || "https://message-MGS.replit.app";
      const MGS_MESSAGES_API_KEY = process.env.MGS_MESSAGES_API_KEY || "mgs-bank-secret-2024";

      try {
        const checkResponse = await fetch(
          `${MGS_MESSAGES_URL}/api/external/check-user?phoneNumber=${sender.phoneNumber}&apiKey=${MGS_MESSAGES_API_KEY}`
        );
        const checkData = await checkResponse.json();
        
        if (!checkData.exists) {
          return res.status(400).json({ 
            message: "Nie znaleziono użytkownika z tym numerem telefonu w MGS Messages. Sprawdź numer w ustawieniach." 
          });
        }

        // Send code via MGS Messages
        const sendResponse = await fetch(`${MGS_MESSAGES_URL}/api/external/send-code`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phoneNumber: sender.phoneNumber,
            code,
            operationType: "przelewu",
            amount: amount.toFixed(2),
            apiKey: MGS_MESSAGES_API_KEY,
          }),
        });

        const sendData = await sendResponse.json();
        
        if (!sendResponse.ok || !sendData.success) {
          return res.status(500).json({ 
            message: sendData.message || "Nie udało się wysłać kodu weryfikacyjnego" 
          });
        }

        // Save verification code to database
        await storage.createTransferVerificationCode({
          userId,
          code,
          recipientUsername,
          amount,
          description: description || null,
          toMgsBank: toMgsBank || false,
          expiresAt,
          used: false,
        });

        // Cleanup old expired codes
        await storage.cleanupExpiredCodes();

        res.json({ 
          success: true, 
          message: "Kod weryfikacyjny został wysłany na MGS Messages",
          expiresAt
        });
      } catch (fetchError) {
        console.error("MGS Messages API error:", fetchError);
        return res.status(503).json({ 
          message: "Nie można połączyć z MGS Messages. Spróbuj ponownie później." 
        });
      }
    } catch (error) {
      console.error("Transfer initiate error:", error);
      res.status(500).json({ message: "Server error" });
    }
  });

  // MGS Messages - Confirm transfer with verification code
  app.post("/api/transfers/confirm", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const { code } = req.body;
      if (!code || code.length !== 6) {
        return res.status(400).json({ message: "Nieprawidłowy kod" });
      }

      // Find the verification code
      const verification = await storage.getTransferVerificationCode(userId, code);
      if (!verification) {
        return res.status(400).json({ message: "Nieprawidłowy lub wygasły kod" });
      }

      // Check if code expired
      if (new Date(verification.expiresAt) < new Date()) {
        return res.status(400).json({ message: "Kod wygasł. Zainicjuj przelew ponownie." });
      }

      const sender = await storage.getUser(userId);
      if (!sender) {
        return res.status(401).json({ message: "User not found" });
      }

      const amount = verification.amount;
      if ((sender.balance || 0) < amount) {
        return res.status(400).json({ message: "Niewystarczające środki" });
      }

      // Mark code as used
      await storage.markTransferVerificationCodeUsed(verification.id);

      // Execute the transfer
      if (verification.toMgsBank) {
        // Transfer to MGS Bank
        const transferId = `DBA-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        try {
          const mgsResponse = await fetch("https://bank-mgs.replit.app/api/external/transfer", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-api-key": process.env.MGS_API_KEY || "dba_mgs_integration_key",
            },
            body: JSON.stringify({
              username: verification.recipientUsername,
              amount,
              description: verification.description || `Przelew z DBA Bank od ${sender.username}`,
              transferId,
            }),
          });

          const mgsData = await mgsResponse.json();

          if (!mgsResponse.ok || !mgsData.success) {
            return res.status(400).json({ 
              message: mgsData.message || "Błąd przelewu do MGS Bank. Sprawdź czy użytkownik istnieje." 
            });
          }

          await storage.updateUserBalance(sender.id, (sender.balance || 0) - amount);
          await storage.createTransaction({
            userId: sender.id,
            type: "transfer_out",
            amount,
            description: `Przelew do MGS Bank: ${verification.recipientUsername}${verification.description ? ` - ${verification.description}` : ""}`,
            recipientId: null,
          });

          res.json({ success: true, message: "Przelew do MGS Bank wykonany pomyślnie" });
        } catch (fetchError) {
          console.error("MGS Bank API error:", fetchError);
          return res.status(503).json({ 
            message: "Nie można połączyć z MGS Bank. Spróbuj ponownie później." 
          });
        }
      } else {
        // Internal DBA Bank transfer
        const recipient = await storage.getUserByUsername(verification.recipientUsername);
        if (!recipient) {
          return res.status(404).json({ message: "Nie znaleziono odbiorcy" });
        }

        await storage.updateUserBalance(sender.id, (sender.balance || 0) - amount);
        await storage.updateUserBalance(recipient.id, (recipient.balance || 0) + amount);

        await storage.createTransaction({
          userId: sender.id,
          type: "transfer_out",
          amount,
          description: verification.description || `Przelew do ${verification.recipientUsername}`,
          recipientId: recipient.id,
        });

        await storage.createTransaction({
          userId: recipient.id,
          type: "transfer_in",
          amount,
          description: verification.description || `Przelew od ${sender.username}`,
          recipientId: sender.id,
        });

        res.json({ success: true, message: "Przelew wykonany pomyślnie" });
      }
    } catch (error) {
      console.error("Transfer confirm error:", error);
      res.status(500).json({ message: "Server error" });
    }
  });

  // MGS Bank payment verification - calls MGS Bank API to deduct 1 MGS
  app.post("/api/mgs/verify-payment", async (req, res) => {
    try {
      const { mgsUsername, mgsPassword } = req.body;

      if (!mgsUsername || !mgsPassword) {
        return res.status(400).json({ success: false, message: "Wprowadź login i hasło MGS Bank" });
      }

      // Call MGS Bank API to verify and process payment
      const paymentId = `REG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      try {
        const mgsResponse = await fetch("https://bank-mgs.replit.app/api/external/registration-payment", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": process.env.MGS_API_KEY || "",
          },
          body: JSON.stringify({
            username: mgsUsername,
            password: mgsPassword,
            amount: 1,
            paymentId,
            description: "Opłata rejestracyjna DBA Bank",
          }),
        });

        const mgsData = await mgsResponse.json();

        if (!mgsResponse.ok || !mgsData.success) {
          return res.status(400).json({ 
            success: false, 
            message: mgsData.message || "Błąd płatności. Sprawdź dane logowania i saldo." 
          });
        }

        res.json({ success: true, message: "Płatność zweryfikowana" });
      } catch (fetchError) {
        console.error("MGS Bank registration payment error:", fetchError);
        return res.status(503).json({ 
          success: false, 
          message: "Nie można połączyć z MGS Bank. Spróbuj ponownie później." 
        });
      }
    } catch (error) {
      res.status(500).json({ success: false, message: "Server error" });
    }
  });

  // Account routes
  app.get("/api/account/balance", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.json({ balance: 0 });
      }

      const user = await storage.getUser(userId);
      res.json({ balance: user?.balance || 0 });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Link MGS Bank account
  app.post("/api/account/link-mgs", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const { mgsUsername } = req.body;

      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      if (!mgsUsername || typeof mgsUsername !== "string") {
        return res.status(400).json({ message: "MGS username required" });
      }

      const user = await storage.updateUserMgsUsername(userId, mgsUsername.trim());
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password: _, ...safeUser } = user;
      res.json({ success: true, user: safeUser });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Unlink MGS Bank account
  app.post("/api/account/unlink-mgs", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;

      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.updateUserMgsUsername(userId, null);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password: _, ...safeUser } = user;
      res.json({ success: true, user: safeUser });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Dashboard stats
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const users = await storage.getAllUsers();
      const currentUser = userId ? await storage.getUser(userId) : users.find(u => !u.isAdmin);
      
      if (!currentUser) {
        return res.json({
          balance: 0,
          totalIncome: 0,
          totalExpenses: 0,
          storesOwned: 0,
          activeInvestments: 0,
        });
      }

      const transactions = await storage.getTransactions(currentUser.id);
      const stores = await storage.getOwnedStores(currentUser.id);
      const investments = await storage.getInvestments(currentUser.id);

      const totalIncome = transactions
        .filter(tx => ["deposit", "transfer_in", "store_income", "investment_return"].includes(tx.type))
        .reduce((sum, tx) => sum + tx.amount, 0);

      const totalExpenses = transactions
        .filter(tx => ["withdrawal", "transfer_out", "investment"].includes(tx.type))
        .reduce((sum, tx) => sum + tx.amount, 0);

      const activeInvestments = investments.filter(inv => inv.status === "active").length;

      res.json({
        balance: currentUser.balance || 0,
        totalIncome,
        totalExpenses,
        storesOwned: stores.length,
        activeInvestments,
      });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Transactions
  app.get("/api/transactions", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const users = await storage.getAllUsers();
      const currentUser = userId ? await storage.getUser(userId) : users.find(u => !u.isAdmin);
      
      if (!currentUser) {
        return res.json([]);
      }

      const transactions = await storage.getTransactions(currentUser.id);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/transactions/recent", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const users = await storage.getAllUsers();
      const currentUser = userId ? await storage.getUser(userId) : users.find(u => !u.isAdmin);
      
      if (!currentUser) {
        return res.json([]);
      }

      const transactions = await storage.getRecentTransactions(currentUser.id, 5);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Transfers
  app.post("/api/transfers", async (req, res) => {
    try {
      const result = transferSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid transfer data" });
      }

      const { recipientUsername, amount, description, toMgsBank } = result.data;
      const userId = req.headers["x-user-id"] as string;
      const users = await storage.getAllUsers();
      const sender = userId ? await storage.getUser(userId) : users.find(u => !u.isAdmin);

      if (!sender) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      if ((sender.balance || 0) < amount) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      if (toMgsBank) {
        // Transfer to MGS Bank - call external API
        const transferId = `DBA-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        try {
          // Call MGS Bank API
          const mgsResponse = await fetch("https://bank-mgs.replit.app/api/external/transfer", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-api-key": process.env.MGS_API_KEY || "dba_mgs_integration_key",
            },
            body: JSON.stringify({
              username: recipientUsername,
              amount,
              description: description || `Przelew z DBA Bank od ${sender.username}`,
              transferId,
            }),
          });

          const mgsData = await mgsResponse.json();

          if (!mgsResponse.ok || !mgsData.success) {
            return res.status(400).json({ 
              message: mgsData.message || "Błąd przelewu do MGS Bank. Sprawdź czy użytkownik istnieje." 
            });
          }

          // MGS Bank accepted the transfer - now deduct from sender
          await storage.updateUserBalance(sender.id, (sender.balance || 0) - amount);
          await storage.createTransaction({
            userId: sender.id,
            type: "transfer_out",
            amount,
            description: `Przelew do MGS Bank: ${recipientUsername}${description ? ` - ${description}` : ""}`,
            recipientId: null,
          });

          res.json({ success: true, message: "Przelew do MGS Bank wykonany pomyślnie" });
        } catch (fetchError) {
          console.error("MGS Bank API error:", fetchError);
          return res.status(503).json({ 
            message: "Nie można połączyć z MGS Bank. Spróbuj ponownie później." 
          });
        }
      } else {
        // Internal DBA Bank transfer
        const recipient = await storage.getUserByUsername(recipientUsername);
        if (!recipient) {
          return res.status(404).json({ message: "Recipient not found" });
        }

        if (recipient.id === sender.id) {
          return res.status(400).json({ message: "Cannot transfer to yourself" });
        }

        await storage.updateUserBalance(sender.id, (sender.balance || 0) - amount);
        await storage.updateUserBalance(recipient.id, (recipient.balance || 0) + amount);

        await storage.createTransaction({
          userId: sender.id,
          type: "transfer_out",
          amount,
          description: description || `Przelew do ${recipientUsername}`,
          recipientId: recipient.id,
        });

        await storage.createTransaction({
          userId: recipient.id,
          type: "transfer_in",
          amount,
          description: description || `Przelew od ${sender.username}`,
          recipientId: sender.id,
        });

        res.json({ success: true });
      }
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Stores
  app.get("/api/stores/available", async (req, res) => {
    try {
      const stores = await storage.getAvailableStores();
      res.json(stores);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/stores/owned", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const users = await storage.getAllUsers();
      const currentUser = userId ? await storage.getUser(userId) : users.find(u => !u.isAdmin);
      
      if (!currentUser) {
        return res.json([]);
      }

      const stores = await storage.getOwnedStores(currentUser.id);
      res.json(stores);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/stores/:storeId/buy", async (req, res) => {
    try {
      const { storeId } = req.params;
      const userId = req.headers["x-user-id"] as string;
      const users = await storage.getAllUsers();
      const buyer = userId ? await storage.getUser(userId) : users.find(u => !u.isAdmin);

      if (!buyer) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const store = await storage.getStore(storeId);
      if (!store) {
        return res.status(404).json({ message: "Store not found" });
      }

      if (store.ownerId) {
        return res.status(400).json({ message: "Store already owned" });
      }

      if ((buyer.balance || 0) < store.price) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      await storage.updateUserBalance(buyer.id, (buyer.balance || 0) - store.price);
      await storage.updateStoreOwner(storeId, buyer.id);

      await storage.createTransaction({
        userId: buyer.id,
        type: "withdrawal",
        amount: store.price,
        description: `Zakup sklepu: ${store.name}`,
        recipientId: null,
      });

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Investments
  app.get("/api/investments", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const users = await storage.getAllUsers();
      const currentUser = userId ? await storage.getUser(userId) : users.find(u => !u.isAdmin);
      
      if (!currentUser) {
        return res.json([]);
      }

      const investments = await storage.getInvestments(currentUser.id);
      res.json(investments);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/investments", async (req, res) => {
    try {
      const { name, amount, returnRate } = req.body;
      const userId = req.headers["x-user-id"] as string;
      const users = await storage.getAllUsers();
      const investor = userId ? await storage.getUser(userId) : users.find(u => !u.isAdmin);

      if (!investor) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      if ((investor.balance || 0) < amount) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      await storage.updateUserBalance(investor.id, (investor.balance || 0) - amount);

      const investment = await storage.createInvestment({
        userId: investor.id,
        name,
        amount,
        returnRate,
        status: "active",
      });

      await storage.createTransaction({
        userId: investor.id,
        type: "investment",
        amount,
        description: `Inwestycja: ${name}`,
        recipientId: null,
      });

      res.json(investment);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Admin routes
  app.get("/api/admin/users", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const safeUsers = users.map(({ password, ...user }) => user);
      res.json(safeUsers);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/admin/stores", async (req, res) => {
    try {
      const stores = await storage.getAllStores();
      res.json(stores);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Delete user (admin only)
  app.delete("/api/admin/users/:userId", async (req, res) => {
    try {
      const adminId = req.headers["x-user-id"] as string;
      const { userId } = req.params;

      if (!adminId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const admin = await storage.getUser(adminId);
      if (!admin?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const userToDelete = await storage.getUser(userId);
      if (!userToDelete) {
        return res.status(404).json({ message: "User not found" });
      }

      if (userToDelete.isAdmin) {
        return res.status(400).json({ message: "Cannot delete admin user" });
      }

      await storage.deleteUser(userId);
      res.json({ success: true, message: "User deleted" });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/admin/stats", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const stores = await storage.getAllStores();
      const totalBalance = users.reduce((sum, u) => sum + (u.balance || 0), 0);

      res.json({
        totalUsers: users.length,
        totalStores: stores.length,
        totalBalance,
      });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/admin/stores", async (req, res) => {
    try {
      const { name, description, price, dailyIncome, category } = req.body;

      if (!name || !price || !dailyIncome || !category) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      const store = await storage.createStore({
        name,
        description: description || null,
        price,
        dailyIncome,
        category,
        ownerId: null,
        imageUrl: null,
      });

      res.json(store);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Edit store
  app.patch("/api/admin/stores/:storeId", async (req, res) => {
    try {
      const { storeId } = req.params;
      const { name, description, price, dailyIncome, category } = req.body;

      const store = await storage.getStore(storeId);
      if (!store) {
        return res.status(404).json({ message: "Store not found" });
      }

      const updatedStore = await storage.updateStore(storeId, {
        name: name ?? store.name,
        description: description ?? store.description,
        price: price ?? store.price,
        dailyIncome: dailyIncome ?? store.dailyIncome,
        category: category ?? store.category,
      });

      res.json(updatedStore);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Delete store
  app.delete("/api/admin/stores/:storeId", async (req, res) => {
    try {
      const { storeId } = req.params;
      const store = await storage.getStore(storeId);
      if (!store) {
        return res.status(404).json({ message: "Store not found" });
      }

      await storage.deleteStore(storeId);
      res.json({ success: true, message: "Store deleted" });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Block/unblock store
  app.post("/api/admin/stores/:storeId/block", async (req, res) => {
    try {
      const { storeId } = req.params;
      const { isBlocked, blockReason } = req.body;

      const store = await storage.getStore(storeId);
      if (!store) {
        return res.status(404).json({ message: "Store not found" });
      }

      const updatedStore = await storage.blockStore(storeId, isBlocked, blockReason);
      res.json(updatedStore);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Get stores with owner usernames (for admin panel)
  app.get("/api/admin/stores-with-owners", async (req, res) => {
    try {
      const allStores = await storage.getAllStores();
      const allUsers = await storage.getAllUsers();
      const userMap = new Map(allUsers.map(u => [u.id, u.username]));

      const storesWithOwners = allStores.map(store => ({
        ...store,
        ownerUsername: store.ownerId ? userMap.get(store.ownerId) || "Nieznany" : null,
      }));

      res.json(storesWithOwners);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Process investment payouts - check every minute
  async function processInvestmentPayouts() {
    try {
      const activeInvestments = await storage.getAllActiveInvestments();
      const now = new Date();
      
      for (const investment of activeInvestments) {
        const createdAt = new Date(investment.createdAt || now);
        const daysPassed = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
        
        // If at least 1 day has passed, pay out the investment
        if (daysPassed >= 1) {
          // Add randomness: -15% to +20% variation from stated return rate
          const variation = (Math.random() * 0.35) - 0.15; // -0.15 to +0.20
          const actualReturnRate = investment.returnRate * (1 + variation);
          const returnAmount = investment.amount * (1 + actualReturnRate / 100);
          const user = await storage.getUser(investment.userId);
          
          if (user) {
            await storage.updateUserBalance(user.id, (user.balance || 0) + returnAmount);
            await storage.updateInvestmentStatus(investment.id, "completed");
            await storage.createTransaction({
              userId: user.id,
              type: "investment_return",
              amount: returnAmount,
              description: `Zwrot z inwestycji: ${investment.name} (+${actualReturnRate.toFixed(1)}%)`,
              recipientId: null,
            });
            console.log(`Investment payout: ${user.username} received ${returnAmount.toFixed(2)} MGS from ${investment.name} (${actualReturnRate.toFixed(1)}%)`);
          }
        }
      }
    } catch (error) {
      console.error("Error processing investment payouts:", error);
    }
  }

  // Process store daily income - check every minute
  async function processStoreIncome() {
    try {
      const allStores = await storage.getAllStores();
      const ownedStores = allStores.filter(s => s.ownerId);
      const now = new Date();
      const todayKey = now.toISOString().split('T')[0]; // YYYY-MM-DD
      
      // Group stores by owner
      const storesByOwner = new Map<string, typeof ownedStores>();
      for (const store of ownedStores) {
        if (!store.ownerId) continue;
        const existing = storesByOwner.get(store.ownerId) || [];
        existing.push(store);
        storesByOwner.set(store.ownerId, existing);
      }
      
      for (const [ownerId, stores] of storesByOwner) {
        const user = await storage.getUser(ownerId);
        if (!user) continue;
        
        // Skip if already paid today (check database field)
        if (user.lastStorePayoutDate === todayKey) continue;
        
        let totalPaid = 0;
        
        // Pay each store separately (skip blocked stores)
        for (const store of stores) {
          if (store.isBlocked) continue; // Skip blocked stores
          const income = store.dailyIncome || 0;
          if (income <= 0) continue;
          
          await storage.updateUserBalance(user.id, (user.balance || 0) + income);
          await storage.createTransaction({
            userId: user.id,
            type: "store_income",
            amount: income,
            description: `Przychód: ${store.name}`,
            recipientId: null,
          });
          totalPaid += income;
          
          // Refresh user balance for next iteration
          const updatedUser = await storage.getUser(user.id);
          if (updatedUser) user.balance = updatedUser.balance;
        }
        
        if (totalPaid > 0) {
          // Save payout date to database
          await storage.updateLastStorePayoutDate(user.id, todayKey);
          console.log(`Store income: ${user.username} received ${totalPaid} MGS from ${stores.length} stores`);
        }
      }
    } catch (error) {
      console.error("Error processing store income:", error);
    }
  }

  // Run immediately on startup and then every minute
  processInvestmentPayouts();
  processStoreIncome();
  setInterval(processInvestmentPayouts, 60 * 1000);
  setInterval(processStoreIncome, 60 * 1000);

  return httpServer;
}
