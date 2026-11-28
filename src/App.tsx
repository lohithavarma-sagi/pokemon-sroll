import { lazy } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary";
import LoadingState from "./components/LoadingState";
import { AuthProvider } from "./context/AuthContext";
import { GameProvider } from "./context/GameContext";
import { useAuth } from "./hooks/useAuth";
import MainLayout from "./layouts/MainLayout";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

// Feature routes load on demand so their dependencies (e.g. the maps SDK)
// never weigh down Adventure HQ.
const Explore = lazy(() => import("./pages/Explore"));
const Collection = lazy(() => import("./pages/Collection"));
const Avatar = lazy(() => import("./pages/Avatar"));
// Demo-only walk simulator (simulated walks never award real Scrollies or Reel Passes).
const Simulate = lazy(() => import("./features/simulation/SimulationPage").then((m) => ({ default: m.SimulationPage })));

/** Gate for every game route. One GameProvider, keyed by user so sign-out clears account state. */
function AuthenticatedApp() {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === "loading") return <LoadingState fullScreen label="Checking your trainer pass…" />;
  if (status === "signedOut" || !user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return (
    <GameProvider key={user.id}>
      <Outlet />
    </GameProvider>
  );
}

function LoginRoute() {
  const { status, mode } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";
  if (mode === "demo" || status === "signedIn") return <Navigate to={from} replace />;
  if (status === "loading") return <LoadingState fullScreen />;
  return <Login />;
}

export default function App() {
  return (
    <ErrorBoundary title="Pokémon Scroll hit an unexpected problem">
      <AuthProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/login" element={<LoginRoute />} />
            <Route element={<AuthenticatedApp />}>
              <Route element={<MainLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="explore" element={<Explore />} />
                <Route path="collection" element={<Collection />} />
                <Route path="avatar" element={<Avatar />} />
                <Route path="simulate" element={<Simulate />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
