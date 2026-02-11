import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { API_BASE_URL } from "@/lib/api";

type User = {
  id: number;
  email: string;
  role: string;
};

type AuthError = { message: string };

type AuthContextType = {
  user: User | null;
  isAdmin: boolean;
  isLoading: boolean; // loading while reading localStorage
  signIn: (
    email: string,
    password: string
  ) => Promise<{ error?: AuthError }>;
  signUp: (
    email: string,
    password: string,
    name: string
  ) => Promise<{ error?: AuthError }>;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load user from localStorage on first mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("user");
      if (stored) {
        setUser(JSON.parse(stored));
      }
    } catch (err) {
      console.error("Failed to parse stored user:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // SIGN IN -> POST /auth/login.php
  const signIn = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{ error?: AuthError }> => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/login.php`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password }),
        });

        const data = await res.json();

        if (!res.ok || !data.success) {
          return {
            error: {
              message: data.message || "Login failed",
            },
          };
        }

        const loggedInUser: User = {
          id: Number(data.user.id),
          email: data.user.email,
          role: data.user.role || "customer",
        };

        setUser(loggedInUser);
        localStorage.setItem("user", JSON.stringify(loggedInUser));

        return {};
      } catch (err) {
        console.error("Login failed:", err);
        return { error: { message: "Network or server error during login" } };
      }
    },
    []
  );

  // SIGN UP -> POST /auth/register.php
  const signUp = useCallback(
    async (
      email: string,
      password: string,
      name: string
    ): Promise<{ error?: AuthError }> => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/register.php`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password, name }),
        });

        const data = await res.json();

        if (!res.ok || !data.success) {
          return {
            error: {
              message: data.message || "Signup failed",
            },
          };
        }

        // Do not log in automatically; StoreAuth will show "Account created" toast
        return {};
      } catch (err) {
        console.error("Signup failed:", err);
        return { error: { message: "Network or server error during signup" } };
      }
    },
    []
  );

  // SIGN OUT
  const signOut = useCallback(() => {
    setUser(null);
    localStorage.removeItem("user");
  }, []);

  const isAdmin = user?.role === "admin";

  return (
    <AuthContext.Provider
      value={{ user, isAdmin, isLoading, signIn, signUp, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
};