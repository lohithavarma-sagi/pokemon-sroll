import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Map, MessageCircle, Send } from "lucide-react";
import CreatureImage from "../../components/CreatureImage";
import { useGame } from "../../hooks/useGame";
import { CREATURES } from "../../services/collectionService";
import "./reel-simulator.css";

const REEL_COUNT = 15;
const VISIBLE = 0.6;

const REELS = Array.from({ length: REEL_COUNT }, (_, i) => ({
  index: i,
  creature: CREATURES.length ? CREATURES[i % CREATURES.length] : undefined,
  hue: (i * 47) % 360,
  caption: ["Morning walk vibes", "Found this little one by the park", "POV: you finally went outside", "Rare sighting!!", "Weekend stroll", "Can't stop collecting these"][i % 6],
}));

/**
 * Reel Simulator: a stand-in Reels feed that behaves exactly like the browser
 * extension on Instagram. Every new Reel on screen spends one Reel Pass from the
 * player's account; with none left the feed is covered by a lock screen that
 * can't be dismissed — its only action is to go walk.
 */
export default function ReelSimulator() {
  const { game, spendReelPass } = useGame();
  const [paid, setPaid] = useState<Set<number>>(() => new Set());
  const [blocked, setBlocked] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);
  const session = useRef(crypto.randomUUID());
  const tickets = useRef(game.reelPasses);
  tickets.current = game.reelPasses;
  const paidRef = useRef(paid);
  paidRef.current = paid;
  const inFlight = useRef(new Set<number>());

  // Earning a ticket (walking) lifts the lock.
  const locked = blocked && game.reelPasses < 1;

  const onReelOnScreen = useCallback(
    async (index: number) => {
      if (paidRef.current.has(index) || inFlight.current.has(index)) return;
      if (tickets.current < 1) {
        setBlocked(true);
        return;
      }
      inFlight.current.add(index);
      try {
        const granted = await spendReelPass(`sim:${session.current}:${index}`);
        if (granted) setPaid((current) => new Set(current).add(index));
        else setBlocked(true);
      } catch {
        setBlocked(true); // fail closed
      } finally {
        inFlight.current.delete(index);
      }
    },
    [spendReelPass],
  );

  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio >= VISIBLE) void onReelOnScreen(Number((entry.target as HTMLElement).dataset.index));
        }
      },
      { root: feed, threshold: [VISIBLE] },
    );
    feed.querySelectorAll("[data-index]").forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [onReelOnScreen]);

  // Earned a ticket while locked: the Reel on screen gets charged as a new one.
  useEffect(() => {
    if (blocked && game.reelPasses > 0) setBlocked(false);
  }, [blocked, game.reelPasses]);

  // While locked, nothing scrolls the feed.
  useEffect(() => {
    if (!locked) return;
    // Nothing scrolls while locked — not the feed, not the page (the lock card has nothing to scroll).
    const stop = (event: Event) => event.preventDefault();
    window.addEventListener("wheel", stop, { capture: true, passive: false });
    window.addEventListener("touchmove", stop, { capture: true, passive: false });
    const keys = (event: KeyboardEvent) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End"].includes(event.key)) event.preventDefault();
    };
    window.addEventListener("keydown", keys, { capture: true });
    return () => {
      window.removeEventListener("wheel", stop, { capture: true });
      window.removeEventListener("touchmove", stop, { capture: true });
      window.removeEventListener("keydown", keys, { capture: true });
    };
  }, [locked]);

  return (
    <section className="sim bleed" aria-label="Reel simulator">
      <div className="sim__phone">
        <header className="sim__top">
          <span className="sim__title">Reels</span>
          <span className="sim__tag">Simulation</span>
          <span className={game.reelPasses > 0 ? "sim__tickets" : "sim__tickets sim__tickets--out"} role="status">
            {game.reelPasses} Reel {game.reelPasses === 1 ? "ticket" : "tickets"}
          </span>
        </header>

        <div ref={feedRef} className={locked ? "sim__feed is-locked" : "sim__feed"} aria-hidden={locked}>
          {REELS.map((reel) => (
            <article key={reel.index} data-index={reel.index} className="sim__reel" style={{ background: `linear-gradient(160deg, hsl(${reel.hue} 70% 72%), hsl(${(reel.hue + 60) % 360} 65% 55%))` }}>
              <div className="sim__art">{reel.creature && <CreatureImage src={reel.creature.image} alt="" eager={reel.index < 2} />}</div>
              <div className="sim__meta">
                <strong>@explorer_{reel.index + 1}</strong>
                <p>{reel.caption}</p>
                <span className="sim__cost">{paid.has(reel.index) ? "Paid · 1 ticket" : "Costs 1 ticket"}</span>
              </div>
              <div className="sim__actions" aria-hidden="true">
                <Heart size={26} />
                <MessageCircle size={26} />
                <Send size={26} />
              </div>
            </article>
          ))}
        </div>

        {locked && (
          <div className="sim-lock" role="alertdialog" aria-modal="true" aria-labelledby="sim-lock-title" aria-describedby="sim-lock-text">
            <div className="sim-lock__card">
              <p className="sim-lock__eyebrow">Pokémon Scroll</p>
              <div className="sim-lock__ticket" aria-hidden="true">
                0
              </div>
              <h2 id="sim-lock-title">Out of Reel tickets</h2>
              <p id="sim-lock-text">You've watched all the Reels your tickets allow. Reels stay locked until you walk to a Scrollie and earn another ticket — one ticket, one Reel.</p>
              <Link to="/explore" className="sim-lock__button" autoFocus>
                <Map size={18} aria-hidden="true" /> Go walk
              </Link>
            </div>
          </div>
        )}
      </div>
      <p className="sim__note">This simulates how the Pokémon Scroll extension blocks Instagram. Each Reel uses a real ticket from your account.</p>
    </section>
  );
}
