import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  fetchRecentArtists,
  fetchRecentShops,
  fetchRecentCountries,
  getArtistUrl,
  getShopUrl,
} from "../../services/api";
import { formatRelativeTime } from "../../utils/relativeTime";
import { trackRecentlyAddedClick } from "../../utils/analytics";
import InstagramLogoUrl from "/logo-instagram.svg";
import GlobeIcon from "../../assets/icons/globeIcon";
import ArtistsIcon from "../../assets/icons/artistsIcon";
import ShopsIcon from "../../assets/icons/shopsIcon";
import styles from "./RecentlyAdded.module.css";

interface Artist {
  id: number;
  name: string;
  slug?: string | null;
  instagram_handle?: string | null;
  city_name?: string;
  state_name?: string;
  country_name?: string;
  created_at?: string | null;
  is_traveling?: boolean;
}

interface Shop {
  id: number;
  shop_name: string;
  slug?: string | null;
  instagram_handle?: string | null;
  city_name?: string;
  state_name?: string;
  country_name?: string;
  created_at?: string | null;
}

interface Country {
  id: number;
  country_name: string;
  created_at?: string | null;
}

// Unified feed item type
type FeedItemType = "artist" | "shop" | "country";

interface FeedItem {
  id: number;
  type: FeedItemType;
  name: string; // Artist name, shop name, or location name
  slug?: string | null;
  instagram_handle?: string | null;
  city_name?: string;
  state_name?: string;
  country_name?: string;
  created_at?: string | null;
  is_traveling?: boolean;
  // For sorting - timestamp from created_at if available, otherwise id (higher = newer)
  sortKey: number;
}

interface RecentlyAddedProps {
  limit?: number;
  includeLocations?: boolean; // Option to include/exclude locations and countries
  /** Fill the parent's height and scroll naturally (sidebar), instead of the
   *  capped, self-scrolling homepage widget. Also keeps rows on one line. */
  fill?: boolean;
}

export default function RecentlyAdded({
  limit = 10,
  includeLocations = false,
  fill = false,
}: RecentlyAddedProps) {
  const wrapperClass = `${styles.wrapper} ${fill ? styles.wrapperFill : ""}`;
  const feedClass = `${styles.feed} ${fill ? styles.feedFill : ""}`;
  const contentClass = `${styles.content} ${fill ? styles.contentNoWrap : ""}`;
  const [artists, setArtists] = useState<Artist[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadRecentlyAdded() {
      try {
        setIsLoading(true);
        const [artistsData, shopsData, countriesData] = includeLocations
          ? await Promise.all([
              fetchRecentArtists(limit),
              fetchRecentShops(limit),
              fetchRecentCountries(limit),
            ])
          : [
              await fetchRecentArtists(limit),
              await fetchRecentShops(limit),
              [],
            ];

        const transformedArtists = artistsData.map((artist: any) => ({
          id: artist.id,
          name: artist.name,
          slug: artist.slug || null,
          instagram_handle: artist.instagram_handle,
          city_name: artist.city_name || null,
          state_name: artist.state_name || null,
          country_name: artist.country_name || null,
          created_at: artist.created_at,
          is_traveling: artist.is_traveling || false,
        }));

        const transformedShops = shopsData.map((shop: any) => ({
          id: shop.id,
          shop_name: shop.shop_name,
          slug: shop.slug || null,
          instagram_handle: shop.instagram_handle,
          city_name: shop.city_name || null,
          state_name: shop.state_name || null,
          country_name: shop.country_name || null,
          created_at: shop.created_at,
        }));

        const transformedCountries =
          countriesData.length > 0
            ? countriesData.map((country: any) => ({
                id: country.id,
                country_name: country.country_name,
                created_at: country.created_at,
              }))
            : [];

        setArtists(transformedArtists);
        setShops(transformedShops);
        setCountries(transformedCountries);
      } catch (err) {
        console.error("Error loading recently added:", err);
        setError("Failed to load recently added");
      } finally {
        setIsLoading(false);
      }
    }

    loadRecentlyAdded();
  }, [limit]);

  // Merge and sort feed items by most recent first
  const feedItems = useMemo<FeedItem[]>(() => {
    const items: FeedItem[] = [];

    // Add artists
    artists.forEach(artist => {
      // Sort by created_at timestamp if available, otherwise use id (higher = newer)
      let sortKey: number;
      if (artist.created_at) {
        const timestamp = new Date(artist.created_at).getTime();
        sortKey = isNaN(timestamp) ? artist.id : timestamp;
      } else {
        sortKey = artist.id;
      }

      items.push({
        id: artist.id,
        type: "artist",
        name: artist.name,
        slug: artist.slug || null,
        instagram_handle: artist.instagram_handle,
        city_name: artist.city_name,
        state_name: artist.state_name,
        country_name: artist.country_name,
        created_at: artist.created_at,
        is_traveling: artist.is_traveling,
        sortKey,
      });
    });

    // Add shops
    shops.forEach(shop => {
      // Sort by created_at timestamp if available, otherwise use id (higher = newer)
      let sortKey: number;
      if (shop.created_at) {
        const timestamp = new Date(shop.created_at).getTime();
        sortKey = isNaN(timestamp) ? shop.id : timestamp;
      } else {
        sortKey = shop.id;
      }

      items.push({
        id: shop.id,
        type: "shop",
        name: shop.shop_name,
        slug: shop.slug || null,
        instagram_handle: shop.instagram_handle,
        city_name: shop.city_name,
        state_name: shop.state_name,
        country_name: shop.country_name,
        created_at: shop.created_at,
        is_traveling: false,
        sortKey,
      });
    });

    // Add countries
    countries.forEach(country => {
      // Sort by created_at timestamp if available, otherwise use id (higher = newer)
      let sortKey: number;
      if (country.created_at) {
        const timestamp = new Date(country.created_at).getTime();
        sortKey = isNaN(timestamp) ? country.id : timestamp;
      } else {
        sortKey = country.id;
      }

      items.push({
        id: country.id,
        type: "country",
        name: country.country_name,
        instagram_handle: null,
        city_name: null,
        state_name: null,
        country_name: country.country_name,
        created_at: country.created_at,
        is_traveling: false,
        sortKey,
      });
    });

    // Cities are not included in the recently added feed

    // Sort by sortKey descending (most recent first) - all types together
    // This ensures the most recent items show up regardless of type
    const sorted = items.sort((a, b) => b.sortKey - a.sortKey);

    // Return the top 'limit' items, sorted by most recent first
    // This means if a city/country was just added, it will show up at the top
    return sorted.slice(0, limit);
  }, [artists, shops, countries, limit]);

  if (isLoading) {
    return (
      <div className={wrapperClass}>
        <h3 className={styles.label}>Recently Added</h3>
        <div className={styles.container}>
          <div className={feedClass}>
            {/* Skeleton loader - show 5 placeholder items */}
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className={styles.skeletonItem}>
                <div className={styles.skeletonIcon}></div>
                <div className={styles.skeletonContent}>
                  <div
                    className={styles.skeletonLine}
                    style={{ width: "60%" }}
                  ></div>
                  <div
                    className={styles.skeletonLine}
                    style={{ width: "40%" }}
                  ></div>
                </div>
                <div className={styles.skeletonBadge}></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={wrapperClass}>
        <h3 className={styles.label}>Recently Added</h3>
        <div className={styles.container}>
          <p className={styles.error}>{error}</p>
        </div>
      </div>
    );
  }

  const getItemUrl = (item: FeedItem): string => {
    switch (item.type) {
      case "artist":
        return getArtistUrl({
          id: item.id,
          slug: item.slug || null,
          name: item.name,
        });
      case "shop":
        return getShopUrl({
          id: item.id,
          slug: item.slug || null,
          shop_name: item.name,
        });
      case "country":
        // Search by country name
        return `/search-results?q=${encodeURIComponent(item.country_name || item.name)}`;
      default:
        return "#";
    }
  };

  return (
    <div className={wrapperClass}>
      <h3 className={styles.label}>Recently Added</h3>
      <div className={styles.container}>
        <div className={feedClass}>
          {feedItems.length === 0 ? (
            <p className={styles.empty}>No recent items</p>
          ) : (
            feedItems.map((item, index) => {
              const instagramUrl = item.instagram_handle
                ? `https://www.instagram.com/${item.instagram_handle}`
                : null;
              const itemUrl = getItemUrl(item);

              return (
                <React.Fragment key={`${item.type}-${item.id}`}>
                  <Link
                    to={itemUrl}
                    className={styles.item}
                    onClick={() =>
                      trackRecentlyAddedClick({
                        item_type: item.type,
                        item_id: item.id,
                        item_name: item.name,
                        item_instagram_handle:
                          item.instagram_handle || undefined,
                      })
                    }
                  >
                    <div className={contentClass}>
                      {item.type === "artist" ? (
                        instagramUrl ? (
                          <a
                            href={instagramUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.instagramLink}
                            onClick={e => {
                              e.preventDefault();
                              e.stopPropagation();
                              window.open(
                                instagramUrl,
                                "_blank",
                                "noopener,noreferrer"
                              );
                            }}
                          >
                            <ArtistsIcon className={styles.itemIcon} />
                          </a>
                        ) : (
                          <ArtistsIcon className={styles.itemIcon} />
                        )
                      ) : item.type === "country" ? (
                        <GlobeIcon className={styles.globeIcon} />
                      ) : item.type === "shop" ? (
                        <ShopsIcon className={styles.itemIcon} />
                      ) : (
                        <span className={styles.iconPlaceholder} />
                      )}
                      <span className={styles.handle}>
                        {item.type === "shop" ? (
                          <>
                            <span className={styles.name}>{item.name}</span>
                            {item.instagram_handle && (
                              <span className={styles.instagramHandle}>
                                {" "}
                                @{item.instagram_handle}
                              </span>
                            )}
                          </>
                        ) : item.type === "country" ? (
                          `${item.name} added to the directory`
                        ) : item.type === "artist" ? (
                          <>
                            <span className={styles.name}>{item.name}</span>
                            {item.instagram_handle && (
                              <span className={styles.instagramHandle}>
                                {" "}
                                @{item.instagram_handle}
                              </span>
                            )}
                          </>
                        ) : (
                          item.name
                        )}
                      </span>
                      {item.created_at && (
                        <span className={styles.time}>
                          {formatRelativeTime(item.created_at)}
                        </span>
                      )}
                    </div>
                  </Link>
                </React.Fragment>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
