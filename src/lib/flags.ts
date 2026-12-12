// Central feature-flag registry.
//
// Flags are BUILD-TIME, resolved from Vite env vars (`VITE_FEATURE_*`). Vite
// dead-code-eliminates a `false` branch, so a disabled feature's code never
// ships in the bundle — keep in-progress work out of production by leaving its
// var unset in the prod environment.
//
// Wiring: set `VITE_FEATURE_<NAME>=true` in local `.env` and on Vercel
// *preview* deployments; leave it unset in *production* until launch.
//
// This is intentionally not a runtime flag service — no per-user targeting, no
// flip-without-redeploy. Reach for Vercel Edge Config / a flag provider only if
// gradual rollout is ever actually needed.

export const flags = {
  /**
   * User accounts + save/favorite artists (magic-link auth, /login, /account,
   * /saved, the save heart). In active rollout; off in production until the
   * experience is locked. Does NOT include the Instagram claim flow (see
   * `claims`).
   */
  accounts: import.meta.env.VITE_FEATURE_ACCOUNTS === "true",

  /**
   * "Claim your listing" Instagram-verification flow (public claim surface on
   * artist/shop pages, the account "Your claims" section, the admin claims
   * tab). Still a mock prototype with no DB/API backing, so it stays off
   * independently of `accounts` — accounts can ship without it.
   */
  claims: import.meta.env.VITE_FEATURE_CLAIMS === "true",

  /**
   * Show the list of artists associated with a shop (the shop page / map shop
   * panel "Artists at …" roster). Artists move between shops constantly, so the
   * roster goes stale fast — hidden by default. Unlike `accounts`, this gates a
   * *shipped* feature OFF: leave the var unset to hide it everywhere; set
   * `VITE_FEATURE_SHOP_ARTISTS=true` to flip it back on.
   */
  shopArtists: import.meta.env.VITE_FEATURE_SHOP_ARTISTS === "true",
} as const;

export type FeatureFlag = keyof typeof flags;
