import type { CSSProperties } from "react";

// Scoped token overrides that build what the kit lacks on top of its
// components (passed via `style`, never by targeting .mui-* classes).

/** The site's status chips are fully rounded; the kit's Pill uses --radius-sm. */
export const ROUND_PILL = {
  "--radius-sm": "var(--radius-pill)",
} as CSSProperties;

/** Secondary Button recoloured green — a positive row action (Added, Approve). */
export const SUCCESS_BUTTON = {
  "--text-primary": "var(--color-success)",
  "--surface300": "color-mix(in srgb, var(--color-success) 45%, transparent)",
} as CSSProperties;

/** Secondary Button recoloured red — the kit has no danger variant. */
export const DANGER_BUTTON = {
  "--text-primary": "var(--red100)",
  "--surface300": "color-mix(in srgb, var(--red100) 50%, transparent)",
} as CSSProperties;
