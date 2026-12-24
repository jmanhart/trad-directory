import * as Sentry from "@sentry/react";
import { isSelfTraffic } from "./telemetryOptOut";
import { trackFeedback } from "./analytics";

// Declare global variables injected by Vite
declare global {
  // eslint-disable-next-line no-var
  var __SENTRY_RELEASE__: string;
  // eslint-disable-next-line no-var
  var __APP_VERSION__: string;
}

export function initSentry() {
  // Your own / local traffic: keep it out of session replays (errors still report).
  const selfTraffic = isSelfTraffic();
  Sentry.init({
    dsn:
      import.meta.env.VITE_SENTRY_DSN ||
      "https://7edc30300e65a3b770a659a6bcc98dac@o4508215900766208.ingest.us.sentry.io/4509713269260288",
    sendDefaultPii: true,
    environment: import.meta.env.MODE,

    // Release tracking using build-time injected version
    release:
      globalThis.__SENTRY_RELEASE__ ||
      import.meta.env.VITE_APP_VERSION ||
      "0.1.0",

    // Performance monitoring - capture all traces for free plan
    tracesSampleRate: 1.0, // Capture 100% of traces

    // Profiling - capture all profiles for performance analysis
    profilesSampleRate: 1.0, // Profile 100% of transactions

    // Session replay - capture all replays for free plan
    replaysSessionSampleRate: selfTraffic ? 0 : 1.0, // 100% of sessions (0 for self)
    replaysOnErrorSampleRate: selfTraffic ? 0 : 1.0, // capture on errors (0 for self)

    // Debug mode in development
    debug: import.meta.env.DEV,

    // Optimize for free plan - keep more breadcrumbs
    maxBreadcrumbs: 100,

    // Send console.log/warn/error to Sentry as structured logs. Production
    // only, so local dev console noise never ships. Pairs with the
    // consoleLoggingIntegration below.
    enableLogs: import.meta.env.PROD,

    // Integrations for enhanced monitoring
    integrations: [
      // Browser tracing integration (required for profiling)
      Sentry.browserTracingIntegration(),
      // Browser profiling integration for performance analysis
      Sentry.browserProfilingIntegration(),
      // Session replay integration - unmask everything (no sensitive user data).
      // Skipped for your own / local traffic so it never lands in replays.
      ...(selfTraffic
        ? []
        : [
            Sentry.replayIntegration({
              maskAllText: false,
              blockAllMedia: false,
            }),
          ]),
      // Forward console.log/warn/error to Sentry logs (needs enableLogs above)
      Sentry.consoleLoggingIntegration({ levels: ["log", "warn", "error"] }),
      // User Feedback — the beta feedback channel (opens a form that ships to
      // Sentry). Registered in production only, so local dev never pollutes the
      // project. A custom top-right trigger (FeedbackButton) attaches to it.
      ...(import.meta.env.PROD
        ? [
            Sentry.feedbackIntegration({
              // No floating button — a custom top-right trigger (FeedbackButton) attaches to this.
              autoInject: false,
              colorScheme: "light",
              themeLight: {
                foreground: "var(--color-text-primary)",
                background: "var(--color-surface)",
                accentForeground: "#ffffff",
                accentBackground: "var(--color-primary)",
                errorColor: "var(--color-error)",
                successColor: "var(--color-primary)",
                boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
                outline: "2px solid var(--color-primary)",
              },
              showBranding: false,
              // No name/email — repurpose the "name" field as an optional IG handle.
              showEmail: false,
              showName: true,
              isNameRequired: false,
              nameLabel: "Instagram handle",
              namePlaceholder: "@yourhandle (optional)",
              // No screenshot: it triggers an intrusive screen-share prompt (getDisplayMedia).
              enableScreenshot: false,
              formTitle: "Beta feedback",
              submitButtonLabel: "Send it",
              messagePlaceholder:
                "What's working, what's broken, what's weird? All of it helps.",
              successMessageText: "Got it. Thanks for helping shape this.",
              onSubmitSuccess: () => trackFeedback(),
            }),
          ]
        : []),
    ],

    // Set 'tracePropagationTargets' to control for which URLs distributed tracing should be enabled
    tracePropagationTargets: ["localhost", /^https:\/\/yourserver\.io\/api/],

    // Before send hook for filtering sensitive data and optimizing
    beforeSend(event) {
      // Filter out certain errors if needed
      if (event.exception) {
        const exceptionValues = event.exception.values;
        if (
          exceptionValues &&
          exceptionValues.some(ev => ev.value?.includes("ResizeObserver"))
        ) {
          return null; // Filter out ResizeObserver errors
        }

        // Filter out common development errors in production
        if (import.meta.env.MODE === "production" && exceptionValues) {
          // Filter out hot reload errors
          if (
            exceptionValues.some(ev =>
              ev.value?.includes("Hot Module Replacement")
            )
          ) {
            return null;
          }

          // Filter out React strict mode warnings
          if (exceptionValues.some(ev => ev.value?.includes("StrictMode"))) {
            return null;
          }
        }
      }

      // Add build information
      event.tags = {
        ...event.tags,
        build:
          globalThis.__SENTRY_RELEASE__ ||
          import.meta.env.VITE_APP_VERSION ||
          "0.1.0",
        environment: import.meta.env.MODE,
        version: globalThis.__APP_VERSION__ || "0.1.0",
      };

      return event;
    },
  });
}

/**
 * Record how long the map took to be usable as its own Sentry transaction
 * (Performance → "map.ready"), so load time trends by release and device.
 * @param startMs performance.now() at the start of the timed span
 */
export function recordMapReady(startMs: number, landing: boolean): void {
  Sentry.startInactiveSpan({
    name: "map.ready",
    op: "ui.load",
    startTime: (performance.timeOrigin + startMs) / 1000,
    forceTransaction: true,
    attributes: { landing },
  }).end();
}

// Helper function to set user context
export function setUserContext(
  userId: string,
  email?: string,
  username?: string
) {
  Sentry.setUser({
    id: userId,
    email,
    username,
  });
}

// Helper function to clear user context
export function clearUserContext() {
  Sentry.setUser(null);
}

// Helper function to add breadcrumb
export function addBreadcrumb(
  message: string,
  category: string = "ui",
  level: Sentry.SeverityLevel = "info",
  data?: Record<string, unknown>
) {
  Sentry.addBreadcrumb({
    message,
    category,
    level,
    data,
    timestamp: Date.now() / 1000,
  });
}

// Helper function to capture exception
export function captureException(
  error: Error,
  context?: Record<string, unknown>
) {
  Sentry.captureException(error, {
    contexts: context ? { app: context } : undefined,
    tags: {
      component: (context?.component as string) || "unknown",
      action: (context?.action as string) || "unknown",
    },
  });
}

// Helper function to capture message
export function captureMessage(
  message: string,
  level: Sentry.SeverityLevel = "info"
) {
  Sentry.captureMessage(message, level);
}

// Helper function to set tag
export function setTag(key: string, value: string) {
  Sentry.setTag(key, value);
}

// Helper function to set context
export function setContext(name: string, context: Record<string, unknown>) {
  Sentry.setContext(name, context);
}

// Helper function to create custom spans for profiling
export function startSpan<T>(
  name: string,
  operation: string,
  callback: () => T
): T {
  return Sentry.startSpan(
    {
      name,
      op: operation,
    },
    callback
  );
}

// Export Sentry for use in other parts of the app
export { Sentry };
