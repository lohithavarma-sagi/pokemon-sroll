import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useGame } from "../../hooks/useGame";
import { DEFAULT_AVATAR, SLOTS, SWATCHES, chooseItem, itemById, itemsFor, layerSrc, setColor, type Avatar, type Slot } from "./aubrey/avatar";
import { fromTrainerAvatar, toTrainerAvatar } from "./trainerAvatar";
import "./trainer-studio.css";

// The 3D stage (three.js) loads only when the studio opens.
const TrainerStage = lazy(() => import("./aubrey/TrainerStage").then((mod) => ({ default: mod.TrainerStage })));

type Notice = { tone: "ok" | "error"; text: string } | null;

/**
 * Trainer Studio — Aubrey's fitting room (aubrey branch: components/avatar-customizer.tsx),
 * ported from Next.js + Tailwind to this app. Saving goes through the shared
 * game state, so the dashboard and map update immediately.
 */
export default function TrainerStudio() {
  const { game, saveAvatar, isDemo } = useGame();
  const [avatar, setAvatar] = useState<Avatar>(() => toTrainerAvatar(game.avatar));
  const [slot, setSlot] = useState<Slot>("hair");
  const [notice, setNotice] = useState<Notice>(null);
  const [saving, setSaving] = useState(false);

  // Pick up changes saved elsewhere (another tab, a refresh of shared state).
  useEffect(() => setAvatar(toTrainerAvatar(game.avatar)), [game.avatar]);

  const equippedTop = itemById("top", avatar.top);
  const options = slot === "body" ? [] : itemsFor(slot);
  const selectedId = slot === "body" ? "base" : avatar[slot];

  async function save() {
    setSaving(true);
    try {
      await saveAvatar(fromTrainerAvatar(avatar));
      setNotice({ tone: "ok", text: isDemo ? "Saved. Your trainer is ready on the map and in HQ (demo data)." : "Saved to your account. The map and HQ use this trainer." });
    } catch (error) {
      setNotice({ tone: "error", text: error instanceof Error ? error.message : "Save failed. Try again." });
    } finally {
      setSaving(false);
    }
  }

  function reset() {
    setAvatar(DEFAULT_AVATAR);
    setNotice({ tone: "ok", text: "Reset to the base trainer. Press Save to keep that." });
  }

  return (
    <div className="studio">
      <header className="studio__header">
        <div>
          <div className="studio__brand">
            <span className="studio__heart" aria-hidden="true">
              <span className="pixel-heart" />
            </span>
            <p className="studio__eyebrow">Trainer Studio</p>
          </div>
          <h1 className="studio__title">Fitting room</h1>
          <p className="studio__intro">Drag to turn them. Hair sits on the head, snacks stay in one hand, and the shoes stay on.</p>
        </div>
        <Link to="/" className="game-press studio__back">
          Back
        </Link>
      </header>

      <div className="studio__grid">
        <section className="studio__stage-card" aria-label="Trainer preview">
          <div className="studio__stage">
            <Suspense fallback={<div className="studio__loading" aria-label="Loading trainer" />}>
              <TrainerStage avatar={avatar} />
            </Suspense>
          </div>
          <p className="studio__hint">Drag to turn</p>
        </section>

        <section className="studio__wardrobe" aria-labelledby="wardrobe-title">
          <div className="studio__wardrobe-head">
            <h2 id="wardrobe-title">Wardrobe</h2>
            <span className="studio__star" aria-hidden="true">
              <span className="pixel-star" />
            </span>
          </div>
          <div className="studio__tabs">
            {SLOTS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setSlot(entry.id)}
                className={`game-press studio__tab${slot === entry.id ? " is-active" : ""}`}
                aria-pressed={slot === entry.id}
              >
                {entry.label}
              </button>
            ))}
          </div>

          <div className="studio__options">
            {slot !== "body" && (
              <OptionCard name="None" selected={selectedId === null} onClick={() => setAvatar((current) => chooseItem(current, null, slot))} />
            )}
            {slot === "body" && <OptionCard name="Base trainer" src={layerSrc("body", "base", "front")} selected onClick={() => undefined} />}
            {options.map((item) => (
              <OptionCard
                key={`${item.slot}-${item.id}`}
                name={item.name}
                src={layerSrc(item.slot, item.id, "front")}
                placeholder={item.placeholder}
                selected={selectedId === item.id}
                crop={item.slot}
                onClick={() => setAvatar((current) => chooseItem(current, item, item.slot))}
              />
            ))}
          </div>

          {equippedTop?.covers?.includes("bottom") && slot === "bottom" && (
            <p className="studio__note">The plaid dress covers top and bottom. Pick a separate bottom to take the dress off.</p>
          )}

          <div className="studio__colours">
            <p className="studio__label">Colours</p>
            <div className="studio__swatches">
              {SWATCHES.map((swatch) => {
                const active = (avatar.colors[slot] ?? null) === swatch.hex;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    title={swatch.label}
                    aria-label={swatch.label}
                    aria-pressed={active}
                    onClick={() => setAvatar((current) => setColor(current, slot, swatch.hex))}
                    className={`studio__swatch${active ? " is-active" : ""}`}
                    style={{ background: swatch.hex ?? "conic-gradient(#f4efe4, #6eb4de, #d44770, #3b9a60, #f4efe4)" }}
                  />
                );
              })}
            </div>
            <p className="studio__small">
              Tee, hoodie, joggers, skirt, glasses, the bow, and the backpack are simple stand-ins. The shoes stay on the trainer. The plaid dress leaves the shorts showing.
            </p>
          </div>

          {notice && (
            <p className={`studio__notice studio__notice--${notice.tone}`} role="status">
              {notice.text}
            </p>
          )}

          <div className="studio__actions">
            <button type="button" onClick={() => void save()} disabled={saving} className="game-press studio__save">
              {saving ? "Saving…" : "Save"}
            </button>
            <button type="button" onClick={reset} className="game-press studio__reset">
              Reset
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

function OptionCard({
  name,
  src,
  selected,
  placeholder,
  crop,
  onClick,
}: {
  name: string;
  src?: string;
  selected: boolean;
  placeholder?: boolean;
  crop?: Slot;
  onClick: () => void;
}) {
  const position =
    crop === "shoes" ? "bottom" : crop === "bottom" ? "center 72%" : crop === "hair" || crop === "accessory" ? "top" : "center 40%";
  return (
    <button type="button" onClick={onClick} aria-pressed={selected} className={`studio__option${selected ? " is-selected" : ""}`}>
      <div className="studio__option-art">
        {src ? <img src={src} alt="" style={{ objectPosition: position }} /> : <div className="studio__option-none">None</div>}
        {placeholder && <span className="studio__standin">Stand-in</span>}
      </div>
      <p className="studio__option-name">{name}</p>
    </button>
  );
}
