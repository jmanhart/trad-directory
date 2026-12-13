import styles from "./ArtistCard.module.css";
import type React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { formatRelativeTime } from "../../utils/relativeTime";
import { formatArtistLocation } from "../../utils/formatArtistLocation";
import { getArtistUrl } from "../../services/api";
import InstagramIcon from "../../assets/icons/instagramIcon";
import GlobeIcon from "../../assets/icons/globeIcon";
import { Button } from "../common/FormComponents";
import type { Artist } from "../../types";
import { useAuth } from "../../contexts/AuthContext";
import { useSavedItems } from "../../contexts/SavedItemsContext";
import { useFeatureFlag } from "../../contexts/FeatureFlagsContext";
import SaveButton from "../common/SaveButton";

interface ArtistCardProps {
  artist: Artist;
  showTimestamp?: boolean;
}

export default function ArtistCard({
  artist,
  showTimestamp = false,
}: ArtistCardProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isSaved, toggleSave } = useSavedItems();
  const accountsEnabled = useFeatureFlag("accounts");

  const handleToggleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate("/login", { state: { from: location } });
      return;
    }
    toggleSave("artist", artist.id);
  };
  const artistInstagramUrl = artist.instagram_handle
    ? `https://www.instagram.com/${artist.instagram_handle}`
    : null;

  const fromSearch = location.pathname === "/search-results";
  const previous = `${location.pathname}${location.search || ""}`;

  const locationString = formatArtistLocation({
    city_name: artist.city_name,
    state_name: artist.state_name,
    country_name: artist.country_name,
    is_traveling: artist.is_traveling,
  });

  const secondaryLocations = (artist.locations || [])
    .filter(loc => !loc.is_primary)
    .map(loc => formatArtistLocation(loc))
    .filter(Boolean);

  return (
    <Link
      to={getArtistUrl(artist)}
      state={{ fromSearch, previous }}
      className={styles.cardLink}
    >
      <div className={styles.card}>
        {accountsEnabled && (
          <SaveButton
            saved={isSaved("artist", artist.id)}
            label="artist"
            onToggle={handleToggleSave}
            size="small"
            className={styles.saveButton}
          />
        )}
        <div className={styles.content}>
          <div className={styles.header}>
            <div className={styles.nameRow}>
              <h3 className={styles.artistName}>{artist.name}</h3>
              {showTimestamp && artist.created_at && (
                <span className={styles.timestampLabel}>
                  {formatRelativeTime(artist.created_at)}
                </span>
              )}
            </div>
            {(locationString || artist.is_traveling) && (
              <div className={styles.locationLine}>
                <GlobeIcon className={styles.locationIcon} aria-hidden />
                <span className={styles.locationValue}>
                  {locationString}
                  {secondaryLocations.length > 0 && (
                    <span className={styles.secondaryLocations}>
                      {" + "}
                      {secondaryLocations.join(", ")}
                    </span>
                  )}
                </span>
              </div>
            )}
          </div>
        </div>
        {artistInstagramUrl && (
          <Button
            variant="secondary"
            size="small"
            type="button"
            onClick={e => {
              e.preventDefault();
              e.stopPropagation();
              window.open(artistInstagramUrl, "_blank", "noopener,noreferrer");
            }}
            className={styles.instagramButton}
          >
            <InstagramIcon className={styles.instagramIcon} aria-hidden />@
            {artist.instagram_handle}
          </Button>
        )}
      </div>
    </Link>
  );
}
