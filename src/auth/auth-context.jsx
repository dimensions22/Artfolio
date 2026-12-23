import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { isSupabaseConfigured, supabase } from "./supabase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [needsPasswordSetup, setNeedsPasswordSetup] = useState(() =>
    typeof window !== "undefined" && /type=(invite|recovery)/.test(window.location.hash),
  );

  useEffect(() => {
    if (!supabase) return undefined;

    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        setSession(nextSession);
        setLoading(false);
      }
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) console.error("Could not restore dashboard session:", error.message);
      setSession(data?.session ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(() => ({
    configured: isSupabaseConfigured,
    loading,
    session,
    user: session?.user ?? null,
    needsPasswordSetup,
    signIn: async (email, password) => {
      if (!supabase) throw new Error("Dashboard sign-in is not configured yet.");
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    signOut: async () => {
      if (!supabase) return;
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setNeedsPasswordSetup(false);
    },
    setPassword: async (password) => {
      if (!supabase) throw new Error("Dashboard sign-in is not configured yet.");
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setNeedsPasswordSetup(false);
    },
  }), [loading, needsPasswordSetup, session]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
