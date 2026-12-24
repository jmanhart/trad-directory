import { isSelfTraffic } from "./telemetryOptOut";

// Type definitions for analytics events
export type AnalyticsEvent =
  | { name: "page_view"; params: PageViewParams }
  | { name: "search"; params: SearchParams }
  | { name: "click_recently_added"; params: RecentlyAddedClickParams }
  | { name: "click_hero_message"; params: HeroMessageClickParams }
  | { name: "click_artist_card"; params: ArtistCardClickParams }
  | { name: "click_shop_card"; params: ShopCardClickParams };

export interface PageViewParams {
  page_title?: string;
  page_location?: string;
  page_path?: string;
}

export interface SearchParams {
  search_term: string;
  search_location?:
    | "home"
    | "header"
    | "search_results"
    | "all_artists"
    | "all_shops";
  results_count?: number;
  has_results?: boolean;
}

export interface RecentlyAddedClickParams {
  item_type: "artist" | "shop" | "country";
  item_id?: number;
  item_name?: string;
  item_instagram_handle?: string;
}

export interface HeroMessageClickParams {
  link_type: "artists" | "shops" | "countries";
  metric_value?: number;
}

export interface ArtistCardClickParams {
  artist_id: number;
  artist_name: string;
  artist_instagram_handle?: string;
  source?: string;
}

export interface ShopCardClickParams {
  shop_id: number;
  shop_name: string;
  shop_instagram_handle?: string;
  source?: string;
}

type GtagParams = Record<string, unknown>;

declare global {
  interface Window {
    gtag?: (
      command: "config" | "event" | "js" | "set",
      targetId: string | Date,
      params?: GtagParams
    ) => void;
    dataLayer?: unknown[];
  }
}

const GA_ID = "G-2NC691XV7J";
const PROD_HOSTS = ["www.trad-directory.com", "trad-directory.com"];

/**
 * Load GA4 only for real visitors on the production domain: no dev servers,
 * no Vercel previews, no opted-out own browsers. The initial config sends no
 * page_view — usePageTracking sends exactly one per route, first load included.
 * Call once, after initTelemetryOptOut().
 */
export function initAnalytics(): void {
  if (
    !import.meta.env.PROD ||
    !PROD_HOSTS.includes(window.location.hostname) ||
    isSelfTraffic()
  )
    return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // gtag.js reads the Arguments object itself; a rest array is ignored.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID, { send_page_view: false });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);
}

/** Single send path. Without GA (dev, previews, opted out) it only logs in dev. */
function send(name: AnalyticsEvent["name"], params: GtagParams): void {
  if (window.gtag) {
    window.gtag("event", name, params);
  } else if (import.meta.env.DEV) {
    console.debug(`[Analytics] ${name}`, params);
  }
}

/**
 * Track a page view (once per route change, from usePageTracking)
 */
export function trackPageView(params: PageViewParams = {}): void {
  send("page_view", {
    page_location: params.page_location || window.location.href,
    page_title: params.page_title || document.title,
    page_path: params.page_path || window.location.pathname,
  });
}

/**
 * Track a search query
 */
export function trackSearch(params: SearchParams): void {
  send("search", {
    search_term: params.search_term,
    search_location: params.search_location || "unknown",
    results_count: params.results_count,
    has_results: params.has_results,
    event_category: "Search",
    event_label: params.search_term,
    value: params.results_count || 0,
  });
}

/**
 * Track clicks from Recently Added section
 */
export function trackRecentlyAddedClick(
  params: RecentlyAddedClickParams
): void {
  send("click_recently_added", {
    item_type: params.item_type,
    item_id: params.item_id,
    item_name: params.item_name,
    item_instagram_handle: params.item_instagram_handle,
    event_category: "Recently Added",
    event_label: `${params.item_type}: ${params.item_name || params.item_id}`,
  });
}

/**
 * Track clicks on Hero Message links
 */
export function trackHeroMessageClick(params: HeroMessageClickParams): void {
  send("click_hero_message", {
    link_type: params.link_type,
    metric_value: params.metric_value,
    event_category: "Hero Message",
    event_label: params.link_type,
  });
}

/**
 * Track artist card clicks
 */
export function trackArtistCardClick(params: ArtistCardClickParams): void {
  send("click_artist_card", {
    artist_id: params.artist_id,
    artist_name: params.artist_name,
    artist_instagram_handle: params.artist_instagram_handle,
    source: params.source,
    event_category: "Artist Card",
    event_label: params.artist_name,
  });
}

/**
 * Track shop card clicks
 */
export function trackShopCardClick(params: ShopCardClickParams): void {
  send("click_shop_card", {
    shop_id: params.shop_id,
    shop_name: params.shop_name,
    shop_instagram_handle: params.shop_instagram_handle,
    source: params.source,
    event_category: "Shop Card",
    event_label: params.shop_name,
  });
}
