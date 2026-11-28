import { BookOpenText, Compass, Map } from "lucide-react";
import CreatureImage from "../../components/CreatureImage";
import GameButton from "../../components/GameButton";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { getRecentDiscoveries } from "../../services/collectionService";
import { formatKm } from "../../services/walkingService";
import type { GameState } from "../../types";
import AvatarPreview from "../avatar/AvatarPreview";

interface AdventureHeroProps {
  game: GameState;
}

export default function AdventureHero({ game }: AdventureHeroProps) {
  const isCompact = useMediaQuery("(max-width: 639px)");
  const companion = getRecentDiscoveries(game.collection, 1)[0]?.creature;

  return (
    <section className="hero" aria-labelledby="hero-title">
      <img className="hero__landscape" src="/assets/environments/adventure-landscape.svg" alt="" aria-hidden="true" />
      <div className="hero__shade" aria-hidden="true" />

      <div className="hero__content">
        <span className="hero__eyebrow">
          <Compass size={14} aria-hidden="true" /> Adventure HQ
        </span>
        <p className="hero__greeting">
          Welcome back, <strong>{game.username}</strong>
        </p>
        <h1 id="hero-title" className="hero__title">
          Your next adventure <span>awaits.</span>
        </h1>
        <p className="hero__text">Discover new places. Meet extraordinary creatures. Unlock your next Reel.</p>
        <div className="hero__actions">
          <GameButton to="/explore" variant="primary" size="lg" glow icon={<Map size={20} aria-hidden="true" />}>
            Explore World
          </GameButton>
          <GameButton to="/collection" variant="secondary" size="lg" icon={<BookOpenText size={18} aria-hidden="true" />} className="hero__secondary">
            Creature Dex
          </GameButton>
        </div>
        <dl className="hero__hud">
          <div>
            <dt>Discovery Points visited</dt>
            <dd className="stat-number">{game.destinationsVisited}</dd>
          </div>
          <div>
            <dt>Distance explored</dt>
            <dd className="stat-number">
              {formatKm(game.totalDistance)}
              <small> km</small>
            </dd>
          </div>
        </dl>
      </div>

      <div className="hero__stage" aria-label={`${game.username}'s trainer`} role="img">
        <div className="hero__platform" aria-hidden="true" />
        <div className="hero__trainer">
          <AvatarPreview avatar={game.avatar} size={isCompact ? 190 : 300} />
        </div>
        {companion && (
          <div className="hero__companion" data-rarity={companion.rarity}>
            <CreatureImage src={companion.image} alt={`${companion.name}, your latest discovery`} eager />
          </div>
        )}
      </div>
    </section>
  );
}
