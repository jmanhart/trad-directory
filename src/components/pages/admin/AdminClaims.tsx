import { useState, useEffect } from "react";
import {
  Button,
  Pill,
  SegmentedControl,
  type DataTableColumn,
  type PillProps,
} from "manhart-ui";
import styles from "./AdminClaims.module.css";
import segmented from "./ui/segmented.module.css";
import { AdminTable } from "./ui/AdminTable";
import { DANGER_BUTTON, ROUND_PILL, SUCCESS_BUTTON } from "./ui/tones";
import {
  CLAIM_FIXTURE_SETS,
  type ClaimFixtureSet,
  type ClaimRequest,
  type ClaimStatus,
} from "./claims.fixtures";

// Phase-0 experience prototype for the claim-your-listing review queue. Renders
// mock claims from fixtures; Approve/Reject mutate local state only. No DB, no
// API — see CLAIM_FLOW_PLAN.md. The dev-only toolbar switches fixture sets so
// every visual state is smoke-testable in one sitting.

const CLAIM_STATUS_LABEL: Record<ClaimStatus, string> = {
  pending: "Pending review",
  verified: "Verified owner",
  rejected: "Rejected",
};

const CLAIM_STATUS_TONE: Record<ClaimStatus, PillProps["tone"]> = {
  pending: "warning",
  verified: "success",
  rejected: "error",
};

const FIXTURE_SET_LABEL: Record<ClaimFixtureSet, string> = {
  mixed: "Mixed",
  allPending: "All pending",
  empty: "Empty",
};

const FIXTURE_SET_OPTIONS = (
  Object.keys(CLAIM_FIXTURE_SETS) as ClaimFixtureSet[]
).map(key => ({ value: key, label: FIXTURE_SET_LABEL[key] }));

export default function AdminClaims() {
  const [fixtureSet, setFixtureSet] = useState<ClaimFixtureSet>("mixed");
  const [rows, setRows] = useState<ClaimRequest[]>(CLAIM_FIXTURE_SETS.mixed);

  // Reset the working rows whenever the mock set changes so approve/reject
  // decisions don't leak between fixture sets.
  useEffect(() => {
    setRows(CLAIM_FIXTURE_SETS[fixtureSet]);
  }, [fixtureSet]);

  const decide = (id: ClaimRequest["id"], status: ClaimStatus) =>
    setRows(prev => prev.map(r => (r.id === id ? { ...r, status } : r)));

  const columns: DataTableColumn<ClaimRequest>[] = [
    {
      key: "createdAt",
      header: "Requested",
      cell: row => (
        <span className={styles.strong}>
          {new Date(row.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    { key: "userEmail", header: "User" },
    {
      key: "listingName",
      header: "Listing",
      cell: row => (
        <span className={styles.listing}>
          {row.listingName}
          <Pill interactive={false} text={row.entityType} />
        </span>
      ),
    },
    {
      key: "claimedHandle",
      header: "Claimed handle",
      mono: true,
      cell: row => (
        <a
          href={`https://instagram.com/${row.claimedHandle}`}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.link}
        >
          @{row.claimedHandle}
        </a>
      ),
    },
    {
      key: "evidence",
      header: "Evidence",
      cell: row => (
        <span className={styles.evidence}>
          <code className={styles.code}>{row.code}</code>
          <span className={row.dmReceived ? styles.dmYes : styles.dmNo}>
            {row.dmReceived ? "\u2713 DM received" : "Awaiting DM"}
          </span>
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: row => (
        <Pill
          tone={CLAIM_STATUS_TONE[row.status]}
          interactive={false}
          text={CLAIM_STATUS_LABEL[row.status]}
          style={ROUND_PILL}
        />
      ),
    },
    {
      key: "actions",
      header: <span className={styles.visuallyHidden}>Actions</span>,
      width: "1%",
      cell: row =>
        row.status === "pending" && (
          <span className={styles.actions}>
            <Button
              type="button"
              variant="secondary"
              size="small"
              style={SUCCESS_BUTTON}
              title="Approve claim — user becomes verified owner"
              onClick={() => decide(row.id, "verified")}
            >
              Approve
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="small"
              style={DANGER_BUTTON}
              title="Reject claim"
              onClick={() => decide(row.id, "rejected")}
            >
              Reject
            </Button>
          </span>
        ),
    },
  ];

  return (
    <>
      <div className={styles.mockToolbar}>
        <span className={styles.mockLabel}>Mock data</span>
        <SegmentedControl<ClaimFixtureSet>
          className={segmented.segmented}
          size="small"
          aria-label="Mock data set"
          options={FIXTURE_SET_OPTIONS}
          value={fixtureSet}
          onChange={setFixtureSet}
        />
      </div>
      <AdminTable
        aria-label="Claim requests"
        columns={columns}
        rows={rows}
        rowKey="id"
        empty={<span className={styles.empty}>No claim requests yet.</span>}
      />
    </>
  );
}
