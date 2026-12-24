import { isSelfTraffic } from "./telemetryOptOut";

// Type definitions for analytics events
export type AnalyticsEvent =
  | { name: "page_view"; params: PageViewParams }
  | { name: "search"; params: SearchParams }
  | { name: "click_recently_added"; params: RecentlyAddedClickParams }
  | { name: "click_hero_message"; params: HeroMessageClickParams }
  | { name: "click_instagram"; params: InstagramClickParams }
  | { name: "view_artist" | "view_shop"; params: ViewListingParams }
  | { name: "save_listing" | "unsave_listing"; params: SaveListingParams }
  | { name: "click_shop_contact"; params: ShopContactParams }
  | { name: "suggest_artist"; params: SuggestArtistParams }
  | { name: "sign_up" | "login"; params: AuthParams };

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
    | "all_shops"
    | "map"
    | "map_suggestion";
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

export interface InstagramClickParams {
  instagram_handle: string;
  page_type: string;
  link_url: string;
}

export type ListingType = "artist" | "shop";

export interface ViewListingParams {
  item_type: ListingType;
  item_id: number;
  item_name: string;
  /** Where the listing was opened: a map panel or its standalone page. */
  source: "map" | "page";
}

export interface SaveListingParams {
  item_type: ListingType;
  item_id: number;
}

export interface ShopContactParams {
  item_id: number;
  item_name: string;
  contact_method: "phone" | "website";
}

export interface SuggestArtistParams {
  artist_country: string;
}

export interface AuthParams {
  method: "magic_link";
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
  // Before the gate so dev logs these clicks too (send() handles the no-GA case).
  document.addEventListener("click", onInstagramClick, true);
  document.addEventListener("auxclick", onInstagramClick, true);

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

// Path segments on instagram.com that are not profile handles.
const IG_NON_PROFILE = ["p", "reel", "reels", "explore", "accounts", "stories"];

/**
 * Every Instagram link on the site, current and future, in one listener: the
 * handle comes from the URL, the page type from the route ("map", "artist", …).
 */
function onInstagramClick(e: MouseEvent): void {
  const anchor =
    e.target instanceof Element ? e.target.closest("a[href]") : null;
  if (!(anchor instanceof HTMLAnchorElement)) return;
  let url: URL;
  try {
    url = new URL(anchor.href);
  } catch {
    return;
  }
  if (!url.hostname.endsWith("instagram.com")) return;
  const handle = url.pathname.split("/").filter(Boolean)[0];
  if (!handle || IG_NON_PROFILE.includes(handle)) return;
  send("click_instagram", {
    instagram_handle: handle.toLowerCase(),
    page_type: window.location.pathname.split("/")[1] || "home",
    link_url: url.href,
  } satisfies InstagramClickParams);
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
 * Track an artist or shop being opened (map panel or standalone page)
 */
export function trackListingView(params: ViewListingParams): void {
  send(params.item_type === "artist" ? "view_artist" : "view_shop", {
    ...params,
  });
}

/**
 * Track a successful save / unsave of an artist or shop
 */
export function trackSaveListing(
  params: SaveListingParams,
  saved: boolean
): void {
  send(saved ? "save_listing" : "unsave_listing", { ...params });
}

/**
 * Track a phone / website click on a shop
 */
export function trackShopContact(params: ShopContactParams): void {
  send("click_shop_contact", { ...params });
}

/**
 * Track a successful "suggest an artist" submission
 */
export function trackSuggestArtist(params: SuggestArtistParams): void {
  send("suggest_artist", { ...params });
}

/**
 * Track a completed sign-in (GA recommended sign_up / login events)
 */
export function trackAuth(kind: "sign_up" | "login"): void {
  send(kind, { method: "magic_link" } satisfies AuthParams);
}
