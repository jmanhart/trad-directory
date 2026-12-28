import { useLayoutEffect, useState } from "react";
import { Toaster } from "manhart-ui";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import HomePage from "./components/pages/HomePage";
import AboutPage from "./components/pages/AboutPage";
import ShopPage from "./components/pages/ShopPage";
import StorePage from "./components/pages/StorePage";
import SearchResults from "./components/pages/SearchResults";
import AllArtistsPage from "./components/pages/AllArtistsPage";
import AllShopsPage from "./components/pages/AllShopsPage";
import AllCountriesPage from "./components/pages/AllCountriesPage";
import UnitedStatesMapPage from "./components/pages/UnitedStatesMapPage";
import MapPage from "./components/pages/MapPage";
import styles from "./App.module.css";
import { Sentry } from "./utils/sentry";
import ArtistPage from "./components/pages/ArtistPage";
import CityPage from "./components/pages/CityPage";
import NotFoundPage from "./components/pages/NotFoundPage";
import ProtectedRoute from "./components/common/ProtectedRoute";
import AdminPage from "./components/pages/admin/AdminPage";
import AdminAddArtist from "./components/pages/admin/AdminAddArtist";
import AdminAddShop from "./components/pages/admin/AdminAddShop";
import AdminAddCity from "./components/pages/admin/AdminAddCity";
import AdminAddCountry from "./components/pages/admin/AdminAddCountry";
import AdminAddArtistShopLink from "./components/pages/admin/AdminAddArtistShopLink";
import AdminLayout from "./components/pages/admin/AdminLayout";
import AllAnalyticsPage from "./components/pages/admin/pages/AllAnalyticsPage";
import AllLinkHealthPage from "./components/pages/admin/pages/AllLinkHealthPage";
import AdminNewAdding from "./components/pages/admin/AdminNewAdding";
import AdminAllData from "./components/pages/admin/AdminAllData";
import AdminDataBuilder from "./components/pages/admin/AdminDataBuilder";
import TopAppBar from "./components/common/TopAppBar";
import AdminTopAppBar from "./components/common/AdminTopAppBar";
import Footer from "./components/common/Footer";
import { SuggestArtistModal } from "./components/common/SuggestArtistModal";
import { ToastProvider } from "./components/common/Toast";
import { usePageTracking } from "./hooks/usePageTracking";
import ScatteredSvgBackground from "./components/ScatteredSvgBackground/ScatteredSvgBackground";
import { AdminUiProvider } from "./components/pages/admin/AdminUiContext";
import useIsMobile from "./hooks/useIsMobile";
import LoginPage from "./components/auth/LoginPage";
import AuthCallback from "./components/auth/AuthCallback";
import RequireAuth from "./components/auth/RequireAuth";
import AccountPage from "./components/pages/AccountPage";
import SavedPage from "./components/pages/SavedPage";
import { flags } from "./lib/flags";
import { useFeatureFlag } from "./contexts/FeatureFlagsContext";
import FeatureFlagsPage from "./components/pages/admin/pages/FeatureFlagsPage";
import RouteSeo from "./seo/RouteSeo";

// Enhanced App component with Sentry error boundary
const SentryApp = Sentry.withErrorBoundary(App, {
  fallback: ({ error, componentStack, resetError }) => {
    const message = error instanceof Error ? error.message : String(error);
    return (
      <div className={styles.errorBoundary}>
        <h2>Something went wrong</h2>
        <p>We've been notified and are working to fix this issue.</p>
        <details>
          <summary>Error details</summary>
          <pre>{message}</pre>
          <pre>{componentStack}</pre>
        </details>
        <button onClick={resetError}>Try again</button>
      </div>
    );
  },
  onError: (error, componentStack) => {
    console.error("App error boundary caught an error:", error, componentStack);
  },
});

const PAGES_WITHOUT_FOOTER = [
  "/artists",
  "/shops",
  "/countries",
  "/store",
  "/",
  "/map",
];

// Admin routes that render standalone (not inside the sidebar AdminLayout).
const LEGACY_ADMIN_PATHS = [
  "/admin/all-data",
  "/admin/add-artist",
  "/admin/add-shop",
  "/admin/add-city",
  "/admin/add-country",
  "/admin/link-artist-shop",
  "/admin/new-adding",
];

function AppContent() {
  const location = useLocation();
  const isHomePage = location.pathname === "/home";
  const isMapPage =
    location.pathname === "/" || location.pathname === "/map";
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isAdminLayoutRoute =
    isAdminRoute && !LEGACY_ADMIN_PATHS.includes(location.pathname);
  const isMobile = useIsMobile();
  const showFooter =
    !isAdminRoute && !PAGES_WITHOUT_FOOTER.includes(location.pathname);
  const [isAddArtistModalOpen, setIsAddArtistModalOpen] = useState(false);

  // Admin is built on manhart-ui; its "trad" theme lives on <html> so the
  // kit's portals (Modal, Drawer, Toast) pick it up too. Layout effect: set
  // before first paint so admin never flashes the kit's default theme.
  useLayoutEffect(() => {
    if (!isAdminRoute) return;
    const root = document.documentElement;
    root.dataset.theme = "trad";
    return () => {
      delete root.dataset.theme;
    };
  }, [isAdminRoute]);

  // Track page views on route changes
  usePageTracking();
  const accountsEnabled = useFeatureFlag("accounts");

  return (
    <div
      className={`${styles.appContainer} ${isAdminLayoutRoute ? styles.adminContainer : ""}`}
    >
      <ScatteredSvgBackground preset="default" intensity="subtle" />
      {isAdminRoute && <Toaster position="bottom-right" />}
      <RouteSeo />
      {isAdminRoute ? (
        (isMobile || !isAdminLayoutRoute) && <AdminTopAppBar />
      ) : (
        <>
          {!isHomePage && !isMapPage && <TopAppBar />}
          <SuggestArtistModal
            isOpen={isAddArtistModalOpen}
            onClose={() => setIsAddArtistModalOpen(false)}
          />
        </>
      )}
      {showFooter && (
        <Footer
          onOpenSuggestModal={
            !isAdminRoute ? () => setIsAddArtistModalOpen(true) : undefined
          }
        />
      )}
      <main
        className={`${styles.mainContent} ${!showFooter ? styles.mainContentNoFixedFooter : ""} ${isAdminLayoutRoute ? styles.adminLayoutMain : isAdminRoute ? styles.adminContent : ""}`}
      >
        <Routes>
          <Route path="/" element={<MapPage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/artists" element={<AllArtistsPage />} />
          <Route path="/shops" element={<AllShopsPage />} />
          <Route path="/countries" element={<AllCountriesPage />} />
          <Route path="/store" element={<StorePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/united-states" element={<UnitedStatesMapPage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/shop/:slugOrId" element={<ShopPage />} />
          <Route path="/search-results" element={<SearchResults />} />
          <Route path="/artist/:slugOrId" element={<ArtistPage />} />
          <Route path="/city/:slug" element={<CityPage />} />
          {accountsEnabled && (
            <>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/auth/callback" element={<AuthCallback />} />
              <Route
                path="/account"
                element={
                  <RequireAuth>
                    <AccountPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/saved"
                element={
                  <RequireAuth>
                    <SavedPage />
                  </RequireAuth>
                }
              />
            </>
          )}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/analytics" replace />} />
            <Route path="analytics" element={<AllAnalyticsPage />} />
            <Route path="data" element={<AdminAllData />} />
            <Route
              path="artists"
              element={<Navigate to="/admin/data?tab=artists" replace />}
            />
            <Route
              path="shops"
              element={<Navigate to="/admin/data?tab=shops" replace />}
            />
            <Route
              path="cities"
              element={<Navigate to="/admin/data?tab=cities" replace />}
            />
            <Route
              path="countries"
              element={<Navigate to="/admin/data?tab=countries" replace />}
            />
            <Route
              path="submissions"
              element={<AdminAllData embeddedTab="new_artists" />}
            />
            <Route path="bugs" element={<AdminAllData embeddedTab="bugs" />} />
            {flags.claims && (
              <Route
                path="claims"
                element={<AdminAllData embeddedTab="claims" />}
              />
            )}
            <Route path="broken-links" element={<AllLinkHealthPage />} />
            <Route path="data-builder" element={<AdminDataBuilder />} />
            <Route path="feature-flags" element={<FeatureFlagsPage />} />
          </Route>
          <Route
            path="/admin/add-artist"
            element={
              <ProtectedRoute>
                <AdminAddArtist />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/add-shop"
            element={
              <ProtectedRoute>
                <AdminAddShop />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/add-city"
            element={
              <ProtectedRoute>
                <AdminAddCity />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/add-country"
            element={
              <ProtectedRoute>
                <AdminAddCountry />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/link-artist-shop"
            element={
              <ProtectedRoute>
                <AdminAddArtistShopLink />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/new-adding"
            element={
              <ProtectedRoute>
                <AdminNewAdding />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/all-data"
            element={
              <ProtectedRoute>
                <AdminAllData />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <Router>
      <ToastProvider>
        <AdminUiProvider>
          <AppContent />
        </AdminUiProvider>
      </ToastProvider>
    </Router>
  );
}

export default SentryApp;
