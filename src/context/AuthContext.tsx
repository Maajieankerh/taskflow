import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { describeError } from "../lib/api";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  /** True until the initial session check has completed. Routes wait on this. */
  loading: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (
    email: string,
    password: string,
  ) => Promise<{ error: string | null; needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapAuthError(message: string): string {
  if (/invalid login credentials/i.test(message))
    return "Incorrect email or password. Please try again.";
  if (/email not confirmed/i.test(message))
    return "Please confirm your email address before logging in. Check your inbox.";
  if (/already registered|already been registered|already exists/i.test(message)) {
    return "An account with this email already exists. Try logging in instead.";
  }
  if (/rate limit|too many/i.test(message))
    return "Too many attempts. Please wait a moment and try again.";
  if (/password should be at least/i.test(message))
    return "Password is too weak. Use at least 8 characters.";
  return describeError({ message });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    // Restores the persisted session after a refresh and verifies it with Supabase.
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) console.warn("Session check failed:", error.message);
        setSession(data.session ?? null);
      })
      .catch(() => {
        if (active) setSession(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    // Keeps state in sync for sign-in, sign-out, token refresh, and expired sessions.
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      return error ? mapAuthError(error.message) : null;
    } catch (err) {
      return describeError(err);
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) return { error: mapAuthError(error.message), needsConfirmation: false };
      // Supabase returns a user with no identities when the email is already registered.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          error: "An account with this email already exists. Try logging in instead.",
          needsConfirmation: false,
        };
      }
      return { error: null, needsConfirmation: !data.session };
    } catch (err) {
      return { error: describeError(err), needsConfirmation: false };
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } finally {
      setSession(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ session, user: session?.user ?? null, loading, signIn, signUp, signOut }),
    [session, loading, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
