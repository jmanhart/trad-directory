import {
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
  memo,
} from "react";
import MapGL, {
  Source,
  Layer,
  MapRef,
} from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  MAP_STYLE,
  WORLD_GEO_URL,
  useGeoJSON,
} from "./mapPrimitives";
import type { MapLayerMouseEvent, ViewStateChangeEvent } from "react-map-gl";
import useIsMobile from "../../hooks/useIsMobile";
import styles from "./MapView.module.css";
import { flags } from "../../lib/flags";
import {
  trackMapEngaged,
  trackMapReady,
  trackMapUi,
} from "../../utils/analytics";
import { recordMapReady } from "../../utils/sentry";

// City-tier zoom threshold (MapLibre zoom level)
const ZOOM_CITY = 6.5;

// Default opening camera for the 3D globe (US-centered overview). Geo may
// rotate it to the visitor's region at the same zoom.
const DEFAULT_CENTER: [number, number] = [-97, 39];
const DEFAULT_ZOOM = 2.6;

// Respect the OS "reduce motion" preference: collapse camera animation
// durations to 0 so flyTo/easeTo jump rather than sweep (vestibular safety).
const animMs = (ms: number): number =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ? 0
    : ms;

// City/shop dot layers, bottom→top. The OSM vector-tile road/water layers mount
// asynchronously (after these dots), so they can land on top; we re-raise this
// overlay to the top on every map idle to keep dots above roads.
const OVERLAY_LAYER_IDS = [
  "clusters-shadow",
  "clusters",
  "cluster-count",
  "cluster-label",
  "unclustered-shadow",
  "unclustered",
  "unclustered-count",
  "unclustered-label",
  "unclustered-hit",
  "shop-clusters-shadow",
  "shop-clusters",
  "shop-cluster-count",
  "shop-unclustered-shadow",
  "shop-unclustered",
  "shop-unclustered-icon",
  "shop-unclustered-count",
  "shop-unclustered-label",
  "shop-unclustered-hit",
];


// Countries whose artist data is rich enough to drill down to individual
// states/provinces (state clustering on the map + state breadcrumb in the
// panel). Single source of truth, also imported by MapPage.
export const STATE_HAVING_COUNTRIES = new Set([
  "United States",
  "Canada",
  "Australia",
]);

// Panel-aware padding for map zoom/fit operations
const PANEL_WIDTH = 400; // 340px panel + gap + breathing room

function getMapPadding(opensPanel = true) {
  const isDesktop = window.innerWidth > 767;
  if (isDesktop) {
    return { top: 80, bottom: 50, left: PANEL_WIDTH, right: 50 };
  }
  // Mobile: reserve room for the bottom sheet's peek height (~33vh, matching
  // useBottomSheet SNAP_HEIGHTS.peek) so a selected dot isn't centered behind
  // the sheet — but only when this navigation opens a panel. Pure cluster-zoom
  // exploration keeps the target centered in the full viewport.
  const bottom = opensPanel ? Math.round(window.innerHeight * 0.33) + 24 : 50;
  return { top: 50, bottom, left: 50, right: 50 };
}

export interface CityDot {
  id?: number;
  cityName: string;
  stateName: string | null;
  countryName: string | null;
  continent: string | null;
  lat: number;
  lng: number;
  artistCount: number;
  shopCount: number;
  unshoppedCount: number;
}

export interface ShopPin {
  id: number;
  cityId: number;
  shopName: string;
  lat: number;
  lng: number;
  artistCount: number;
}

interface MapViewProps {
  cityData: CityDot[];
  loading?: boolean;
  onCountrySelect?: (countryName: string | null) => void;
  onCityClick?: (city: CityDot) => void;
  onStateClick?: (stateName: string) => void;
  selectedCity?: CityDot | null;
  highlightedCity?: CityDot | null;
  flyTo?: {
    coordinates: [number, number];
    zoom: number;
    fitCityId?: number;
  } | null;
  flyToKey?: number;
  onBackgroundClick?: () => void;
  /** Whether any detail panel/card is currently open (drives recenter-on-close). */
  panelOpen?: boolean;
  /** Shops with geocoded coordinates — dropped as pins at city zoom. */
  shops?: ShopPin[];
  onShopClick?: (shop: {
    id: number;
    shop_name: string;
    slug?: string | null;
  }) => void;
  /** Which result types to show on the map. Both on = everything (default). */
  markerFilter?: { artists: boolean; shops: boolean };
}

// Perceptual (~sqrt) radius ramp — area grows with count but with diminishing
// returns so a mega-cluster doesn't swallow the map. `prop` is the summed count
// field ("artists" on clusters, "artistCount" on individual city points).
const dotRadius = (prop: string) =>
  [
    "interpolate",
    ["linear"],
    ["sqrt", ["max", ["get", prop], 1]],
    1, 7,
    2.5, 11,
    5, 16,
    9, 22,
    16, 30,
    26, 40,
  ] as unknown as number;

// Single, consistent fill for every city dot/cluster so they all read as
// tappable markers — count is carried by size + the printed number, not color
// (the old light→dark ramp made low-count dots look faded/disabled on the tan
// map). Matches --map-marker-bg-active.
const CITY_DOT_COLOR = "#c2410c";

// Shops (dots, count badges, and name labels) stay hidden at world/region zoom
// so the overview reads as city dots only, then snap to FULL opacity as soon as
// you're into a metro -- no half-transparent markers hanging around mid-zoom.
const SHOP_FADE_CIRCLE = [
  "interpolate", ["linear"], ["zoom"], 9, 0, 9.5, 1,
] as unknown as number;
const SHOP_FADE_TEXT = [
  "interpolate", ["linear"], ["zoom"], 9, 0, 9.5, 1,
] as unknown as number;

// Subtle drop shadow beneath every dot: a dark, blurred, same-size circle
// nudged a couple pixels down in viewport space so it reads as a soft shadow.
const SHADOW_COLOR = "#1b1206";
const SHADOW_BLUR = 0.5;
const SHADOW_TRANSLATE: [number, number] = [0, 2];
const SHADOW_OPACITY = 0.22;
// Shop shadows fade in with their dots (same zoom band) up to a lower peak.
const SHOP_FADE_SHADOW = [
  "interpolate", ["linear"], ["zoom"], 9, 0, 9.5, SHADOW_OPACITY,
] as unknown as number;
// Shop dot radii, shared by each dot and its shadow layer so they line up.
const shopClusterRadius = [
  "interpolate", ["linear"], ["get", "point_count"], 2, 12, 10, 22, 30, 32,
] as unknown as number;
const shopPinRadius = flags.shopArtists
  ? ([
      "interpolate", ["linear"], ["sqrt", ["max", ["get", "artistCount"], 1]],
      1, 8, 2, 10, 4, 14, 7, 18,
    ] as unknown as number)
  : ([
      // Grow with zoom so a shop reads as a small overview dot far out and a
      // tappable, glyph-sized marker at street level.
      "interpolate", ["linear"], ["zoom"], 11, 7, 14, 11, 17, 16,
    ] as unknown as number);

// White house/shop glyph (reused from the filter's shopsIcon), stamped on each
// shop pin at street zoom. Registered as a map image in onLoad and drawn by the
// shop-unclustered-icon symbol layer.
const SHOP_GLYPH_URI =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 40 40" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M4.97 12.7062C4.67762 12.889 4.5 13.2095 4.5 13.5542V35C4.5 35.5523 4.94772 36 5.5 36H14.5C15.0523 36 15.5 35.5523 15.5 35V22C15.5 21.4477 15.9477 21 16.5 21H25C25.5523 21 26 21.4477 26 22V35C26 35.5523 26.4477 36 27 36H35.5C36.0523 36 36.5 35.5523 36.5 35V13.5542C36.5 13.2095 36.3224 12.889 36.03 12.7062L21.03 3.33125C20.7057 3.12858 20.2943 3.12858 19.97 3.33125L4.97 12.7062Z" stroke="#ffffff" stroke-width="3" stroke-linejoin="bevel"/></svg>`
  );

// City aggregate dots carry the whole city's artist count when zoomed out (no
// shop pins visible yet). As shop pins fade in (zoom CITY_Z_OUT -> CITY_Z_IN),
// the city dot hands its shopped artists over to those pins and shrinks to the
// "remainder": artists NOT pinned to a shown shop (shopless, or at a shop not
// yet geocoded). City dot + its shop pins therefore always sum to the true city
// total, with no artist counted twice. When the remainder is 0 the city dot
// shrinks away entirely and the shop pins stand alone.
const CITY_Z_OUT = 9;
const CITY_Z_IN = 11;
const cityHasRemainder = [">", ["get", "unshoppedCount"], 0];
// Radius morphs total -> remainder across the shop-pin fade band. The selected
// city (the one you clicked) is pinned to its full total so focusing a city
// never shrinks its own dot away -- even when its remainder is 0.
// NOTE: a ["zoom"] expression must stay at the top level of a step/interpolate;
// it cannot be nested inside a ["case"], so the isSelected branch lives in the
// per-stop OUTPUT values instead (MapLibre drops the whole layer otherwise).
// When flags.shopArtists is off, shop pins carry no artist counts, so the city
// dot always shows its full artist total (no remainder handoff). When on, the
// dot morphs total -> remainder across the shop-pin fade band (see above).
const cityRadius = flags.shopArtists
  ? ([
      "interpolate",
      ["linear"],
      ["zoom"],
      CITY_Z_OUT, dotRadius("artistCount"),
      CITY_Z_IN, [
        "case",
        ["get", "isSelected"], dotRadius("artistCount"),
        cityHasRemainder, dotRadius("unshoppedCount"),
        0,
      ],
    ] as unknown as number)
  : (dotRadius("artistCount") as unknown as number);
// Number flips total -> remainder once, mid-band; the selected city stays total.
const cityCountField = flags.shopArtists
  ? ([
      "step",
      ["zoom"],
      ["to-string", ["get", "artistCount"]],
      10, [
        "case",
        ["get", "isSelected"], ["to-string", ["get", "artistCount"]],
        ["to-string", ["get", "unshoppedCount"]],
      ],
    ] as unknown as string)
  : (["to-string", ["get", "artistCount"]] as unknown as string);
// Hide the number at close zoom when there's no remainder (selected city keeps it).
const cityCountOpacity = flags.shopArtists
  ? ([
      "step",
      ["zoom"],
      1,
      10, ["case", ["get", "isSelected"], 1, cityHasRemainder, 1, 0],
    ] as unknown as number)
  : (1 as unknown as number);
// Keep the city name while its dot is visible (always for the selected city).
const cityLabelOpacity = flags.shopArtists
  ? ([
      "step",
      ["zoom"],
      1,
      CITY_Z_IN, ["case", ["get", "isSelected"], 1, cityHasRemainder, 1, 0],
    ] as unknown as number)
  : (1 as unknown as number);

// Inner component with map logic
function MapInner({
  cityData,
  onCountrySelect,
  onCityClick,
  flyTo,
  flyToKey = 0,
  onBackgroundClick,
  panelOpen,
  shops = [],
  onShopClick,
  selectedCity,
  loading,
  markerFilter = { artists: true, shops: true },
}: MapViewProps) {
  const isMobile = useIsMobile();
  const mapRef = useRef<MapRef>(null);

  // Result filter: which marker types show, and whether city dots re-count by
  // shops. "Only shops" sizes/labels each dot by shopCount and hides zero-shop
  // cities; shop pins appear whenever shops are enabled. Layer filters stay
  // inline (contextual typing); the sizing/count expressions live here.
  const onlyShops = markerFilter.shops && !markerFilter.artists;
  const showShopPins = markerFilter.shops;
  const cityRadiusF = onlyShops ? dotRadius("shopCount") : cityRadius;
  const clusterRadiusF = onlyShops ? dotRadius("shops") : dotRadius("artists");
  const cityCountFieldF = onlyShops
    ? (["to-string", ["get", "shopCount"]] as unknown as string)
    : cityCountField;
  const clusterCountF = onlyShops
    ? (["to-string", ["get", "shops"]] as unknown as string)
    : (["to-string", ["get", "artists"]] as unknown as string);
  const cityCountOpacityF = onlyShops ? 1 : cityCountOpacity;
  const cityLabelOpacityF = onlyShops ? 1 : cityLabelOpacity;

  // Approximate visitor location (Vercel edge geo, no permission prompt) used
  // to rotate the opening globe to the user's region at the same overview zoom.
  const geoTargetRef = useRef<[number, number] | null>(null);
  const geoAppliedRef = useRef(false);
  const mapLoadedRef = useRef(false);

  const applyGeoStart = useCallback(() => {
    if (
      geoAppliedRef.current ||
      !geoTargetRef.current ||
      !mapLoadedRef.current ||
      !mapRef.current
    )
      return;
    geoAppliedRef.current = true;
    mapRef.current.easeTo({
      center: geoTargetRef.current,
      zoom: DEFAULT_ZOOM,
      duration: animMs(1400),
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    const base = import.meta.env.VITE_API_URL || "/api";
    fetch(`${base}/geo`)
      .then(r => (r.ok ? r.json() : null))
      .then((geo: unknown) => {
        if (cancelled || !geo || typeof geo !== "object") return;
        const g = geo as { lat?: unknown; lng?: unknown };
        if (typeof g.lat !== "number" || typeof g.lng !== "number") return;
        const lat = Math.max(-55, Math.min(65, g.lat));
        geoTargetRef.current = [g.lng, lat];
        applyGeoStart();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [applyGeoStart]);

  // Tooltip
  const tooltipRef = useRef<HTMLDivElement>(null);
  const tooltipDataRef = useRef<{
    name: string;
    stateName?: string | null;
    countryName?: string | null;
    artistCount: number;
    shopCount: number;
    isShop?: boolean;
  } | null>(null);
  const [tooltipData, setTooltipData] = useState<{
    name: string;
    stateName?: string | null;
    countryName?: string | null;
    artistCount: number;
    shopCount: number;
    isShop?: boolean;
  } | null>(null);

  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const zoomRef = useRef(DEFAULT_ZOOM);

  // Load GeoJSON data
  const worldGeoJSON = useGeoJSON(WORLD_GEO_URL, "countries");
  // State/province boundaries render from a self-hosted PMTiles vector tileset
  // (US states + Canada + Australia, one "states" layer) — per-zoom LOD keeps
  // coastlines crisp on zoom-in while only loading visible tiles.

  // Keep the live zoom in a ref every frame (cheap), but only trigger a React
  // re-render when zoom crosses a threshold that changes what renders: the
  // reset button (> 1.8) and the interactive shop layers (>= 9.5). Calling
  // setZoom on every zoom frame reconciled the whole layer tree each frame —
  // the main source of pinch/fly jank on mobile.
  const syncTier = useCallback((z: number) => {
    zoomRef.current = z;
    setZoom(prev => {
      const crossed = (prev > 1.8) !== (z > 1.8) || (prev >= 9.5) !== (z >= 9.5);
      return crossed ? z : prev;
    });
  }, []);

  // Keep the dot overlay above the async-loaded OSM road/water layers. Cheap
  // getLayersOrder guard so we only reorder when something landed on top.
  const raiseOverlay = useCallback(() => {
    const m = mapRef.current?.getMap();
    if (!m) return;
    const present = OVERLAY_LAYER_IDS.filter(id => m.getLayer(id));
    if (present.length === 0) return;
    const order = m.getLayersOrder();
    if (order[order.length - 1] === present[present.length - 1]) return;
    for (const id of present) m.moveLayer(id);
  }, []);

  // Handle map zoom changes
  const handleZoom = useCallback(
    (e: ViewStateChangeEvent) => {
      // The globe lets wheel/buttons overshoot minZoom, so hard-cap zoom-out
      // at the default so the opening framing is the most zoomed-out state.
      if (e.viewState.zoom < DEFAULT_ZOOM) {
        mapRef.current?.setZoom(DEFAULT_ZOOM);
        return;
      }
      syncTier(e.viewState.zoom);
    },
    [syncTier]
  );

  // Fit the viewport to a city's shop pins so the individual dots are framed
  // (used by both map-dot clicks and search/deep-link selection). Falls back to
  // a fixed city-detail zoom when the city has no geocoded shops.
  const fitCityShops = useCallback(
    (cityId: number | null | undefined, center: [number, number]) => {
      if (!mapRef.current) return;
      const cityShops =
        cityId != null ? shops.filter(s => s.cityId === cityId) : [];
      if (cityShops.length > 0) {
        let minLng = center[0],
          maxLng = center[0],
          minLat = center[1],
          maxLat = center[1];
        cityShops.forEach(s => {
          if (s.lng < minLng) minLng = s.lng;
          if (s.lng > maxLng) maxLng = s.lng;
          if (s.lat < minLat) minLat = s.lat;
          if (s.lat > maxLat) maxLat = s.lat;
        });
        mapRef.current.fitBounds(
          [
            [minLng, minLat],
            [maxLng, maxLat],
          ],
          { padding: getMapPadding(), duration: animMs(1000), maxZoom: 13 }
        );
        const span = Math.max(maxLng - minLng, maxLat - minLat, 0.02);
        const estimatedZoom = Math.min(Math.log2(360 / span) + 0.5, 13);
        syncTier(Math.max(estimatedZoom, ZOOM_CITY));
      } else {
        const zoom = 10.5;
        mapRef.current.flyTo({
          center,
          zoom,
          duration: animMs(1000),
          padding: getMapPadding(),
        });
        syncTier(zoom);
      }
    },
    [shops, syncTier]
  );

  // Fly-to effect
  useEffect(() => {
    if (flyToKey > 0 && flyTo && mapRef.current) {
      if (flyTo.fitCityId != null) {
        fitCityShops(flyTo.fitCityId, flyTo.coordinates);
      } else {
        // Convert old d3-zoom levels to MapLibre zoom levels
        // Old zoom 6 ≈ MapLibre zoom 6.5, old zoom 1 ≈ MapLibre 1.5
        const mlZoom = flyTo.zoom * 1.1;
        mapRef.current.flyTo({
          center: flyTo.coordinates,
          zoom: mlZoom,
          duration: animMs(1200),
          padding: getMapPadding(),
        });
        syncTier(mlZoom);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyToKey]);

  // Recenter-on-close: while a panel is open the map carries a large left
  // padding (PANEL_WIDTH) that shifts the globe to the right so it clears the
  // card. When the last panel closes, glide that padding back to zero so the
  // globe eases back to center. Kept slow/eased so it reads as a subtle settle,
  // not a jump.
  const prevPanelOpenRef = useRef(false);
  useEffect(() => {
    if (prevPanelOpenRef.current && !panelOpen && mapRef.current) {
      mapRef.current.easeTo({
        padding: { top: 0, bottom: 0, left: 0, right: 0 },
        duration: animMs(650),
      });
    }
    prevPanelOpenRef.current = !!panelOpen;
  }, [panelOpen]);

  // Move tooltip via DOM
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (tooltipRef.current && tooltipDataRef.current) {
      tooltipRef.current.style.left = `${e.clientX + 12}px`;
      tooltipRef.current.style.top = `${e.clientY - 12}px`;
    }
  }, []);

  // Zoom controls
  const [projection, setProjection] = useState<"globe" | "mercator">(
    "globe"
  );
  const handleToggleProjection = useCallback(() => {
    trackMapUi("projection", projection === "globe" ? "2d" : "3d");
    setProjection(prev => {
      const next = prev === "globe" ? "mercator" : "globe";
      mapRef.current?.getMap().setProjection({ type: next });
      return next;
    });
  }, [projection]);

  const handleZoomIn = useCallback(() => {
    trackMapUi("zoom_in");
    mapRef.current?.zoomIn({ duration: animMs(300) });
  }, []);

  const handleZoomOut = useCallback(() => {
    trackMapUi("zoom_out");
    mapRef.current?.zoomOut({ duration: animMs(300) });
  }, []);

  const handleReset = useCallback(() => {
    trackMapUi("reset_view");
    mapRef.current?.flyTo({
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      bearing: 0,
      pitch: 0,
      duration: animMs(800),
    });
    syncTier(DEFAULT_ZOOM);
    onCountrySelect?.(null);
  }, [onCountrySelect, syncTier]);

  // Only real gestures carry an originalEvent; flyTo/fitBounds animations and
  // the zoom buttons don't, so this counts the visitor touching the map.
  const handleMoveStart = useCallback((e: ViewStateChangeEvent) => {
    const oe = e.originalEvent;
    if (!oe) return;
    const pinch = "touches" in oe && oe.touches.length > 1;
    trackMapEngaged(oe.type === "wheel" || pinch ? "zoom" : "drag");
  }, []);

  // First idle with city data = the map is drawn with its dots: report load
  // time once. React Router keeps the history index in history.state; 0 means
  // the map is where this visit started, so time it from page load.
  const mountedAtRef = useRef(performance.now());
  const readyReportedRef = useRef(false);
  const handleIdle = useCallback(() => {
    raiseOverlay();
    if (readyReportedRef.current || cityData.length === 0) return;
    readyReportedRef.current = true;
    const landing = (window.history.state?.idx ?? 0) === 0;
    const startMs = landing ? 0 : mountedAtRef.current;
    trackMapReady({
      load_ms: Math.round(performance.now() - startMs),
      landing,
    });
    recordMapReady(startMs, landing);
  }, [raiseOverlay, cityData.length]);

  // Handle clicks on the map layers (countries, states)
  const handleMapClick = useCallback(
    (e: MapLayerMouseEvent) => {
      trackMapEngaged("click");
      const feat = e.features?.[0];
      // Normalize the invisible "-hit" tap-target layers to their visual
      // counterpart so the switch below treats a ring tap like a dot tap.
      const layerId = feat?.layer?.id?.replace(/-hit$/, "");

      // Dot-density: cluster click expands to the next zoom; city point opens
      // the panel and fits the viewport to that city's shops.
      if (layerId === "clusters") {
        const clusterId = feat.properties?.cluster_id;
        const geom = feat.geometry;
        if (geom.type !== "Point") return;
        const coords: [number, number] = [
          geom.coordinates[0],
          geom.coordinates[1],
        ];
        // maplibre types getSource as the Source union; narrow to the clustered
        // GeoJSON source's runtime clustering API.
        // One tap: zoom to frame ALL the cities inside this cluster (its
        // leaves), instead of nudging down one split level at a time.
        const src = mapRef.current?.getSource("city-points") as
          | {
              getClusterLeaves: (
                id: number,
                limit: number,
                offset: number
              ) => Promise<
                { geometry: { coordinates: [number, number] } }[]
              >;
            }
          | undefined;
        if (src && clusterId != null) {
          src
            .getClusterLeaves(clusterId, 1000, 0)
            .then(leaves => {
              let minLng = Infinity,
                minLat = Infinity,
                maxLng = -Infinity,
                maxLat = -Infinity;
              for (const f of leaves) {
                const [lng, lat] = f.geometry.coordinates;
                if (lng < minLng) minLng = lng;
                if (lng > maxLng) maxLng = lng;
                if (lat < minLat) minLat = lat;
                if (lat > maxLat) maxLat = lat;
              }
              if (!Number.isFinite(minLng) || (minLng === maxLng && minLat === maxLat)) {
                mapRef.current?.easeTo({
                  center: coords,
                  zoom: Math.max(zoomRef.current + 2, ZOOM_CITY + 1),
                  duration: animMs(600),
                });
                return;
              }
              mapRef.current?.fitBounds(
                [
                  [minLng, minLat],
                  [maxLng, maxLat],
                ],
                { padding: getMapPadding(false), maxZoom: 11, duration: animMs(700) }
              );
            })
            .catch(() => {});
        }
        return;
      }
      if (layerId === "unclustered") {
        const p = feat.properties || {};
        const geom = feat.geometry;
        if (geom.type !== "Point") return;
        const coords: [number, number] = [
          geom.coordinates[0],
          geom.coordinates[1],
        ];
        const city: CityDot = {
          id: p.cityId,
          cityName: p.cityName,
          stateName: p.stateName ?? null,
          countryName: p.countryName ?? null,
          continent: null,
          lat: coords[1],
          lng: coords[0],
          artistCount: p.artistCount,
          shopCount: p.shopCount,
          unshoppedCount: 0,
        };
        fitCityShops(city.id, coords);
        onCityClick?.(city);
        return;
      }
      if (layerId === "shop-clusters") {
        const clusterId = feat.properties?.cluster_id;
        const geom = feat.geometry;
        if (geom.type !== "Point") return;
        const coords: [number, number] = [
          geom.coordinates[0],
          geom.coordinates[1],
        ];
        const src = mapRef.current?.getSource("shop-points") as
          | {
              getClusterLeaves: (
                id: number,
                limit: number,
                offset: number
              ) => Promise<
                { geometry: { coordinates: [number, number] } }[]
              >;
            }
          | undefined;
        if (src && clusterId != null) {
          src
            .getClusterLeaves(clusterId, 1000, 0)
            .then(leaves => {
              let minLng = Infinity,
                minLat = Infinity,
                maxLng = -Infinity,
                maxLat = -Infinity;
              for (const f of leaves) {
                const [lng, lat] = f.geometry.coordinates;
                if (lng < minLng) minLng = lng;
                if (lng > maxLng) maxLng = lng;
                if (lat < minLat) minLat = lat;
                if (lat > maxLat) maxLat = lat;
              }
              if (!Number.isFinite(minLng) || (minLng === maxLng && minLat === maxLat)) {
                mapRef.current?.easeTo({
                  center: coords,
                  zoom: Math.max(zoomRef.current + 2, 13),
                  duration: animMs(600),
                });
                return;
              }
              mapRef.current?.fitBounds(
                [
                  [minLng, minLat],
                  [maxLng, maxLat],
                ],
                { padding: getMapPadding(false), maxZoom: 15, duration: animMs(700) }
              );
            })
            .catch(() => {});
        }
        return;
      }
      if (layerId === "shop-unclustered") {
        const p = feat.properties || {};
        onShopClick?.({ id: p.shopId, shop_name: p.shopName });
        return;
      }

      if (!feat) {
        onBackgroundClick?.();
      }
    },
    [
      onBackgroundClick,
      fitCityShops,
      onCityClick,
      syncTier,
      onShopClick,
    ]
  );

  const handleMapMouseMove = useCallback(
    (e: MapLayerMouseEvent) => {
      const clearHover = () => {
        if (mapRef.current) mapRef.current.getCanvas().style.cursor = "";
        if (tooltipDataRef.current) {
          tooltipDataRef.current = null;
          setTooltipData(null);
        }
      };
      if (!e.features || e.features.length === 0) {
        clearHover();
        return;
      }
      const feat = e.features[0];
      const layerId = feat.layer?.id?.replace(/-hit$/, "");
      // Dot-density hover: pointer + tooltip on clusters and city points.
      if (layerId === "clusters" || layerId === "unclustered") {
        if (mapRef.current) mapRef.current.getCanvas().style.cursor = "pointer";
        const p = feat.properties || {};
        const data =
          layerId === "clusters"
            ? {
                name: "",
                stateName: null,
                countryName: null,
                artistCount: p.artists || 0,
                shopCount: 0,
              }
            : {
                name: p.cityName,
                stateName: p.stateName ?? null,
                countryName: p.countryName ?? null,
                artistCount: p.artistCount || 0,
                shopCount: p.shopCount || 0,
              };
        if (
          tooltipDataRef.current?.name !== data.name ||
          tooltipDataRef.current?.artistCount !== data.artistCount
        ) {
          tooltipDataRef.current = data;
          setTooltipData(data);
        }
        if (tooltipRef.current && e.originalEvent) {
          tooltipRef.current.style.left = `${e.originalEvent.clientX + 12}px`;
          tooltipRef.current.style.top = `${e.originalEvent.clientY - 12}px`;
        }
        return;
      }
      if (
        layerId === "shop-clusters" ||
        layerId === "shop-unclustered"
      ) {
        if (mapRef.current) mapRef.current.getCanvas().style.cursor = "pointer";
        if (layerId === "shop-unclustered") {
          const p = feat.properties || {};
          const data = {
            name: p.shopName,
            stateName: null,
            countryName: null,
            artistCount: p.artistCount || 0,
            shopCount: 0,
            isShop: true,
          };
          if (tooltipDataRef.current?.name !== data.name) {
            tooltipDataRef.current = data;
            setTooltipData(data);
          }
          if (tooltipRef.current && e.originalEvent) {
            tooltipRef.current.style.left = `${e.originalEvent.clientX + 12}px`;
            tooltipRef.current.style.top = `${e.originalEvent.clientY - 12}px`;
          }
        } else if (tooltipDataRef.current) {
          tooltipDataRef.current = null;
          setTooltipData(null);
        }
        return;
      }
    },
    []
  );

  const handleMapMouseLeave = useCallback(() => {
    if (mapRef.current) {
      mapRef.current.getCanvas().style.cursor = "";
    }
    if (tooltipDataRef.current) {
      tooltipDataRef.current = null;
      setTooltipData(null);
    }
  }, []);

  // Artist counts per state/country drive the choropleth fill (deeper red =
  // more weight), built as MapLibre `match` expressions on the feature name
  // with a light-gray fallback for places that have no artists.
  const countryFillPaint = { "fill-color": "#e7ded2", "fill-opacity": 0.9 };
  const statesFillPaint = { "fill-color": "#e7ded2", "fill-opacity": 0.9 };

  // SPIKE: city points as a single clustered GeoJSON source (dot-density view).
  const cityGeoJSON = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: cityData
        .filter(d => d.artistCount > 0)
        .map(d => ({
          type: "Feature" as const,
          geometry: {
            type: "Point" as const,
            coordinates: [d.lng, d.lat],
          },
          properties: {
            cityId: d.id ?? -1,
            cityName: d.cityName,
            stateName: d.stateName,
            countryName: d.countryName,
            artistCount: d.artistCount,
            shopCount: d.shopCount,
            unshoppedCount: d.unshoppedCount,
            isSelected:
              !!selectedCity &&
              ((selectedCity.id != null && d.id === selectedCity.id) ||
                (selectedCity.cityName === d.cityName &&
                  selectedCity.stateName === d.stateName)),
          },
        })),
    }),
    [cityData, selectedCity]
  );

  // SPIKE: shops as a clustered GeoJSON source (fade in at close zoom).
  const shopGeoJSON = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: shops.map(s => ({
        type: "Feature" as const,
        geometry: {
          type: "Point" as const,
          coordinates: [s.lng, s.lat],
        },
        properties: {
          shopId: s.id,
          shopName: s.shopName,
          artistCount: s.artistCount,
        },
      })),
    }),
    [shops]
  );

  return (
    <div
      className={styles.mapWrapper}
      onMouseMove={handleMouseMove}
    >
      <div
        className={styles.zoomControls}
        onClick={e => e.stopPropagation()}
      >
        <button
          className={styles.zoomButton}
          onClick={handleToggleProjection}
          title={
            projection === "globe" ? "Switch to flat map" : "Switch to globe"
          }
          aria-label={
            projection === "globe" ? "Switch to flat map" : "Switch to globe"
          }
        >
          {projection === "globe" ? "2D" : "3D"}
        </button>
        <button
          className={styles.zoomButton}
          onClick={handleZoomIn}
          title="Zoom in"
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          className={styles.zoomButton}
          onClick={handleZoomOut}
          title="Zoom out"
          aria-label="Zoom out"
        >
          −
        </button>
        {zoom > 1.8 && (
          <button
            className={styles.zoomButton}
            onClick={handleReset}
            title="Reset zoom"
            aria-label="Reset zoom"
          >
            ↺
          </button>
        )}
      </div>

      {loading && cityData.length === 0 && (
        <div className={styles.mapLoading} role="status" aria-live="polite">
          Loading map…
        </div>
      )}

      <MapGL
        ref={mapRef}
        initialViewState={{
          longitude: DEFAULT_CENTER[0],
          latitude: DEFAULT_CENTER[1],
          zoom: DEFAULT_ZOOM,
        }}
        style={{ width: "100%", height: "100%" }}
        mapStyle={MAP_STYLE}
        onLoad={() => {
          mapLoadedRef.current = true;
          applyGeoStart();
          const map = mapRef.current?.getMap();
          if (!map) return;
          // Two-finger pinch may zoom but must not rotate: there's no compass
          // or reset-bearing affordance, so an accidental twist would strand
          // the user on a crooked map. Keep north locked.
          map.touchZoomRotate.disableRotation();
          // Register the white shop glyph stamped on each shop pin. Load it now
          // and again on demand, so the symbol layer never renders without it
          // (survives style reloads and layer-before-image timing).
          const addShopGlyph = () => {
            if (map.hasImage("shop-glyph")) return;
            const img = new Image();
            img.onload = () => {
              if (!map.hasImage("shop-glyph")) map.addImage("shop-glyph", img);
            };
            img.src = SHOP_GLYPH_URI;
          };
          addShopGlyph();
          map.on("styleimagemissing", e => {
            if (e.id === "shop-glyph") addShopGlyph();
          });
        }}
        onIdle={handleIdle}
        onMoveStart={handleMoveStart}
        onZoom={handleZoom}
        onClick={handleMapClick}
        onMouseMove={handleMapMouseMove}
        onMouseLeave={handleMapMouseLeave}
        interactiveLayerIds={
          zoom >= 9.5
            ? ["clusters", "unclustered", "unclustered-hit", "shop-clusters", "shop-unclustered", "shop-unclustered-hit"]
            : ["clusters", "unclustered", "unclustered-hit"]
        }
        scrollZoom={{
          around: "center",
        }}
        maxZoom={18}
        minZoom={DEFAULT_ZOOM}
        attributionControl={false}
        dragRotate={false}
        touchPitch={false}
        pitchWithRotate={false}
      >
        {/* Country borders */}
        {worldGeoJSON && (
          <Source
            id="countries"
            type="geojson"
            data={worldGeoJSON}
            promoteId="name"
          >
            <Layer
              id="countries-fill"
              type="fill"
              paint={countryFillPaint}
              filter={["match", ["get", "name"], ["United States of America", "Canada", "Australia"], false, true]}
            />
            <Layer
              id="countries-line"
              type="line"
              paint={{
                "line-color": "#ffffff",
                "line-width": 0.5,
              }}
              filter={["match", ["get", "name"], ["United States of America", "Canada", "Australia"], false, true]}
            />
          </Source>
        )}

        {/* State / province borders: US states, Canada provinces, Australia
            states — one layer, choropleth-filled by artist count. */}
        <Source
          id="us-states"
          type="vector"
          url="pmtiles:///geo/states.pmtiles"
          promoteId="name"
        >
          <Layer
            id="states-fill"
            type="fill"
            source-layer="states"
            paint={statesFillPaint}
          />
          <Layer
            id="states-line"
            type="line"
            source-layer="states"
            paint={{
              "line-color": "#ffffff",
              "line-width": 0.3,
            }}
          />
        </Source>

        {/* Limited road network from open vector tiles (OpenFreeMap, keyless):
            motorway + trunk, solid light gray with round joins so overlapping
            segments read as one smooth color (no opacity stacking). */}
        {worldGeoJSON && (
        <Source
          id="osm-vector"
          type="vector"
          url="https://tiles.openfreemap.org/planet"
        >
          {/* Water — replaces flat white with a soft tint, fading in on zoom */}
          <Layer
            id="water"
            type="fill"
            source-layer="water"
            paint={{
              "fill-color": "#dbe5eb",
              "fill-opacity": [
                "interpolate", ["linear"], ["zoom"], 4, 0, 7, 0.9,
              ] as unknown as number,
            }}
          />
          {/* Green land cover (woods/grass/parks) — muted sage, city context */}
          <Layer
            id="landcover-green"
            type="fill"
            source-layer="landcover"
            filter={["match", ["get", "class"], ["wood", "grass", "scrub", "farmland"], true, false]}
            paint={{
              "fill-color": "#d0d4b6",
              "fill-opacity": [
                "interpolate", ["linear"], ["zoom"], 8, 0, 11, 0.5,
              ] as unknown as number,
            }}
          />
          {/* Rivers / streams */}
          <Layer
            id="waterways"
            type="line"
            source-layer="waterway"
            paint={{
              "line-color": "#bcccd4",
              "line-width": [
                "interpolate", ["linear"], ["zoom"], 9, 0.3, 14, 1.5,
              ] as unknown as number,
              "line-opacity": [
                "interpolate", ["linear"], ["zoom"], 8, 0, 10, 1,
              ] as unknown as number,
            }}
          />
          {/* Minor / residential streets — appear at street zoom */}
          <Layer
            id="roads-minor"
            type="line"
            source-layer="transportation"
            filter={["match", ["get", "class"], ["minor", "service", "tertiary"], true, false]}
            layout={{ "line-join": "round", "line-cap": "round" }}
            paint={{
              "line-color": "#cbcdcf",
              "line-width": [
                "interpolate", ["linear"], ["zoom"], 12, 0.3, 16, 2.5,
              ] as unknown as number,
              "line-opacity": [
                "interpolate", ["linear"], ["zoom"], 11, 0, 13, 1,
              ] as unknown as number,
            }}
          />
          {/* Primary / secondary roads */}
          <Layer
            id="roads-major"
            type="line"
            source-layer="transportation"
            filter={["match", ["get", "class"], ["primary", "secondary"], true, false]}
            layout={{ "line-join": "round", "line-cap": "round" }}
            paint={{
              "line-color": "#bfc2c5",
              "line-width": [
                "interpolate", ["linear"], ["zoom"], 8, 0.4, 12, 2, 16, 4,
              ] as unknown as number,
              "line-opacity": [
                "interpolate", ["linear"], ["zoom"], 7, 0, 9, 1,
              ] as unknown as number,
            }}
          />
          {/* Motorways / trunk */}
          <Layer
            id="highways"
            type="line"
            source-layer="transportation"
            filter={["match", ["get", "class"], ["motorway", "trunk"], true, false]}
            layout={{ "line-join": "round", "line-cap": "round" }}
            paint={{
              "line-color": "#b0b6be",
              "line-width": [
                "interpolate", ["linear"], ["zoom"], 4, 0.4, 8, 1, 12, 2.5, 16, 5,
              ] as unknown as number,
            }}
          />
          {/* Street names — appear at street zoom, placed along the road line */}
          <Layer
            id="street-labels"
            type="symbol"
            source-layer="transportation_name"
            filter={["match", ["get", "class"], ["primary", "secondary", "tertiary", "minor", "residential"], true, false]}
            layout={{
              "symbol-placement": "line",
              "text-field": ["coalesce", ["get", "name:en"], ["get", "name"]] as unknown as string,
              "text-font": ["Noto Sans Regular"],
              "text-size": 11,
            }}
            paint={{
              "text-color": "#8a7a68",
              "text-halo-color": "#ffffff",
              "text-halo-width": 1.2,
              "text-opacity": ["interpolate", ["linear"], ["zoom"], 13, 0, 14, 1] as unknown as number,
            }}
          />
        </Source>
        )}

        {/* SPIKE: dot-density — all city points in one clustered GeoJSON source.
            Circles sized + colored by artist count; clusters aggregate by
            proximity and split into individual city dots as you zoom. */}
        {cityData.length > 0 && (
          <Source
            id="city-points"
            type="geojson"
            data={cityGeoJSON}
            cluster
            clusterMaxZoom={8}
            clusterRadius={20}
            clusterProperties={
              {
                artists: ["+", ["get", "artistCount"]],
                shops: ["+", ["get", "shopCount"]],
                // Track the highest-count member so a cluster can label itself
                // with its dominant metro. Packed "0042|City" (zero-padded count
                // so string-max picks the biggest city); the label layer unpacks it.
                dominant: [
                  [
                    "case",
                    [">", ["get", "dominant"], ["accumulated"]],
                    ["get", "dominant"],
                    ["accumulated"],
                  ],
                  [
                    "concat",
                    [
                      "slice",
                      ["concat", "0000", ["to-string", ["get", "artistCount"]]],
                      -4,
                    ],
                    "|",
                    ["get", "cityName"],
                  ],
                ],
              } as unknown as Record<string, unknown>
            }
          >
            <Layer
              id="clusters-shadow"
              type="circle"
              filter={onlyShops ? ["all", ["has", "point_count"], [">", ["get", "shops"], 0]] : ["has", "point_count"]}
              paint={{
                "circle-radius": clusterRadiusF,
                "circle-color": SHADOW_COLOR,
                "circle-opacity": SHADOW_OPACITY,
                "circle-blur": SHADOW_BLUR,
                "circle-translate": SHADOW_TRANSLATE,
                "circle-translate-anchor": "viewport",
              }}
            />
            <Layer
              id="clusters"
              type="circle"
              filter={onlyShops ? ["all", ["has", "point_count"], [">", ["get", "shops"], 0]] : ["has", "point_count"]}
              paint={{
                "circle-radius": clusterRadiusF,
                "circle-color": CITY_DOT_COLOR,
                "circle-opacity": 1,
                "circle-stroke-width": 2.5,
                "circle-stroke-color": "#ffffff",
                "circle-stroke-opacity": 1,
              }}
            />
            <Layer
              id="cluster-count"
              type="symbol"
              filter={onlyShops ? ["all", ["has", "point_count"], [">", ["get", "shops"], 0]] : ["has", "point_count"]}
              layout={{
                "text-field": clusterCountF,
                "text-font": ["Noto Sans Bold"],
                "text-size": 11,
                "text-allow-overlap": true,
              }}
              paint={{ "text-color": "#ffffff" }}
            />
            <Layer
              id="cluster-label"
              type="symbol"
              filter={onlyShops ? ["all", ["has", "point_count"], [">", ["get", "shops"], 0]] : ["has", "point_count"]}
              layout={{
                "text-field": [
                  "slice",
                  ["get", "dominant"],
                  ["+", ["index-of", "|", ["get", "dominant"]], 1],
                ] as unknown as string,
                "text-font": ["Noto Sans Bold"],
                "text-size": 11,
                "text-variable-anchor": ["top", "bottom", "left", "right"],
                "text-radial-offset": 1.1,
                "text-justify": "auto",
                "text-padding": 1,
                "symbol-sort-key": ["-", 0, ["get", "artists"]] as unknown as number,
              }}
              paint={{
                "text-color": "#5c4a3a",
                "text-halo-color": "#f3efe9",
                "text-halo-width": 1.4,
              }}
            />
            <Layer
              id="unclustered-shadow"
              type="circle"
              filter={onlyShops ? ["all", ["!", ["has", "point_count"]], [">", ["get", "shopCount"], 0]] : ["!", ["has", "point_count"]]}
              paint={{
                "circle-radius": cityRadiusF,
                "circle-color": SHADOW_COLOR,
                "circle-opacity": SHADOW_OPACITY,
                "circle-blur": SHADOW_BLUR,
                "circle-translate": SHADOW_TRANSLATE,
                "circle-translate-anchor": "viewport",
              }}
            />
            <Layer
              id="unclustered"
              type="circle"
              filter={onlyShops ? ["all", ["!", ["has", "point_count"]], [">", ["get", "shopCount"], 0]] : ["!", ["has", "point_count"]]}
              paint={{
                "circle-radius": cityRadiusF,
                "circle-color": CITY_DOT_COLOR,
                "circle-opacity": 1,
                "circle-stroke-width": ["case", ["get", "isSelected"], 4, 2.5] as unknown as number,
                "circle-stroke-color": "#ffffff",
                "circle-stroke-opacity": 1,
              }}
            />
            <Layer
              id="unclustered-count"
              type="symbol"
              filter={onlyShops ? ["all", ["!", ["has", "point_count"]], [">", ["get", "shopCount"], 0]] : ["!", ["has", "point_count"]]}
              layout={{
                "text-field": cityCountFieldF,
                "text-font": ["Noto Sans Bold"],
                "text-size": 10,
                "text-allow-overlap": true,
              }}
              paint={{
                "text-color": "#ffffff",
                "text-opacity": cityCountOpacityF,
              }}
            />
            <Layer
              id="unclustered-label"
              type="symbol"
              filter={onlyShops ? ["all", ["!", ["has", "point_count"]], [">", ["get", "shopCount"], 0]] : ["!", ["has", "point_count"]]}
              layout={{
                "text-field": ["get", "cityName"] as unknown as string,
                "text-font": ["Noto Sans Bold"],
                "text-size": 10,
                "text-variable-anchor": ["top", "bottom", "left", "right"],
                "text-radial-offset": 0.9,
                "text-justify": "auto",
                "text-padding": 1,
                "symbol-sort-key": ["-", 0, ["get", "artistCount"]] as unknown as number,
              }}
              paint={{
                "text-color": "#5c4a3a",
                "text-halo-color": "#f3efe9",
                "text-halo-width": 1.4,
                "text-opacity": cityLabelOpacityF,
              }}
            />
            <Layer
              id="unclustered-hit"
              type="circle"
              filter={onlyShops ? ["all", ["!", ["has", "point_count"]], [">", ["get", "shopCount"], 0]] : ["!", ["has", "point_count"]]}
              paint={{
                // Invisible finger-friendly tap target (~44px on mobile) so
                // small city dots are easy to hit; visuals unchanged. Sits on
                // top; handlers strip the "-hit" suffix to treat it as a dot.
                "circle-radius": isMobile ? 22 : 12,
                "circle-color": "#000000",
                "circle-opacity": 0,
              }}
            />
          </Source>
        )}

        {/* SPIKE: shops as a second clustered source — fade in as you zoom into
            a metro (red circles) so a shop-dense city reads as many circles. */}
        {showShopPins && shops.length > 0 && (
          <Source
            id="shop-points"
            type="geojson"
            data={shopGeoJSON}
            cluster
            clusterMaxZoom={12}
            clusterRadius={26}
          >
            <Layer
              id="shop-clusters-shadow"
              type="circle"
              filter={["has", "point_count"]}
              paint={{
                "circle-radius": shopClusterRadius,
                "circle-color": SHADOW_COLOR,
                "circle-opacity": SHOP_FADE_SHADOW,
                "circle-blur": SHADOW_BLUR,
                "circle-translate": SHADOW_TRANSLATE,
                "circle-translate-anchor": "viewport",
              }}
            />
            <Layer
              id="shop-clusters"
              type="circle"
              filter={["has", "point_count"]}
              paint={{
                "circle-radius": shopClusterRadius,
                "circle-color": "#c0392b",
                "circle-opacity": SHOP_FADE_CIRCLE,
                "circle-stroke-width": 2,
                "circle-stroke-color": "#ffffff",
                "circle-stroke-opacity": SHOP_FADE_CIRCLE,
              }}
            />
            <Layer
              id="shop-cluster-count"
              type="symbol"
              filter={["has", "point_count"]}
              layout={{
                "text-field": ["to-string", ["get", "point_count"]] as unknown as string,
                "text-font": ["Noto Sans Bold"],
                "text-size": 11,
                "text-allow-overlap": true,
              }}
              paint={{ "text-color": "#ffffff", "text-opacity": SHOP_FADE_TEXT }}
            />
            <Layer
              id="shop-unclustered-shadow"
              type="circle"
              filter={["!", ["has", "point_count"]]}
              paint={{
                "circle-radius": shopPinRadius,
                "circle-color": SHADOW_COLOR,
                "circle-opacity": SHOP_FADE_SHADOW,
                "circle-blur": SHADOW_BLUR,
                "circle-translate": SHADOW_TRANSLATE,
                "circle-translate-anchor": "viewport",
              }}
            />
            <Layer
              id="shop-unclustered"
              type="circle"
              filter={["!", ["has", "point_count"]]}
              paint={{
                "circle-radius": shopPinRadius,
                "circle-color": "#c0392b",
                "circle-opacity": SHOP_FADE_CIRCLE,
                "circle-stroke-width": 2,
                "circle-stroke-color": "#ffffff",
                "circle-stroke-opacity": SHOP_FADE_CIRCLE,
              }}
            />
            <Layer
              id="shop-unclustered-icon"
              type="symbol"
              minzoom={12}
              filter={["!", ["has", "point_count"]]}
              layout={{
                "icon-image": "shop-glyph",
                "icon-size": ["interpolate", ["linear"], ["zoom"], 12, 0.3, 17, 0.55] as unknown as number,
                "icon-allow-overlap": true,
                "icon-ignore-placement": true,
              }}
              paint={{
                "icon-opacity": ["interpolate", ["linear"], ["zoom"], 12, 0, 13, 1] as unknown as number,
              }}
            />
            {flags.shopArtists && (
              <Layer
                id="shop-unclustered-count"
                type="symbol"
                filter={[
                  "all",
                  ["!", ["has", "point_count"]],
                  [">", ["get", "artistCount"], 0],
                ]}
                layout={{
                  "text-field": ["to-string", ["get", "artistCount"]] as unknown as string,
                  "text-font": ["Noto Sans Bold"],
                  "text-size": 10,
                  "text-allow-overlap": true,
                }}
                paint={{ "text-color": "#ffffff", "text-opacity": SHOP_FADE_TEXT }}
              />
            )}
            <Layer
              id="shop-unclustered-label"
              type="symbol"
              minzoom={11}
              filter={["!", ["has", "point_count"]]}
              layout={{
                "text-field": ["get", "shopName"] as unknown as string,
                "text-font": ["Noto Sans Bold"],
                "text-size": 10,
                "text-anchor": "top",
                "text-offset": [0, 1.3],
              }}
              paint={{
                "text-color": "#7a2318",
                "text-halo-color": "#f3efe9",
                "text-halo-width": 1.4,
              }}
            />
            <Layer
              id="shop-unclustered-hit"
              type="circle"
              filter={["!", ["has", "point_count"]]}
              paint={{
                "circle-radius": isMobile ? 22 : 12,
                "circle-color": "#000000",
                "circle-opacity": 0,
              }}
            />
          </Source>
        )}

      </MapGL>

      {!isMobile && tooltipData && (
        <div
          ref={tooltipRef}
          className={styles.tooltip}
          style={{ position: "fixed", pointerEvents: "none" }}
        >
          <div className={styles.tooltipCity}>
            {[
              tooltipData.name,
              tooltipData.stateName,
              tooltipData.countryName,
            ]
              .filter(Boolean)
              .join(", ")}
          </div>
          {!(tooltipData.isShop && !flags.shopArtists) && (
            <div className={styles.tooltipCount}>
              {tooltipData.artistCount}{" "}
              {tooltipData.artistCount === 1 ? "artist" : "artists"}
              {tooltipData.shopCount ? (
                <>
                  {" "}
                  &middot; {tooltipData.shopCount}{" "}
                  {tooltipData.shopCount === 1 ? "shop" : "shops"}
                </>
              ) : null}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default memo(function MapView(props: MapViewProps) {
  return <MapInner {...props} />;
});
