// Compact "Mon YYYY" label for a created-at timestamp; empty for missing/invalid.
export function monthYear(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}
