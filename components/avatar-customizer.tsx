"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  DEFAULT_AVATAR,
  ITEMS,
  SLOTS,
  STORAGE_KEY,
  SWATCHES,
  VIEWS,
  type Avatar,
  type Slot,
  type View,
  chooseItem,
  itemById,
  itemsFor,
  layerSrc,
  layersFor,
  parseAvatar,
  setColor,
} from "@/lib/avatar";

type Notice = { tone: "ok" | "error"; text: string } | null;

export function AvatarCustomizer() {
  const [avatar, setAvatar] = useState<Avatar>(DEFAULT_AVATAR);
  const [ready, setReady] = useState(false);
  const [slot, setSlot] = useState<Slot>("hair");
  const [view, setView] = useState<View>("front");
  const [notice, setNotice] = useState<Notice>(null);
  const [broken, setBroken] = useState<string[]>([]);

  useEffect(() => {
    try {
      setAvatar(parseAvatar(window.localStorage.getItem(STORAGE_KEY)));
    } catch {
      setNotice({ tone: "error", text: "Saved trainer could not be read. Starting from the base." });
    } finally {
      setReady(true);
    }
  }, []);

  const layers = layersFor(avatar, view);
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
    setBroken([]);
    setNotice({ tone: "ok", text: "Reset to the base trainer. Press Save to keep that." });
  }

  return (
    <main className="min-h-full bg-[radial-gradient(circle_at_top,#e7f7ff_0%,#d7f3c8_55%,#c6e7b0_100%)] text-[#1d3324]">
      <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col gap-5 px-4 py-5 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] text-[#3d7a49] uppercase">Pokemon scroll</p>
            <h1 className="font-[family-name:var(--font-display)] text-4xl leading-none text-[#173221] sm:text-5xl">
              Your trainer
            </h1>
            <p className="mt-2 max-w-xl text-sm text-[#3d5644]">
              Build the character who walks to every scroll. Hair, clothes, and extras stack on the base body.
            </p>
          </div>
          <Link
            href="/"
            className="rounded-full bg-white/80 px-4 py-2 text-sm font-semibold text-[#245033] shadow-sm ring-1 ring-[#b7d7a4] hover:bg-white"
          >
            Back
          </Link>
        </header>

        <div className="grid flex-1 gap-5 lg:grid-cols-[minmax(280px,380px)_1fr]">
          <section className="rounded-[28px] bg-white/85 p-4 shadow-[0_16px_40px_rgba(40,80,40,0.08)] ring-1 ring-white">
            <div className="relative mx-auto aspect-[3/4] w-full max-w-[340px] overflow-hidden rounded-[24px] bg-[linear-gradient(180deg,#f3fbff_0%,#ffffff_62%,#c9ecb4_100%)]">
              {!ready ? (
                <div className="absolute inset-0 animate-pulse bg-[#e7f2ea]" aria-label="Loading trainer" />
              ) : (
                layers.map((layer) => (
                  <LayerImage
                    key={layer.key}
                    src={layer.src}
                    color={layer.color}
                    label={layer.label}
                    onError={() =>
                      setBroken((current) => (current.includes(layer.src) ? current : [...current, layer.src]))
                    }
                  />
                ))
              )}
              <div className="pointer-events-none absolute inset-x-8 bottom-4 h-8 rounded-[100%] bg-[#8ec96a]/70" />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {VIEWS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setView(entry.id)}
                  className={`rounded-full px-3 py-2 text-sm font-semibold ${
                    view === entry.id ? "bg-[#245033] text-white" : "bg-[#eef6e6] text-[#245033]"
                  }`}
                  aria-pressed={view === entry.id}
                >
                  {entry.label}
                </button>
              ))}
            </div>
            {broken.length > 0 && (
              <p className="mt-3 text-sm text-[#9a3d3d]">A layer did not load. The rest of the trainer is still here.</p>
            )}
          </section>

          <section className="flex flex-col rounded-[28px] bg-white/90 p-4 shadow-[0_16px_40px_rgba(40,80,40,0.08)] ring-1 ring-white sm:p-5">
            <div className="flex gap-2 overflow-x-auto pb-2">
              {SLOTS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSlot(entry.id)}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${
                    slot === entry.id ? "bg-[#f0c84a] text-[#3a2a08]" : "bg-[#f3f7ef] text-[#2c4a34]"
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
              <p className="mt-3 text-sm text-[#5c6b52]">The plaid dress covers top and bottom. Pick a separate bottom to take the dress off.</p>
            )}

            <div className="mt-5">
              <p className="text-sm font-semibold text-[#2c4a34]">Colour</p>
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
                        active ? "ring-[#245033]" : "ring-transparent"
                      }`}
                      style={{
                        background: swatch.hex ?? "conic-gradient(#f4efe4, #6eb4de, #d44770, #3b9a60, #f4efe4)",
                      }}
                    />
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-[#6a7d68]">
                {ITEMS.filter((item) => item.placeholder).length > 0
                  ? "Grey clothes, shoes, glasses, the bow, and the backpack are stand-ins until their 3D renders are ready."
                  : null}
              </p>
            </div>

            {notice && (
              <p className={`mt-4 text-sm ${notice.tone === "ok" ? "text-[#24633a]" : "text-[#9a3d3d]"}`} role="status">
                {notice.text}
              </p>
            )}

            <div className="mt-auto flex flex-col gap-3 pt-5 sm:flex-row">
              <button
                type="button"
                onClick={save}
                className="rounded-full bg-[#245033] px-5 py-3 text-sm font-bold text-white hover:bg-[#1b3c26]"
              >
                Save
              </button>
              <button
                type="button"
                onClick={reset}
                className="rounded-full bg-[#f3f7ef] px-5 py-3 text-sm font-bold text-[#245033] ring-1 ring-[#d5e4c8] hover:bg-white"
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

function LayerImage({
  src,
  color,
  label,
  onError,
}: {
  src: string;
  color: string | null;
  label: string;
  onError: () => void;
}) {
  return (
    <div className="absolute inset-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="absolute inset-0 h-full w-full" onError={onError} />
      {color && (
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: color,
            mixBlendMode: "color",
            opacity: 0.85,
            maskImage: `url(${src})`,
            WebkitMaskImage: `url(${src})`,
            maskSize: "100% 100%",
            WebkitMaskSize: "100% 100%",
            maskRepeat: "no-repeat",
            WebkitMaskRepeat: "no-repeat",
          }}
        />
      )}
      <span className="sr-only">{label}</span>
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
        selected ? "ring-[#245033]" : "ring-[#e4eedc]"
      } bg-[#f7fbf4]`}
    >
      <div className="relative aspect-square bg-[linear-gradient(180deg,#f4fbff,#e7f6d8)]">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className={`h-full w-full ${cropClass}`} />
        ) : (
          <div className="grid h-full place-items-center text-sm font-semibold text-[#5d7462]">None</div>
        )}
        {placeholder && (
          <span className="absolute top-1 left-1 rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-[#6a5620]">
            Stand-in
          </span>
        )}
      </div>
      <p className="px-2 py-1.5 text-xs font-semibold text-[#24402c]">{name}</p>
    </button>
  );
}
