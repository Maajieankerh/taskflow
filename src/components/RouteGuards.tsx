import type { ReactNode } from "react";
import { Navigate } from "@tanstack/react-router";
import { useAuth } from "@/context/AuthContext";
import Spinner from "./Spinner";

/** Only renders children for a verified, signed-in session. Others are sent to /login. */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();

  if (loading) return <FullPageLoader label="Checking your session…" />;
  if (!session) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

/** Login and sign-up pages are for signed-out visitors only. */
export function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();

  if (loading) return <FullPageLoader label="Loading…" />;
  if (session) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export function FullPageLoader({ label }: { label: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50">
      <Spinner className="h-8 w-8 text-indigo-600" />
      <p className="text-sm text-slate-500" role="status">
        {label}
      </p>
    </div>
  );
}
