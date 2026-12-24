import { Link } from "react-router-dom";
import { getShopUrl } from "../../services/api";
import { formatArtistLocation } from "../../utils/formatArtistLocation";
import { monthYear } from "../../utils/monthYear";
import type { Artist } from "../../types/entities";
import styles from "./MapShopPanel.module.css";
import { PanelHeroBackground } from "./PanelHeroBackground";
import { flags } from "../../lib/flags";
import { useSavedItems } from "../../contexts/SavedItemsContext";
import { useAuth } from "../../contexts/AuthContext";
import { useFeatureFlag } from "../../contexts/FeatureFlagsContext";
import SaveButton from "../common/SaveButton";
import { trackShopContact } from "../../utils/analytics";

function PinIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 21s-7-5.686-7-11a7 7 0 0 1 14 0c0 5.314-7 11-7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function PhoneIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" />
    </svg>
  );
}

function WebIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z" />
    </svg>
  );
}

export interface MapShopData {
  id: number;
  shop_name: string;
  slug?: string | null;
  instagram_handle?: string | null;
  city_name?: string | null;
  state_name?: string | null;
  country_name?: string | null;
  address?: string | null;
  phone_number?: string | null;
  website_url?: string | null;
  contact?: string | null;
  created_at?: string | null;
  artists: Artist[];
}

interface MapShopPanelProps {
  shop: MapShopData;
  onClose: () => void;
  showBackButton?: boolean;
  heroInset?: boolean;
  onArtistClick?: (artist: Artist) => void;
  onRequireAuth?: () => void;
}

export default function MapShopPanel({
  shop,
  onClose,
  showBackButton,
  heroInset,
  onArtistClick,
  onRequireAuth,
}: MapShopPanelProps) {
  const { isSaved, toggleSave } = useSavedItems();
  const { user } = useAuth();
  const accountsEnabled = useFeatureFlag("accounts");
  const locationString = shop.city_name
    ? formatArtistLocation({
        city_name: shop.city_name,
        state_name: shop.state_name || undefined,
        country_name: shop.country_name || undefined,
      })
    : null;

  return (
    <div className={styles.card}>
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
          <Link to={getShopUrl(shop)} className={styles.nameLink}>
            {shop.shop_name}
          </Link>
          {shop.instagram_handle && (
            <a
              href={`https://instagram.com/${shop.instagram_handle}`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.handle}
            >
              @{shop.instagram_handle}
            </a>
          )}
        </div>
        <div className={styles.headerActions}>
          {accountsEnabled && (
            <SaveButton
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
          <button
            className={styles.closeButton}
            onClick={onClose}
            title={showBackButton ? "Back" : "Close"}
          >
            {"\u00d7"}
          </button>
        </div>
      </div>
        </div>
      </div>

      <div className={styles.details}>
        {(locationString || shop.address) && (
          <div className={styles.detailRow}>
            <PinIcon className={styles.detailIcon} />
            <div className={styles.detailText}>
              {locationString && (
                <span className={styles.detailPrimary}>{locationString}</span>
              )}
              {shop.address && (
                <span className={styles.detailAddress}>{shop.address}</span>
              )}
            </div>
          </div>
        )}
        {shop.phone_number && (
          <a
            href={`tel:${shop.phone_number}`}
            className={styles.detailAction}
            onClick={() =>
              trackShopContact({
                item_id: shop.id,
                item_name: shop.shop_name,
                contact_method: "phone",
              })
            }
          >
            <PhoneIcon className={styles.detailIcon} />
            <span>{shop.phone_number}</span>
          </a>
        )}
        {shop.website_url && (
          <a
            href={shop.website_url}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.detailAction}
            onClick={() =>
              trackShopContact({
                item_id: shop.id,
                item_name: shop.shop_name,
                contact_method: "website",
              })
            }
          >
            <WebIcon className={styles.detailIcon} />
            <span>
              {shop.website_url.replace(/^https?:\/\//, "").replace(/\/$/, "")}
            </span>
          </a>
        )}
        {shop.contact && (
          <div className={styles.detailRow}>
            <span className={styles.detailAddress}>{shop.contact}</span>
          </div>
        )}
      </div>

      <div className={styles.body}>
        {flags.shopArtists && shop.artists.length > 0 && (
          <div className={styles.section}>
            <div className={styles.sectionLabel}>Artists</div>
            <div className={styles.artistList}>
              {shop.artists.map(artist => (
                <button
                  key={artist.id}
                  className={styles.artistItem}
                  onClick={() => onArtistClick?.(artist)}
                >
                  <span className={styles.artistName}>{artist.name}</span>
                  {artist.instagram_handle && (
                    <span className={styles.artistHandle}>
                      @{artist.instagram_handle}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
        {monthYear(shop.created_at) && (
          <div className={styles.section}>
            <div className={styles.sectionLabel}>Date Added</div>
            <div className={styles.detailPrimary}>
              {monthYear(shop.created_at)}
            </div>
          </div>
        )}
      </div>

      {shop.instagram_handle && (
        <div className={styles.footer}>
          <a
            href={`https://instagram.com/${shop.instagram_handle}`}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.instagramButton}
          >
            View on Instagram
          </a>
        </div>
      )}
    </div>
  );
}
