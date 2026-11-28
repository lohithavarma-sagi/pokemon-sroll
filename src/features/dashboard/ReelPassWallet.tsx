import { useState } from "react";
import { Map, Play, Smartphone } from "lucide-react";
import GameButton from "../../components/GameButton";
import Modal from "../../components/Modal";
import ReelPassIcon from "../../components/ReelPassIcon";
import { config } from "../../config";

interface ReelPassWalletProps {
  reelPasses: number;
}

/** Reel Passes as an in-game resource counter. One pass = one Instagram Reel. */
export default function ReelPassWallet({ reelPasses }: ReelPassWalletProps) {
  const balance = Math.max(0, Math.floor(reelPasses));
  const [outOfPasses, setOutOfPasses] = useState(false);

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
        <GameButton to="/reels-sim" variant="ghost" size="sm" icon={<Smartphone size={13} aria-hidden="true" />} aria-label="Reel simulator">
          Simulator
        </GameButton>
        {balance > 0 ? (
          <GameButton href={config.instagramReelsUrl} variant="gold" size="sm" icon={<Play size={13} aria-hidden="true" />}>
            Watch Reel
          </GameButton>
        ) : (
          <GameButton variant="gold" size="sm" icon={<Play size={13} aria-hidden="true" />} onClick={() => setOutOfPasses(true)}>
            Watch Reel
          </GameButton>
        )}
      </div>

      <OutOfPassesModal open={outOfPasses} onClose={() => setOutOfPasses(false)} />
    </div>
  );
}

/** Shown when the player tries to watch a Reel with no passes left. */
export function OutOfPassesModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      label="Reel Passes"
      title="No scrolls left"
      description="You've used all your Reel Passes. Walk to a Scrollie to earn another — each one unlocks exactly one Reel."
      footer={
        <>
          <GameButton variant="ghost" onClick={onClose}>
            Not now
          </GameButton>
          <GameButton to="/explore" variant="primary" icon={<Map size={16} aria-hidden="true" />}>
            Go walk
          </GameButton>
        </>
      }
    >
      <div className="out-of-passes" aria-hidden="true">
        <ReelPassIcon size={56} />
        <span className="num">0</span>
      </div>
    </Modal>
  );
}
