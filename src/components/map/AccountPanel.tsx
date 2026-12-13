import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useSavedItems } from "../../contexts/SavedItemsContext";
import { supabase } from "../../lib/supabaseClient";
import { addBreadcrumb } from "../../utils/sentry";
import SaveButton from "../common/SaveButton";
import InstagramIcon from "../../assets/icons/instagramIcon";
import styles from "./AccountPanel.module.css";

interface SavedArtistRow {
  id: number;
  name: string;
  instagram_handle: string | null;
}
interface SavedShopRow {
  id: number;
  shop_name: string;
  instagram_handle: string | null;
}

interface AccountPanelProps {
  /** Close the docked panel (also called after sign-out). */
  onClose: () => void;
}

/**
 * Right-docked account panel body. Shows the signed-in user's saved artists +
 * shops inline (no bounce to a separate page) with an unsave star on each.
 */
export default function AccountPanel({ onClose }: AccountPanelProps) {
  const { user, signOut } = useAuth();
  const { savedArtistIds, savedShopIds, toggleSave } = useSavedItems();
  const [artists, setArtists] = useState<SavedArtistRow[]>([]);
  const [shops, setShops] = useState<SavedShopRow[]>([]);

  const name =
    (user?.user_metadata?.name as string) || user?.email || "Account";

  useEffect(() => {
    const artistIds = [...savedArtistIds];
    if (artistIds.length === 0) {
      setArtists([]);
    } else {
      supabase
        .from("artists")
        .select("id,name,instagram_handle")
        .in("id", artistIds)
        .then(({ data }) => setArtists((data as SavedArtistRow[]) || []));
    }

    const shopIds = [...savedShopIds];
    if (shopIds.length === 0) {
      setShops([]);
    } else {
      supabase
        .from("tattoo_shops")
        .select("id,shop_name,instagram_handle")
        .in("id", shopIds)
        .then(({ data }) => setShops((data as SavedShopRow[]) || []));
    }
  }, [savedArtistIds, savedShopIds]);

  return (
    <div className={styles.body}>
      <div className={styles.header}>
        <span className={styles.name}>{name}</span>
        {user?.email && <span className={styles.email}>{user.email}</span>}
      </div>

      <div className={styles.section}>
        <div className={styles.sectionLabel}>Saved artists ({artists.length})</div>
        {artists.length === 0 ? (
          <p className={styles.empty}>No saved artists yet.</p>
        ) : (
          <ul className={styles.list}>
            {artists.map(a => (
              <li key={a.id} className={styles.row}>
                <span className={styles.rowName}>{a.name}</span>
                {a.instagram_handle && (
                  <a
                    href={`https://instagram.com/${a.instagram_handle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.handle}
                  >
                    @{a.instagram_handle}
                    <InstagramIcon className={styles.handleIcon} />
                  </a>
                )}
                <SaveButton
                  saved
                  label="artist"
                  size="small"
                  className={styles.rowStar}
                  onToggle={() => toggleSave("artist", a.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={styles.section}>
        <div className={styles.sectionLabel}>Saved shops ({shops.length})</div>
        {shops.length === 0 ? (
          <p className={styles.empty}>No saved shops yet.</p>
        ) : (
          <ul className={styles.list}>
            {shops.map(s => (
              <li key={s.id} className={styles.row}>
                <span className={styles.rowName}>{s.shop_name}</span>
                {s.instagram_handle && (
                  <a
                    href={`https://instagram.com/${s.instagram_handle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.handle}
                  >
                    @{s.instagram_handle}
                    <InstagramIcon className={styles.handleIcon} />
                  </a>
                )}
                <SaveButton
                  saved
                  label="shop"
                  size="small"
                  className={styles.rowStar}
                  onToggle={() => toggleSave("shop", s.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <Link to="/account" className={styles.link} onClick={onClose}>
        Account settings
      </Link>

      <button
        type="button"
        className={styles.signOut}
        onClick={async () => {
          addBreadcrumb("account: sign out from panel", "auth");
          await signOut();
          onClose();
        }}
      >
        Sign out
      </button>
    </div>
  );
}
