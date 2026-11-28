"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  DEFAULT_AVATAR,
  SLOTS,
  STORAGE_KEY,
  SWATCHES,
  type Avatar,
  type Slot,
  chooseItem,
  itemById,
  itemsFor,
  layerSrc,
  parseAvatar,
  setColor,
} from "@/lib/avatar";

const TrainerStage = dynamic(() => import("@/components/trainer-stage").then((mod) => mod.TrainerStage), {
  ssr: false,
  loading: () => <div className="absolute inset-0 animate-pulse bg-[#ffe7a8]" aria-label="Loading trainer" />,
});

type Notice = { tone: "ok" | "error"; text: string } | null;

export function AvatarCustomizer() {
  const [avatar, setAvatar] = useState<Avatar>(DEFAULT_AVATAR);
  const [ready, setReady] = useState(false);
  const [slot, setSlot] = useState<Slot>("hair");
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => {
    try {
      setAvatar(parseAvatar(window.localStorage.getItem(STORAGE_KEY)));
    } catch {
      setNotice({ tone: "error", text: "Saved trainer could not be read. Starting from the base." });
    } finally {
      setReady(true);
    }
  }, []);

  const equippedTop = itemById("top", avatar.top);
  const options = slot === "body" ? [] : itemsFor(slot);
  const selectedId = slot === "body" ? "base" : avatar[slot];

  function save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(avatar));
      setNotice({ tone: "ok", text: "Saved on this device. The map can read this trainer." });
    } catch {
      setNotice({ tone: "error", text: "Save failed. This browser blocked local storage." });
    }
  }

  function reset() {
    setAvatar(DEFAULT_AVATAR);
    setNotice({ tone: "ok", text: "Reset to the base trainer. Press Save to keep that." });
  }

  return (
    <main className="min-h-screen bg-[#f6efe4] text-[#3a2a22]">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-5 px-4 py-5 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-3">
              <span className="inline-block h-10 w-14" aria-hidden>
                <span className="pixel-heart" />
              </span>
              <p className="font-[family-name:var(--font-display)] text-xs tracking-wide text-[#8a6248] uppercase">
                Pokemon scroll
              </p>
            </div>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl leading-none text-[#3a2a22] sm:text-5xl">
              Fitting room
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#6b5348]">
              Drag to turn them. Hair sits on the head, snacks stay in one hand, and the shoes stay on.
            </p>
          </div>
          <Link
            href="/"
            className="game-press rounded-[12px] bg-[#fffaf2] px-4 py-2 font-[family-name:var(--font-display)] text-sm"
          >
            Back
          </Link>
        </header>

        <div className="grid flex-1 gap-5 lg:grid-cols-[minmax(260px,340px)_1fr]">
          <section className="rounded-[18px] border-4 border-[#3a2a22] bg-[#fff6e6] p-3 shadow-[8px_8px_0_#e7d4f4]">
            <div className="relative mx-auto aspect-[3/4] w-full overflow-hidden rounded-[12px] border-[3px] border-[#3a2a22] bg-[#ffeec4]">
              {!ready ? (
                <div className="absolute inset-0 animate-pulse bg-[#ffe7a8]" aria-label="Loading trainer" />
              ) : (
                <TrainerStage avatar={avatar} />
              )}
            </div>
            <p className="mt-3 text-center font-[family-name:var(--font-display)] text-sm text-[#6b5348]">Drag to turn</p>
          </section>

          <section className="flex flex-col rounded-[18px] border-4 border-[#3a2a22] bg-[#eadcf8] p-4 shadow-[8px_8px_0_#f0c7ae] sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-[family-name:var(--font-display)] text-xl">Wardrobe</h2>
              <span className="inline-block h-8 w-8" aria-hidden>
                <span className="pixel-star" />
              </span>
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {SLOTS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSlot(entry.id)}
                  className={`game-press shrink-0 rounded-[10px] px-3 py-1.5 font-[family-name:var(--font-display)] text-sm ${
                    slot === entry.id ? "bg-[#ffe29a]" : "bg-[#fffaf2]"
                  }`}
                  aria-pressed={slot === entry.id}
                >
                  {entry.label}
                </button>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
              {slot !== "body" && (
                <OptionCard
                  name="None"
                  selected={selectedId === null}
                  onClick={() => setAvatar((current) => chooseItem(current, null, slot))}
                />
              )}
              {slot === "body" && (
                <OptionCard
                  name="Base trainer"
                  src={layerSrc("body", "base", "front")}
                  selected
                  onClick={() => undefined}
                />
              )}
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
              <p className="mt-3 text-sm text-[#6b5348]">The plaid dress covers top and bottom. Pick a separate bottom to take the dress off.</p>
            )}

            <div className="mt-5">
              <p className="font-[family-name:var(--font-display)] text-sm">Colours</p>
              <div className="mt-2 flex flex-wrap gap-2">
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
                      className={`h-9 w-9 rounded-full border-[3px] border-[#3a2a22] ${
                        active ? "ring-2 ring-[#ffe29a] ring-offset-2 ring-offset-[#eadcf8]" : ""
                      }`}
                      style={{
                        background: swatch.hex ?? "conic-gradient(#f4efe4, #6eb4de, #d44770, #3b9a60, #f4efe4)",
                      }}
                    />
                  );
                })}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#6b5348]">
                Tee, hoodie, joggers, skirt, glasses, the bow, and the backpack are simple stand-ins. The shoes stay on the trainer. The plaid dress leaves the shorts showing.
              </p>
            </div>

            {notice && (
              <p className={`mt-4 text-sm font-bold ${notice.tone === "ok" ? "text-[#3a2a22]" : "text-[#9a3048]"}`} role="status">
                {notice.text}
              </p>
            )}

            <div className="mt-auto flex flex-col gap-3 pt-5 sm:flex-row">
              <button
                type="button"
                onClick={save}
                className="game-press rounded-[12px] bg-[#ffc3a8] px-5 py-3 font-[family-name:var(--font-display)] text-sm"
              >
                Save
              </button>
              <button
                type="button"
                onClick={reset}
                className="game-press rounded-[12px] bg-[#fffaf2] px-5 py-3 font-[family-name:var(--font-display)] text-sm"
              >
                Reset
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>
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
  const cropClass =
    crop === "shoes"
      ? "object-cover object-bottom"
      : crop === "bottom"
        ? "object-cover object-[center_72%]"
        : crop === "hair" || crop === "accessory"
          ? "object-cover object-top"
          : "object-cover object-[center_40%]";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`overflow-hidden rounded-[12px] border-[3px] border-[#3a2a22] text-left ${
        selected ? "bg-[#ffe29a] shadow-[4px_4px_0_#3a2a22]" : "bg-[#fffaf2]"
      }`}
    >
      <div className="relative aspect-square bg-[#fff1d4]">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className={`h-full w-full ${cropClass}`} />
        ) : (
          <div className="grid h-full place-items-center font-[family-name:var(--font-display)] text-sm text-[#6b5348]">None</div>
        )}
        {placeholder && (
          <span className="absolute top-1 left-1 rounded-[6px] border-2 border-[#3a2a22] bg-[#fffaf2] px-1 py-0.5 font-[family-name:var(--font-display)] text-[10px]">
            Stand-in
          </span>
        )}
      </div>
      <p className="px-2 py-1.5 font-[family-name:var(--font-display)] text-[11px] leading-tight">{name}</p>
    </button>
  );
}
