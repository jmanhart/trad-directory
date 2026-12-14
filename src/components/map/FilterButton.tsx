import { useState, useRef, useEffect } from "react";
import styles from "./FilterButton.module.css";
import SliderIcon from "../../assets/icons/sliderIcon";
import ArtistsIcon from "../../assets/icons/artistsIcon";
import ShopsIcon from "../../assets/icons/shopsIcon";
import StarIcon from "../../assets/icons/starIcon";

export interface ResultFilter {
  artists: boolean;
  shops: boolean;
  /** Scope to the signed-in user's saved items. */
  saved: boolean;
}

interface FilterButtonProps {
  value: ResultFilter;
  onChange: (next: ResultFilter) => void;
  /** Show the "Saved" option (accounts on + the user has saved something). */
  showSaved?: boolean;
}

/**
 * Circular map filter control, styled to match the search pill (same border,
 * surface, and height). The glyph reflects the current state — a filter icon
 * when everything shows, the single visible type when narrowed, or a star when
 * scoped to saved. The menu carries Artists + Shops checkboxes (at least one
 * stays on) and, when available, a Saved scope toggle.
 */
export default function FilterButton({
  value,
  onChange,
  showSaved = false,
}: FilterButtonProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const both = value.artists && value.shops;
  const onlyShops = value.shops && !value.artists;
  const savedActive = value.saved && showSaved;
  const TypeIcon = both ? SliderIcon : onlyShops ? ShopsIcon : ArtistsIcon;
  const typeLabel = both ? "All" : onlyShops ? "Only shops" : "Only artists";
  const stateLabel = savedActive ? `Saved · ${typeLabel}` : typeLabel;

  // Toggle one facet. Artists/Shops keep at least one on; Saved is independent.
  const toggle = (key: keyof ResultFilter) => {
    const next = { ...value, [key]: !value[key] };
    if (!next.artists && !next.shops) return;
    onChange(next);
  };

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={styles.button}
        aria-label={`Filter results — ${stateLabel}`}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        {savedActive ? (
          <StarIcon filled className={styles.icon} />
        ) : (
          <TypeIcon className={styles.icon} />
        )}
      </button>
      {open && (
        <div className={styles.menu} role="menu">
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={value.artists}
            className={styles.item}
            onClick={() => toggle("artists")}
          >
            <span
              className={`${styles.check} ${value.artists ? styles.checked : ""}`}
              aria-hidden="true"
            />
            <ArtistsIcon className={styles.itemIcon} />
            <span className={styles.itemLabel}>Artists</span>
          </button>
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={value.shops}
            className={styles.item}
            onClick={() => toggle("shops")}
          >
            <span
              className={`${styles.check} ${value.shops ? styles.checked : ""}`}
              aria-hidden="true"
            />
            <ShopsIcon className={styles.itemIcon} />
            <span className={styles.itemLabel}>Shops</span>
          </button>
          {showSaved && (
            <>
              <div className={styles.divider} role="separator" />
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={value.saved}
                className={styles.item}
                onClick={() => toggle("saved")}
              >
                <span
                  className={`${styles.check} ${value.saved ? styles.checked : ""}`}
                  aria-hidden="true"
                />
                <StarIcon filled className={styles.itemIcon} />
                <span className={styles.itemLabel}>Saved</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
