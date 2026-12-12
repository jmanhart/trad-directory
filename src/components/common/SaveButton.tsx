import type React from "react";
import HeartIcon from "../../assets/icons/heartIcon";
import styles from "./SaveButton.module.css";

interface SaveButtonProps {
  /** Whether the artist is currently saved. */
  saved: boolean;
  /** Toggle handler. Receives the raw event so callers inside a Link can
   *  stop propagation / prevent default. */
  onToggle: (e: React.MouseEvent) => void;
  busy?: boolean;
  size?: "small" | "medium";
  className?: string;
}

/**
 * Presentational heart toggle. Auth/redirect logic lives in the caller; this
 * just renders the state and fires onToggle.
 */
export default function SaveButton({
  saved,
  onToggle,
  busy = false,
  size = "medium",
  className,
}: SaveButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved" : "Save artist"}
      title={saved ? "Remove from saved" : "Save artist"}
      className={[
        styles.button,
        saved ? styles.saved : "",
        size === "small" ? styles.small : "",
        className || "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <HeartIcon filled={saved} className={styles.icon} />
    </button>
  );
}
