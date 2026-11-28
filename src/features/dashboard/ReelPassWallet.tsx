import { MapPin, Play } from "lucide-react";
import GameButton from "../../components/GameButton";
import GamePanel from "../../components/GamePanel";
import ReelPassIcon from "../../components/ReelPassIcon";
import { config } from "../../config";

/** Visual pass slots shown in the wallet; larger balances show a "+N" overflow. */
const SLOT_COUNT = 5;

interface ReelPassWalletProps {
  reelPasses: number;
  isDemo: boolean;
}

export default function ReelPassWallet({ reelPasses, isDemo }: ReelPassWalletProps) {
  const balance = Math.max(0, Math.floor(reelPasses));
  const hasPasses = balance > 0;

  return (
    <GamePanel className="wallet" accent="gold" aria-labelledby="wallet-title">
      <div className="wallet__top">
        <h2 id="wallet-title" className="game-label game-label--gold">
          Reel Passes
        </h2>
        <span className="wallet__rule">1 pass = 1 Reel</span>
      </div>

      <div className="wallet__balance">
        <div className="wallet__ticket" aria-hidden="true">
          <ReelPassIcon size={72} />
        </div>
        <div className="wallet__amount" aria-live="polite">
          <span key={balance} className="wallet__count stat-number">
            {balance.toString().padStart(2, "0")}
          </span>
          <span className="wallet__status">{hasPasses ? "Available" : "None yet"}</span>
        </div>
      </div>

      <ul className="wallet__slots" aria-hidden="true">
        {Array.from({ length: SLOT_COUNT }, (_, index) => (
          <li key={index} className={`wallet__slot${index < balance ? " is-filled" : ""}`} />
        ))}
        {balance > SLOT_COUNT && <li className="wallet__more">+{balance - SLOT_COUNT}</li>}
      </ul>

      <p className="wallet__text">
        {hasPasses
          ? "Each pass unlocks one Instagram Reel. Visit another Discovery Point to earn more."
          : "Visit a Discovery Point to earn your first pass. Each pass unlocks one Instagram Reel."}
        {isDemo && <span className="wallet__demo"> Demo balance.</span>}
      </p>

      <div className="wallet__actions">
        {hasPasses && (
          <GameButton href={config.instagramReelsUrl} variant="gold" icon={<Play size={16} aria-hidden="true" />}>
            Open Reels
          </GameButton>
        )}
        <GameButton to="/explore" variant={hasPasses ? "secondary" : "gold"} icon={<MapPin size={16} aria-hidden="true" />}>
          Earn a pass
        </GameButton>
      </div>
    </GamePanel>
  );
}
