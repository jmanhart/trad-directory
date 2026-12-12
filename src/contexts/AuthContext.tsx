import React, { createContext, useContext, useEffect, useState } from "react";
import { User, Session, AuthError } from "@supabase/supabase-js";
import { supabase } from "../lib/supabaseClient";
import {
  setUserContext,
  clearUserContext,
  addBreadcrumb,
  captureException,
} from "../utils/sentry";

// --- Dev-only mock auth ----------------------------------------------------
// A throwaway credential + fake session so the account UI (name pill, side
// panel, signed-in states) can be styled without real password auth or DB
// hardening. Guarded by import.meta.env.DEV, so every mock branch is
// dead-code-eliminated from production builds; the whole accounts feature is
// also behind flags.accounts. Swap for real Supabase password auth later by
// deleting the mock branches.
const DEV_MOCK_KEY = "trad-dev-mock-user";
const DEV_EMAIL = "tattoo@tattoo.com";
const DEV_PASSWORD = "1234";

function makeMockUser(email: string, name: string): User {
  return {
    id: `dev-mock-${email}`,
    email,
    user_metadata: { name },
    app_metadata: { provider: "dev-mock" },
    aud: "authenticated",
    created_at: new Date().toISOString(),
  } as unknown as User;
}

function readMockUser(): User | null {
  if (!import.meta.env.DEV) return null;
  try {
    const raw = localStorage.getItem(DEV_MOCK_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signInWithMagicLink: (email: string) => Promise<{ error: AuthError | null }>;
  signInWithPassword: (
    email: string,
    password: string
  ) => Promise<{ error: AuthError | null }>;
  signUpWithPassword: (
    email: string,
    password: string,
    name?: string
  ) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [realUser, setRealUser] = useState<User | null>(null);
  const [mockUser, setMockUser] = useState<User | null>(() => readMockUser());
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  // A dev mock session takes precedence over any real Supabase session.
  const user = mockUser ?? realUser;

  useEffect(() => {
    if (mockUser) setUserContext(mockUser.id, mockUser.email);

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setRealUser(session?.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setRealUser(session?.user ?? null);
      setLoading(false);

      if (session?.user) {
        setUserContext(session.user.id, session.user.email);
      } else if (!readMockUser()) {
        clearUserContext();
      }
    });

    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyMock = (u: User) => {
    try {
      localStorage.setItem(DEV_MOCK_KEY, JSON.stringify(u));
    } catch {
      /* ignore storage quota/availability errors */
    }
    setMockUser(u);
    setUserContext(u.id, u.email);
  };

  const signInWithMagicLink = async (email: string) => {
    addBreadcrumb("auth: magic-link requested", "auth");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      captureException(error, {
        component: "AuthModal",
        action: "signInWithMagicLink",
      });
    }
    return { error };
  };

  const signInWithPassword = async (email: string, password: string) => {
    addBreadcrumb("auth: password sign-in", "auth", "info", { email });
    if (
      import.meta.env.DEV &&
      email === DEV_EMAIL &&
      password === DEV_PASSWORD
    ) {
      applyMock(makeMockUser(DEV_EMAIL, "Tattoo Dev"));
      return { error: null };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      captureException(error, {
        component: "AuthModal",
        action: "signInWithPassword",
      });
    }
    return { error };
  };

  const signUpWithPassword = async (
    email: string,
    password: string,
    name?: string
  ) => {
    addBreadcrumb("auth: password sign-up", "auth", "info", { email });
    if (import.meta.env.DEV) {
      // Dev: fake the new account so the signed-in flow is testable without a
      // real auth backend. Real signup (below) only runs in production builds.
      applyMock(makeMockUser(email, name?.trim() || email));
      return { error: null };
    }
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    if (error) {
      captureException(error, {
        component: "AuthModal",
        action: "signUpWithPassword",
      });
    }
    return { error };
  };

  const signOut = async () => {
    addBreadcrumb("auth: sign-out", "auth");
    if (mockUser) {
      try {
        localStorage.removeItem(DEV_MOCK_KEY);
      } catch {
        /* ignore */
      }
      setMockUser(null);
    }
    await supabase.auth.signOut();
    clearUserContext();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        signInWithMagicLink,
        signInWithPassword,
        signUpWithPassword,
        signOut,
      }}
    >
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
