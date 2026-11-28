import { Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { RotateCw, X } from "lucide-react";
import ErrorBoundary from "../components/ErrorBoundary";
import LoadingState from "../components/LoadingState";
import MobileNavigation from "../components/MobileNavigation";
import Navbar from "../components/Navbar";
import { useGame } from "../hooks/useGame";
import "./layout.css";

export default function MainLayout() {
  const location = useLocation();
  const { error, clearError, refreshGame, isRefreshing } = useGame();

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" className="app-main" tabIndex={-1}>
        {error && (
          <div className="banner app-banner" role="alert">
            <span className="banner__message">
              <strong>Couldn't sync your adventure.</strong> {error} Showing your last loaded progress.
            </span>
            <button type="button" className="btn btn--sm btn--secondary" onClick={() => void refreshGame()} disabled={isRefreshing}>
              <RotateCw size={14} aria-hidden="true" /> Retry
            </button>
            <button type="button" className="btn btn--sm btn--ghost btn--icon" onClick={clearError} aria-label="Dismiss">
              <X size={16} />
            </button>
          </div>
        )}
        <ErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={<LoadingState label="Loading…" />}>
            <div key={location.pathname} className="page-enter">
              <Outlet />
            </div>
          </Suspense>
        </ErrorBoundary>
      </main>
      <footer className="app-footer">
        <span>Pokémon Scroll</span>
        <span aria-hidden="true">·</span>
        <span>Explore more. Scroll with intention.</span>
      </footer>
      <MobileNavigation />
    </div>
  );
}
