import { useCallback, useEffect, useState } from "react";
import {
  Button,
  SegmentedControl,
  toast,
  type DataTableColumn,
} from "manhart-ui";
import RecordEditor, { type EditorTarget } from "../RecordEditor";
import { StatusPill } from "../StatusPill";
import { AdminTable } from "../ui/AdminTable";
import {
  fetchLinkHealth,
  checkLink,
  type LinkHealthRow,
  type CheckLinkResult,
} from "../../../../services/adminApi";
import styles from "./AllLinkHealthPage.module.css";
import segmented from "../ui/segmented.module.css";

interface Filter {
  key: string;
  label: string;
  status: string;
}

const FILTERS: Filter[] = [
  { key: "flagged", label: "Flagged", status: "dead,suspect" },
  { key: "dead", label: "Dead", status: "dead" },
  { key: "suspect", label: "Suspect", status: "suspect" },
];

const FILTER_OPTIONS = FILTERS.map(f => ({ value: f.key, label: f.label }));

function fmtDate(iso: string | null): string {
  if (!iso) return "Never";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "Never" : d.toLocaleDateString();
}

const rowKey = (r: LinkHealthRow) => `${r.entity_type}:${r.entity_id}`;

export default function AllLinkHealthPage() {
  const [filter, setFilter] = useState<Filter>(FILTERS[0]);
  const [rows, setRows] = useState<LinkHealthRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [justChecked, setJustChecked] = useState<
    Record<string, CheckLinkResult>
  >({});
  const [editorTarget, setEditorTarget] = useState<EditorTarget | null>(null);

  const load = useCallback((f: Filter) => {
    setLoading(true);
    setJustChecked({});
    fetchLinkHealth(f.status)
      .then(r => {
        setRows(r);
        setError(null);
      })
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : "load failed")
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load(filter);
  }, [filter, load]);

  async function runCheck(r: LinkHealthRow) {
    const key = rowKey(r);
    setBusyKey(key);
    try {
      const result = await checkLink(r.entity_type, r.entity_id);
      setJustChecked(prev => ({ ...prev, [key]: result }));
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "check failed");
    } finally {
      setBusyKey(null);
    }
  }

  const columns: DataTableColumn<LinkHealthRow>[] = [
    {
      key: "instagram_handle",
      header: "Instagram",
      mono: true,
      cell: r => {
        const handle = r.instagram_handle.replace(/^@/, "");
        return (
          <a
            href={`https://www.instagram.com/${handle}/`}
            target="_blank"
            rel="noreferrer"
            className={styles.link}
          >
            @{handle}
          </a>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      cell: r => (
        <StatusPill status={justChecked[rowKey(r)]?.status ?? r.status} />
      ),
    },
    {
      key: "last_alive_at",
      header: "Last alive",
      cell: r => {
        const jc = justChecked[rowKey(r)];
        return fmtDate(jc ? jc.last_alive_at : r.last_alive_at);
      },
    },
    {
      key: "checked_at",
      header: "Last checked",
      cell: r => fmtDate(justChecked[rowKey(r)]?.checked_at ?? r.checked_at),
    },
    {
      key: "detail",
      header: "Detail",
      cell: r => {
        const jc = justChecked[rowKey(r)];
        const detail = jc
          ? `${jc.probe.result} · ${jc.probe.detail}`
          : (r.error_message ??
            (r.status_code != null ? `HTTP ${r.status_code}` : "—"));
        return (
          <span className={styles.detail} title={detail}>
            {detail}
          </span>
        );
      },
    },
    {
      key: "action",
      header: "Action",
      width: "1%",
      cell: r => (
        <span className={styles.actions}>
          <Button
            type="button"
            variant="secondary"
            size="small"
            loading={busyKey === rowKey(r)}
            onClick={() => runCheck(r)}
          >
            Check Link
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="small"
            onClick={() =>
              setEditorTarget({ type: r.entity_type, id: r.entity_id })
            }
          >
            Edit
          </Button>
        </span>
      ),
    },
  ];

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <h1 className={styles.title}>LINK HEALTH</h1>
        <SegmentedControl
          className={segmented.segmented}
          size="small"
          aria-label="Status filter"
          options={FILTER_OPTIONS}
          value={filter.key}
          onChange={key => setFilter(FILTERS.find(f => f.key === key)!)}
        />
      </div>

      <p className={styles.caption}>
        {loading
          ? "Loading…"
          : error
            ? `Couldn't load: ${error}`
            : `${rows.length} ${rows.length === 1 ? "link" : "links"}`}
      </p>

      {!error && (
        <AdminTable
          aria-label="Link health"
          columns={columns}
          rows={rows}
          rowKey={rowKey}
          loading={loading}
          empty={
            <span className={styles.empty}>Nothing here — all clear.</span>
          }
        />
      )}
      <RecordEditor
        target={editorTarget}
        onClose={() => setEditorTarget(null)}
        onMutated={() => load(filter)}
        overlay
      />
    </div>
  );
}
