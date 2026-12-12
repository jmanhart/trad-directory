import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { addBreadcrumb } from "../../utils/sentry";
import styles from "./AccountPanel.module.css";

interface AccountPanelProps {
  /** Close the docked panel (also called after sign-out). */
  onClose: () => void;
}

/**
 * Right-docked account panel body. Mirrors the left search/detail panels: it
 * renders inside the .rightPanel shell (MapPage) whose padding-top clears the
 * floating account button.
 */
export default function AccountPanel({ onClose }: AccountPanelProps) {
  const { user, signOut } = useAuth();
  const name =
    (user?.user_metadata?.name as string) || user?.email || "Account";

  return (
    <div className={styles.body}>
      <div className={styles.header}>
        <span className={styles.name}>{name}</span>
        {user?.email && <span className={styles.email}>{user.email}</span>}
      </div>

      <nav className={styles.links}>
        <Link to="/saved" className={styles.link} onClick={onClose}>
          Saved artists
        </Link>
        <Link to="/account" className={styles.link} onClick={onClose}>
          Account settings
        </Link>
      </nav>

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
