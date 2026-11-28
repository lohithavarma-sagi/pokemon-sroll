import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Footprints, LogOut, RotateCcw, Shirt } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useGame } from "../hooks/useGame";
import GameButton from "./GameButton";
import Modal from "./Modal";
import TrainerPortrait from "./TrainerPortrait";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

type Busy = null | "walk" | "reset" | "signout";

export default function SettingsModal({ open, onClose }: SettingsModalProps) {
  const { game, isDemo, saveWalkingSession, resetDemoProgress } = useGame();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<Busy>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const close = () => {
    setConfirmReset(false);
    setMessage(null);
    onClose();
  };

  const run = async (kind: Exclude<Busy, null>, action: () => Promise<void>, success?: string) => {
    setBusy(kind);
    setMessage(null);
    try {
      await action();
      if (success) setMessage(success);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal open={open} onClose={close} label="Trainer Settings" title={game.username} dismissible={busy === null}>
      <div className="settings">
        <div className="settings__trainer">
          <TrainerPortrait avatar={game.avatar} size={64} />
          <div>
            <p className="settings__name">{game.username}</p>
            <p className="text-muted settings__sub">{isDemo ? "Demo trainer" : (user?.email ?? "Signed in")}</p>
          </div>
          <GameButton
            size="sm"
            icon={<Shirt size={16} />}
            onClick={() => {
              close();
              navigate("/avatar");
            }}
          >
            Edit Trainer
          </GameButton>
        </div>

        <section className="settings__section" aria-labelledby="settings-data">
          <h3 id="settings-data" className="game-label game-label--muted">
            Adventure data
          </h3>
          {isDemo ? (
            <p className="settings__note">
              You're exploring in <strong>demo mode</strong>. Progress is stored only in this browser, nothing is sent to a
              server and demo rewards aren't real Reel Passes.
            </p>
          ) : (
            <p className="settings__note">Your progress is saved to your Pokémon Scroll account.</p>
          )}
        </section>

        {isDemo && (
          <section className="settings__section" aria-labelledby="settings-demo">
            <h3 id="settings-demo" className="game-label game-label--muted">
              Demo tools
            </h3>
            <div className="settings__actions">
              <GameButton
                size="sm"
                icon={<Footprints size={16} />}
                loading={busy === "walk"}
                disabled={busy !== null}
                onClick={() => run("walk", () => saveWalkingSession(1), "Logged a 1 km demo walk.")}
              >
                Log 1 km walk
              </GameButton>
              {confirmReset ? (
                <GameButton
                  size="sm"
                  variant="danger"
                  icon={<RotateCcw size={16} />}
                  loading={busy === "reset"}
                  disabled={busy !== null}
                  onClick={() =>
                    run("reset", async () => {
                      await resetDemoProgress();
                      setConfirmReset(false);
                    }, "Demo progress restored.")
                  }
                >
                  Confirm reset
                </GameButton>
              ) : (
                <GameButton size="sm" icon={<RotateCcw size={16} />} disabled={busy !== null} onClick={() => setConfirmReset(true)}>
                  Reset demo progress
                </GameButton>
              )}
            </div>
          </section>
        )}

        {message && (
          <p className="settings__message" role="status">
            {message}
          </p>
        )}

        {!isDemo && (
          <GameButton
            variant="danger"
            block
            icon={<LogOut size={16} />}
            loading={busy === "signout"}
            disabled={busy !== null}
            onClick={() => run("signout", signOut)}
          >
            Sign out
          </GameButton>
        )}
      </div>
    </Modal>
  );
}
