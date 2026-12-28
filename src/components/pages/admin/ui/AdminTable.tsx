import type { CSSProperties } from "react";
import { DataTable, type DataTableProps } from "manhart-ui";
import styles from "./AdminTable.module.css";

/**
 * manhart-ui's DataTable in the admin's table signature: red uppercase
 * headers on white, near-black body text, blush row hover, red-tinted rules.
 * The colours come from token overrides on the frame (AdminTable.module.css);
 * header/body type size from the table's own size variables.
 *
 * Same props as DataTable. Defaults to `size="small"` (the admin is dense).
 */
export function AdminTable<T>({
  size = "small",
  style,
  ...props
}: DataTableProps<T>) {
  return (
    <div className={styles.frame}>
      <DataTable<T>
        size={size}
        style={{ ...TYPE_SCALE, ...style }}
        {...props}
      />
    </div>
  );
}

// DataTable has no public token for header/body type size; its size variables
// are set on the <table> itself, so an inline value is the only override.
const TYPE_SCALE = {
  "--mui-table-head-font": "0.8rem",
  "--mui-table-font": "0.9rem",
  "--mui-table-pad-y": "var(--space-2)",
  "--mui-table-pad-x": "var(--space-3)",
} as CSSProperties;
