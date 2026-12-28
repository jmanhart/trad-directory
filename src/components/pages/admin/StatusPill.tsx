import type { CSSProperties } from "react";
import { Pill, type PillProps } from "manhart-ui";

export const STATUS_PILL_LABEL: Record<string, string> = {
  unchecked: "Unchecked",
  alive: "Alive",
  suspect: "Suspect",
  dead: "Dead",
  unknown: "Unknown",
};

// The site's status chips are fully rounded; the kit's Pill uses --radius-sm.
const ROUND = { "--radius-sm": "var(--radius-pill)" } as CSSProperties;

const STATUS_TONE: Record<string, PillProps["tone"]> = {
  alive: "success",
  suspect: "warning",
  dead: "error",
};

/** Link-health chip. Clickable (re-check) when `onClick` is set. */
export function StatusPill({
  status,
  onClick,
  busy,
  detail,
}: {
  status?: string;
  onClick?: () => void;
  busy?: boolean;
  /** Last-check context shown in the tooltip (date, why it was unknown). */
  detail?: string;
}) {
  const tone = (status && STATUS_TONE[status]) || "neutral";
  const label = busy
    ? "Checking…"
    : status
      ? (STATUS_PILL_LABEL[status] ?? status)
      : "—";
  if (onClick) {
    return (
      <Pill
        as="button"
        tone={tone}
        text={label}
        style={ROUND}
        // Pill has no `disabled` prop; ignore clicks while a check runs.
        aria-busy={busy}
        title={detail ? `${detail} — click to re-check` : "Run a live check"}
        onClick={e => {
          e.stopPropagation();
          if (!busy) onClick();
        }}
      />
    );
  }
  if (!status) return <span style={{ color: "var(--text-tertiary)" }}>—</span>;
  return <Pill tone={tone} interactive={false} text={label} style={ROUND} />;
}

export function fmtHealthDate(iso: string | null | undefined): string {
  if (!iso) return "Never";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "Never" : d.toLocaleDateString();
}

export function healthDetail(
  rec: { checked_at: string | null; error_message: string | null } | undefined
): string | undefined {
  if (!rec?.checked_at) return undefined;
  const checked = `Checked ${fmtHealthDate(rec.checked_at)}`;
  return rec.error_message ? `${checked} · ${rec.error_message}` : checked;
}
