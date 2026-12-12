import GlobeIcon from "../../../assets/icons/globeIcon";
import InstagramIcon from "../../../assets/icons/instagramIcon";
import { Button } from "../../common/FormComponents";
import { formatArtistLocation } from "../../../utils/formatArtistLocation";
import type { ArtistPageV2Artist } from "./types";
import styles from "./ArtistInfo.module.css";
import ClaimListing from "../../claim/ClaimListing";
import SaveButton from "../../common/SaveButton";
import { useFeatureFlag } from "../../../contexts/FeatureFlagsContext";

export interface ArtistInfoProps {
  artist: ArtistPageV2Artist;
  /** Optional image URL; if not set, a placeholder is shown. */
  imageUrl?: string | null;
  isSaved?: boolean;
  onSave?: () => void;
  saving?: boolean;
}

export default function ArtistInfo({
  artist,
  imageUrl,
  isSaved = false,
  onSave,
  saving = false,
}: ArtistInfoProps) {
  const accountsEnabled = useFeatureFlag("accounts");
  const instagramUrl = artist.instagram_handle
    ? `https://www.instagram.com/${artist.instagram_handle}`
    : null;
  const shopInstagramUrl = artist.shop_instagram_handle
    ? `https://www.instagram.com/${artist.shop_instagram_handle}`
    : null;
  const locationString = formatArtistLocation(artist);

  // Build secondary location strings
  const secondaryLocations = (artist.locations || [])
    .filter(loc => !loc.is_primary)
    .map(loc => {
      const locStr = formatArtistLocation(loc);
      if (loc.shop_name && loc.shop_name !== "N/A") {
        return `${locStr} (${loc.shop_name})`;
      }
      return locStr;
    })
    .filter(Boolean);

  return (
    <section className={styles.section} aria-label="Artist information">
      {/* <div className={styles.imageWrapper}>
        {imageUrl ? (
          <img src={imageUrl} alt="" className={styles.image} />
        ) : (
          <span>FPO</span>
        )}
      </div> */}

      <div className={styles.content}>
        <div className={styles.header}>
          <div className={styles.nameRow}>
            <h1 className={styles.name}>{artist.name}</h1>
            {accountsEnabled && onSave && (
              <SaveButton saved={isSaved} onToggle={onSave} busy={saving} />
            )}
          </div>
          {instagramUrl && (
            <a
              className={styles.instagramLink}
              href={instagramUrl}
              target="_blank"
              rel="noreferrer noopener"
            >
              @{artist.instagram_handle}
            </a>
          )}
          {locationString && (
            <div className={styles.locationLine}>
              <GlobeIcon className={styles.locationIcon} aria-hidden />
              <span className={styles.value}>{locationString}</span>
            </div>
          )}
          {secondaryLocations.length > 0 && (
            <div className={styles.locationLine}>
              <GlobeIcon className={styles.locationIcon} aria-hidden />
              <span className={styles.value}>
                {secondaryLocations.join("; ")}
              </span>
            </div>
          )}
          <ClaimListing
            entityType="artist"
            entityId={artist.id}
            listingName={artist.name}
            instagramHandle={artist.instagram_handle}
          />
        </div>
      </div>
      {instagramUrl && (
        <Button
          variant="primary"
          type="button"
          icon={<InstagramIcon />}
          onClick={() =>
            window.open(instagramUrl, "_blank", "noopener,noreferrer")
          }
        >
          @{artist.instagram_handle}
        </Button>
      )}
    </section>
  );
}
