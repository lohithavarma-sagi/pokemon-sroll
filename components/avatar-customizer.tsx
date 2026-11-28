"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  DEFAULT_AVATAR,
  ITEMS,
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
  loading: () => <div className="absolute inset-0 animate-pulse bg-[#ffd6ea]" aria-label="Loading trainer" />,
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
    <main className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top,#fff6fb_0%,#ffd4ea_48%,#ffb3d8_100%)] text-[#6a2450]">
      <div className="pointer-events-none absolute top-8 right-8 text-4xl text-[#ff8fbe]/80" aria-hidden>
        ♥
      </div>
      <div className="pointer-events-none absolute bottom-10 left-6 text-3xl text-[#ffe38a]" aria-hidden>
        ★
      </div>
      <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col gap-5 px-4 py-5 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold tracking-[0.22em] text-[#e24b88] uppercase">Pokemon scroll</p>
            <h1 className="font-[family-name:var(--font-display)] text-4xl leading-none text-[#7a2454] sm:text-5xl">
              Dress up
            </h1>
            <p className="mt-2 max-w-xl text-sm text-[#8a3d66]">
              Spin your trainer, tap a look, and save it for the walk. Hair sits on the head, and snacks stay in one hand.
            </p>
          </div>
          <Link
            href="/"
            className="rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[#e24b88] shadow-[0_4px_0_#f3b7d0] hover:bg-[#fff7fb]"
          >
            Back
          </Link>
        </header>

        <div className="grid flex-1 gap-5 lg:grid-cols-[minmax(280px,380px)_1fr]">
          <section className="rounded-[32px] bg-white/90 p-4 shadow-[0_10px_0_#f3b7d0] ring-2 ring-[#ffd0e6]">
            <div className="relative mx-auto aspect-[3/4] w-full max-w-[340px] overflow-hidden rounded-[28px] bg-[linear-gradient(180deg,#fff7fb_0%,#ffe4f2_55%,#ffc4e0_100%)] ring-2 ring-[#ffd6ea]">
              {!ready ? (
                <div className="absolute inset-0 animate-pulse bg-[#ffd6ea]" aria-label="Loading trainer" />
              ) : (
                <TrainerStage avatar={avatar} />
              )}
            </div>
            <p className="mt-3 text-center text-sm font-extrabold text-[#e24b88]">Drag to spin</p>
          </section>

          <section className="flex flex-col rounded-[32px] bg-white/95 p-4 shadow-[0_10px_0_#f3b7d0] ring-2 ring-[#ffd0e6] sm:p-5">
            <div className="flex gap-2 overflow-x-auto pb-2">
              {SLOTS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSlot(entry.id)}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm font-extrabold ${
                    slot === entry.id
                      ? "bg-[#ff5fa2] text-white shadow-[0_3px_0_#e23b84]"
                      : "bg-[#fff0f7] text-[#c43b78]"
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
              <p className="mt-3 text-sm text-[#a04b74]">The plaid dress covers top and bottom. Pick a separate bottom to take the dress off.</p>
            )}

            <div className="mt-5">
              <p className="text-sm font-extrabold text-[#c43b78]">Colour</p>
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
                      className={`h-9 w-9 rounded-full ring-2 ring-offset-2 ${
                        active ? "ring-[#ff5fa2]" : "ring-transparent"
                      }`}
                      style={{
                        background: swatch.hex ?? "conic-gradient(#f4efe4, #6eb4de, #d44770, #3b9a60, #f4efe4)",
                      }}
                    />
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-[#b06a90]">
                Tee, hoodie, joggers, skirt, glasses, the bow, and the backpack are simple stand-ins. The shoes stay on the trainer. The plaid dress leaves the shorts showing.
              </p>
            </div>

            {notice && (
              <p className={`mt-4 text-sm font-bold ${notice.tone === "ok" ? "text-[#c43b78]" : "text-[#b4234a]"}`} role="status">
                {notice.text}
              </p>
            )}

            <div className="mt-auto flex flex-col gap-3 pt-5 sm:flex-row">
              <button
                type="button"
                onClick={save}
                className="rounded-full bg-[#ff5fa2] px-5 py-3 text-sm font-extrabold text-white shadow-[0_5px_0_#e23b84] hover:translate-y-0.5 hover:shadow-[0_3px_0_#e23b84]"
              >
                Save
              </button>
              <button
                type="button"
                onClick={reset}
                className="rounded-full bg-[#fff0f7] px-5 py-3 text-sm font-extrabold text-[#c43b78] shadow-[0_5px_0_#f3b7d0] hover:translate-y-0.5 hover:shadow-[0_3px_0_#f3b7d0]"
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
      className={`overflow-hidden rounded-2xl text-left ring-2 ${
        selected ? "ring-[#ff5fa2] shadow-[0_4px_0_#f3b7d0]" : "ring-[#ffd6ea]"
      } bg-[#fff7fb]`}
    >
      <div className="relative aspect-square bg-[linear-gradient(180deg,#fff7fb,#ffd6ea)]">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className={`h-full w-full ${cropClass}`} />
        ) : (
          <div className="grid h-full place-items-center text-sm font-extrabold text-[#e24b88]">None</div>
        )}
        {placeholder && (
          <span className="absolute top-1 left-1 rounded-full bg-white/95 px-1.5 py-0.5 text-[10px] font-extrabold text-[#e24b88]">
            Stand-in
          </span>
        )}
      </div>
      <p className="px-2 py-1.5 text-xs font-extrabold text-[#7a2454]">{name}</p>
    </button>
  );
}
