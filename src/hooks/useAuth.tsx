import React, { useCallback, useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { WifiOff } from "lucide-react";
import { Button } from "../components/ui/Button";
import { humanizeAuthError } from "../lib/humanizeAuthError";
import { supabase } from "../lib/supabase";
import { useT } from "../lib/strings";
import { AuthContext, type AuthResult } from "./authContext";

// Set after an explicit sign-out, which also deletes the Supabase session from
// localStorage. Kept in localStorage — not sessionStorage — because both live
// for the same origin-wide lifetime: a per-tab flag let any other tab silently
// mint a brand-new anonymous identity instead of honouring the sign-out.
const SIGNED_OUT_KEY = "agrin_signed_out";

function isSignedOutFlag() {
  try {
    return localStorage.getItem(SIGNED_OUT_KEY) === "1";
  } catch {
    return false;
  }
}

function clearSignedOutFlag() {
  try {
    localStorage.removeItem(SIGNED_OUT_KEY);
  } catch {
    // ignore
  }
}

type SignInStatus = "signed-in" | "signed-out" | "unavailable";

// Returns the auth state after bootstrapping a session. Throws only on
// network-level failure so the provider can show an honest recoverable state.
async function ensureSignedIn(): Promise<SignInStatus> {
  const existing = await supabase.auth.getSession();
  if (existing.data.session) return "signed-in";

  // A real session always wins; the flag only guards re-provisioning.
  if (isSignedOutFlag()) return "signed-out";

  // Anonymous, like the Firebase UX. Supabase persists it in localStorage, so
  // a normal reload reuses the same uid.
  const anon = await supabase.auth.signInAnonymously();
  if (!anon.error) return "signed-in";

  return "unavailable";
}

// React Strict Mode remounts effects while session bootstrap may still be pending.
let bootstrap: Promise<SignInStatus> | undefined;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const t = useT();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [pendingRecovery, setPendingRecovery] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      setUser(session?.user ?? null);
      setPendingRecovery(event === "PASSWORD_RECOVERY" && Boolean(session));
      if (session) {
        setSignedOut(false);
        setUnavailable(false);
      }
      if (event === "SIGNED_OUT") setSignedOut(true);
      if (session || event === "SIGNED_OUT") setLoading(false);
    });

    bootstrap ??= ensureSignedIn().finally(() => { bootstrap = undefined; });
    bootstrap
      .then((status) => {
        if (cancelled) return;
        setSignedOut(status === "signed-out");
        setUnavailable(status === "unavailable");
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setUnavailable(true);
        setLoading(false);
      });

    return () => {
      cancelled = true;
      authListener.subscription.unsubscribe();
    };
  }, [attempt]);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: humanizeAuthError(error) };
      clearSignedOutFlag();
      return { error: null };
    } catch (error) {
      return { error: humanizeAuthError(error as Error) };
    }
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, name?: string): Promise<AuthResult> => {
      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: name?.trim() ? { data: { full_name: name.trim() } } : undefined,
        });
        if (error) return { error: humanizeAuthError(error) };
        if (!data?.session) return { error: null, confirmationRequired: true };
        clearSignedOutFlag();
        return { error: null };
      } catch (error) {
        return { error: humanizeAuthError(error as Error) };
      }
    },
    [],
  );

  const signOut = useCallback(async () => {
    try {
      localStorage.setItem(SIGNED_OUT_KEY, "1");
    } catch {
      // ignore
    }
    setSignOutFailed(false);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch {
      clearSignedOutFlag();
      setSignOutFailed(true);
      return;
    }
    setUser(null);
    setPendingRecovery(false);
    setSignedOut(true);
  }, []);

  const requestPasswordReset = useCallback(async (email: string): Promise<AuthResult> => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/signin?mode=recovery`,
      });
      if (error) return { error: humanizeAuthError(error) };
      return { error: null };
    } catch (error) {
      return { error: humanizeAuthError(error as Error) };
    }
  }, []);

  const updatePassword = useCallback(async (password: string): Promise<AuthResult> => {
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return { error: humanizeAuthError(error) };
      setPendingRecovery(false);
      return { error: null };
    } catch (error) {
      return { error: humanizeAuthError(error as Error) };
    }
  }, []);

  if (loading) {
    return <main role="status" className="grid min-h-dvh place-items-center"><span className="animate-pulse text-xl font-bold text-primary">AgriX</span></main>;
  }

  if (unavailable && !user) {
    return (
      <div className="grid min-h-dvh place-items-center p-6">
        <div className="mx-auto w-full max-w-sm rounded-card border border-line bg-surface p-8 text-center shadow-sm">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger-soft text-danger" aria-hidden>
            <WifiOff size={22} />
          </div>
          <h1 className="mt-4 text-lg font-bold text-ink">{t('authUnavailable.title')}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t('authUnavailable.copy')}</p>
          <Button
            className="mt-6 w-full"
            onClick={() => {
              setUser(null);
              setUnavailable(false);
              setSignedOut(false);
              setLoading(true);
              setAttempt((n) => n + 1);
            }}
          >
            {t('common.tryAgain')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        pendingRecovery,
        signIn,
        signUp,
        signOut,
        signOutFailed,
        requestPasswordReset,
        updatePassword,
        signedOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export type { Session };