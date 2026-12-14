import { useState, useRef, useEffect } from "react";
import styles from "./FilterButton.module.css";
import SliderIcon from "../../assets/icons/sliderIcon";
import ArtistsIcon from "../../assets/icons/artistsIcon";
import ShopsIcon from "../../assets/icons/shopsIcon";

export interface ResultFilter {
  artists: boolean;
  shops: boolean;
}

interface FilterButtonProps {
  value: ResultFilter;
  onChange: (next: ResultFilter) => void;
}

/**
 * Circular map filter control, styled to match the search pill (same border,
 * surface, and height). The glyph reflects the current state — a filter icon
 * when everything shows, otherwise the single visible type — and the menu
 * carries two checkboxes (Artists, Shops). At least one stays on.
 */
export default function FilterButton({ value, onChange }: FilterButtonProps) {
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
  const StateIcon = both ? SliderIcon : onlyShops ? ShopsIcon : ArtistsIcon;
  const stateLabel = both ? "All" : onlyShops ? "Only shops" : "Only artists";

  // Toggle one facet, but never let both switch off — keep at least one on.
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
        <StateIcon className={styles.icon} />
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
        </div>
      )}
    </div>
  );
}
