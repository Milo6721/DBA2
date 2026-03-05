import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { apiRequest } from "./queryClient";

// Safe user type without password
interface SafeUser {
  id: string;
  username: string;
  isAdmin: boolean | null;
  mgsUsername: string | null;
  phoneNumber: string | null;
  balance: number | null;
  twoFactorEnabled: boolean | null;
  notificationsEnabled: boolean | null;
}

interface LoginResult {
  success: boolean;
  requires2FA?: boolean;
  twoFactorType?: "totp" | "picture";
  userId?: string;
  error?: string;
}

interface AuthContextType {
  user: SafeUser | null;
  isLoading: boolean;
  login: (username: string, password: string, totpCode?: string, pictureSequence?: string) => Promise<LoginResult>;
  logout: () => void;
  register: (username: string, password: string, mgsUsername: string) => Promise<boolean>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = async () => {
    const stored = localStorage.getItem("dba_session");
    if (stored) {
      try {
        const session = JSON.parse(stored);
        // Verify session is still valid by fetching user data
        const response = await fetch("/api/auth/me", {
          headers: { "x-user-id": session.userId },
        });
        if (response.ok) {
          const data = await response.json();
          if (data.user) {
            setUser(data.user);
            return;
          }
        }
      } catch {
        // Session invalid
      }
      localStorage.removeItem("dba_session");
    }
    setUser(null);
  };

  useEffect(() => {
    refreshUser().finally(() => setIsLoading(false));
  }, []);

  const login = async (username: string, password: string, totpCode?: string, pictureSequence?: string): Promise<LoginResult> => {
    try {
      const response = await apiRequest("POST", "/api/auth/login", { username, password, totpCode, pictureSequence });
      const data = await response.json();
      
      // Check if 2FA is required
      if (data.requires2FA) {
        return { success: false, requires2FA: true, twoFactorType: data.twoFactorType || "totp", userId: data.userId };
      }
      
      if (data.user) {
        // Store only session reference, not full user data
        const session = { userId: data.user.id };
        localStorage.setItem("dba_session", JSON.stringify(session));
        setUser(data.user);
        return { success: true };
      }
      return { success: false, error: data.message || "Błąd logowania" };
    } catch (e: any) {
      return { success: false, error: e?.message || "Błąd logowania" };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("dba_session");
  };

  const register = async (username: string, password: string, mgsUsername: string): Promise<boolean> => {
    try {
      const response = await apiRequest("POST", "/api/auth/register", { username, password, mgsUsername });
      const data = await response.json();
      if (data.user) {
        const session = { userId: data.user.id };
        localStorage.setItem("dba_session", JSON.stringify(session));
        setUser(data.user);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, register, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
