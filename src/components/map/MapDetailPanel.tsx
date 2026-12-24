import { useState, useMemo } from "react";
import { Tabs } from "../common/Tabs";
import { CountBadge } from "../common/CountBadge";
import type { Artist } from "../../types/entities";
import type { CityDot } from "./MapView";
import styles from "./MapDetailPanel.module.css";
import { PanelHeroBackground } from "./PanelHeroBackground";
import { useSavedItems } from "../../contexts/SavedItemsContext";
import { useAuth } from "../../contexts/AuthContext";
import { useFeatureFlag } from "../../contexts/FeatureFlagsContext";
import SaveButton from "../common/SaveButton";
import { trackMapUi } from "../../utils/analytics";

type ShopEntry = {
  id: number;
  shop_name: string;
  slug?: string | null;
  created_at?: string | null;
};

interface MapDetailPanelProps {
  title: string;
  subtitle?: string;
  variant: "city" | "region";
  artists: Artist[];
  shops: ShopEntry[];
  cityDots?: CityDot[];
  loading?: boolean;
  onClose: () => void;
  onCityClick?: (city: CityDot) => void;
  onArtistClick?: (artist: Artist) => void;
  onShopClick?: (shop: ShopEntry) => void;
  onStateClick?: (stateName: string) => void;
  groupBy?: "city" | "state";
  /** Pad the hero content down to clear a search bar floating over the panel
   *  top (docked search sidebar), letting the hero art fill behind it. */
  heroInset?: boolean;
  /** Hide the card's own close button (the docked sidebar closes via the
   *  search bar's X instead). */
  hideClose?: boolean;
  onRequireAuth?: () => void;
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        x="2"
        y="2"
        width="20"
        height="20"
        rx="5"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="2" />
      <circle cx="18" cy="6" r="1.5" fill="currentColor" />
    </svg>
  );
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M3 4.5L6 7.5L9 4.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function MapDetailPanel({
  title,
  subtitle,
  variant,
  artists,
  shops,
  cityDots,
  loading,
  onClose,
  onCityClick,
  onArtistClick,
  onShopClick,
  onStateClick,
  groupBy = "city",
  heroInset,
  hideClose,
  onRequireAuth,
}: MapDetailPanelProps) {
  const { isSaved, toggleSave } = useSavedItems();
  const { user } = useAuth();
  const accountsEnabled = useFeatureFlag("accounts");
  const [activeTab, setActiveTab] = useState("artists");
  const [expandedCities, setExpandedCities] = useState<Set<string>>(
    new Set()
  );

  const hasTabs = shops.length > 0;

  const toggleCity = (cityName: string) => {
    setExpandedCities(prev => {
      const next = new Set(prev);
      if (next.has(cityName)) {
        next.delete(cityName);
      } else {
        next.add(cityName);
      }
      return next;
    });
  };

  // Group artists by city for region variant
  const artistsByCity = useMemo(() => {
    if (variant !== "region") return null;
    const map = new Map<string, { dot: CityDot | null; artists: Artist[] }>();
    artists.forEach(artist => {
      const locations = artist.locations?.length
        ? artist.locations
        : [
            {
              city_name: artist.city_name,
              state_name: artist.state_name,
            },
          ];
      for (const loc of locations) {
        const cityName = loc.city_name || "Unknown";
        if (!map.has(cityName)) {
          const dot =
            cityDots?.find(
              d =>
                d.cityName === cityName &&
                d.stateName === (loc.state_name || null)
            ) || null;
          map.set(cityName, { dot, artists: [] });
        }
        map.get(cityName)!.artists.push(artist);
        break; // Only count each artist once
      }
    });
    // Sort cities A-Z, sort artists within each city A-Z
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([cityName, group]) => [
        cityName,
        {
          ...group,
          artists: [...group.artists].sort((a, b) =>
            (a.name || "").localeCompare(b.name || "")
          ),
        },
      ]) as [string, { dot: CityDot | null; artists: Artist[] }][];
  }, [variant, artists, cityDots]);

  // Group shops by city for region variant
  const shopsByCity = useMemo(() => {
    if (variant !== "region") return null;
    const map = new Map<string, { dot: CityDot | null; shops: ShopEntry[] }>();
    artists.forEach(artist => {
      const locations = artist.locations?.length ? artist.locations : [];
      locations.forEach(loc => {
        if (!loc.shop_id || !loc.shop_name) return;
        const cityName = loc.city_name || "Unknown";
        if (!map.has(cityName)) {
          const dot =
            cityDots?.find(
              d =>
                d.cityName === cityName &&
                d.stateName === (loc.state_name || null)
            ) || null;
          map.set(cityName, { dot, shops: [] });
        }
        const group = map.get(cityName)!;
        if (!group.shops.some(s => s.id === loc.shop_id)) {
          group.shops.push({
            id: loc.shop_id,
            shop_name: loc.shop_name,
            slug: loc.shop_slug,
          });
        }
      });
    });
    return Array.from(map.entries())
      .filter(([, v]) => v.shops.length > 0)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([cityName, group]) => [
        cityName,
        {
          ...group,
          shops: [...group.shops].sort((a, b) =>
            a.shop_name.localeCompare(b.shop_name)
          ),
        },
      ]) as [string, { dot: CityDot | null; shops: ShopEntry[] }][];
  }, [variant, artists, cityDots]);

  // Group artists by state for state-having country panels (US/CA/AU)
  const artistsByState = useMemo(() => {
    if (variant !== "region" || groupBy !== "state") return null;
    const map = new Map<string, Artist[]>();
    artists.forEach(artist => {
      const locations = artist.locations?.length
        ? artist.locations
        : [{ state_name: artist.state_name }];
      for (const loc of locations) {
        const stateName =
          loc.state_name && loc.state_name !== "N/A"
            ? loc.state_name
            : "Other";
        if (!map.has(stateName)) map.set(stateName, []);
        map.get(stateName)!.push(artist);
        break;
      }
    });
    return Array.from(map.entries()).sort((a, b) =>
      a[0] === "Other" ? 1 : b[0] === "Other" ? -1 : a[0].localeCompare(b[0])
    );
  }, [variant, groupBy, artists]);

  const shopsByState = useMemo(() => {
    if (variant !== "region" || groupBy !== "state") return null;
    const map = new Map<string, Set<number>>();
    artists.forEach(artist => {
      const locations = artist.locations?.length ? artist.locations : [];
      locations.forEach(loc => {
        if (!loc.shop_id) return;
        const stateName =
          loc.state_name && loc.state_name !== "N/A"
            ? loc.state_name
            : "Other";
        if (!map.has(stateName)) map.set(stateName, new Set());
        map.get(stateName)!.add(loc.shop_id);
      });
    });
    return Array.from(map.entries())
      .map(([state, ids]) => [state, ids.size] as [string, number])
      .filter(([, count]) => count > 0)
      .sort((a, b) =>
        a[0] === "Other" ? 1 : b[0] === "Other" ? -1 : a[0].localeCompare(b[0])
      );
  }, [variant, groupBy, artists]);

  const renderArtistRow = (artist: Artist) => (
    <div
      key={artist.id}
      className={styles.listItem}
      role="button"
      tabIndex={0}
      onClick={() => onArtistClick?.(artist)}
      onKeyDown={e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onArtistClick?.(artist);
        }
      }}
    >
      <span className={styles.artistName}>{artist.name}</span>
      {artist.instagram_handle && (
        <a
          href={`https://instagram.com/${artist.instagram_handle}`}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.handleLink}
          onClick={e => e.stopPropagation()}
        >
          <span className={styles.handle}>@{artist.instagram_handle}</span>
          <InstagramIcon className={styles.handleIcon} />
        </a>
      )}
      {accountsEnabled && (
        <SaveButton
          className={styles.rowSave}
          saved={isSaved("artist", artist.id)}
          label="artist"
          size="small"
          onToggle={e => {
            e.stopPropagation();
            if (!user) {
              onRequireAuth?.();
              return;
            }
            toggleSave("artist", artist.id);
          }}
        />
      )}
    </div>
  );

  const renderShopRow = (shop: ShopEntry) => (
    <div
      key={shop.id}
      className={styles.listItem}
      role="button"
      tabIndex={0}
      onClick={() => onShopClick?.(shop)}
      onKeyDown={e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onShopClick?.(shop);
        }
      }}
    >
      <span className={styles.shopName}>{shop.shop_name}</span>
      {accountsEnabled && (
        <SaveButton
          className={styles.rowSave}
          saved={isSaved("shop", shop.id)}
          label="shop"
          size="small"
          onToggle={e => {
            e.stopPropagation();
            if (!user) {
              onRequireAuth?.();
              return;
            }
            toggleSave("shop", shop.id);
          }}
        />
      )}
    </div>
  );

  return (
    <div className={styles.card}>
      <div className={styles.dragHandle} />
      <div className={styles.heroRegion}>
        <PanelHeroBackground />
        <div
          className={
            heroInset
              ? `${styles.heroContent} ${styles.heroContentInset}`
              : styles.heroContent
          }
        >

      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>{title}</h2>
          {subtitle && (
            <p className={styles.subtitle}>{subtitle}</p>
          )}
        </div>
        {!hideClose && (
          <div className={styles.headerActions}>
            <button
              className={styles.closeButton}
              onClick={onClose}
              title="Close"
            >
              &times;
            </button>
          </div>
        )}
      </div>

      {hasTabs ? (
        <Tabs
          items={[
            { id: "artists", label: "Artists", count: artists.length },
            { id: "shops", label: "Shops", count: shops.length },
          ]}
          activeTab={activeTab}
          onTabChange={tab => {
            trackMapUi("panel_tab", tab);
            setActiveTab(tab);
          }}
          className={styles.tabs}
        />
      ) : (
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statValue}>{artists.length}</span>
            <span className={styles.statLabel}>
              {artists.length === 1 ? "Artist" : "Artists"}
            </span>
          </div>
        </div>
      )}
        </div>
      </div>

      <div className={styles.list}>
        {loading && (
          <div className={styles.loading}>Loading...</div>
        )}

        {!loading &&
          (!hasTabs || activeTab === "artists") &&
          variant === "city" && (
            <>
              {artists.length === 0 && (
                <div className={styles.loading}>
                  No artist details available
                </div>
              )}
              {artists.map(renderArtistRow)}
            </>
          )}

        {!loading &&
          activeTab === "artists" &&
          variant === "region" &&
          groupBy === "city" &&
          artistsByCity && (
            <>
              {artistsByCity.length === 0 && (
                <div className={styles.loading}>
                  No artist details available
                </div>
              )}
              {artistsByCity.length === 1
                ? artistsByCity[0][1].artists.map(renderArtistRow)
                : artistsByCity.map(([cityName, group]) => {
                    const isExpanded = expandedCities.has(
                      `artists:${cityName}`
                    );
                    return (
                      <div key={cityName} className={styles.cityGroup}>
                        <button
                          className={styles.cityGroupHeader}
                          onClick={() => {
                            toggleCity(`artists:${cityName}`);
                            if (group.dot) {
                              onCityClick?.(group.dot);
                            }
                          }}
                        >
                          <span className={styles.cityGroupLeft}>
                            <span className={styles.cityGroupName}>
                              {cityName}
                            </span>
                            <CountBadge count={group.artists.length} />
                          </span>
                          <ChevronIcon
                            className={`${styles.cityGroupChevron} ${!isExpanded ? styles.chevronCollapsed : ""}`}
                          />
                        </button>
                        {isExpanded && group.artists.map(renderArtistRow)}
                      </div>
                    );
                  })}
            </>
          )}

        {!loading &&
          (!hasTabs || activeTab === "artists") &&
          variant === "region" &&
          groupBy === "state" &&
          artistsByState && (
            <>
              {artistsByState.length === 0 && (
                <div className={styles.loading}>
                  No artist details available
                </div>
              )}
              {artistsByState.map(([stateName, stateArtists]) => {
                const isOther = stateName === "Other";
                const inner = (
                  <>
                    <span className={styles.cityGroupLeft}>
                      <span className={styles.cityGroupName}>{stateName}</span>
                      <CountBadge count={stateArtists.length} />
                    </span>
                    {!isOther && (
                      <ChevronIcon className={styles.drillChevron} />
                    )}
                  </>
                );
                return isOther ? (
                  <div
                    key={stateName}
                    className={`${styles.cityGroupHeader} ${styles.cityGroupStatic}`}
                  >
                    {inner}
                  </div>
                ) : (
                  <button
                    key={stateName}
                    className={styles.cityGroupHeader}
                    onClick={() => onStateClick?.(stateName)}
                  >
                    {inner}
                  </button>
                );
              })}
            </>
          )}

        {!loading &&
          hasTabs &&
          activeTab === "shops" &&
          variant === "city" &&
          shops.map(renderShopRow)}

        {!loading &&
          hasTabs &&
          activeTab === "shops" &&
          variant === "region" &&
          groupBy === "city" &&
          shopsByCity &&
          (shopsByCity.length === 1
            ? shopsByCity[0][1].shops.map(renderShopRow)
            : shopsByCity.map(([cityName, group]) => {
                const isExpanded = expandedCities.has(`shops:${cityName}`);
                return (
                  <div key={cityName} className={styles.cityGroup}>
                    <button
                      className={styles.cityGroupHeader}
                      onClick={() => {
                        toggleCity(`shops:${cityName}`);
                        if (group.dot) {
                          onCityClick?.(group.dot);
                        }
                      }}
                    >
                      <span className={styles.cityGroupLeft}>
                        <span className={styles.cityGroupName}>
                          {cityName}
                        </span>
                        <CountBadge count={group.shops.length} />
                      </span>
                      <ChevronIcon
                        className={`${styles.cityGroupChevron} ${!isExpanded ? styles.chevronCollapsed : ""}`}
                      />
                    </button>
                    {isExpanded && group.shops.map(renderShopRow)}
                  </div>
                );
              }))}

        {!loading &&
          hasTabs &&
          activeTab === "shops" &&
          variant === "region" &&
          groupBy === "state" &&
          shopsByState &&
          shopsByState.map(([stateName, count]) => {
            const isOther = stateName === "Other";
            const inner = (
              <>
                <span className={styles.cityGroupLeft}>
                  <span className={styles.cityGroupName}>{stateName}</span>
                  <CountBadge count={count} />
                </span>
                {!isOther && (
                  <ChevronIcon className={styles.drillChevron} />
                )}
              </>
            );
            return isOther ? (
              <div
                key={stateName}
                className={`${styles.cityGroupHeader} ${styles.cityGroupStatic}`}
              >
                {inner}
              </div>
            ) : (
              <button
                key={stateName}
                className={styles.cityGroupHeader}
                onClick={() => onStateClick?.(stateName)}
              >
                {inner}
              </button>
            );
          })}
      </div>
    </div>
  );
}
