import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { config } from "../config";
import { supabase } from "../lib/supabase";
import { AuthContext, type AuthContextValue, type AuthStatus, type AuthUser } from "./contexts";

const DEMO_USER: AuthUser = { id: "demo-trainer", email: null };

function userFromSession(session: Session | null): AuthUser | null {
  return session?.user ? { id: session.user.id, email: session.user.email ?? null } : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const isDemo = config.dataMode === "demo";
  const [status, setStatus] = useState<AuthStatus>(isDemo ? "signedIn" : "loading");
  const [user, setUser] = useState<AuthUser | null>(isDemo ? DEMO_USER : null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const next = userFromSession(data.session);
        setUser(next);
        setStatus(next ? "signedIn" : "signedOut");
      })
      .catch(() => {
        if (active) setStatus("signedOut");
      });

    // Also fires when a session expires or is signed out in another tab.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const next = userFromSession(session);
      setUser((current) => (current?.id === next?.id ? current : next));
      setStatus(next ? "signedIn" : "signedOut");
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error(error.message);
  }, []);

  const signUp = useCallback(async (email: string, password: string, username: string) => {
    if (!supabase) return { needsConfirmation: false };
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { username: username.trim().slice(0, 24) } },
    });
    if (error) throw new Error(error.message);
    return { needsConfirmation: !data.session };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ mode: config.dataMode, status, user, signIn, signUp, signOut }),
    [status, user, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
