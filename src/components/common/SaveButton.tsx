import type React from "react";
import StarIcon from "../../assets/icons/starIcon";
import styles from "./SaveButton.module.css";

interface SaveButtonProps {
  /** Whether the item is currently saved. */
  saved: boolean;
  /** Toggle handler. Receives the raw event so callers inside a link/row can
   *  stop propagation / prevent default. */
  onToggle: (e: React.MouseEvent) => void;
  /** What's being saved, for the a11y label (e.g. "artist", "shop"). */
  label?: string;
  busy?: boolean;
  size?: "small" | "medium";
  className?: string;
}

/**
 * Presentational save-star toggle. Auth/redirect logic lives in the caller;
 * this just renders the state and fires onToggle.
 */
export default function SaveButton({
  saved,
  onToggle,
  label = "item",
  busy = false,
  size = "medium",
  className,
}: SaveButtonProps) {
  const text = saved ? "Remove from saved" : `Save ${label}`;
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={busy}
      aria-pressed={saved}
      aria-label={text}
      title={text}
      className={[
        styles.button,
        saved ? styles.saved : "",
        size === "small" ? styles.small : "",
        className || "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <StarIcon filled={saved} className={styles.icon} />
    </button>
  );
}
