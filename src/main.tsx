import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import { initSentry } from "./utils/sentry.ts";
import { initTelemetryOptOut, isSelfTraffic } from "./utils/telemetryOptOut";
import { HelmetProvider } from "react-helmet-async";
import { AuthProvider } from "./contexts/AuthContext";
import { SavedArtistsProvider } from "./contexts/SavedArtistsContext";
import { FeatureFlagsProvider } from "./contexts/FeatureFlagsContext";
import App from "./App";
import "./styles/variables.css";
import "./styles/globals.css";

// Honor ?notrack=1|0 and persist the opt-out before any telemetry starts.
initTelemetryOptOut();

// Initialize Sentry (session replay is skipped for your own / local traffic)
initSentry();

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
          <SavedArtistsProvider>
            <App />
            <Analytics beforeSend={event => (isSelfTraffic() ? null : event)} />
          </SavedArtistsProvider>
        </AuthProvider>
      </FeatureFlagsProvider>
    </HelmetProvider>
  </StrictMode>
);
