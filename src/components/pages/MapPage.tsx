import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { fetchTattooShopsWithArtists } from "../../services/api";
import { supabase } from "../../lib/supabaseClient";
import type { Artist } from "../../types/entities";
import useIsMobile from "../../hooks/useIsMobile";
import useBottomSheet from "../../hooks/useBottomSheet";
import { useSearchSuggestions } from "../../hooks/useSearchSuggestions";
import { useMapCityDots } from "../../hooks/useMapCityDots";
import { useSavedMapData } from "../../hooks/useSavedMapData";
import { useSavedItems } from "../../contexts/SavedItemsContext";
import type { Suggestion } from "../../utils/suggestions";
import MapView, { CityDot, STATE_HAVING_COUNTRIES } from "../../components/map/MapView";
import MapDetailPanel from "../../components/map/MapDetailPanel";
import MapArtistPanel from "../../components/map/MapArtistPanel";
import MapShopPanel from "../../components/map/MapShopPanel";
import type { MapShopData } from "../../components/map/MapShopPanel";
import SearchBar from "../../components/common/SearchBar";
import SuggestionItem from "../../components/common/SuggestionItem";
import RecentlyAdded from "../../components/recent/RecentlyAdded";
import CloseIcon from "../../assets/icons/closeIcon";
import IntroModal from "../../components/common/IntroModal";
import { AboutContent } from "./AboutPage";
import { getCountryAbbreviation } from "../../utils/stateAbbreviations";
import styles from "./MapPage.module.css";
import { useAuth } from "../../contexts/AuthContext";
import { useFeatureFlag } from "../../contexts/FeatureFlagsContext";
import AccountButton from "../../components/map/AccountButton";
import AuthModal from "../../components/auth/AuthModal";
import AccountPanel from "../../components/map/AccountPanel";
import FilterButton, {
  type ResultFilter,
} from "../../components/map/FilterButton";
import { Sentry } from "../../utils/sentry";
import {
  trackListingView,
  trackMapUi,
  trackRegionView,
  trackSearch,
  type ListingEntry,
} from "../../utils/analytics";

interface SelectedRegion {
  name: string;
  type: "state" | "country";
}

export default function MapPage() {
  const accountsEnabled = useFeatureFlag("accounts");
  const isMobile = useIsMobile();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { suggestions } = useSearchSuggestions();
  const { cityDots, shopDots, loading: loadingMap } = useMapCityDots();
  const [resultFilter, setResultFilter] = useState<ResultFilter>({
    artists: true,
    shops: true,
    saved: false,
  });
  const { savedArtistIds, savedShopIds } = useSavedItems();
  const showSaved =
    accountsEnabled && savedArtistIds.size + savedShopIds.size > 0;
  const savedActive = resultFilter.saved && showSaved;
  const { savedCityDots, savedShopDots } = useSavedMapData(
    savedActive,
    savedArtistIds,
    savedShopIds,
    cityDots,
    shopDots
  );
  const mapCityDots = savedActive ? savedCityDots : cityDots;
  const mapShopDots = savedActive ? savedShopDots : shopDots;

  // Drop the saved scope if it becomes unavailable (flag off / nothing saved).
  useEffect(() => {
    if (resultFilter.saved && !showSaved) {
      setResultFilter(f => ({ ...f, saved: false }));
    }
  }, [resultFilter.saved, showSaved]);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(
    null
  );
  const [selectedCity, setSelectedCity] = useState<CityDot | null>(null);
  const [selectedRegion, setSelectedRegion] =
    useState<SelectedRegion | null>(null);
  const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
  const [selectedShop, setSelectedShop] = useState<MapShopData | null>(null);
  const [highlightedCity, setHighlightedCity] = useState<CityDot | null>(null);
  const [showRecent, setShowRecent] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [searchActive, setSearchActive] = useState(false);
  const [searchResultsOpen, setSearchResultsOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [accountPanelOpen, setAccountPanelOpen] = useState(false);
  const [resultsQuery, setResultsQuery] = useState("");
  const typedRef = useRef("");
  const prevTypedRef = useRef("");

  // flyTo state for programmatic map navigation
  const [flyTo, setFlyTo] = useState<{
    coordinates: [number, number];
    zoom: number;
    fitCityId?: number;
  } | null>(null);
  const [flyToKey, setFlyToKey] = useState(0);
  const [showMapIntro, setShowMapIntro] = useState(() => {
    try {
      return !localStorage.getItem("map_intro_seen");
    } catch {
      return true;
    }
  });
  const dismissMapIntro = useCallback(() => {
    setShowMapIntro(false);
    try {
      localStorage.setItem("map_intro_seen", "1");
    } catch {
      // ignore (private mode / storage disabled)
    }
  }, []);

  // Lazily loaded full artist data for city detail card
  const [allArtists, setAllArtists] = useState<Artist[] | null>(null);
  const [loadingArtists, setLoadingArtists] = useState(false);
  const artistsFetchedRef = useRef(false);

  // Pending artist/shop suggestion to process once allArtists loads
  const pendingSuggestionRef = useRef<Suggestion | null>(null);

  // Track which query we last processed to avoid re-processing
  const lastProcessedQuery = useRef<string | null>(null);


  // Watch URL params to fly to a city
  // Supports ?city=X&state=Y (deep link) or ?q=X (search from top bar)
  useEffect(() => {
    if (cityDots.length === 0) return;

    const cityParam = searchParams.get("city");
    const stateParam = searchParams.get("state");
    const qParam = searchParams.get("q");

    // Deep link: ?city=X&state=Y
    if (cityParam) {
      const key = `city:${cityParam}|${stateParam || ""}`;
      if (lastProcessedQuery.current === key) return;
      lastProcessedQuery.current = key;

      const match = cityDots.find(
        d =>
          d.cityName.toLowerCase() === cityParam.toLowerCase() &&
          (!stateParam ||
            (d.stateName || "").toLowerCase() ===
              stateParam.toLowerCase())
      );
      if (match) {
        setSelectedCity(match);
        setSelectedRegion(null);
        setFlyTo({ coordinates: [match.lng, match.lat], zoom: 6, fitCityId: match.id });
        setFlyToKey(k => k + 1);
        ensureArtistsLoaded();
      }
      return;
    }

    // Search from top bar: ?q=X
    if (qParam) {
      const key = `q:${qParam}`;
      if (lastProcessedQuery.current === key) return;
      lastProcessedQuery.current = key;

      const q = qParam.toLowerCase();

      // Check if query matches a country or state (region with multiple dots)
      const countryDots = cityDots.filter(
        d => (d.countryName || "").toLowerCase() === q
      );
      const stateDots = cityDots.filter(
        d => (d.stateName || "").toLowerCase() === q
      );
      const regionDots =
        countryDots.length > 0
          ? countryDots
          : stateDots.length > 0
            ? stateDots
            : null;

      if (regionDots && regionDots.length > 0) {
        // Zoom to bounding box of all dots in the region
        const lats = regionDots.map(d => d.lat);
        const lngs = regionDots.map(d => d.lng);
        const centerLat = (Math.min(...lats) + Math.max(...lats)) / 2;
        const centerLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
        const latSpread = Math.max(...lats) - Math.min(...lats);
        const lngSpread = Math.max(...lngs) - Math.min(...lngs);
        const spread = Math.max(latSpread, lngSpread, 1);

        let zoom: number;
        if (spread > 30) zoom = 2;
        else if (spread > 15) zoom = 3;
        else if (spread > 8) zoom = 4;
        else if (spread > 3) zoom = 5;
        else zoom = 6;

        setSelectedCity(null);
        setSelectedCountry(regionDots[0].countryName);
        if (countryDots.length > 0) {
          setSelectedRegion({
            name: regionDots[0].countryName!,
            type: "country",
          });
        } else {
          setSelectedRegion({
            name: regionDots[0].stateName!,
            type: "state",
          });
        }
        ensureArtistsLoaded();
        setFlyTo({ coordinates: [centerLng, centerLat], zoom });
        setFlyToKey(k => k + 1);
        return;
      }

      // Try exact city name match first, then partial
      const exact = cityDots.find(
        d => d.cityName.toLowerCase() === q
      );
      const partial =
        exact ||
        cityDots.find(d => d.cityName.toLowerCase().includes(q));

      if (partial) {
        setSelectedCity(partial);
        setSelectedRegion(null);
        setFlyTo({
          coordinates: [partial.lng, partial.lat],
          zoom: 6,
          fitCityId: partial.id,
        });
        setFlyToKey(k => k + 1);
        ensureArtistsLoaded();
      }
      return;
    }

    // No params — clear any previous tracking
    lastProcessedQuery.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cityDots, searchParams]);

  // Sync URL params when selectedCity changes (user clicks a dot)
  const initialMountRef = useRef(true);
  useEffect(() => {
    if (initialMountRef.current) {
      initialMountRef.current = false;
      return;
    }
    if (selectedCity) {
      const params: Record<string, string> = {
        city: selectedCity.cityName,
      };
      if (selectedCity.stateName) params.state = selectedCity.stateName;
      lastProcessedQuery.current = `city:${params.city}|${params.state || ""}`;
      setSearchParams(params, { replace: true });
    } else if (!selectedRegion) {
      lastProcessedQuery.current = null;
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCity]);

  // Escape key to dismiss
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedArtist(null);
        setSelectedShop(null);
        setSelectedCity(null);
        setSelectedRegion(null);
        setShowRecent(false);
        setShowAbout(false);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  // Fetch full artist data on first city click
  const ensureArtistsLoaded = useCallback(async () => {
    if (artistsFetchedRef.current || allArtists) return;
    artistsFetchedRef.current = true;
    setLoadingArtists(true);
    try {
      const data = await fetchTattooShopsWithArtists();
      setAllArtists(data);
    } catch (err) {
      console.error("Error loading artists:", err);
      artistsFetchedRef.current = false;
    } finally {
      setLoadingArtists(false);
    }
  }, [allArtists]);

  // Get artists and shops for the selected city
  const norm = (v: string | null | undefined) => {
    if (!v || v === "N/A") return "";
    return v.trim().toLowerCase();
  };

  const cityArtists = useMemo(() => {
    if (!selectedCity || !allArtists) return [];
    const cityKey = `${norm(selectedCity.cityName)}|${norm(selectedCity.stateName)}`;

    return allArtists.filter(artist => {
      const locations = artist.locations?.length
        ? artist.locations
        : [
            {
              city_name: artist.city_name,
              state_name: artist.state_name,
              country_name: artist.country_name,
              is_primary: true,
            },
          ];
      return locations.some(
        loc =>
          `${norm(loc.city_name)}|${norm(loc.state_name)}` === cityKey
      );
    });
  }, [selectedCity, allArtists]);

  const cityShops = useMemo(() => {
    if (!selectedCity || !allArtists) return [];
    const cityKey = `${norm(selectedCity.cityName)}|${norm(selectedCity.stateName)}`;

    const shopMap = new Map<
      number,
      { id: number; shop_name: string; slug?: string | null; created_at?: string | null }
    >();
    allArtists.forEach(artist => {
      const locations = artist.locations?.length ? artist.locations : [];
      locations.forEach(loc => {
        if (
          loc.shop_id &&
          loc.shop_name &&
          `${norm(loc.city_name)}|${norm(loc.state_name)}` === cityKey
        ) {
          shopMap.set(loc.shop_id, {
            id: loc.shop_id,
            shop_name: loc.shop_name,
            slug: loc.shop_slug,
            created_at: loc.shop_created_at,
          });
        }
      });
    });
    return Array.from(shopMap.values());
  }, [selectedCity, allArtists]);

  // Region-level data (artists, shops, dots in the region)
  const regionCityDots = useMemo(() => {
    if (!selectedRegion) return [];
    return cityDots.filter(d => {
      if (selectedRegion.type === "state") {
        return norm(d.stateName) === norm(selectedRegion.name);
      }
      return norm(d.countryName) === norm(selectedRegion.name);
    });
  }, [selectedRegion, cityDots]);

  const regionArtists = useMemo(() => {
    if (!selectedRegion || !allArtists) return [];
    const regionName = norm(selectedRegion.name);
    return allArtists.filter(artist => {
      const locations = artist.locations?.length
        ? artist.locations
        : [
            {
              city_name: artist.city_name,
              state_name: artist.state_name,
              country_name: artist.country_name,
            },
          ];
      return locations.some(loc => {
        if (selectedRegion.type === "state") {
          return norm(loc.state_name) === regionName;
        }
        return norm(loc.country_name) === regionName;
      });
    });
  }, [selectedRegion, allArtists]);

  const regionShops = useMemo(() => {
    if (!selectedRegion || !allArtists) return [];
    const regionName = norm(selectedRegion.name);
    const shopMap = new Map<
      number,
      { id: number; shop_name: string; slug?: string | null; created_at?: string | null }
    >();
    allArtists.forEach(artist => {
      const locations = artist.locations?.length ? artist.locations : [];
      locations.forEach(loc => {
        if (!loc.shop_id || !loc.shop_name) return;
        const matches =
          selectedRegion.type === "state"
            ? norm(loc.state_name) === regionName
            : norm(loc.country_name) === regionName;
        if (matches) {
          shopMap.set(loc.shop_id, {
            id: loc.shop_id,
            shop_name: loc.shop_name,
            slug: loc.shop_slug,
            created_at: loc.shop_created_at,
          });
        }
      });
    });
    return Array.from(shopMap.values());
  }, [selectedRegion, allArtists]);

  // Directory-wide totals — shown on the stats pill + in the stats sidebar.
  const totalArtists = useMemo(
    () => cityDots.reduce((s, d) => s + d.artistCount, 0),
    [cityDots]
  );
  const totalShops = useMemo(
    () => cityDots.reduce((s, d) => s + d.shopCount, 0),
    [cityDots]
  );
  const totalCities = cityDots.length;
  const totalCountries = useMemo(
    () => new Set(cityDots.map(d => d.countryName).filter(Boolean)).size,
    [cityDots]
  );
  const statsBlock = (
    <div className={styles.statsBlock}>
      <div className={styles.statGrid}>
        <div className={styles.stat}>
          <span className={styles.statNum}>{totalArtists.toLocaleString()}</span>
          <span className={styles.statLabel}>Artists</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statNum}>{totalShops.toLocaleString()}</span>
          <span className={styles.statLabel}>Shops</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statNum}>{totalCities.toLocaleString()}</span>
          <span className={styles.statLabel}>Cities</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statNum}>
            {totalCountries.toLocaleString()}
          </span>
          <span className={styles.statLabel}>Countries</span>
        </div>
      </div>
      <p className={styles.statsBlurb}>
        Every traditional tattoo artist and shop in the directory, mapped — and
        growing as new ones get added.
      </p>
    </div>
  );

  // Pill cycles slowly through the three headline totals for a bit of life.
  const pillStats = useMemo(
    () => [
      { n: totalArtists, label: "artists" },
      { n: totalShops, label: "shops" },
      { n: totalCountries, label: "countries" },
    ],
    [totalArtists, totalShops, totalCountries]
  );
  const [statIndex, setStatIndex] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    )?.matches;
    if (reduce || loadingMap) return;
    const id = setInterval(() => setStatIndex(i => (i + 1) % 3), 3000);
    return () => clearInterval(id);
  }, [loadingMap]);
  const pillStat = pillStats[statIndex] ?? pillStats[0];

  const handleCityClick = useCallback(
    (city: CityDot) => {
      const isToggleOff =
        selectedCity?.cityName === city.cityName &&
        selectedCity?.stateName === city.stateName;

      setHighlightedCity(null);
      if (isToggleOff) {
        setSelectedCity(null);
      } else {
        setSelectedCity(city);
        setSelectedRegion(null);
        setSelectedArtist(null);
        setSelectedShop(null);
        ensureArtistsLoaded();
      }
    },
    [selectedCity, ensureArtistsLoaded]
  );

  const handleStateClick = useCallback(
    (stateName: string) => {
      // Find dots in this state
      const stateDots = cityDots.filter(
        d => norm(d.stateName) === norm(stateName)
      );
      if (stateDots.length === 0) return;

      // Calculate bounding box center and zoom
      const lats = stateDots.map(d => d.lat);
      const lngs = stateDots.map(d => d.lng);
      const centerLat = (Math.min(...lats) + Math.max(...lats)) / 2;
      const centerLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
      const latSpread = Math.max(...lats) - Math.min(...lats);
      const lngSpread = Math.max(...lngs) - Math.min(...lngs);
      const spread = Math.max(latSpread, lngSpread, 1);

      let zoom: number;
      if (spread > 30) zoom = 2;
      else if (spread > 15) zoom = 3;
      else if (spread > 8) zoom = 4;
      else if (spread > 3) zoom = 5;
      else zoom = 6;

      // Ensure we zoom past state cluster threshold to show city dots
      zoom = Math.max(zoom, 6);

      setSelectedCity(null);
      setSelectedRegion({ name: stateName, type: "state" });
      setSelectedCountry(stateDots[0].countryName);
      setSelectedArtist(null);
      setSelectedShop(null);
      setHighlightedCity(null);
      setFlyTo({ coordinates: [centerLng, centerLat], zoom });
      setFlyToKey(k => k + 1);
      ensureArtistsLoaded();
    },
    [cityDots, ensureArtistsLoaded]
  );

  // Zoom to a city from the region panel (stays on region view)
  const handleRegionCityClick = useCallback((city: CityDot) => {
    setHighlightedCity(city);
    setFlyTo({
      coordinates: [city.lng, city.lat],
      zoom: Math.max(6, 8),
      fitCityId: city.id,
    });
    setFlyToKey(k => k + 1);
  }, []);

  const handleBackgroundClick = useCallback(() => {
    setSelectedCity(null);
    setSelectedRegion(null);
  }, []);

  const handleClosePanel = useCallback(() => {
    setSelectedArtist(null);
    setSelectedShop(null);
    setSelectedCity(null);
    setSelectedRegion(null);
    setHighlightedCity(null);
  }, []);

  // Closing the docked search sidebar also clears any selected panel so the
  // map is unobstructed.
  const handleCloseSearchResults = useCallback(() => {
    setSearchResultsOpen(false);
    setShowAbout(false);
    handleClosePanel();
  }, [handleClosePanel]);

  // Brand logo toggles the About panel, closing the other left panels.
  const handleLogoClick = useCallback(() => {
    trackMapUi("about", showAbout ? "close" : "open");
    setSearchResultsOpen(false);
    setShowRecent(false);
    handleClosePanel();
    setShowAbout(prev => !prev);
  }, [handleClosePanel, showAbout]);

  // How the open artist/shop was reached, read by the view effects below.
  const listingEntryRef = useRef<ListingEntry>("city_list");

  // Artist rows live in the shop panel and the city/region lists.
  const handleArtistClick = useCallback(
    (artist: Artist) => {
      listingEntryRef.current = selectedShop
        ? "shop_panel"
        : selectedCity
          ? "city_list"
          : "region_list";
      setSelectedArtist(artist);
      setSelectedShop(null);
    },
    [selectedShop, selectedCity]
  );

  const handleShopClick = useCallback(
    (
      shop: {
        id: number;
        shop_name: string;
        slug?: string | null;
        created_at?: string | null;
      },
      entry?: ListingEntry
    ) => {
      if (!allArtists) return;
      listingEntryRef.current =
        entry ?? (selectedCity ? "city_list" : "region_list");
      // Find artists at this shop and shop metadata from location data
      let instagram: string | null = null;
      let cityName: string | null = null;
      let stateName: string | null = null;
      let countryName: string | null = null;
      const shopArtists: Artist[] = [];

      allArtists.forEach(artist => {
        const locations = artist.locations?.length ? artist.locations : [];
        for (const loc of locations) {
          if (loc.shop_id === shop.id) {
            if (!instagram && loc.shop_instagram_handle) {
              instagram = loc.shop_instagram_handle;
            }
            if (!cityName && loc.city_name) {
              cityName = loc.city_name;
              stateName = loc.state_name;
              countryName = loc.country_name;
            }
            shopArtists.push(artist);
            break;
          }
        }
      });

      const shopData: MapShopData = {
        id: shop.id,
        shop_name: shop.shop_name,
        slug: shop.slug,
        instagram_handle: instagram,
        city_name: cityName,
        state_name: stateName,
        country_name: countryName,
        created_at: shop.created_at,
        artists: shopArtists,
      };
      setSelectedShop(shopData);
      setSelectedArtist(null);

      // Fetch extra shop details (address, phone, website, contact)
      supabase
        .from("tattoo_shops")
        .select("address, phone_number, website_url, contact")
        .eq("id", shop.id)
        .single()
        .then(({ data }) => {
          if (data) {
            setSelectedShop(prev =>
              prev && prev.id === shop.id
                ? {
                    ...prev,
                    address: data.address || null,
                    phone_number: data.phone_number || null,
                    website_url: data.website_url || null,
                    contact: data.contact || null,
                  }
                : prev
            );
          }
        });
    },
    [allArtists, selectedCity]
  );

  const handleShopDotClick = useCallback(
    (shop: { id: number; shop_name: string }) =>
      handleShopClick(shop, "map_dot"),
    [handleShopClick]
  );

  // Helper: find a city dot for an artist by matching their city/state
  const findDotForArtist = useCallback(
    (artist: Artist): CityDot | undefined => {
      const locations = artist.locations?.length
        ? artist.locations
        : [
            {
              city_name: artist.city_name,
              state_name: artist.state_name,
            },
          ];
      for (const loc of locations) {
        const match = cityDots.find(
          d =>
            norm(d.cityName) === norm(loc.city_name) &&
            norm(d.stateName) === norm(loc.state_name)
        );
        if (match) return match;
      }
      return undefined;
    },
    [cityDots]
  );

  // Fly to a dot and open its panel
  const flyToDot = useCallback(
    (dot: CityDot) => {
      setSelectedCity(dot);
      setSelectedRegion(null);
      setFlyTo({ coordinates: [dot.lng, dot.lat], zoom: 6, fitCityId: dot.id });
      setFlyToKey(k => k + 1);
      ensureArtistsLoaded();
    },
    [ensureArtistsLoaded]
  );

  // Open the country-wide panel without moving the map (a map click already
  // fit-bounds to the country).
  const openCountryPanel = useCallback(
    (countryName: string) => {
      setSelectedCity(null);
      setSelectedArtist(null);
      setSelectedShop(null);
      setHighlightedCity(null);
      setSelectedCountry(countryName);
      setSelectedRegion({ name: countryName, type: "country" });
      ensureArtistsLoaded();
    },
    [ensureArtistsLoaded]
  );

  const handleCountrySelect = useCallback(
    (country: string | null) => {
      if (country) {
        openCountryPanel(country);
      } else {
        setSelectedCountry(null);
        setSelectedRegion(null);
      }
    },
    [openCountryPanel]
  );

  // One view event per artist/shop opened, however it was opened (dot, list,
  // search). Keyed on id: the shop panel re-sets the same shop with details.
  useEffect(() => {
    if (!selectedArtist) return;
    trackListingView({
      item_type: "artist",
      item_id: selectedArtist.id,
      item_name: selectedArtist.name,
      source: "map",
      entry: listingEntryRef.current,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedArtist?.id]);

  useEffect(() => {
    if (!selectedShop) return;
    trackListingView({
      item_type: "shop",
      item_id: selectedShop.id,
      item_name: selectedShop.shop_name,
      source: "map",
      entry: listingEntryRef.current,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedShop?.id]);

  // Country/state panels don't change the URL, so record them explicitly.
  useEffect(() => {
    if (!selectedRegion) return;
    trackRegionView({
      region_type: selectedRegion.type,
      region_name: selectedRegion.name,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRegion?.type, selectedRegion?.name]);

  const handleMapSearch = useCallback(
    (query: string) => {
      if (query.trim()) {
        // Same match the results panel uses, uncapped: 0 = a listing gap.
        const q = query.trim().toLowerCase();
        const resultsCount = suggestions.filter(s =>
          s.label.toLowerCase().includes(q)
        ).length;
        trackSearch({
          search_term: query.trim(),
          search_location: "map",
          results_count: resultsCount,
          has_results: resultsCount > 0,
        });
        setResultsQuery(query.trim());
        setSearchResultsOpen(true);
        setShowAbout(false);
        navigate(`/map?q=${encodeURIComponent(query.trim())}`, {
          replace: true,
        });
      }
    },
    [navigate, suggestions]
  );

  // Process an artist/shop suggestion against loaded artist data
  const processSuggestion = useCallback(
    (suggestion: Suggestion, artists: Artist[]) => {
      if (suggestion.type === "artist" && suggestion.id) {
        const artist = artists.find(a => a.id === suggestion.id);
        if (artist) {
          const dot = findDotForArtist(artist);
          if (dot) {
            // Fly to location but don't open the city panel
            setSelectedCity(null);
            setSelectedRegion(null);
            setSelectedShop(null);
            listingEntryRef.current = "search";
            setSelectedArtist(artist);
            setFlyTo({ coordinates: [dot.lng, dot.lat], zoom: 6, fitCityId: dot.id });
            setFlyToKey(k => k + 1);
            return true;
          }
        }
      }

      if (suggestion.type === "shop") {
        const artist = artists.find(a => {
          if (a.shop_name === suggestion.label) return true;
          return a.locations?.some(
            l => l.shop_name === suggestion.label
          );
        });
        if (artist) {
          const dot = findDotForArtist(artist);
          if (dot) {
            flyToDot(dot);
            setSelectedArtist(null);
            // TODO: set shop panel when shop data structure is available
            return true;
          }
        }
      }
      return false;
    },
    [findDotForArtist, flyToDot]
  );

  // When allArtists finishes loading, process any pending suggestion
  useEffect(() => {
    if (allArtists && pendingSuggestionRef.current) {
      const pending = pendingSuggestionRef.current;
      pendingSuggestionRef.current = null;
      processSuggestion(pending, allArtists);
    }
  }, [allArtists, processSuggestion]);

  const handleMapSelectSuggestion = useCallback(
    (suggestion: Suggestion) => {
      trackSearch({
        search_term: suggestion.label,
        search_location: "map_suggestion",
        has_results: true,
      });
      setResultsQuery(prevTypedRef.current || suggestion.label);
      setSearchResultsOpen(true);
      setShowAbout(false);
      if (suggestion.type === "artist" || suggestion.type === "shop") {
        if (allArtists) {
          if (processSuggestion(suggestion, allArtists)) return;
        } else {
          // Data not loaded yet — store and trigger load
          pendingSuggestionRef.current = suggestion;
          ensureArtistsLoaded();
          return;
        }
      }

      // Location suggestions — use URL param flow
      navigate(`/map?q=${encodeURIComponent(suggestion.label)}`, {
        replace: true,
      });
    },
    [navigate, allArtists, processSuggestion, ensureArtistsLoaded]
  );

  // Build subtitle for the panel
  const citySubtitle = selectedCity
    ? [selectedCity.stateName, getCountryAbbreviation(selectedCity.countryName)]
        .filter(p => p && p !== "N/A")
        .join(", ")
    : "";

  const regionSubtitle = selectedRegion
    ? selectedRegion.type === "state"
      ? getCountryAbbreviation(selectedCountry)
      : ""
    : "";

  const regionGroupBy: "city" | "state" =
    selectedRegion?.type === "country" && STATE_HAVING_COUNTRIES.has(selectedRegion.name)
      ? "state"
      : "city";

  // Results shown in the left sidebar. A selected city/region drives the list
  // (its artists + shops); otherwise fall back to name matches for the typed
  // query.
  const searchResults = useMemo(() => {
    const toArtistRows = (list: Artist[]): Suggestion[] => {
      const seen = new Set<number>();
      const rows: Suggestion[] = [];
      for (const a of list) {
        if (seen.has(a.id)) continue;
        seen.add(a.id);
        rows.push({
          label: a.name,
          type: "artist",
          detail: a.instagram_handle ? `@${a.instagram_handle}` : "",
          id: a.id,
        });
      }
      return rows;
    };
    const toShopRows = (
      list: { id: number; shop_name: string }[]
    ): Suggestion[] => list.map(s => ({ label: s.shop_name, type: "shop", id: s.id }));

    if (selectedCity) return [...toArtistRows(cityArtists), ...toShopRows(cityShops)];
    if (selectedRegion)
      return [...toArtistRows(regionArtists), ...toShopRows(regionShops)];

    const q = resultsQuery.trim().toLowerCase();
    if (!q) return [];
    return suggestions
      .filter(s => s.label.toLowerCase().includes(q))
      .slice(0, 60);
  }, [
    selectedCity,
    selectedRegion,
    cityArtists,
    cityShops,
    regionArtists,
    regionShops,
    resultsQuery,
    suggestions,
  ]);

  // Whether any panel is showing
  const hasPanel = !!(selectedCity || selectedRegion || selectedArtist || selectedShop);

  // Opening any detail panel closes the Recent sidebar (single focus at a time).
  useEffect(() => {
    if (hasPanel && !searchResultsOpen) {
      setShowRecent(false);
      setShowAbout(false);
    }
  }, [hasPanel, searchResultsOpen]);

  // Instagram is the primary action — on mobile, pin it to the bottom for the
  // artist/shop panels so it stays put while the card scrolls behind it.
  const mobileIgHandle =
    selectedArtist?.instagram_handle || selectedShop?.instagram_handle || null;

  const { sheetRef, handleRef, isDragging } = useBottomSheet({
    onDismiss: () => {
      handleClosePanel();
      setShowRecent(false);
      setShowAbout(false);
    },
    isOpen: (hasPanel || showRecent || showAbout) && isMobile,
    // Artist/shop cards are short + have a pinned footer, so open them taller
    // (half) so the footer sits under the content instead of overlapping the
    // peek. City/region lists stay at peek.
    initialSnap:
      selectedArtist || selectedShop || showRecent || showAbout
        ? "half"
        : "peek",
  });

  return (
    <div className={styles.container}>
      <IntroModal
        open={showMapIntro}
        onClose={dismissMapIntro}
        title="The map's still a beta"
        buttonLabel="Let's go"
      >
        <p>
          Hey, this thing&rsquo;s still a beta and I&rsquo;m working out the
          kinks. Poke around, and cut it some slack if something&rsquo;s janky.
        </p>
      </IntroModal>
      <div className={styles.mapOverlay}>
        <div className={styles.overlaySearch}>
          <SearchBar
            size="compact"
            brand
            onSearch={handleMapSearch}
            suggestions={suggestions}
            onSelectSuggestion={handleMapSelectSuggestion}
            onValueChange={q => {
              prevTypedRef.current = typedRef.current;
              typedRef.current = q;
              setSearchActive(q.trim().length > 0);
            }}
            onClear={handleCloseSearchResults}
            onLogoClick={handleLogoClick}
            placeholder="Search the directory…"
          />
        {!searchActive && (
          <button
            type="button"
            className={`${styles.searchStatsPill} ${
              showRecent || showAbout ? styles.searchStatsPillOpen : ""
            }`}
            onClick={() => {
              if (showAbout) {
                setShowAbout(false);
                return;
              }
              handleClosePanel();
              setSearchResultsOpen(false);
              trackMapUi("stats_panel", showRecent ? "close" : "open");
              setShowRecent(prev => !prev);
            }}
            aria-expanded={showRecent || showAbout}
            aria-label={
              showRecent || showAbout
                ? "Close panel"
                : "Directory stats and recent activity"
            }
          >
            {showRecent || showAbout ? (
              <CloseIcon className={styles.pillCloseIcon} />
            ) : loadingMap ? (
              <span className={styles.rotatingStat}>…</span>
            ) : (
              <span key={statIndex} className={styles.rotatingStat}>
                {pillStat.n.toLocaleString()}
                <span className={styles.rotatingUnit}> {pillStat.label}</span>
              </span>
            )}
          </button>
        )}
        </div>
        <FilterButton
          value={resultFilter}
          onChange={next => {
            trackMapUi(
              "filter",
              [
                next.artists && "artists",
                next.shops && "shops",
                next.saved && showSaved && "saved",
              ]
                .filter(Boolean)
                .join("+")
            );
            setResultFilter(next);
          }}
          showSaved={showSaved}
        />
      </div>
      {accountsEnabled && (
        <Sentry.ErrorBoundary
          fallback={<></>}
          beforeCapture={scope => scope.setTag("area", "account")}
        >
          <div className={styles.accountOverlay}>
            <AccountButton
              name={user ? user.user_metadata?.name || user.email || null : null}
              isOpen={accountPanelOpen}
              onClick={() => {
                if (!user) {
                  setAuthModalOpen(true);
                } else {
                  setAccountPanelOpen(open => !open);
                }
              }}
            />
          </div>
          {accountPanelOpen && user && !isMobile && (
            <div className={styles.rightPanel}>
              <AccountPanel onClose={() => setAccountPanelOpen(false)} />
            </div>
          )}
          <AuthModal
            isOpen={authModalOpen}
            onClose={() => setAuthModalOpen(false)}
          />
        </Sentry.ErrorBoundary>
      )}
      <MapView
        cityData={mapCityDots}
        loading={loadingMap}
        onCountrySelect={handleCountrySelect}
        onCityClick={handleCityClick}
        onStateClick={handleStateClick}
        selectedCity={selectedCity}
        highlightedCity={highlightedCity}
        flyTo={flyTo}
        flyToKey={flyToKey}
        onBackgroundClick={handleBackgroundClick}
        panelOpen={hasPanel}
        shops={mapShopDots}
        onShopClick={handleShopDotClick}
        markerFilter={{ artists: resultFilter.artists, shops: resultFilter.shops }}
      />

      {/* Docked detail panel — search results, map-dot selections, artist/shop */}
      {(searchResultsOpen || hasPanel) && !isMobile && (
        <div className={`${styles.leftPanel} ${styles.searchResultsLayer}`}>
          {selectedArtist ? (
            <MapArtistPanel
              artist={selectedArtist}
              heroInset
              showBackButton
              onClose={() => setSelectedArtist(null)}
              onRequireAuth={() => setAuthModalOpen(true)}
            />
          ) : selectedShop ? (
            <MapShopPanel
              shop={selectedShop}
              heroInset
              showBackButton
              onClose={() => setSelectedShop(null)}
              onArtistClick={handleArtistClick}
              onRequireAuth={() => setAuthModalOpen(true)}
            />
          ) : selectedCity ? (
            <MapDetailPanel
              title={selectedCity.cityName}
              subtitle={citySubtitle}
              variant="city"
              artists={cityArtists}
              shops={cityShops}
              loading={loadingArtists}
              onClose={handleCloseSearchResults}
              heroInset
              hideClose={searchResultsOpen}
              onArtistClick={handleArtistClick}
              onShopClick={handleShopClick}
              onRequireAuth={() => setAuthModalOpen(true)}
            />
          ) : selectedRegion ? (
            <MapDetailPanel
              title={selectedRegion.name}
              subtitle={regionSubtitle}
              variant="region"
              artists={regionArtists}
              shops={regionShops}
              cityDots={regionCityDots}
              loading={loadingArtists}
              onClose={handleCloseSearchResults}
              heroInset
              hideClose={searchResultsOpen}
              onCityClick={handleRegionCityClick}
              onArtistClick={handleArtistClick}
              onShopClick={handleShopClick}
              groupBy={regionGroupBy}
              onStateClick={handleStateClick}
              onRequireAuth={() => setAuthModalOpen(true)}
            />
          ) : (
            <div className={styles.searchResultsBody}>
              {searchResults.length === 0 ? (
                <p className={styles.searchResultsEmpty}>No matches</p>
              ) : (
                <ul className={styles.searchResultsList} role="listbox">
                  {searchResults.map((s, i) => (
                    <SuggestionItem
                      key={`${s.type}-${s.id ?? s.label}-${i}`}
                      suggestion={s}
                      showTypeBadge
                      onSelect={handleMapSelectSuggestion}
                    />
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {/* Stats + recent activity — left-docked, same shell as search results */}
      {showRecent && !isMobile && (
        <div className={styles.leftPanel}>
          <div className={styles.statsBody}>
            {statsBlock}
            <RecentlyAdded limit={30} fill />
          </div>
        </div>
      )}

      {/* About panel — opened from the brand logo, same left-docked shell */}
      {showAbout && !isMobile && (
        <div className={styles.leftPanel}>
          <div className={styles.aboutBody}>
            <AboutContent />
          </div>
        </div>
      )}

      {/* Mobile bottom sheet */}
      {(hasPanel || showRecent || showAbout) && isMobile && (
        <>
          <div
            className={`${styles.mobileSheet} ${
              showAbout || showRecent ? styles.mobileSheetPlain : ""
            }`}
            ref={sheetRef}
          >
            <div className={styles.dragHandleArea} ref={handleRef}>
              <div className={styles.dragHandleBar} />
            </div>
            <div
              className={`${styles.mobileSheetContent} ${mobileIgHandle ? styles.withIgBar : ""} ${showAbout || showRecent ? styles.mobilePadded : ""}`}
              style={{ overflowY: isDragging ? "hidden" : "auto" }}
            >
              {showAbout ? (
                <AboutContent />
              ) : showRecent ? (
                <>
                  {statsBlock}
                  <RecentlyAdded limit={30} fill />
                </>
              ) : selectedArtist ? (
                <MapArtistPanel
                  artist={selectedArtist}
                  onClose={() => setSelectedArtist(null)}
                  showBackButton
                  onRequireAuth={() => setAuthModalOpen(true)}
                />
              ) : selectedShop ? (
                <MapShopPanel
                  shop={selectedShop}
                  onClose={() => setSelectedShop(null)}
                  showBackButton
                  onArtistClick={handleArtistClick}
                  onRequireAuth={() => setAuthModalOpen(true)}
                />
              ) : selectedCity ? (
                <MapDetailPanel
                  title={selectedCity.cityName}
                  subtitle={citySubtitle}
                  variant="city"
                  artists={cityArtists}
                  shops={cityShops}
                  loading={loadingArtists}
                  onClose={handleClosePanel}
                  onArtistClick={handleArtistClick}
                  onShopClick={handleShopClick}
                  onRequireAuth={() => setAuthModalOpen(true)}
                />
              ) : selectedRegion ? (
                <MapDetailPanel
                  title={selectedRegion.name}
                  subtitle={regionSubtitle}
                  variant="region"
                  artists={regionArtists}
                  shops={regionShops}
                  cityDots={regionCityDots}
                  loading={loadingArtists}
                  onClose={handleClosePanel}
                  onCityClick={handleRegionCityClick}
                  onArtistClick={handleArtistClick}
                  onShopClick={handleShopClick}
                  groupBy={regionGroupBy}
                  onStateClick={handleStateClick}
                  onRequireAuth={() => setAuthModalOpen(true)}
                />
              ) : null}
            </div>
          </div>
          {mobileIgHandle && (
            <a
              className={styles.mobileIgBar}
              href={`https://instagram.com/${mobileIgHandle}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              View on Instagram
            </a>
          )}
        </>
      )}
    </div>
  );
}
