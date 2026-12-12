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

interface SavedArtistsValue {
  savedArtistIds: Set<number>;
  isSaved: (artistId: number) => boolean;
  toggleSave: (artistId: number) => Promise<boolean>;
  loading: boolean;
}

const SavedArtistsContext = createContext<SavedArtistsValue | undefined>(
  undefined
);

/**
 * Holds the signed-in user's saved artist ids once (fetched on sign-in) and
 * shares them across every save heart on the page, so a search grid of N cards
 * doesn't fire N identical queries and all hearts stay in sync. No-op until the
 * accounts feature is on and a user is signed in.
 */
export function SavedArtistsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const accountsEnabled = useFeatureFlag("accounts");
  const [savedArtistIds, setSavedArtistIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!accountsEnabled || !user) {
      setSavedArtistIds(new Set());
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    supabase
      .from("saved_artists")
      .select("artist_id")
      .eq("user_id", user.id)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error("Error fetching saved artists:", error);
        } else {
          setSavedArtistIds(new Set((data || []).map(s => s.artist_id)));
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, accountsEnabled]);

  const toggleSave = async (artistId: number): Promise<boolean> => {
    if (!user) return false;

    const currentlySaved = savedArtistIds.has(artistId);

    if (currentlySaved) {
      const { error } = await supabase
        .from("saved_artists")
        .delete()
        .eq("user_id", user.id)
        .eq("artist_id", artistId);
      if (error) return false;
      setSavedArtistIds(prev => {
        const next = new Set(prev);
        next.delete(artistId);
        return next;
      });
      return true;
    }

    const { error } = await supabase
      .from("saved_artists")
      .insert({ user_id: user.id, artist_id: artistId });
    if (error) return false;
    setSavedArtistIds(prev => new Set(prev).add(artistId));
    return true;
  };

  return (
    <SavedArtistsContext.Provider
      value={{
        savedArtistIds,
        isSaved: (artistId: number) => savedArtistIds.has(artistId),
        toggleSave,
        loading,
      }}
    >
      {children}
    </SavedArtistsContext.Provider>
  );
}

export function useSavedArtists(): SavedArtistsValue {
  const context = useContext(SavedArtistsContext);
  if (context === undefined) {
    throw new Error(
      "useSavedArtists must be used within a SavedArtistsProvider"
    );
  }
  return context;
}
