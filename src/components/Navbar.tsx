import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Settings } from "lucide-react";
import { useGame } from "../hooks/useGame";
import { NAV_ITEMS } from "../navigation";
import ReelPassIcon from "./ReelPassIcon";
import SettingsModal from "./SettingsModal";
import TrainerPortrait from "./TrainerPortrait";

export default function Navbar() {
  const { game, isDemo } = useGame();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const passLabel = `${game.reelPasses} Reel ${game.reelPasses === 1 ? "Pass" : "Passes"} available`;

  return (
    <header className="topbar">
      <div className="topbar__inner">
        <Link to="/" className="brand" aria-label="Pokémon Scroll — Adventure HQ">
          <img src="/assets/branding/logo.svg" alt="" width={36} height={36} className="brand__mark" />
          <span className="brand__name">
            Pokémon <span>Scroll</span>
          </span>
        </Link>

        {isDemo && (
          <button type="button" className="demo-badge" onClick={() => setSettingsOpen(true)} title="Demo mode — tap for details">
            Demo
          </button>
        )}

        <nav className="desktop-nav" aria-label="Main">
          <ul>
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.to === "/"} className="desktop-nav__link" title={item.label}>
                  <item.icon size={18} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="topbar__actions">
          <div className="pass-chip" role="status" aria-label={passLabel} title={passLabel}>
            <ReelPassIcon size={22} />
            <span key={game.reelPasses} className="pass-chip__count stat-number">
              {game.reelPasses}
            </span>
            <span className="pass-chip__label">Passes</span>
          </div>
          <Link to="/avatar" className="topbar__trainer" aria-label={`Trainer Studio — edit ${game.username}`}>
            <TrainerPortrait avatar={game.avatar} size={40} />
          </Link>
          <button type="button" className="btn btn--ghost btn--icon" aria-label="Settings" onClick={() => setSettingsOpen(true)}>
            <Settings size={20} />
          </button>
        </div>
      </div>
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </header>
  );
}
