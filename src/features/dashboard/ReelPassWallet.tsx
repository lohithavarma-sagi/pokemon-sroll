import { Play } from "lucide-react";
import GameButton from "../../components/GameButton";
import ReelPassIcon from "../../components/ReelPassIcon";
import { config } from "../../config";

interface ReelPassWalletProps {
  reelPasses: number;
}

/** Reel Passes as an in-game resource counter. */
export default function ReelPassWallet({ reelPasses }: ReelPassWalletProps) {
  const balance = Math.max(0, Math.floor(reelPasses));
  const hasPasses = balance > 0;

  return (
    <div className="hud resource" aria-labelledby="resource-label">
      <div className="resource__main">
        <ReelPassIcon size={30} className="resource__icon" />
        <div className="resource__value">
          <span key={balance} className="num resource__count" aria-live="polite">
            {balance}
          </span>
          <span id="resource-label" className="caps">
            Reel {balance === 1 ? "Pass" : "Passes"}
          </span>
        </div>
      </div>
      <div className="resource__side">
        {hasPasses ? (
          <GameButton href={config.instagramReelsUrl} variant="gold" size="sm" icon={<Play size={13} aria-hidden="true" />}>
            Watch
          </GameButton>
        ) : (
          <span className="resource__hint">1 place = 1 pass</span>
        )}
      </div>
    </div>
  );
}
