import { useState, useEffect, useMemo } from "react";
import { supabase } from "../lib/supabaseClient";
import type { CityDot } from "../components/map/MapView";
import type { ShopDot } from "./useMapCityDots";

/**
 * Builds a saved-only view of the map data: city dots re-counted to the user's
 * saved artists/shops in each city (zero-saved cities dropped) plus the saved
 * shop pins. Saved artist → city comes from a single artist_location lookup;
 * saved shop → city reuses the already-loaded shop pins. Inert until `enabled`.
 */
export function useSavedMapData(
  enabled: boolean,
  savedArtistIds: Set<number>,
  savedShopIds: Set<number>,
  cityDots: CityDot[],
  shopDots: ShopDot[]
): { savedCityDots: CityDot[]; savedShopDots: ShopDot[]; loading: boolean } {
  const [artistCityCounts, setArtistCityCounts] = useState<Map<number, number>>(
    () => new Map()
  );
  const [loading, setLoading] = useState(false);

  // Stable primitive keys so the effect/memos only re-run when the sets change.
  const artistKey = useMemo(
    () => [...savedArtistIds].sort((a, b) => a - b).join(","),
    [savedArtistIds]
  );
  const shopKey = useMemo(
    () => [...savedShopIds].sort((a, b) => a - b).join(","),
    [savedShopIds]
  );

  useEffect(() => {
    if (!enabled || savedArtistIds.size === 0) {
      setArtistCityCounts(new Map());
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      const { data, error } = await supabase
        .from("artist_location")
        .select("artist_id, city_id")
        .in("artist_id", [...savedArtistIds]);
      if (cancelled) return;
      const counts = new Map<number, number>();
      if (!error && data) {
        // Count each saved artist at most once per city.
        const seen = new Set<string>();
        for (const row of data as {
          artist_id: number;
          city_id: number | null;
        }[]) {
          if (row.city_id == null) continue;
          const k = `${row.artist_id}:${row.city_id}`;
          if (seen.has(k)) continue;
          seen.add(k);
          counts.set(row.city_id, (counts.get(row.city_id) || 0) + 1);
        }
      }
      setArtistCityCounts(counts);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, artistKey]);

  const savedShopDots = useMemo(
    () => (enabled ? shopDots.filter(s => savedShopIds.has(s.id)) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enabled, shopKey, shopDots]
  );

  const savedCityDots = useMemo(() => {
    if (!enabled) return [];
    const shopCityCounts = new Map<number, number>();
    for (const s of savedShopDots) {
      shopCityCounts.set(s.cityId, (shopCityCounts.get(s.cityId) || 0) + 1);
    }
    const out: CityDot[] = [];
    for (const c of cityDots) {
      const a = c.id != null ? artistCityCounts.get(c.id) || 0 : 0;
      const sh = c.id != null ? shopCityCounts.get(c.id) || 0 : 0;
      if (a === 0 && sh === 0) continue;
      out.push({ ...c, artistCount: a, shopCount: sh, unshoppedCount: a });
    }
    return out;
  }, [enabled, cityDots, artistCityCounts, savedShopDots]);

  return { savedCityDots, savedShopDots, loading };
}
