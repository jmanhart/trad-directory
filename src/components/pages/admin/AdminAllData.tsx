import {
  useState,
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
} from "react";
import { useSearchParams } from "react-router-dom";
import {
  Button,
  Pagination,
  Pill,
  SearchBar,
  Tabs,
  type DataTableColumn,
  type PillProps,
  type TableSort,
} from "manhart-ui";
import { FormAlert } from "./AdminFormComponents";
import {
  fetchCountries,
  updateSubmission,
  fetchBrokenLinks,
  fetchLinkStatuses,
  checkLink,
  type SubmissionStatus,
  type BrokenLinkResult,
  type LinkStatusMaps,
  type LinkStatusRec,
} from "../../../services/adminApi";
import { useAdminData } from "./useAdminData";
import styles from "./AdminAllData.module.css";
import { AdminTable } from "./ui/AdminTable";
import { DANGER_BUTTON, ROUND_PILL, SUCCESS_BUTTON } from "./ui/tones";
import { StatusPill, healthDetail } from "./StatusPill";
import RecordEditor, { type EditorTarget } from "./RecordEditor";
import AdminClaims from "./AdminClaims";

// Compact location for the dense table view: city in full, state + country
// abbreviated when known (e.g. "Seattle, WA, US"); unknown names fall back to
// full text so nothing is lost. The detail flyout keeps the full names.
const STATE_ABBR: Record<string, string> = {
  // United States
  Alabama: "AL",
  Alaska: "AK",
  Arizona: "AZ",
  Arkansas: "AR",
  California: "CA",
  Colorado: "CO",
  Connecticut: "CT",
  Delaware: "DE",
  Florida: "FL",
  Georgia: "GA",
  Hawaii: "HI",
  Idaho: "ID",
  Illinois: "IL",
  Indiana: "IN",
  Iowa: "IA",
  Kansas: "KS",
  Kentucky: "KY",
  Louisiana: "LA",
  Maine: "ME",
  Maryland: "MD",
  Massachusetts: "MA",
  Michigan: "MI",
  Minnesota: "MN",
  Mississippi: "MS",
  Missouri: "MO",
  Montana: "MT",
  Nebraska: "NE",
  Nevada: "NV",
  "New Hampshire": "NH",
  "New Jersey": "NJ",
  "New Mexico": "NM",
  "New York": "NY",
  "North Carolina": "NC",
  "North Dakota": "ND",
  Ohio: "OH",
  Oklahoma: "OK",
  Oregon: "OR",
  Pennsylvania: "PA",
  "Rhode Island": "RI",
  "South Carolina": "SC",
  "South Dakota": "SD",
  Tennessee: "TN",
  Texas: "TX",
  Utah: "UT",
  Vermont: "VT",
  Virginia: "VA",
  Washington: "WA",
  "West Virginia": "WV",
  Wisconsin: "WI",
  Wyoming: "WY",
  "District of Columbia": "DC",
  // Canada
  Alberta: "AB",
  "British Columbia": "BC",
  Manitoba: "MB",
  "New Brunswick": "NB",
  "Newfoundland and Labrador": "NL",
  "Northwest Territories": "NT",
  "Nova Scotia": "NS",
  Nunavut: "NU",
  Ontario: "ON",
  "Prince Edward Island": "PE",
  Quebec: "QC",
  Saskatchewan: "SK",
  Yukon: "YT",
  // Australia
  "New South Wales": "NSW",
  Victoria: "VIC",
  Queensland: "QLD",
  "Western Australia": "WA",
  "South Australia": "SA",
  Tasmania: "TAS",
  "Australian Capital Territory": "ACT",
  "Northern Territory": "NT",
};

const COUNTRY_ABBR: Record<string, string> = {
  "United States": "US",
  "United Kingdom": "UK",
  Canada: "CA",
  Australia: "AU",
  Germany: "DE",
  France: "FR",
  Netherlands: "NL",
  Spain: "ES",
  Italy: "IT",
  Ireland: "IE",
  "New Zealand": "NZ",
  Sweden: "SE",
  Norway: "NO",
  Denmark: "DK",
  Finland: "FI",
  Japan: "JP",
  Brazil: "BR",
  Mexico: "MX",
  Portugal: "PT",
  Belgium: "BE",
  Austria: "AT",
  Switzerland: "CH",
  Poland: "PL",
};

function shortLocation(
  city?: string | null,
  state?: string | null,
  country?: string | null
): string {
  const parts: string[] = [];
  if (city) parts.push(city);
  if (state) parts.push(STATE_ABBR[state] ?? state);
  if (country) parts.push(COUNTRY_ABBR[country] ?? country);
  return parts.length > 0 ? parts.join(", ") : "—";
}

interface Artist {
  id: number;
  name: string;
  instagram_handle: string | null;
  is_traveling: boolean | null;
  city_name?: string | null;
  state_name?: string | null;
  country_name?: string | null;
  shop_name?: string | null;
  shop_instagram_handle?: string | null;
}

// Row shape from /api/listSubmissions (new-artist and report types share it).
interface Submission {
  id: string;
  created_at: string;
  status?: string;
  reporter_email?: string | null;
  artist_name?: string | null;
  artist_instagram_handle?: string | null;
  artist_city?: string | null;
  artist_state?: string | null;
  artist_country?: string | null;
  entity_type?: string | null;
  entity_id?: number | string | null;
  details?: string | null;
}

interface Shop {
  id: number;
  shop_name: string;
  instagram_handle: string | null;
  address: string | null;
  city_name?: string | null;
  state_name?: string | null;
  country_name?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

type TabType =
  | "artists"
  | "shops"
  | "cities"
  | "countries"
  | "states"
  | "new_artists"
  | "bugs"
  | "broken_links"
  | "claims";
type ArtistSortColumn =
  | "id"
  | "name"
  | "instagram_handle"
  | "location"
  | "shop_name"
  | "is_traveling";
type ShopSortColumn =
  | "id"
  | "shop_name"
  | "instagram_handle"
  | "location"
  | "address"
  | "shop_artist_count"
  | "geocoded";
type CitySortColumn =
  | "city_name"
  | "state"
  | "country"
  | "city_artist_count"
  | "city_shop_count";
type CountrySortColumn =
  | "country_name"
  | "continent"
  | "country_city_count"
  | "country_artist_count"
  | "country_shop_count";
type SortColumn =
  | ArtistSortColumn
  | ShopSortColumn
  | CitySortColumn
  | CountrySortColumn;
type SortDirection = "asc" | "desc";

// Count columns default to descending ("most first") on first click.
const NUMERIC_SORT_COLUMNS = new Set<SortColumn>([
  "shop_artist_count",
  "city_artist_count",
  "city_shop_count",
  "country_city_count",
  "country_artist_count",
  "country_shop_count",
]);

// Each entity tab sorts by a sensible default; reset on tab switch so a sort
// column from another entity doesn't linger and leave the table unsorted.
const DEFAULT_SORT: Partial<Record<TabType, SortColumn>> = {
  artists: "id",
  shops: "id",
  cities: "city_name",
  countries: "country_name",
};

function formatSubmissionStatus(status: string | undefined): string {
  if (!status) return "—";
  const labels: Record<string, string> = {
    new: "New",
    added: "Added",
    deleted: "Deleted",
    in_progress: "In progress",
    resolved: "Resolved",
    closed: "Closed",
  };
  return labels[status] ?? status;
}

const SUBMISSION_TONE: Record<string, PillProps["tone"]> = {
  in_progress: "warning",
  resolved: "success",
  added: "success",
  deleted: "error",
};

function SubmissionStatus({ status }: { status?: string }) {
  return (
    <Pill
      tone={(status && SUBMISSION_TONE[status]) || "neutral"}
      interactive={false}
      text={formatSubmissionStatus(status)}
      style={ROUND_PILL}
    />
  );
}

// Instagram handle cell: maroon link that doesn't trigger the row's click.
function InstagramLink({ handle, label }: { handle: string; label: string }) {
  return (
    <a
      href={`https://instagram.com/${handle.replace("@", "")}`}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.link}
      onClick={e => e.stopPropagation()}
    >
      {label}
    </a>
  );
}

// Entity tabs in the sticky bar: active/hover tab in trad red with a 2px
// underline; the bar's own bottom border is the only divider.
const DATA_TABS_TOKENS = {
  "--text-primary": "var(--color-primary)",
  "--text-secondary": "var(--color-text-secondary)",
  "--border-width-thick": "2px",
  "--divider": "transparent",
} as CSSProperties;

// Dark-bold identifier cell (kit `tone: "strong"` renders in trad red).
const strong = (text: string) => <span className={styles.strong}>{text}</span>;

function SubmissionActions({
  submission,
  updating,
  onUpdateStatus,
}: {
  submission: { id: string; status?: string };
  updating: boolean;
  onUpdateStatus: (id: string, status: SubmissionStatus) => Promise<void>;
}) {
  const status = (submission.status || "new") as SubmissionStatus;
  const isDeleted = status === "deleted";
  return (
    <div className={styles.submissionActions}>
      {!isDeleted && (
        <Button
          type="button"
          variant="secondary"
          size="small"
          style={SUCCESS_BUTTON}
          onClick={() => onUpdateStatus(submission.id, "added")}
          loading={updating}
          title="Mark as Added (saved in database)"
        >
          Added
        </Button>
      )}
      {!isDeleted && (
        <Button
          type="button"
          variant="secondary"
          size="small"
          style={DANGER_BUTTON}
          onClick={() => onUpdateStatus(submission.id, "deleted")}
          loading={updating}
          title="Remove from list (kept in database)"
        >
          Delete
        </Button>
      )}
    </div>
  );
}

// Composite keys for client-side location counts (Option A — keyed on names,
// so same-named cities in different states/countries stay distinct).
const cityCountKey = (
  city?: string | null,
  state?: string | null,
  country?: string | null
) =>
  `${(city || "").toLowerCase()}|${(state || "").toLowerCase()}|${(
    country || ""
  ).toLowerCase()}`;
const countryCountKey = (country?: string | null) =>
  (country || "").toLowerCase();

interface AdminAllDataProps {
  // When set, renders just this one tab's content (used by the sidebar layout
  // pages) — hides the stats cards and Tabs bar, showing a per-page title.
  embeddedTab?: TabType;
}

const PAGE_SIZE = 50;
// The kit table scrolls in its own frame, so a page-level sticky <thead> under
// the 56px tab bar isn't possible. Instead the entity tables cap at the space
// below the bar (56px bar + 1.25rem above + 1.25rem below) and pin their own
// header row while they scroll.
const PINNED_TABLE_HEIGHT = "calc(100dvh - 56px - 2.5rem)";
// Tabs whose tables get client-side pagination (the ones that can grow large).
const PAGINATED_TABS: TabType[] = ["artists", "shops", "cities", "countries"];

// Page titles shown when a tab is rendered as its own sidebar-layout page.
const EMBEDDED_TITLES: Record<TabType, string> = {
  artists: "ALL ARTISTS",
  shops: "ALL SHOPS",
  cities: "ALL CITIES",
  countries: "ALL COUNTRIES",
  states: "ALL STATES",
  new_artists: "SUBMISSIONS",
  bugs: "BUGS",
  broken_links: "BROKEN LINKS",
  claims: "CLAIMS",
};

// Entity tabs shown in the consolidated /admin/data view (submissions, bugs,
// and broken links remain their own sidebar pages).
function isDataTab(value: string | null): value is TabType {
  return (
    value === "artists" ||
    value === "shops" ||
    value === "cities" ||
    value === "countries"
  );
}

export default function AdminAllData({ embeddedTab }: AdminAllDataProps = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<TabType>(
    embeddedTab ?? (isDataTab(urlTab) ? urlTab : "artists")
  );

  // Embedded pages (submissions/bugs/broken-links) sync from the route prop;
  // the /admin/data view syncs from the ?tab= query param.
  useEffect(() => {
    if (embeddedTab) setActiveTab(embeddedTab);
    else if (isDataTab(urlTab)) setActiveTab(urlTab);
    else setActiveTab("artists");
  }, [embeddedTab, urlTab]);

  // In the /admin/data view, reflect the active tab in the URL for deep links.
  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    if (!embeddedTab) {
      const next = new URLSearchParams(searchParams);
      next.set("tab", tab);
      setSearchParams(next, { replace: true });
    }
  };

  const [currentPage, setCurrentPage] = useState(1);
  const rootRef = useRef<HTMLDivElement>(null);

  // The admin content scrolls in its own container (pinned layout), so on page
  // change scroll that container — not the window — back to the top.
  useEffect(() => {
    let el: HTMLElement | null = rootRef.current;
    while (el) {
      const oy = getComputedStyle(el).overflowY;
      if (oy === "auto" || oy === "scroll") {
        el.scrollTop = 0;
        break;
      }
      el = el.parentElement;
    }
  }, [currentPage]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [allShops, setAllShops] = useState<Shop[]>([]);
  const [countries, setCountries] = useState<
    { id: number; country_name: string; continent: string | null }[]
  >([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [brokenLinks, setBrokenLinks] = useState<BrokenLinkResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ type: "error"; text: string } | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sortColumn, setSortColumn] = useState<SortColumn>("id");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  const [editorTarget, setEditorTarget] = useState<EditorTarget | null>(null);

  const {
    cities,
    loading: dataLoading,
    refetch: refetchAdminData,
  } = useAdminData({
    loadCities: true,
    loadShops: true,
    loadStates: true,
  });

  const [linkStatuses, setLinkStatuses] = useState<LinkStatusMaps>({
    artists: {},
    shops: {},
  });

  const [checkingLink, setCheckingLink] = useState<Record<string, boolean>>({});

  const runLinkCheck = async (entityType: "artist" | "shop", id: number) => {
    const key = `${entityType}:${id}`;
    setCheckingLink(c => ({ ...c, [key]: true }));
    try {
      const res = await checkLink(entityType, id);
      const rec: LinkStatusRec = {
        status: res.status,
        last_alive_at: res.last_alive_at,
        checked_at: res.checked_at,
        status_code: res.probe.statusCode,
        error_message: res.probe.result === "unknown" ? res.probe.detail : null,
      };
      setLinkStatuses(prev =>
        entityType === "artist"
          ? { ...prev, artists: { ...prev.artists, [id]: rec } }
          : { ...prev, shops: { ...prev.shops, [id]: rec } }
      );
    } catch (e) {
      setError({
        type: "error",
        text: `Link check failed: ${e instanceof Error ? e.message : String(e)}`,
      });
    } finally {
      setCheckingLink(c => ({ ...c, [key]: false }));
    }
  };

  useEffect(() => {
    // Load stats and initial data on mount
    loadStats();
    loadArtists();
    loadShops(false); // Load shops silently for stats
    fetchLinkStatuses()
      .then(setLinkStatuses)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const defaultSort = DEFAULT_SORT[activeTab];
    if (defaultSort) {
      setSortColumn(defaultSort);
      setSortDirection("asc");
    }
    // Reload data when switching tabs if needed
    if (activeTab === "artists" && artists.length === 0) {
      loadArtists();
    } else if (activeTab === "shops" && allShops.length === 0) {
      loadShops(true); // Show loading when on shops tab
    } else if (activeTab === "new_artists" || activeTab === "bugs") {
      // Always reload submissions when switching to these tabs to get latest data
      loadSubmissions();
    } else if (activeTab === "broken_links") {
      loadBrokenLinks();
    }
  }, [activeTab]);

  const loadBrokenLinks = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchBrokenLinks();
      setBrokenLinks(data);
    } catch (err) {
      setError({
        type: "error",
        text:
          err instanceof Error ? err.message : "Failed to load broken links",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadSubmissions = async () => {
    try {
      setLoading(true);
      setError(null);
      const type = activeTab === "new_artists" ? "new_artist" : "report";
      const baseUrl = import.meta.env.VITE_API_URL || "/api";
      const apiUrl = `${baseUrl}/listSubmissions?type=${type}`;

      console.log("Loading submissions:", { type, apiUrl });

      const response = await fetch(apiUrl, {
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_ADMIN_PASSWORD || ""}`,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log("Submissions loaded:", result.submissions?.length || 0);

      // Only update if we're still on the same tab
      if (activeTab === "new_artists" || activeTab === "bugs") {
        setSubmissions(result.submissions || []);
      }
    } catch (err) {
      console.error("Error loading submissions:", err);
      setError({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to load submissions",
      });
      // Don't clear submissions on error, keep what we had
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const countriesData = await fetchCountries();
      setCountries(countriesData);
    } catch (err) {
      console.error("Error loading stats:", err);
      // Don't set error state for stats, just log it
    }
  };

  const loadArtists = async () => {
    try {
      setLoading(true);
      setError(null);

      // Use dedicated admin endpoint that returns all artists
      const apiUrl = import.meta.env.VITE_API_URL || "/api/listAllArtists";
      const response = await fetch(apiUrl);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.details ||
            errorData.error ||
            `Failed to fetch artists: ${response.status}`
        );
      }

      const result = await response.json();
      setArtists(result.artists || []);
    } catch (err) {
      setError({
        type: "error",
        text: `Failed to load artists: ${err instanceof Error ? err.message : "Unknown error"}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const loadShops = async (showLoading = false) => {
    try {
      if (showLoading) {
        setLoading(true);
        setError(null);
      }

      const apiUrl = import.meta.env.VITE_API_URL || "/api/listAllShops";
      const response = await fetch(apiUrl);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.details ||
            errorData.error ||
            `Failed to fetch shops: ${response.status}`
        );
      }

      const result = await response.json();
      setAllShops(result.shops || []);
    } catch (err) {
      if (showLoading) {
        setError({
          type: "error",
          text: `Failed to load shops: ${err instanceof Error ? err.message : "Unknown error"}`,
        });
      }
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  };

  const formatLocation = (item: Artist | Shop) => {
    const parts = [];
    if (item.city_name) parts.push(item.city_name);
    if (item.state_name) parts.push(item.state_name);
    if (item.country_name) parts.push(item.country_name);
    return parts.length > 0 ? parts.join(", ") : "—";
  };

  // Filter and sort artists
  const filteredAndSortedArtists = useMemo(() => {
    let filtered = artists;

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = artists.filter(artist => {
        const location = formatLocation(artist).toLowerCase();
        return (
          artist.name.toLowerCase().includes(query) ||
          (artist.instagram_handle &&
            artist.instagram_handle.toLowerCase().includes(query)) ||
          location.includes(query) ||
          (artist.shop_name &&
            artist.shop_name.toLowerCase().includes(query)) ||
          artist.id.toString().includes(query)
        );
      });
    }

    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      let aValue: string | number | boolean;
      let bValue: string | number | boolean;

      switch (sortColumn) {
        case "id":
          aValue = a.id;
          bValue = b.id;
          break;
        case "name":
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case "instagram_handle":
          aValue = (a.instagram_handle || "").toLowerCase();
          bValue = (b.instagram_handle || "").toLowerCase();
          break;
        case "location":
          aValue = formatLocation(a).toLowerCase();
          bValue = formatLocation(b).toLowerCase();
          break;
        case "shop_name":
          aValue = (a.shop_name || "").toLowerCase();
          bValue = (b.shop_name || "").toLowerCase();
          break;
        case "is_traveling":
          aValue = a.is_traveling ? 1 : 0;
          bValue = b.is_traveling ? 1 : 0;
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [artists, searchQuery, sortColumn, sortDirection]);

  // Artists per shop (name-keyed), for the shops table count column.
  const artistCountByShop = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of artists) {
      const k = (a.shop_name || "").trim().toLowerCase();
      if (k) m.set(k, (m.get(k) || 0) + 1);
    }
    return m;
  }, [artists]);

  // Filter and sort shops
  const filteredAndSortedShops = useMemo(() => {
    let filtered = allShops;

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = allShops.filter(shop => {
        const location = formatLocation(shop).toLowerCase();
        return (
          shop.shop_name.toLowerCase().includes(query) ||
          (shop.instagram_handle &&
            shop.instagram_handle.toLowerCase().includes(query)) ||
          location.includes(query) ||
          (shop.address && shop.address.toLowerCase().includes(query)) ||
          shop.id.toString().includes(query)
        );
      });
    }

    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      let aValue: string | number;
      let bValue: string | number;

      switch (sortColumn) {
        case "id":
          aValue = a.id;
          bValue = b.id;
          break;
        case "shop_name":
          aValue = a.shop_name.toLowerCase();
          bValue = b.shop_name.toLowerCase();
          break;
        case "instagram_handle":
          aValue = (a.instagram_handle || "").toLowerCase();
          bValue = (b.instagram_handle || "").toLowerCase();
          break;
        case "location":
          aValue = formatLocation(a).toLowerCase();
          bValue = formatLocation(b).toLowerCase();
          break;
        case "address":
          aValue = (a.address || "").toLowerCase();
          bValue = (b.address || "").toLowerCase();
          break;
        case "shop_artist_count":
          aValue =
            artistCountByShop.get((a.shop_name || "").trim().toLowerCase()) ||
            0;
          bValue =
            artistCountByShop.get((b.shop_name || "").trim().toLowerCase()) ||
            0;
          break;
        case "geocoded":
          aValue = a.latitude != null && a.longitude != null ? 1 : 0;
          bValue = b.latitude != null && b.longitude != null ? 1 : 0;
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [allShops, searchQuery, sortColumn, sortDirection, artistCountByShop]);

  // Client-side location counts (Option A). Counts each entity's PRIMARY
  // location only, keyed on name — upgrade to server-side counts if secondary
  // locations or same-name collisions ever matter. Defined before the
  // cities/countries memos so those can sort by these counts.
  const artistCountByCity = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of artists) {
      const k = cityCountKey(a.city_name, a.state_name, a.country_name);
      m.set(k, (m.get(k) || 0) + 1);
    }
    return m;
  }, [artists]);

  const shopCountByCity = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of allShops) {
      const k = cityCountKey(s.city_name, s.state_name, s.country_name);
      m.set(k, (m.get(k) || 0) + 1);
    }
    return m;
  }, [allShops]);

  const artistCountByCountry = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of artists) {
      const k = countryCountKey(a.country_name);
      m.set(k, (m.get(k) || 0) + 1);
    }
    return m;
  }, [artists]);

  const shopCountByCountry = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of allShops) {
      const k = countryCountKey(s.country_name);
      m.set(k, (m.get(k) || 0) + 1);
    }
    return m;
  }, [allShops]);

  const cityCountByCountry = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of cities) {
      const k = countryCountKey(c.country_name);
      m.set(k, (m.get(k) || 0) + 1);
    }
    return m;
  }, [cities]);

  // Filter and sort cities (search + column sort, incl. count columns)
  const filteredAndSortedCities = useMemo(() => {
    let filtered = cities;
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = cities.filter(
        city =>
          city.city_name.toLowerCase().includes(query) ||
          (city.state_name && city.state_name.toLowerCase().includes(query)) ||
          (city.country_name &&
            city.country_name.toLowerCase().includes(query)) ||
          city.id.toString().includes(query)
      );
    }
    return [...filtered].sort((a, b) => {
      let aValue: string | number;
      let bValue: string | number;
      switch (sortColumn) {
        case "id":
          aValue = a.id;
          bValue = b.id;
          break;
        case "state":
          aValue = (a.state_name || "").toLowerCase();
          bValue = (b.state_name || "").toLowerCase();
          break;
        case "country":
          aValue = (a.country_name || "").toLowerCase();
          bValue = (b.country_name || "").toLowerCase();
          break;
        case "city_artist_count":
          aValue =
            artistCountByCity.get(
              cityCountKey(a.city_name, a.state_name, a.country_name)
            ) || 0;
          bValue =
            artistCountByCity.get(
              cityCountKey(b.city_name, b.state_name, b.country_name)
            ) || 0;
          break;
        case "city_shop_count":
          aValue =
            shopCountByCity.get(
              cityCountKey(a.city_name, a.state_name, a.country_name)
            ) || 0;
          bValue =
            shopCountByCity.get(
              cityCountKey(b.city_name, b.state_name, b.country_name)
            ) || 0;
          break;
        case "city_name":
        default:
          aValue = a.city_name.toLowerCase();
          bValue = b.city_name.toLowerCase();
          break;
      }
      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [
    cities,
    searchQuery,
    sortColumn,
    sortDirection,
    artistCountByCity,
    shopCountByCity,
  ]);

  // Filter and sort countries (search + column sort, incl. count columns)
  const filteredAndSortedCountries = useMemo(() => {
    let filtered = countries;
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = countries.filter(
        c =>
          c.country_name.toLowerCase().includes(query) ||
          c.id.toString().includes(query)
      );
    }
    return [...filtered].sort((a, b) => {
      let aValue: string | number;
      let bValue: string | number;
      switch (sortColumn) {
        case "id":
          aValue = a.id;
          bValue = b.id;
          break;
        case "continent":
          aValue = (a.continent || "").toLowerCase();
          bValue = (b.continent || "").toLowerCase();
          break;
        case "country_city_count":
          aValue = cityCountByCountry.get(countryCountKey(a.country_name)) || 0;
          bValue = cityCountByCountry.get(countryCountKey(b.country_name)) || 0;
          break;
        case "country_artist_count":
          aValue =
            artistCountByCountry.get(countryCountKey(a.country_name)) || 0;
          bValue =
            artistCountByCountry.get(countryCountKey(b.country_name)) || 0;
          break;
        case "country_shop_count":
          aValue = shopCountByCountry.get(countryCountKey(a.country_name)) || 0;
          bValue = shopCountByCountry.get(countryCountKey(b.country_name)) || 0;
          break;
        case "country_name":
        default:
          aValue = a.country_name.toLowerCase();
          bValue = b.country_name.toLowerCase();
          break;
      }
      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [
    countries,
    searchQuery,
    sortColumn,
    sortDirection,
    cityCountByCountry,
    artistCountByCountry,
    shopCountByCountry,
  ]);

  // Reset to the first page whenever the view (tab, search, or sort) changes.
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery, sortColumn, sortDirection]);

  const pageSlice = <T,>(rows: T[]): T[] =>
    rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const activeFilteredCount =
    activeTab === "artists"
      ? filteredAndSortedArtists.length
      : activeTab === "shops"
        ? filteredAndSortedShops.length
        : activeTab === "cities"
          ? filteredAndSortedCities.length
          : activeTab === "countries"
            ? filteredAndSortedCountries.length
            : 0;

  // Hide "deleted" submissions from the admin table (they stay in DB)
  const visibleSubmissions = useMemo(
    () =>
      submissions.filter((s: { status?: string }) => s.status !== "deleted"),
    [submissions]
  );

  const [updatingSubmissionId, setUpdatingSubmissionId] = useState<
    string | null
  >(null);

  const handleUpdateSubmissionStatus = async (
    id: string,
    status: SubmissionStatus
  ) => {
    try {
      setUpdatingSubmissionId(id);
      await updateSubmission(id, status);
      await loadSubmissions();
    } catch (err) {
      console.error("Failed to update submission status:", err);
      setError({
        type: "error",
        text:
          err instanceof Error ? err.message : "Failed to update submission",
      });
    } finally {
      setUpdatingSubmissionId(null);
    }
  };

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(column);
      setSortDirection(NUMERIC_SORT_COLUMNS.has(column) ? "desc" : "asc");
    }
  };

  // DataTable reports the next sort (asc → desc → null). Route every header
  // activation through handleSort so count columns still open descending and
  // repeat clicks toggle direction instead of clearing the sort.
  const tableSort: TableSort = { key: sortColumn, direction: sortDirection };
  const handleTableSort = (next: TableSort | null) =>
    handleSort((next?.key ?? sortColumn) as SortColumn);

  const handleRetry = () => {
    if (activeTab === "artists") {
      loadArtists();
    } else if (activeTab === "shops") {
      loadShops();
    }
  };

  // Deep-link from Link Health (/admin/data?tab=artists&edit=<id>): open that
  // record's edit panel, then drop the param so it doesn't reopen on close.
  useEffect(() => {
    const editId = searchParams.get("edit");
    if (!editId) return;
    const id = parseInt(editId, 10);
    const next = new URLSearchParams(searchParams);
    next.delete("edit");
    setSearchParams(next, { replace: true });
    if (Number.isNaN(id)) return;
    if (activeTab === "artists") setEditorTarget({ type: "artist", id });
    else if (activeTab === "shops") setEditorTarget({ type: "shop", id });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, activeTab]);

  // Search control shared by the consolidated bar (compact) and the embedded
  // pages (full-width). Same value/onChange wiring; only the placeholder and
  // variant differ. Result count is intentionally omitted.
  const renderSearchControls = (compact: boolean) => {
    const searchable =
      activeTab === "artists" ||
      activeTab === "shops" ||
      activeTab === "cities" ||
      activeTab === "countries";
    if (!searchable || loading) return null;

    const placeholder = compact
      ? activeTab === "artists"
        ? "Search artists…"
        : activeTab === "shops"
          ? "Search shops…"
          : activeTab === "cities"
            ? "Search cities…"
            : "Search countries…"
      : activeTab === "artists"
        ? "Search artists by name, Instagram, location, shop, or ID..."
        : activeTab === "shops"
          ? "Search shops by name, Instagram, location, address, or ID..."
          : activeTab === "cities"
            ? "Search cities by name, state, or country..."
            : "Search countries by name or ID...";

    const search = (
      <SearchBar
        size={compact ? "compact" : "medium"}
        value={searchQuery}
        onValueChange={setSearchQuery}
        placeholder={placeholder}
        aria-label={`Search ${activeTab}`}
      />
    );
    return compact ? (
      <div className={styles.headerSearch}>{search}</div>
    ) : (
      search
    );
  };

  type City = (typeof cities)[number];
  type Country = (typeof countries)[number];

  const cityKey = (city: City) =>
    cityCountKey(city.city_name, city.state_name, city.country_name);
  const countryKey = (country: Country) =>
    countryCountKey(country.country_name);

  const artistColumns: DataTableColumn<Artist>[] = [
    { key: "id", header: "ID", sortable: true, width: "1%" },
    { key: "name", header: "Name", sortable: true, cell: a => strong(a.name) },
    {
      key: "instagram_handle",
      header: "Instagram",
      sortable: true,
      mono: true,
      cell: a =>
        a.instagram_handle ? (
          <InstagramLink
            handle={a.instagram_handle}
            label={a.instagram_handle}
          />
        ) : (
          "—"
        ),
    },
    {
      key: "status",
      header: "Status",
      cell: a => (
        <StatusPill
          status={linkStatuses.artists[a.id]?.status}
          detail={healthDetail(linkStatuses.artists[a.id])}
          busy={checkingLink[`artist:${a.id}`]}
          onClick={() => runLinkCheck("artist", a.id)}
        />
      ),
    },
    {
      key: "location",
      header: "Location",
      sortable: true,
      cell: a => (
        <span className={styles.ellipsisCell}>
          {shortLocation(a.city_name, a.state_name, a.country_name)}
        </span>
      ),
    },
    {
      key: "shop_name",
      header: "Shop",
      sortable: true,
      cell: a => (
        <span className={styles.shopEllipsis}>{a.shop_name || "—"}</span>
      ),
    },
    {
      key: "is_traveling",
      header: "Traveling",
      sortable: true,
      align: "center",
      cell: a =>
        a.is_traveling ? <span className={styles.traveling}>✓</span> : "—",
    },
  ];

  const shopColumns: DataTableColumn<Shop>[] = [
    { key: "id", header: "ID", sortable: true, width: "1%" },
    {
      key: "shop_name",
      header: "Shop Name",
      sortable: true,
      cell: s => strong(s.shop_name),
    },
    {
      key: "instagram_handle",
      header: "Instagram",
      sortable: true,
      mono: true,
      cell: s =>
        s.instagram_handle ? (
          <InstagramLink
            handle={s.instagram_handle}
            label={s.instagram_handle}
          />
        ) : (
          "—"
        ),
    },
    {
      key: "status",
      header: "Status",
      cell: s => (
        <StatusPill
          status={linkStatuses.shops[s.id]?.status}
          detail={healthDetail(linkStatuses.shops[s.id])}
          busy={checkingLink[`shop:${s.id}`]}
          onClick={() => runLinkCheck("shop", s.id)}
        />
      ),
    },
    {
      key: "location",
      header: "Location",
      sortable: true,
      cell: s => (
        <span className={styles.ellipsisCell}>
          {shortLocation(s.city_name, s.state_name, s.country_name)}
        </span>
      ),
    },
    {
      key: "shop_artist_count",
      header: "Artists",
      sortable: true,
      width: "1%",
      cell: s =>
        artistCountByShop.get((s.shop_name || "").trim().toLowerCase()) || 0,
    },
    {
      key: "geocoded",
      header: "Geocoded",
      sortable: true,
      width: "1%",
      cell: s =>
        s.latitude != null && s.longitude != null ? (
          "Yes"
        ) : (
          <Pill
            tone="error"
            interactive={false}
            text="Not geocoded"
            style={ROUND_PILL}
          />
        ),
    },
  ];

  const cityColumns: DataTableColumn<City>[] = [
    { key: "id", header: "ID", sortable: true, width: "1%" },
    {
      key: "city_name",
      header: "City",
      sortable: true,
      cell: c => strong(c.city_name),
    },
    {
      key: "state",
      header: "State",
      sortable: true,
      cell: c => c.state_name || "—",
    },
    {
      key: "country",
      header: "Country",
      sortable: true,
      cell: c => c.country_name || "—",
    },
    {
      key: "city_artist_count",
      header: "Artists",
      sortable: true,
      width: "1%",
      cell: c => artistCountByCity.get(cityKey(c)) || 0,
    },
    {
      key: "city_shop_count",
      header: "Shops",
      sortable: true,
      width: "1%",
      cell: c => shopCountByCity.get(cityKey(c)) || 0,
    },
  ];

  const countryColumns: DataTableColumn<Country>[] = [
    { key: "id", header: "ID", sortable: true, width: "1%" },
    {
      key: "country_name",
      header: "Country",
      sortable: true,
      cell: c => strong(c.country_name),
    },
    {
      key: "continent",
      header: "Continent",
      sortable: true,
      cell: c => c.continent || "—",
    },
    {
      key: "country_city_count",
      header: "Cities",
      sortable: true,
      width: "1%",
      cell: c => cityCountByCountry.get(countryKey(c)) || 0,
    },
    {
      key: "country_artist_count",
      header: "Artists",
      sortable: true,
      width: "1%",
      cell: c => artistCountByCountry.get(countryKey(c)) || 0,
    },
    {
      key: "country_shop_count",
      header: "Shops",
      sortable: true,
      width: "1%",
      cell: c => shopCountByCountry.get(countryKey(c)) || 0,
    },
  ];

  const submissionLead: DataTableColumn<Submission>[] = [
    {
      key: "id",
      header: "ID",
      cell: s => `${s.id.substring(0, 8)}...`,
    },
    {
      key: "created_at",
      header: "Date",
      cell: s => strong(new Date(s.created_at).toLocaleDateString()),
    },
  ];
  const submissionTail: DataTableColumn<Submission>[] = [
    { key: "email", header: "Email", cell: s => s.reporter_email || "—" },
    {
      key: "status",
      header: "Status",
      cell: s => <SubmissionStatus status={s.status} />,
    },
    {
      key: "actions",
      header: <span className={styles.visuallyHidden}>Actions</span>,
      width: "1%",
      cell: s => (
        <SubmissionActions
          submission={s}
          updating={updatingSubmissionId === s.id}
          onUpdateStatus={handleUpdateSubmissionStatus}
        />
      ),
    },
  ];
  const submissionColumns: DataTableColumn<Submission>[] =
    activeTab === "new_artists"
      ? [
          ...submissionLead,
          {
            key: "artist_name",
            header: "Name",
            cell: s => s.artist_name || "—",
          },
          {
            key: "instagram",
            header: "Instagram",
            mono: true,
            cell: s =>
              s.artist_instagram_handle ? (
                <InstagramLink
                  handle={s.artist_instagram_handle}
                  label={`@${s.artist_instagram_handle}`}
                />
              ) : (
                "—"
              ),
          },
          {
            key: "location",
            header: "Location",
            cell: s =>
              [s.artist_city, s.artist_state, s.artist_country]
                .filter(Boolean)
                .join(", ") || "—",
          },
          ...submissionTail,
        ]
      : [
          ...submissionLead,
          {
            key: "entity",
            header: "Entity",
            cell: s => `${s.entity_type} #${s.entity_id}`,
          },
          {
            key: "changes",
            header: "Changes",
            cell: s =>
              s.details ? (
                <span className={styles.details}>
                  {s.details.substring(0, 100)}
                  {s.details.length > 100 ? "..." : ""}
                </span>
              ) : (
                "—"
              ),
          },
          {
            key: "details",
            header: "Details",
            cell: s => (
              <span className={styles.details}>{s.details || "—"}</span>
            ),
          },
          ...submissionTail,
        ];

  const brokenLinkColumns: DataTableColumn<BrokenLinkResult>[] = [
    {
      key: "entity_type",
      header: "Type",
      cell: l => strong(l.entity_type === "artist" ? "Artist" : "Shop"),
    },
    { key: "entity_name", header: "Name", cell: l => strong(l.entity_name) },
    {
      key: "instagram_handle",
      header: "Instagram",
      mono: true,
      cell: l => (
        <InstagramLink
          handle={l.instagram_handle}
          label={`@${l.instagram_handle.replace("@", "")}`}
        />
      ),
    },
    {
      key: "status_code",
      header: "Status",
      cell: l => (
        <Pill
          tone="error"
          interactive={false}
          text={String(l.status_code ?? "N/A")}
          style={ROUND_PILL}
        />
      ),
    },
    {
      key: "error_message",
      header: "Error",
      cell: l => (
        <span className={styles.details}>{l.error_message || "—"}</span>
      ),
    },
    {
      key: "checked_at",
      header: "Last Checked",
      cell: l => new Date(l.checked_at).toLocaleDateString(),
    },
  ];

  // AdminTable maps the kit's tertiary text to trad red (headers), which would
  // paint the empty row red too; keep the old muted grey italic note.
  const emptyNote = (text: string) => (
    <span className={styles.empty}>{text}</span>
  );
  const noMatch = (entity: string) =>
    emptyNote(
      searchQuery ? `No ${entity} match your search` : `No ${entity} found`
    );
  const pageCount = Math.ceil(activeFilteredCount / PAGE_SIZE);

  return (
    <div
      className={`${styles.pageContainer} ${!embeddedTab ? styles.consolidated : ""}`}
    >
      <div className={styles.mainCol} ref={rootRef}>
        <div className={styles.container}>
          {embeddedTab && (
            <h1 className={styles.title}>{EMBEDDED_TITLES[embeddedTab]}</h1>
          )}
          {!embeddedTab && (
            <div className={styles.dataHeaderBar}>
              <Tabs
                className={styles.dataTabs}
                style={DATA_TABS_TOKENS}
                tabs={[
                  { value: "artists", label: "Artists" },
                  { value: "shops", label: "Shops" },
                  { value: "cities", label: "Cities" },
                  { value: "countries", label: "Countries" },
                ]}
                value={activeTab}
                onChange={tab => handleTabChange(tab as TabType)}
              />
              {renderSearchControls(true)}
            </div>
          )}

          {/* Embedded pages keep their full-width search below the title */}
          {embeddedTab && renderSearchControls(false)}

          {/* Content */}
          <div className={styles.content}>
            {error && (
              <FormAlert
                tone="error"
                onRetry={handleRetry}
                retryLoading={loading}
              >
                {error.text}
              </FormAlert>
            )}

            {activeTab === "artists" && (
              <AdminTable
                aria-label="Artists"
                columns={artistColumns}
                rows={pageSlice(filteredAndSortedArtists)}
                rowKey="id"
                loading={loading}
                empty={noMatch("artists")}
                sort={tableSort}
                onSortChange={handleTableSort}
                onRowClick={a => setEditorTarget({ type: "artist", id: a.id })}
                stickyHeader
                maxHeight={PINNED_TABLE_HEIGHT}
              />
            )}

            {activeTab === "shops" && (
              <AdminTable
                aria-label="Shops"
                columns={shopColumns}
                rows={pageSlice(filteredAndSortedShops)}
                rowKey="id"
                loading={loading}
                empty={noMatch("shops")}
                sort={tableSort}
                onSortChange={handleTableSort}
                onRowClick={s => setEditorTarget({ type: "shop", id: s.id })}
                stickyHeader
                maxHeight={PINNED_TABLE_HEIGHT}
              />
            )}

            {activeTab === "cities" && (
              <AdminTable
                aria-label="Cities"
                columns={cityColumns}
                rows={pageSlice(filteredAndSortedCities)}
                rowKey="id"
                loading={dataLoading}
                empty={noMatch("cities")}
                sort={tableSort}
                onSortChange={handleTableSort}
                onRowClick={city => setEditorTarget({ type: "city", city })}
                stickyHeader
                maxHeight={PINNED_TABLE_HEIGHT}
              />
            )}

            {activeTab === "countries" && (
              <AdminTable
                aria-label="Countries"
                columns={countryColumns}
                rows={pageSlice(filteredAndSortedCountries)}
                rowKey="id"
                empty={noMatch("countries")}
                sort={tableSort}
                onSortChange={handleTableSort}
                onRowClick={country =>
                  setEditorTarget({ type: "country", country })
                }
                stickyHeader
                maxHeight={PINNED_TABLE_HEIGHT}
              />
            )}

            {PAGINATED_TABS.includes(activeTab) && pageCount > 1 && (
              <div className={styles.pagination}>
                <Pagination
                  page={currentPage}
                  pageCount={pageCount}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}

            {(activeTab === "new_artists" || activeTab === "bugs") &&
              (error && !loading ? (
                <FormAlert tone="error">{error.text}</FormAlert>
              ) : (
                <AdminTable
                  aria-label={
                    activeTab === "new_artists" ? "Submissions" : "Bug reports"
                  }
                  columns={submissionColumns}
                  rows={visibleSubmissions}
                  rowKey="id"
                  loading={loading}
                  empty={emptyNote(
                    `No ${
                      activeTab === "new_artists" ? "new artist" : "bug"
                    } submissions yet.`
                  )}
                />
              ))}

            {activeTab === "broken_links" && (
              <AdminTable
                aria-label="Broken links"
                columns={brokenLinkColumns}
                rows={brokenLinks}
                rowKey={(l, idx) => `${l.entity_type}-${l.entity_id}-${idx}`}
                loading={loading}
                empty={emptyNote("No broken links found.")}
              />
            )}

            {activeTab === "claims" && <AdminClaims />}

            {activeTab !== "artists" &&
              activeTab !== "shops" &&
              activeTab !== "cities" &&
              activeTab !== "countries" &&
              activeTab !== "new_artists" &&
              activeTab !== "bugs" &&
              activeTab !== "broken_links" &&
              activeTab !== "claims" && (
                <div className={styles.comingSoon}>
                  <p>Coming soon: {activeTab} table view</p>
                </div>
              )}
          </div>
        </div>
      </div>
      <RecordEditor
        target={editorTarget}
        onClose={() => setEditorTarget(null)}
        onMutated={(t, action) => {
          if (t.type === "artist") {
            if (action === "deleted")
              setArtists(p => p.filter(a => a.id !== t.id));
            else loadArtists();
          } else if (t.type === "shop") {
            if (action === "deleted")
              setAllShops(p => p.filter(s => s.id !== t.id));
            else loadShops();
          } else if (t.type === "city") {
            refetchAdminData();
          } else {
            if (action === "deleted")
              setCountries(p => p.filter(c => c.id !== t.country.id));
            else loadStats();
          }
        }}
      />
    </div>
  );
}
