import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import { initSentry } from "./utils/sentry.ts";
import { initTelemetryOptOut, isSelfTraffic } from "./utils/telemetryOptOut";
import { initAnalytics } from "./utils/analytics";
import { HelmetProvider } from "react-helmet-async";
import { AuthProvider } from "./contexts/AuthContext";
import { SavedItemsProvider } from "./contexts/SavedItemsContext";
import { FeatureFlagsProvider } from "./contexts/FeatureFlagsContext";
import App from "./App";
// manhart-ui first, so the app's own tokens and globals win any overlap.
import "manhart-ui/tokens.css";
import "manhart-ui/components.css";
import "./styles/variables.css";
import "./styles/globals.css";
import "./styles/manhart-trad-theme.css";

// Honor ?notrack=1|0 and persist the opt-out before any telemetry starts.
initTelemetryOptOut();

// Initialize Sentry (session replay is skipped for your own / local traffic)
initSentry();

// Google Analytics: production domain, real visitors only.
initAnalytics();

console.info(
  "%cSo you like traditional tattoos and code? 🤝\n%cCome say hi → https://github.com/jmanhart/trad-directory",
  "font-size:16px;font-weight:bold;color:#e74c3c;",
  "font-size:13px;color:#3498db;"
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HelmetProvider>
      <FeatureFlagsProvider>
        <AuthProvider>
          <SavedItemsProvider>
            <App />
            <Analytics beforeSend={event => (isSelfTraffic() ? null : event)} />
          </SavedItemsProvider>
        </AuthProvider>
      </FeatureFlagsProvider>
    </HelmetProvider>
  </StrictMode>
);
