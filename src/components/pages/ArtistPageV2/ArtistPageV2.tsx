import React from "react";
import styles from "./ArtistPageV2.module.css";
import ArtistInfo from "./ArtistInfo";
import type { ArtistPageV2Artist } from "./types";

export type { ArtistPageV2Artist } from "./types";

export interface ArtistPageV2Props {
  artist: ArtistPageV2Artist | null;
  error: string | null;
  isLoading: boolean;
  onBack: () => void;
  showBackButton?: boolean;
  isSaved?: boolean;
  onSave?: () => void;
  saving?: boolean;
}

/**
 * New artist page view. Toggle by setting USE_NEW_ARTIST_PAGE = true in ArtistPage.tsx.
 */
export default function ArtistPageV2({
  artist,
  error,
  isLoading,
  onBack,
  showBackButton = false,
  isSaved = false,
  onSave,
  saving = false,
}: ArtistPageV2Props) {
  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.card}>Loading artist…</div>
      </div>
    );
  }

  if (error || !artist) {
    return (
      <div className={styles.container}>
        <div className={styles.card}>Unable to load artist. {error || ""}</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        {showBackButton && (
          <button type="button" onClick={onBack} className={styles.backButton}>
            ← Back to results
          </button>
        )}
        <ArtistInfo
          artist={artist}
          imageUrl={null}
          isSaved={isSaved}
          onSave={onSave}
          saving={saving}
        />
        {/* {SHOW_ARTIST_PORTFOLIO && <ArtistPortfolio />} */}
      </div>
    </div>
  );
}
