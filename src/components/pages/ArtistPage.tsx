import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useSavedItems } from "../../contexts/SavedItemsContext";
import { useAuth } from "../../contexts/AuthContext";
import { ReportIssueModal } from "../../components/common/ReportIssueModal";
import { isNumericId } from "../../utils/slug";
import { trackListingView } from "../../utils/analytics";
import ArtistPageV2 from "./ArtistPageV2/index";
import styles from "./ArtistPage.module.css";

/** Set to true to use the new artist page (ArtistPageV2) while you build it. */
const USE_NEW_ARTIST_PAGE = true;

interface Artist {
  id: number;
  name: string;
  slug?: string | null;
  instagram_handle?: string | null;
  city_name?: string;
  state_name?: string;
  country_name?: string;
  shop_id?: number | null;
  shop_name?: string | null;
  shop_instagram_handle?: string | null;
}

export default function ArtistPage() {
  const { slugOrId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isSaved, toggleSave } = useSavedItems();
  const [artist, setArtist] = useState<Artist | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const fromSearch = Boolean((location.state as any)?.fromSearch);
  const previous = (location.state as any)?.previous as string | undefined;

  useEffect(() => {
    async function getArtist() {
      try {
        setIsLoading(true);
        setError(null);

        if (!slugOrId) {
          throw new Error("Invalid artist identifier");
        }

        // Use the API route directly - it handles both slugs and IDs
        const response = await fetch(`/api/artists/${slugOrId}`);
        if (!response.ok) {
          const errorData = await response
            .json()
            .catch(() => ({ error: "Failed to fetch artist" }));
          throw new Error(errorData.error || "Failed to fetch artist");
        }
        const apiData = await response.json();
        const artistData = apiData.result as unknown as Artist & {
          slug?: string | null;
        };
        setArtist(artistData);

        // Redirect to slug URL if user accessed via ID and slug exists; the
        // slug load that follows records the view, so it's counted once.
        if (isNumericId(slugOrId) && artistData.slug) {
          navigate(`/artist/${artistData.slug}`, { replace: true });
        } else {
          trackListingView({
            item_type: "artist",
            item_id: artistData.id,
            item_name: artistData.name,
            source: "page",
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setIsLoading(false);
      }
    }

    getArtist();
  }, [slugOrId, navigate]);

  const handleBack = () => {
    if (previous) {
      navigate(previous);
    } else {
      navigate(-1);
    }
  };

  const handleSave = async () => {
    if (!user) {
      navigate("/login", { state: { from: location } });
      return;
    }

    if (!artist) return;

    setSaving(true);
    await toggleSave("artist", artist.id);
    setSaving(false);
  };

  if (isLoading) {
    if (USE_NEW_ARTIST_PAGE) {
      return (
        <ArtistPageV2
          artist={null}
          error={null}
          isLoading
          onBack={handleBack}
          showBackButton={fromSearch}
        />
      );
    }
    return (
      <div className={styles.container}>
        <div className={styles.card}>Loading artist…</div>
      </div>
    );
  }

  if (error || !artist) {
    if (USE_NEW_ARTIST_PAGE) {
      return (
        <ArtistPageV2
          artist={null}
          error={error}
          isLoading={false}
          onBack={handleBack}
          showBackButton={fromSearch}
        />
      );
    }
    return (
      <div className={styles.container}>
        <div className={styles.card}>Unable to load artist. {error || ""}</div>
      </div>
    );
  }

  if (USE_NEW_ARTIST_PAGE) {
    return (
      <ArtistPageV2
        artist={artist}
        error={null}
        isLoading={false}
        onBack={handleBack}
        showBackButton={fromSearch}
        isSaved={isSaved("artist", artist.id)}
        onSave={handleSave}
        saving={saving}
      />
    );
  }

  const instagramUrl = artist.instagram_handle
    ? `https://www.instagram.com/${artist.instagram_handle}`
    : null;
  const shopInstagramUrl = artist.shop_instagram_handle
    ? `https://www.instagram.com/${artist.shop_instagram_handle}`
    : null;

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        {fromSearch && (
          <button onClick={handleBack} style={{ marginBottom: "1rem" }}>
            ← Back to results
          </button>
        )}
        <div className={styles.header}>
          <div>
            <h1 className={styles.name}>{artist.name}</h1>
            {instagramUrl && (
              <div className={styles.handle}>
                <a
                  className={styles.link}
                  href={instagramUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  @{artist.instagram_handle}
                </a>
              </div>
            )}
          </div>
          {false && user && (
            <button
              onClick={handleSave}
              disabled={saving}
              className={`${styles.saveButton} ${
                isSaved("artist", artist.id) ? styles.saved : ""
              }`}
            >
              {saving
                ? "Saving..."
                : isSaved("artist", artist.id)
                  ? "✓ Saved"
                  : "Save Artist"}
            </button>
          )}
        </div>

        <div className={styles.meta}>
          {artist.city_name && (
            <div className={styles.metaItem}>
              <span className={styles.label}>City</span>
              <span className={styles.value}>{artist.city_name}</span>
            </div>
          )}
          {artist.state_name && (
            <div className={styles.metaItem}>
              <span className={styles.label}>State</span>
              <span className={styles.value}>{artist.state_name}</span>
            </div>
          )}
          {artist.country_name && (
            <div className={styles.metaItem}>
              <span className={styles.label}>Country</span>
              <span className={styles.value}>{artist.country_name}</span>
            </div>
          )}
          {artist.shop_name && (
            <div className={styles.metaItem}>
              <span className={styles.label}>Shop</span>
              <span className={styles.value}>{artist.shop_name}</span>
            </div>
          )}
          {shopInstagramUrl && (
            <div className={styles.metaItem}>
              <span className={styles.label}>Shop Instagram</span>
              <a
                className={styles.link}
                href={shopInstagramUrl}
                target="_blank"
                rel="noreferrer noopener"
              >
                @{artist.shop_instagram_handle}
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
