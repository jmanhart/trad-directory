// Unauthenticated Instagram existence probe.
//
// IG has locked down every anonymous JSON route: web_profile_info now answers
// 404 for profiles that EXIST (and 429 from datacenter IPs), and the profile
// HTML served to a browser User-Agent is the same "httpErrorPage" shell for
// real and fake handles. What IG still keeps open is the link-preview path: a
// GET of the profile page with a crawler User-Agent (facebookexternalhit, the
// agent Meta's own unfurler uses) returns server-rendered HTML — always HTTP
// 200 — whose markers carry the verdict (empirically verified, 2026-12):
//
//   og:title "… (@handle) • Instagram photos and videos" -> alive (~9KB in)
//   "pageID":"profilePage"                                -> alive
//   "pageID":"httpErrorPage" and no og:title              -> dead candidate
//   429 / login redirect / no marker / timeout / other    -> unknown
//
// A block served as an error page would look exactly like a dead handle, so a
// dead candidate is only reported "dead" once a control probe of a handle that
// certainly exists comes back alive. If the control fails, IG is blocking us
// and the result is "unknown" — which NEVER changes a stored verdict.
//
// `retries` re-probes transient "unknown"s. `confirmDead` re-probes a dead
// result once more before trusting it and marks the outcome `confirmed`, so the
// on-demand Check Link can return a final "dead" from one click; the bulk cron
// leaves that to the fail streak.
//
// Egress: IG login-walls this path from datacenter IPs (every Vercel request)
// and walls a home IP after ~15 probes in a couple of minutes. With
// IG_PROXY_URL set (http://user:pass@host:port of a ROTATING residential
// proxy) each probe opens its own tunnel and so leaves from a fresh home IP.
// Only IG probes use it; unset (local dev on a home IP) -> direct.

import { fetch, ProxyAgent, type Response } from "undici";
import { Sentry } from "./sentry";

export type ProbeResult = "alive" | "dead" | "unknown";

export interface ProbeOutcome {
  result: ProbeResult;
  statusCode: number | null;
  detail: string;
  /** A "dead" that was re-probed and control-checked within this call. */
  confirmed?: boolean;
}

export interface ProbeOptions {
  timeoutMs?: number;
  retries?: number;
  confirmDead?: boolean;
}

const CRAWLER_UA =
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)";
// Markers are matched against lowercased text.
const ALIVE_PAGE = '"pageid":"profilepage"';
const ERROR_PAGE = '"pageid":"httperrorpage"';
// The page id sits ~230-260KB into a 600-900KB document; never read past this.
const MAX_SCAN_CHARS = 640_000;
// Longer than any marker (og:title for a 30-char handle is ~60 chars), so a
// marker split across two chunks is still found.
const SCAN_OVERLAP = 128;
// A handle that certainly exists: tells "this handle is gone" apart from "IG
// is serving us error pages". A passing control is reused for a while so a
// cron wave with several dead handles doesn't re-probe it each time.
const CONTROL_HANDLE = "instagram";
const CONTROL_TTL_MS = 10 * 60_000;
let controlOkUntil = 0;
const PROXY_URL = process.env.IG_PROXY_URL;

function delay(ms: number): Promise<void> {
  // Plain Promise, not Promise.withResolvers() — the latter is ES2024 (Node 22+)
  // and throws on Vercel's Node 20 runtime.
  return new Promise(resolve => setTimeout(resolve, ms));
}

function discard(res: Response): void {
  res.body?.cancel().catch(() => {});
}

/** Streams the page until a verdict marker appears; stops reading there. */
async function readVerdict(
  res: Response,
  handle: string
): Promise<"alive" | "dead" | "none"> {
  const reader = res.body?.getReader();
  if (!reader) return "none";
  const ogTitle = `(&#064;${handle.toLowerCase()}) &#x2022; instagram`;
  const decoder = new TextDecoder();
  let text = "";
  try {
    while (text.length < MAX_SCAN_CHARS) {
      const { done, value } = await reader.read();
      if (done) break;
      const from = Math.max(0, text.length - SCAN_OVERLAP);
      text += decoder.decode(value, { stream: true }).toLowerCase();
      if (
        text.indexOf(ogTitle, from) !== -1 ||
        text.indexOf(ALIVE_PAGE, from) !== -1
      )
        return "alive";
      // og:title precedes the page id, so reaching the error marker means the
      // page had no profile title.
      if (text.indexOf(ERROR_PAGE, from) !== -1) return "dead";
    }
    return "none";
  } finally {
    reader.cancel().catch(() => {});
  }
}

async function doProbe(
  handle: string,
  timeoutMs: number
): Promise<ProbeOutcome> {
  const controller = new AbortController();
  // Covers the body read too, not just the headers.
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  // A fresh agent per probe: a pooled keep-alive tunnel would pin every probe
  // to one exit IP and defeat the rotation.
  const dispatcher = PROXY_URL ? new ProxyAgent(PROXY_URL) : undefined;
  try {
    const res = await fetch(
      `https://www.instagram.com/${encodeURIComponent(handle)}/`,
      {
        method: "GET",
        signal: controller.signal,
        dispatcher,
        redirect: "follow",
        headers: {
          "User-Agent": CRAWLER_UA,
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "en-US,en;q=0.9",
        },
      }
    );
    const status = res.status;
    if (status === 429) {
      discard(res);
      return { result: "unknown", statusCode: 429, detail: "rate limited" };
    }
    if (res.url.includes("/accounts/login")) {
      discard(res);
      return { result: "unknown", statusCode: status, detail: "login wall" };
    }
    if (status !== 200 && status !== 404) {
      discard(res);
      return {
        result: "unknown",
        statusCode: status,
        detail: `unexpected ${status}`,
      };
    }

    const verdict = await readVerdict(res, handle);
    if (verdict === "alive") {
      return { result: "alive", statusCode: status, detail: "profile page" };
    }
    if (verdict === "dead") {
      return { result: "dead", statusCode: status, detail: "no such profile" };
    }
    return { result: "unknown", statusCode: status, detail: "no page marker" };
  } catch (e: unknown) {
    const name = e instanceof Error ? e.name : "";
    const detail =
      name === "AbortError"
        ? "timeout"
        : e instanceof Error
          ? e.message
          : "network error";
    return { result: "unknown", statusCode: null, detail };
  } finally {
    clearTimeout(timer);
    dispatcher?.destroy().catch(() => {});
  }
}

function recordProbe(
  handle: string,
  outcome: ProbeOutcome,
  latencyMs: number
): void {
  const status =
    outcome.statusCode == null ? "none" : String(outcome.statusCode);
  Sentry.metrics.distribution("ig.probe.latency_ms", latencyMs, {
    unit: "millisecond",
    attributes: { result: outcome.result },
  });
  Sentry.metrics.count("ig.probe", 1, {
    attributes: { result: outcome.result, status },
  });
  // Every "unknown" is a throttle / block / network signal — the thing that
  // silently degrades the whole pulse. Alertable on its own.
  if (outcome.result === "unknown") {
    Sentry.metrics.count("ig.throttle", 1, { attributes: { status } });
  }

  // Per-probe log, visible in both environments: structured logs ship to
  // Sentry in production (enableLogs), and console mirrors the interesting
  // cases to the dev terminal + Vercel function logs. "unknown" (rate-limit /
  // block / timeout) is the signal worth flagging; alive/dead log at info for
  // a full trail without console noise.
  const attrs = {
    handle,
    result: outcome.result,
    statusCode: outcome.statusCode,
    detail: outcome.detail,
    latencyMs,
  };
  if (outcome.result === "unknown") {
    Sentry.logger.warn(
      Sentry.logger
        .fmt`ig.probe @${handle} → unknown (${status}: ${outcome.detail}) ${latencyMs}ms`,
      attrs
    );
    console.warn(
      `[ig.probe] @${handle} → unknown (${status}: ${outcome.detail}) ${latencyMs}ms`
    );
  } else {
    Sentry.logger.info(
      Sentry.logger
        .fmt`ig.probe @${handle} → ${outcome.result} (${status}) ${latencyMs}ms`,
      attrs
    );
  }
}

// Span + metrics wrapper around a single probe: each Instagram request becomes
// a trace span with its latency and result, and feeds the probe/throttle
// metrics. When tracing is disabled the span is a safe no-op.
function probeOnce(handle: string, timeoutMs: number): Promise<ProbeOutcome> {
  return Sentry.startSpan(
    {
      name: "ig.probe",
      op: "http.client",
      attributes: { "ig.handle": handle },
    },
    async span => {
      const started = Date.now();
      const outcome = await doProbe(handle, timeoutMs);
      const latencyMs = Date.now() - started;
      span.setAttribute("ig.result", outcome.result);
      span.setAttribute("http.response.status_code", outcome.statusCode ?? 0);
      span.setAttribute("ig.latency_ms", latencyMs);
      recordProbe(handle, outcome, latencyMs);
      return outcome;
    }
  );
}

/** True when the control handle reads alive, i.e. IG is serving real pages. */
async function controlAlive(timeoutMs: number): Promise<boolean> {
  if (Date.now() < controlOkUntil) return true;
  const control = await probeOnce(CONTROL_HANDLE, timeoutMs);
  if (control.result !== "alive") return false;
  controlOkUntil = Date.now() + CONTROL_TTL_MS;
  return true;
}

export async function probeInstagram(
  handle: string,
  { timeoutMs = 10000, retries = 0, confirmDead = false }: ProbeOptions = {}
): Promise<ProbeOutcome> {
  const h = handle.replace(/^@/, "").replace(/\/+$/, "").trim();
  if (!h)
    return { result: "unknown", statusCode: null, detail: "empty handle" };

  let outcome = await probeOnce(h, timeoutMs);
  // Retry only transient "unknown" (throttle/timeout); alive/dead are final.
  for (
    let attempt = 0;
    attempt < retries && outcome.result === "unknown";
    attempt++
  ) {
    await delay(1500 + Math.random() * 1500);
    outcome = await probeOnce(h, timeoutMs);
  }
  if (outcome.result !== "dead") return outcome;

  if (confirmDead) {
    await delay(1000 + Math.random() * 1000);
    const again = await probeOnce(h, timeoutMs);
    // A flap to alive wins; a flap to unknown proves nothing either way.
    if (again.result !== "dead") return again;
  }
  if (!(await controlAlive(timeoutMs))) {
    return {
      result: "unknown",
      statusCode: outcome.statusCode,
      detail: "control check failed (IG serving error pages)",
    };
  }
  return { ...outcome, confirmed: confirmDead };
}
