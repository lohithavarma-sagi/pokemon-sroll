import { useState } from "react";
import { useGame } from "../../hooks/useGame";
import { configToStudio, studioToConfig } from "./avatarBridge";
import { TrainerStage } from "./TrainerStage";
import {
  SLOTS,
  SWATCHES,
  type Avatar,
  type Slot,
  chooseItem,
  itemById,
  itemsFor,
  layerSrc,
  setColor,
} from "./studioAvatar";
import "./avatar-editor.css";

type Notice = { tone: "ok" | "error"; text: string } | null;

export default function AvatarEditor() {
  const { game, saveAvatar } = useGame();
  const [avatar, setAvatar] = useState<Avatar>(() => configToStudio(game.avatar));
  const [slot, setSlot] = useState<Slot>("hair");
  const [notice, setNotice] = useState<Notice>(null);
  const [saving, setSaving] = useState(false);

  const equippedTop = itemById("top", avatar.top);
  const options = slot === "body" ? [] : itemsFor(slot);
  const selectedId = slot === "body" ? "base" : avatar[slot];

  async function save() {
    setSaving(true);
    try {
      await saveAvatar(studioToConfig(avatar));
      setNotice({ tone: "ok", text: "Saved. Adventure HQ is wearing this trainer." });
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "Save failed.",
      });
    } finally {
      setSaving(false);
    }
  }

  function reset() {
    setAvatar(configToStudio({ skin: "default", hair: "none", shirt: "none", pants: "none", accessory: "none" }));
    setNotice({ tone: "ok", text: "Reset to the base trainer. Press Save to keep that." });
  }

  return (
    <div className="studio">
      <section className="studio__stage hud">
        <div className="studio__frame">
          <TrainerStage avatar={avatar} />
        </div>
        <p className="caps studio__hint">Drag to turn</p>
      </section>

      <section className="studio__wardrobe hud">
        <div className="studio__tabs" role="tablist" aria-label="Wardrobe">
          {SLOTS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className="btn btn--sm"
              aria-pressed={slot === entry.id}
              onClick={() => setSlot(entry.id)}
            >
              {entry.label}
            </button>
          ))}
        </div>

        <div className="studio__grid">
          {slot !== "body" && (
            <button type="button" className="studio-card" aria-pressed={selectedId === null} onClick={() => setAvatar((current) => chooseItem(current, null, slot))}>
              <span className="studio-card__art">None</span>
              <span className="studio-card__name">None</span>
            </button>
          )}
          {slot === "body" && (
            <button type="button" className="studio-card" aria-pressed>
              <span className="studio-card__art">
                <img src={layerSrc("body", "base", "front")} alt="" />
              </span>
              <span className="studio-card__name">Base trainer</span>
            </button>
          )}
          {options.map((item) => (
            <button
              key={`${item.slot}-${item.id}`}
              type="button"
              className="studio-card"
              aria-pressed={selectedId === item.id}
              onClick={() => setAvatar((current) => chooseItem(current, item, item.slot))}
            >
              <span className="studio-card__art">
                <img src={layerSrc(item.slot, item.id, "front")} alt="" />
                {item.placeholder && <span className="studio-card__tag">Stand-in</span>}
              </span>
              <span className="studio-card__name">{item.name}</span>
            </button>
          ))}
        </div>

        {equippedTop?.covers?.includes("bottom") && slot === "bottom" && (
          <p className="text-muted">The plaid dress covers top and bottom. Pick a separate bottom to take the dress off.</p>
        )}

        <div className="studio__colors">
          <p className="caps">Colours</p>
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
                  className={active ? "studio-swatch is-active" : "studio-swatch"}
                  style={{
                    background: swatch.hex ?? "conic-gradient(#f4efe4, #6eb4de, #d44770, #3b9a60, #f4efe4)",
                  }}
                  onClick={() => setAvatar((current) => setColor(current, slot, swatch.hex))}
                />
              );
            })}
          </div>
        </div>

        {notice && (
          <p className={notice.tone === "ok" ? "studio__notice" : "studio__notice is-error"} role="status">
            {notice.text}
          </p>
        )}

        <div className="studio__actions">
          <button type="button" className="btn btn--primary" onClick={() => void save()} disabled={saving}>
            {saving ? "Saving" : "Save"}
          </button>
          <button type="button" className="btn" onClick={reset}>
            Reset
          </button>
        </div>
      </section>
    </div>
  );
}
