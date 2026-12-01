import { config as loadEnv } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { nextState, CONFIRM_DEAD_AFTER } from "../api/_utils/linkHealth.ts";

/**
 * Local, authenticated, batched Instagram link checker.
 *
 * WHY THIS EXISTS
 * ---------------
 * The Vercel cron (api/checkInstagramLinks.ts) probes IG's internal
 * web_profile_info endpoint ANONYMOUSLY. As of 2026 IG blocks that: every
 * anonymous call returns 429, which maps to "unknown", which never changes a
 * link's status — so the cron has never confirmed a single dead link. On top
 * of that, Vercel's shared datacenter egress IPs are flagged hardest by IG.
 *
 * This script is the reliable path: it runs from your residential IP with a
 * real (burner) IG session cookie, so web_profile_info answers for real:
 *     200 + data.user  -> alive
 *     404              -> dead   (handle freed/renamed — go find the new one)
 *     401 / 403        -> SESSION EXPIRED (cookie dead; refresh IG_SESSIONID)
 *     429              -> throttled -> exponential backoff + retry
 *     everything else  -> unknown (never flags a link either way)
 *
 * It reuses the exact same state machine as the cron (api/_utils/linkHealth.ts)
 * and writes to the same link_check_results table, so the admin Broken Links
 * view (/admin/broken-links) reads these results with no further changes.
 * Accuracy-first: one dead probe -> "suspect", CONFIRM_DEAD_AFTER consecutive
 * dead probes -> "dead". Any "alive" resets. So a confirmed "dead" takes a few
 * passes to appear — that's intentional, a human acts on these flags.
 *
 * SETUP (one time)
 * ----------------
 *   1. Create a throwaway IG account (do NOT use your personal one — this can
 *      get rate-limited or challenged).
 *   2. Log into it in a browser, open DevTools -> Application -> Cookies ->
 *      https://www.instagram.com, copy the value of the `sessionid` cookie.
 *   3. Add it to .env.local:   IG_SESSIONID=<that value>
 *      (or paste the whole cookie header as IG_COOKIE=... to be safe.)
 *
 * USAGE
 * -----
 *   npm run check-links                 # process the full due queue, write results
 *   node scripts/checkInstagramLinks.js --dry-run     # probe + report, write nothing
 *   node scripts/checkInstagramLinks.js --limit 100   # stop after 100 handles
 *   node scripts/checkInstagramLinks.js --all         # recheck EVERY handle, ignore cadence
 *   node scripts/checkInstagramLinks.js --verbose     # log every probe, incl. alive
 *
 * It's resumable: each result is written immediately, so Ctrl-C any time and
 * re-run later — it picks up where the due queue left off. "ok if it takes a
 * long time / runs in batches" is the whole design: slow, polite, durable.
 */

// ---- flags -----------------------------------------------------------------
const argv = process.argv.slice(2);
const DRY_RUN = argv.includes("--dry-run");
const FORCE_ALL = argv.includes("--all");
const VERBOSE = argv.includes("--verbose");
const LIMIT = (() => {
  const i = argv.indexOf("--limit");
  if (i === -1) return Infinity;
  const n = Number(argv[i + 1]);
  return Number.isFinite(n) && n > 0 ? n : Infinity;
})();

// ---- pacing / humanization -------------------------------------------------
// What actually keeps this under IG's automation radar, in order of real impact:
//   1. Residential IP — run locally, NOT on Vercel / VPN datacenter IPs.
//   2. Low total request RATE and volume.
//   3. A genuine authenticated session.
// Everything below is layer 4: shape the request CADENCE so it reads like a
// person idly browsing, not a metronome. A fixed delay is the single easiest
// bot tell, so nothing here is ever a constant — every wait is drawn from a
// distribution, queue order is shuffled, and one browser identity is held per
// run. It lowers the timing-pattern signal; it does NOT substitute for 1–3.

const PROBE_TIMEOUT_MS = 12000;

// Think-time between probes: LOG-NORMAL, not uniform. Humans cluster short gaps
// with the occasional long one; a flat uniform random is still a tell. ~5s
// median, heavy tail toward the ceiling.
const THINK_LOG_MU = Math.log(5000);
const THINK_LOG_SIGMA = 0.6;
const THINK_FLOOR_MS = 1200;
const THINK_CEIL_MS = 25000;

// "Distraction": after any probe, a small chance the person wanders off for a
// while (coffee, switches tabs). Injects rare multi-minute gaps.
const DISTRACT_PROB = 0.07;
const DISTRACT_MIN_MS = 25000;
const DISTRACT_MAX_MS = 150000;

// Batches: both the size and the pause after each are randomized per batch, so
// there's no fixed "N probes then sleep" rhythm to learn.
const BATCH_MIN = 28;
const BATCH_MAX = 52;
const BATCH_PAUSE_MIN_MS = 30000;
const BATCH_PAUSE_MAX_MS = 100000;

// 429 handling: retry the SAME handle with exponential backoff before giving up.
const RL_BACKOFF_MS = [20000, 40000, 80000, 160000, 300000];
// Consecutive cross-handle 429s this high => IP/session flagged — bail.
const RL_GIVEUP_STREAK = 8;

const IG_APP_ID = "936619743392459";

// ONE believable desktop identity, chosen per run. Rotating UA per request is
// itself a bot signal — a real browser session keeps one UA + matching client
// hints for its whole life, so we do too.
const UA_PROFILES = [
  {
    ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    ch: {
      "sec-ch-ua":
        '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
      "sec-ch-ua-mobile": "?0",
      "sec-ch-ua-platform": '"macOS"',
    },
  },
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    ch: {
      "sec-ch-ua":
        '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
      "sec-ch-ua-mobile": "?0",
      "sec-ch-ua-platform": '"Windows"',
    },
  },
  {
    // Safari sends no sec-ch-ua client hints at all.
    ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
    ch: {},
  },
];
const UA = UA_PROFILES[Math.floor(Math.random() * UA_PROFILES.length)];

// ---- env -------------------------------------------------------------------
// Prefer .env.local (what the app + other tooling use), fall back to .env.
loadEnv({ path: ".env.local" });
loadEnv();

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_KEY || process.env.VITE_SUPABASE_SERVICE_KEY;
const IG_COOKIE =
  process.env.IG_COOKIE ||
  (process.env.IG_SESSIONID ? `sessionid=${process.env.IG_SESSIONID}` : "");

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error(
    "Missing SUPABASE_URL / SUPABASE_SERVICE_KEY. Add them to .env.local."
  );
  process.exit(1);
}
if (!IG_COOKIE) {
  console.error(
    "Missing IG_SESSIONID (or IG_COOKIE). See the setup notes at the top of\n" +
      "scripts/checkInstagramLinks.js — you need a burner IG account's sessionid."
  );
  process.exit(1);
}
// A csrftoken riding along in a full IG_COOKIE makes the request look more real.
const CSRF = /csrftoken=([^;]+)/.exec(IG_COOKIE)?.[1] || "";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ---- helpers ---------------------------------------------------------------
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
function gaussian() {
  // Box–Muller standard normal.
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
function randRange(min, max) {
  return min + Math.random() * (max - min);
}
function thinkTime() {
  const ms = Math.exp(THINK_LOG_MU + THINK_LOG_SIGMA * gaussian());
  return Math.min(THINK_CEIL_MS, Math.max(THINK_FLOOR_MS, ms));
}
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function hasUser(body) {
  return !!(body && body.data && body.data.user != null);
}
function isFailEnvelope(body) {
  return !!(body && body.status === "fail");
}

/**
 * Authenticated single probe. Returns:
 *   { result: "alive"|"dead"|"unknown"|"throttled"|"session_expired",
 *     statusCode, detail }
 * "throttled" and "session_expired" are control signals the caller handles;
 * only alive/dead/unknown ever reach the state machine.
 */
async function probe(handle) {
  const url =
    "https://www.instagram.com/api/v1/users/web_profile_info/?username=" +
    encodeURIComponent(handle);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      headers: {
        "User-Agent": UA.ua,
        ...UA.ch,
        "x-ig-app-id": IG_APP_ID,
        "X-Requested-With": "XMLHttpRequest",
        Accept: "*/*",
        "Accept-Language": "en-US,en;q=0.9",
        Referer: `https://www.instagram.com/${handle}/`,
        Origin: "https://www.instagram.com",
        "Sec-Fetch-Site": "same-origin",
        "Sec-Fetch-Mode": "cors",
        "Sec-Fetch-Dest": "empty",
        Cookie: IG_COOKIE,
        ...(CSRF ? { "X-CSRFToken": CSRF } : {}),
      },
    });
    clearTimeout(timer);
    const status = res.status;

    if (status === 404)
      return { result: "dead", statusCode: 404, detail: "no such profile" };
    if (status === 401 || status === 403)
      return {
        result: "session_expired",
        statusCode: status,
        detail: "session rejected",
      };
    if (status === 429)
      return { result: "throttled", statusCode: 429, detail: "rate limited" };

    const isJson = (res.headers.get("content-type") || "").includes("json");

    if (status === 200) {
      if (!isJson)
        return {
          result: "unknown",
          statusCode: 200,
          detail: "non-json (login wall — session likely invalid)",
        };
      const body = await res.json().catch(() => null);
      if (hasUser(body))
        return { result: "alive", statusCode: 200, detail: "profile ok" };
      return {
        result: "unknown",
        statusCode: 200,
        detail: "json without user",
      };
    }
    if (status === 400) {
      if (isJson) {
        const body = await res.json().catch(() => null);
        if (isFailEnvelope(body))
          return {
            result: "alive",
            statusCode: 400,
            detail: "profile exists (IG serializer error)",
          };
        return { result: "unknown", statusCode: 400, detail: "json 400" };
      }
      return { result: "unknown", statusCode: 400, detail: "request rejected" };
    }
    return { result: "unknown", statusCode: status, detail: `http ${status}` };
  } catch (e) {
    clearTimeout(timer);
    const detail =
      e?.name === "AbortError" ? "timeout" : e?.message || "network";
    return { result: "unknown", statusCode: null, detail };
  }
}

/**
 * Probe with 429 backoff: retries the same handle through RL_BACKOFF_MS before
 * surfacing a result. "session_expired" short-circuits (caller aborts the run).
 * Returns { outcome, wasThrottled } where outcome.result is one of
 * alive/dead/unknown/session_expired.
 */
async function probeWithBackoff(handle) {
  let wasThrottled = false;
  let outcome = await probe(handle);
  for (
    let i = 0;
    outcome.result === "throttled" && i < RL_BACKOFF_MS.length;
    i++
  ) {
    wasThrottled = true;
    const wait = RL_BACKOFF_MS[i];
    console.warn(
      `   429 on @${handle} — backing off ${Math.round(wait / 1000)}s ` +
        `(retry ${i + 1}/${RL_BACKOFF_MS.length})`
    );
    await sleep(wait);
    outcome = await probe(handle);
  }
  if (outcome.result === "throttled") {
    // Exhausted backoff — treat as unknown so the state machine leaves it alone.
    outcome = {
      result: "unknown",
      statusCode: 429,
      detail: "throttled (backoff exhausted)",
    };
  }
  return { outcome, wasThrottled };
}

// ---- queue building --------------------------------------------------------
async function fetchHandles() {
  const [artistsQ, shopsQ] = await Promise.all([
    supabase
      .from("artists")
      .select("id, name, instagram_handle")
      .not("instagram_handle", "is", null),
    supabase
      .from("tattoo_shops")
      .select("id, shop_name, instagram_handle")
      .not("instagram_handle", "is", null),
  ]);
  if (artistsQ.error) throw artistsQ.error;
  if (shopsQ.error) throw shopsQ.error;

  const handles = [];
  for (const a of artistsQ.data ?? [])
    handles.push({
      entity_type: "artist",
      entity_id: a.id,
      entity_name: a.name,
      instagram_handle: a.instagram_handle,
    });
  for (const s of shopsQ.data ?? [])
    handles.push({
      entity_type: "shop",
      entity_id: s.id,
      entity_name: s.shop_name,
      instagram_handle: s.instagram_handle,
    });
  return handles;
}

async function fetchHealth() {
  // Paginate — the table can exceed Supabase's default 1000-row cap.
  const byKey = {};
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("link_check_results")
      .select(
        "entity_type, entity_id, status, fail_streak, next_check_at, last_alive_at, ignored"
      )
      .range(from, from + PAGE - 1);
    if (error) throw error;
    for (const r of data) byKey[`${r.entity_type}:${r.entity_id}`] = r;
    if (data.length < PAGE) break;
  }
  return byKey;
}

/**
 * Due queue. Never-really-checked handles first (no row, or seeded "unchecked"
 * whose far-future next_check_at would otherwise hide it for ~45 days), then
 * the most-overdue. Ignored rows are skipped unless... never — ignored means a
 * human said "stop checking this".
 */
function buildQueue(handles, health, now) {
  const neverChecked = [];
  const due = [];
  for (const h of handles) {
    const prev = health[`${h.entity_type}:${h.entity_id}`];
    if (prev?.ignored) continue;
    if (!prev || prev.status === "unchecked") {
      neverChecked.push(h);
      continue;
    }
    if (FORCE_ALL) {
      due.push({ row: h, dueAt: 0 });
      continue;
    }
    const dueAt = new Date(prev.next_check_at).getTime();
    if (dueAt <= now) due.push({ row: h, dueAt });
  }
  // Shuffle within priority tiers: never-checked still go first so the backlog
  // clears, but order inside each tier is randomized — no learnable sequential
  // (alphabetical / by-id) pattern in the request stream.
  return [...shuffle(neverChecked), ...shuffle(due.map(d => d.row))];
}

// ---- main ------------------------------------------------------------------
let interrupted = false;
process.on("SIGINT", () => {
  if (interrupted) process.exit(130);
  interrupted = true;
  console.log(
    "\n⏹  Finishing current probe, then stopping (results so far are saved)…"
  );
});

async function main() {
  console.log(
    `Instagram link checker — ${DRY_RUN ? "DRY RUN (no writes)" : "LIVE"}` +
      `${FORCE_ALL ? ", --all (recheck everything)" : ""}` +
      `${LIMIT !== Infinity ? `, limit ${LIMIT}` : ""}`
  );

  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const [handles, health] = await Promise.all([fetchHandles(), fetchHealth()]);
  const queue = buildQueue(handles, health, now).slice(0, LIMIT);

  const meanThink = Math.exp(
    THINK_LOG_MU + (THINK_LOG_SIGMA * THINK_LOG_SIGMA) / 2
  );
  const meanDistract =
    (DISTRACT_PROB * (DISTRACT_MIN_MS + DISTRACT_MAX_MS)) / 2;
  const meanBatch =
    (BATCH_PAUSE_MIN_MS + BATCH_PAUSE_MAX_MS) /
    2 /
    ((BATCH_MIN + BATCH_MAX) / 2);
  const perHandleMs = meanThink + meanDistract + meanBatch;
  const etaMin = Math.round((queue.length * perHandleMs) / 60000);
  console.log(
    `${handles.length} total handles · ${queue.length} due this run\n` +
      `humanized pacing (log-normal think-time, random batches + distraction ` +
      `breaks, shuffled order) — ~${Math.round(perHandleMs / 1000)}s/handle ` +
      `avg, est. ~${etaMin} min total.\n`
  );
  if (queue.length === 0) {
    console.log("Nothing due. (Use --all to force a full recheck.)");
    return;
  }

  const counts = { alive: 0, dead: 0, suspect: 0, unknown: 0 };
  const newlyDead = [];
  let rlStreak = 0;
  let processed = 0;
  let untilBatch = Math.round(randRange(BATCH_MIN, BATCH_MAX));

  for (const h of queue) {
    if (interrupted) break;
    await sleep(thinkTime());
    if (Math.random() < DISTRACT_PROB) {
      const d = randRange(DISTRACT_MIN_MS, DISTRACT_MAX_MS);
      if (VERBOSE) console.log(`   … (away ${Math.round(d / 1000)}s)`);
      await sleep(d);
    }
    if (processed > 0 && untilBatch <= 0) {
      const p = randRange(BATCH_PAUSE_MIN_MS, BATCH_PAUSE_MAX_MS);
      console.log(`   … batch pause ${Math.round(p / 1000)}s`);
      await sleep(p);
      untilBatch = Math.round(randRange(BATCH_MIN, BATCH_MAX));
    }

    const { outcome, wasThrottled } = await probeWithBackoff(
      h.instagram_handle
    );

    if (outcome.result === "session_expired") {
      console.error(
        `\n🔴 SESSION EXPIRED (HTTP ${outcome.statusCode}) on @${h.instagram_handle}.\n` +
          "   Your IG_SESSIONID is no longer valid. Log into the burner account\n" +
          "   again, copy the fresh sessionid cookie into .env.local, and re-run.\n" +
          `   Progress saved: ${processed} checked so far.`
      );
      break;
    }

    rlStreak = wasThrottled ? rlStreak + 1 : 0;

    const prev = health[`${h.entity_type}:${h.entity_id}`];
    const state = nextState(prev, outcome.result, nowIso, now);
    const from = prev?.status ?? "unchecked";
    const changed = state.status !== from;

    if (outcome.result === "alive") counts.alive++;
    else if (outcome.result === "dead") counts.dead++;
    else counts.unknown++;
    if (state.status === "suspect") counts.suspect++;

    const confirmedDead = state.status === "dead" && prev?.status !== "dead";
    if (confirmedDead)
      newlyDead.push(
        `@${h.instagram_handle} (${h.entity_type}: ${h.entity_name})`
      );

    processed++;
    untilBatch--;
    const tag = changed ? `  ${from} → ${state.status}` : "";
    const line =
      `[${processed}/${queue.length}] @${h.instagram_handle} ` +
      `→ ${outcome.result} (${outcome.statusCode ?? "—"})${tag}`;
    if (VERBOSE || changed || outcome.result !== "alive") console.log(line);

    if (!DRY_RUN) {
      const { error } = await supabase.from("link_check_results").upsert(
        {
          entity_type: h.entity_type,
          entity_id: h.entity_id,
          entity_name: h.entity_name,
          instagram_handle: h.instagram_handle,
          status: state.status,
          fail_streak: state.fail_streak,
          last_alive_at: state.last_alive_at,
          next_check_at: state.next_check_at,
          status_code: outcome.statusCode,
          error_message: outcome.result === "unknown" ? outcome.detail : null,
          is_broken: state.status === "dead",
          checked_at: nowIso,
        },
        { onConflict: "entity_type,entity_id" }
      );
      if (error)
        console.error(
          `   upsert failed for @${h.instagram_handle}:`,
          error.message
        );
    }

    // Local health cache so a second pass in the same run (unlikely) and the
    // fail_streak math stay correct if we ever revisit a key.
    health[`${h.entity_type}:${h.entity_id}`] = {
      entity_type: h.entity_type,
      entity_id: h.entity_id,
      status: state.status,
      fail_streak: state.fail_streak,
      next_check_at: state.next_check_at,
      last_alive_at: state.last_alive_at,
      ignored: false,
    };

    if (rlStreak >= RL_GIVEUP_STREAK) {
      console.error(
        `\n🔴 ${rlStreak} throttles in a row — IG is blocking this IP/session.\n` +
          "   Stop, wait a few hours (or refresh the session), then re-run.\n" +
          `   Progress saved: ${processed} checked so far.`
      );
      break;
    }
  }

  // ---- summary -------------------------------------------------------------
  console.log(
    `\n──────────── done ────────────\n` +
      `checked ${processed}/${queue.length}: ` +
      `${counts.alive} alive · ${counts.dead} dead-probe · ` +
      `${counts.suspect} suspect · ${counts.unknown} unknown`
  );
  if (newlyDead.length) {
    console.log(
      `\n💀 ${newlyDead.length} newly CONFIRMED dead (${CONFIRM_DEAD_AFTER}+ consecutive misses) — find their new handles:`
    );
    for (const d of newlyDead) console.log(`   ${d}`);
  } else {
    console.log("\nNo newly-confirmed-dead links this run.");
  }
  console.log(
    `\nReview flagged links in the admin Broken Links view. Re-run anytime` +
      ` to work through the rest of the queue.`
  );
}

main().catch(err => {
  console.error("Fatal:", err);
  process.exit(1);
});
