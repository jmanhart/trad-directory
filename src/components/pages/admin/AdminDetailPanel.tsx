import { ReactNode, useEffect, useState } from "react";
import { CloseIcon, Drawer } from "manhart-ui";
import styles from "./AdminDetailPanel.module.css";

interface AdminDetailPanelProps {
  open: boolean;
  title: string;
  onClose: () => void;
  /** Field content — read-only view or the edit form. */
  children: ReactNode;
  /** Sticky action bar at the bottom (Edit, or Delete/Cancel/Save). */
  footer?: ReactNode;
  /** Force the fixed right-side overlay (with backdrop) regardless of viewport. */
  overlay?: boolean;
}

/** Below this the table is already narrow, so the panel overlays it. */
const OVERLAY_QUERY = "(max-width: 900px)";

function useOverlayViewport(): boolean {
  const [matches, setMatches] = useState(
    () => window.matchMedia(OVERLAY_QUERY).matches
  );

  useEffect(() => {
    const mql = window.matchMedia(OVERLAY_QUERY);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  return matches;
}

/**
 * Right-side detail/edit flyout. On desktop it sits in the flex row and pushes
 * the table narrower (the kit Drawer is portalled and fixed, so it can't dock);
 * below 900px, or with `overlay`, it's a modal kit Drawer.
 */
export default function AdminDetailPanel({
  open,
  title,
  onClose,
  children,
  footer,
  overlay = false,
}: AdminDetailPanelProps) {
  const narrow = useOverlayViewport();

  if (overlay || narrow) {
    return (
      <Drawer
        open={open}
        onClose={onClose}
        title={title}
        footer={footer}
        className={styles.drawer}
      >
        {children}
      </Drawer>
    );
  }

  if (!open) return null;
  return (
    <aside className={styles.panel} aria-label={title}>
      <div className={styles.header}>
        <h2 className={styles.title}>{title}</h2>
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label="Close panel"
        >
          <CloseIcon size={18} />
        </button>
      </div>
      <div className={styles.body}>{children}</div>
      {footer && <div className={styles.footer}>{footer}</div>}
    </aside>
  );
}
