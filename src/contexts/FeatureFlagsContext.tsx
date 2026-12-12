import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

// Runtime feature audiences, layered on top of the build-time VITE_FEATURE_*
// flags. Build-time decides whether a feature's code ships at all; this layer
// decides WHO sees the shipped code: nobody, admins only, or everyone. "Admin"
// is the shared-password session (sessionStorage.admin_authenticated) — a soft
// UI gate, not a security boundary (RLS protects the data regardless).

export type FeatureAudience = "off" | "admins" | "everyone";
export type FeatureName = "accounts";

interface FeatureDef {
  label: string;
  description: string;
  /** Whether the feature's code is compiled into this build (VITE_FEATURE_*).
   *  A runtime audience can never show a feature whose code was never shipped. */
  shipped: boolean;
  /** Audience applied when no admin override is stored. */
  defaultAudience: FeatureAudience;
}

export const FEATURE_DEFS: Record<FeatureName, FeatureDef> = {
  accounts: {
    label: "Accounts",
    description:
      "Sign in / sign up, the account panel, and saving favorite artists.",
    shipped: import.meta.env.VITE_FEATURE_ACCOUNTS === "true",
    defaultAudience: "admins",
  },
};

const OVERRIDE_KEY = "trad-feature-audience";
const ADMIN_KEY = "admin_authenticated";
export const FLAGS_CHANGED_EVENT = "trad:flags-changed";

type Overrides = Partial<Record<FeatureName, FeatureAudience>>;

function readOverrides(): Overrides {
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    return raw ? (JSON.parse(raw) as Overrides) : {};
  } catch {
    return {};
  }
}

function readAdmin(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_KEY) === "true";
  } catch {
    return false;
  }
}

interface FeatureFlagsValue {
  isAdmin: boolean;
  isEnabled: (name: FeatureName) => boolean;
  getAudience: (name: FeatureName) => FeatureAudience;
  setAudience: (name: FeatureName, audience: FeatureAudience) => void;
  defs: Record<FeatureName, FeatureDef>;
}

const FeatureFlagsContext = createContext<FeatureFlagsValue | undefined>(
  undefined
);

export function FeatureFlagsProvider({ children }: { children: ReactNode }) {
  const [overrides, setOverrides] = useState<Overrides>(readOverrides);
  const [isAdmin, setIsAdmin] = useState<boolean>(readAdmin);

  useEffect(() => {
    const refresh = () => {
      setIsAdmin(readAdmin());
      setOverrides(readOverrides());
    };
    // `storage` fires on other tabs; the custom event covers this tab (admin
    // login in ProtectedRoute, audience changes in the admin panel).
    window.addEventListener("storage", refresh);
    window.addEventListener(FLAGS_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(FLAGS_CHANGED_EVENT, refresh);
    };
  }, []);

  const value = useMemo<FeatureFlagsValue>(
    () => ({
      isAdmin,
      defs: FEATURE_DEFS,
      getAudience: name =>
        overrides[name] ?? FEATURE_DEFS[name].defaultAudience,
      isEnabled: name => {
        const def = FEATURE_DEFS[name];
        if (!def.shipped) return false;
        const audience = overrides[name] ?? def.defaultAudience;
        return audience === "everyone" || (audience === "admins" && isAdmin);
      },
      setAudience: (name, audience) => {
        const next = { ...readOverrides(), [name]: audience };
        try {
          localStorage.setItem(OVERRIDE_KEY, JSON.stringify(next));
        } catch {
          /* ignore storage errors */
        }
        setOverrides(next);
        window.dispatchEvent(new Event(FLAGS_CHANGED_EVENT));
      },
    }),
    [overrides, isAdmin]
  );

  return (
    <FeatureFlagsContext.Provider value={value}>
      {children}
    </FeatureFlagsContext.Provider>
  );
}

export function useFeatureFlags(): FeatureFlagsValue {
  const ctx = useContext(FeatureFlagsContext);
  if (ctx === undefined) {
    throw new Error("useFeatureFlags must be used within a FeatureFlagsProvider");
  }
  return ctx;
}

/** Reactive gate for components. */
export function useFeatureFlag(name: FeatureName): boolean {
  return useFeatureFlags().isEnabled(name);
}

/** Non-reactive read for effects / non-component code. */
export function isFeatureEnabled(name: FeatureName): boolean {
  const def = FEATURE_DEFS[name];
  if (!def.shipped) return false;
  const audience = readOverrides()[name] ?? def.defaultAudience;
  return audience === "everyone" || (audience === "admins" && readAdmin());
}
