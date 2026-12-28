import { lazy, Suspense, useState } from "react";
import { SegmentedControl, Skeleton } from "manhart-ui";
import { useAdminDataContext } from "../AdminDataProvider";
import styles from "./AllAnalyticsPage.module.css";
import segmented from "../ui/segmented.module.css";
import { ENTITIES, MODES, RANGE_LABELS, RANGES } from "./timelineControls";
import type { EntityKey, Mode, Range } from "./timelineControls";

const EntryTimelineChart = lazy(() => import("./EntryTimelineChart"));

const RANGE_OPTIONS = RANGES.map(r => ({
  value: String(r),
  label: RANGE_LABELS[r],
}));

const MODE_OPTIONS = MODES.map(m => ({ value: m.key, label: m.label }));

export default function AllAnalyticsPage() {
  const { stats, loading } = useAdminDataContext();

  const [entity, setEntity] = useState<EntityKey>("artists");
  const [range, setRange] = useState<Range>(30);
  const [mode, setMode] = useState<Mode>("new");

  const totalByEntity: Record<EntityKey, number> = {
    artists: stats.totalArtists,
    shops: stats.totalShops,
    cities: stats.totalCities,
    countries: stats.totalCountries,
  };

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <h1 className={styles.title}>ALL ANALYTICS</h1>
        <div className={styles.controls}>
          <SegmentedControl
            className={segmented.segmented}
            aria-label="Time range"
            options={RANGE_OPTIONS}
            value={String(range)}
            onChange={v => setRange(Number(v) as Range)}
          />
          <SegmentedControl<Mode>
            className={segmented.segmented}
            aria-label="Series mode"
            options={MODE_OPTIONS}
            value={mode}
            onChange={setMode}
          />
        </div>
      </div>

      <div className={styles.panel}>
        <div className={styles.tabs} role="tablist" aria-label="Metric">
          {ENTITIES.map(e => {
            const active = entity === e.key;
            return (
              <button
                key={e.key}
                type="button"
                role="tab"
                aria-selected={active}
                className={`${styles.tab} ${active ? styles.tabActive : ""}`}
                onClick={() => setEntity(e.key)}
              >
                <span className={styles.tabLabel}>{e.label}</span>
                <span className={styles.tabValue}>
                  {loading ? (
                    <Skeleton width="4ch" height="1em" />
                  ) : (
                    totalByEntity[e.key].toLocaleString()
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <Suspense
          fallback={
            <div className={styles.chartFallback} aria-busy="true">
              <Skeleton height="100%" />
            </div>
          }
        >
          <EntryTimelineChart entity={entity} range={range} mode={mode} />
        </Suspense>
      </div>
    </div>
  );
}
