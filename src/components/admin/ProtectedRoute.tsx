import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";

interface ProtectedRouteProps {
  children: ReactNode;
  /** when true, only users with role === "admin" can access */
  requireAdmin?: boolean;
}

export function ProtectedRoute({
  children,
  requireAdmin = false,
}: ProtectedRouteProps) {
  const { user, isLoading, isAdmin } = useAuth();
  const location = useLocation();

  // While we are restoring the user from localStorage
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Not logged in -> send to the common auth page
  if (!user) {
    return (
      <Navigate
        to="/shop/auth"
        state={{ from: location }}
        replace
      />
    );
  }

  // Logged in but not admin, and this route is admin-only
  if (requireAdmin && !isAdmin) {
    // You can also show an "Access denied" page if you prefer
    return <Navigate to="/shop" replace />;
  }

  return <>{children}</>;
}