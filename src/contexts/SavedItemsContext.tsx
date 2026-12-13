import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./AuthContext";
import { supabase } from "../lib/supabaseClient";
import { useFeatureFlag } from "./FeatureFlagsContext";

export type SavedKind = "artist" | "shop";

const TABLE: Record<SavedKind, string> = {
  artist: "saved_artists",
  shop: "saved_shops",
};
const COLUMN: Record<SavedKind, string> = {
  artist: "artist_id",
  shop: "shop_id",
};

interface SavedItemsValue {
  isSaved: (kind: SavedKind, id: number) => boolean;
  toggleSave: (kind: SavedKind, id: number) => Promise<boolean>;
  savedArtistIds: Set<number>;
  savedShopIds: Set<number>;
  loading: boolean;
}

const SavedItemsContext = createContext<SavedItemsValue | undefined>(undefined);

/**
 * Holds the signed-in user's saved artist + shop ids once (fetched on sign-in)
 * and shares them across every save star on the page. No-op until the accounts
 * feature is on and a user is signed in. The saved_shops read fails soft, so
 * artist saving keeps working even if that table isn't applied yet.
 */
export function SavedItemsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const accountsEnabled = useFeatureFlag("accounts");
  const [savedArtistIds, setSavedArtistIds] = useState<Set<number>>(new Set());
  const [savedShopIds, setSavedShopIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!accountsEnabled || !user) {
      setSavedArtistIds(new Set());
      setSavedShopIds(new Set());
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    Promise.all([
      supabase.from("saved_artists").select("artist_id").eq("user_id", user.id),
      supabase.from("saved_shops").select("shop_id").eq("user_id", user.id),
    ]).then(([artistsRes, shopsRes]) => {
      if (!active) return;
      if (artistsRes.error) {
        console.error("Error fetching saved artists:", artistsRes.error);
      } else {
        setSavedArtistIds(new Set((artistsRes.data || []).map(r => r.artist_id)));
      }
      // saved_shops may not exist yet (migration not applied) — don't break.
      if (shopsRes.error) {
        console.warn("Saved shops unavailable:", shopsRes.error.message);
      } else {
        setSavedShopIds(new Set((shopsRes.data || []).map(r => r.shop_id)));
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [user, accountsEnabled]);

  const toggleSave = async (
    kind: SavedKind,
    id: number
  ): Promise<boolean> => {
    if (!user) return false;

    const table = TABLE[kind];
    const column = COLUMN[kind];
    const current = kind === "artist" ? savedArtistIds : savedShopIds;
    const setIds = kind === "artist" ? setSavedArtistIds : setSavedShopIds;

    if (current.has(id)) {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq("user_id", user.id)
        .eq(column, id);
      if (error) return false;
      setIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      return true;
    }

    const { error } = await supabase
      .from(table)
      .insert({ user_id: user.id, [column]: id });
    if (error) return false;
    setIds(prev => new Set(prev).add(id));
    return true;
  };

  return (
    <SavedItemsContext.Provider
      value={{
        isSaved: (kind, id) =>
          (kind === "artist" ? savedArtistIds : savedShopIds).has(id),
        toggleSave,
        savedArtistIds,
        savedShopIds,
        loading,
      }}
    >
      {children}
    </SavedItemsContext.Provider>
  );
}

export function useSavedItems(): SavedItemsValue {
  const ctx = useContext(SavedItemsContext);
  if (ctx === undefined) {
    throw new Error("useSavedItems must be used within a SavedItemsProvider");
  }
  return ctx;
}
