import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import { MapPage } from '../features/map/MapPage'
import { SimulationPage } from '../features/simulation/SimulationPage'

/** Placeholder for teammates' features until they land. */
function Placeholder({ title }: { title: string }) {
  return (
    <div className="placeholder">
      <h1>{title}</h1>
      <p className="muted">Coming soon.</p>
    </div>
  )
}

const NAV = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/map', label: 'Map' },
  { to: '/simulate', label: '3D Simulation' },
  { to: '/collection', label: 'Collection' },
  { to: '/avatar', label: 'Avatar' },
  { to: '/goals', label: 'Goals' },
]

export default function App() {
  return (
    <BrowserRouter>
      <div className="shell">
        <nav className="nav" aria-label="Main">
          <NavLink to="/" className="brand">
            Scrollies
          </NavLink>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="nav-link">
              {n.label}
            </NavLink>
          ))}
          {/* Standalone single-file page in /public */}
          <a href="/cozy-world.html" className="nav-link">
            Cozy World
          </a>
        </nav>
        <main className="shell-main">
          <Routes>
            <Route path="/" element={<Placeholder title="Dashboard" />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/simulate" element={<SimulationPage />} />
            <Route path="/collection" element={<Placeholder title="Collection" />} />
            <Route path="/avatar" element={<Placeholder title="Avatar" />} />
            <Route path="/goals" element={<Placeholder title="Goals" />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
