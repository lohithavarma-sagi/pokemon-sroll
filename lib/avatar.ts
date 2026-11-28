export type View = "front" | "side" | "back";

export type Slot = "body" | "hair" | "top" | "bottom" | "shoes" | "accessory";

export type Item = {
  id: string;
  name: string;
  slot: Exclude<Slot, "body">;
  placeholder: boolean;
  covers?: Array<"top" | "bottom">;
  behind?: boolean;
};

export type Avatar = {
  version: 1;
  hair: string | null;
  top: string | null;
  bottom: string | null;
  shoes: string | null;
  accessory: string | null;
  colors: Partial<Record<Slot, string | null>>;
};

export const STORAGE_KEY = "pokemon-scroll.avatar";

export const VIEWS: { id: View; label: string }[] = [
  { id: "front", label: "Front" },
  { id: "side", label: "Side" },
  { id: "back", label: "Back" },
];

export const SLOTS: { id: Slot; label: string }[] = [
  { id: "body", label: "Body" },
  { id: "hair", label: "Hair" },
  { id: "top", label: "Top" },
  { id: "bottom", label: "Bottom" },
  { id: "shoes", label: "Shoes" },
  { id: "accessory", label: "Extra" },
];

export const SWATCHES: { id: string; label: string; hex: string | null }[] = [
  { id: "original", label: "Original", hex: null },
  { id: "ink", label: "Ink", hex: "#2c2c2c" },
  { id: "cloud", label: "Cloud", hex: "#f4efe4" },
  { id: "blush", label: "Blush", hex: "#f0a3b6" },
  { id: "berry", label: "Berry", hex: "#d44770" },
  { id: "honey", label: "Honey", hex: "#e2a117" },
  { id: "leaf", label: "Leaf", hex: "#3b9a60" },
  { id: "sky", label: "Sky", hex: "#6eb4de" },
  { id: "sea", label: "Sea", hex: "#3a6fbe" },
  { id: "plum", label: "Plum", hex: "#7556a4" },
];

export const ITEMS: Item[] = [
  { id: "sunny", name: "Sunny tails", slot: "hair", placeholder: false },
  { id: "dango", name: "Dango buns", slot: "hair", placeholder: false },
  { id: "softserve", name: "Soft serve", slot: "hair", placeholder: false },
  { id: "jagged", name: "Jagged pigtails", slot: "hair", placeholder: false },
  { id: "swirl", name: "Swirl ears", slot: "hair", placeholder: false },
  { id: "beret", name: "Beret waves", slot: "hair", placeholder: false },
  { id: "plaid", name: "Plaid dress", slot: "top", placeholder: false, covers: ["top", "bottom"] },
  { id: "tee", name: "Plain tee", slot: "top", placeholder: true },
  { id: "hoodie", name: "Hoodie", slot: "top", placeholder: true },
  { id: "joggers", name: "Joggers", slot: "bottom", placeholder: true },
  { id: "skirt", name: "Skirt", slot: "bottom", placeholder: true },
  { id: "sneakers", name: "Sneakers", slot: "shoes", placeholder: true },
  { id: "boots", name: "Boots", slot: "shoes", placeholder: true },
  { id: "sandals", name: "Sandals", slot: "shoes", placeholder: true },
  { id: "dango", name: "Dango stick", slot: "accessory", placeholder: false },
  { id: "naruto", name: "Swirl candy", slot: "accessory", placeholder: false },
  { id: "glasses", name: "Round glasses", slot: "accessory", placeholder: true },
  { id: "bow", name: "Bow", slot: "accessory", placeholder: true },
  { id: "backpack", name: "Backpack", slot: "accessory", placeholder: true, behind: true },
];

export const DEFAULT_AVATAR: Avatar = {
  version: 1,
  hair: null,
  top: null,
  bottom: null,
  shoes: null,
  accessory: null,
  colors: {},
};

export function itemById(slot: Exclude<Slot, "body">, id: string | null): Item | null {
  if (!id) return null;
  return ITEMS.find((item) => item.slot === slot && item.id === id) ?? null;
}

export function itemsFor(slot: Exclude<Slot, "body">): Item[] {
  return ITEMS.filter((item) => item.slot === slot);
}

export function layerSrc(folder: string, id: string, view: View): string {
  return `/avatar/${folder}/${id}/${view}.png`;
}

export type Layer = {
  key: string;
  src: string;
  color: string | null;
  label: string;
};

export function layersFor(avatar: Avatar, view: View): Layer[] {
  const top = itemById("top", avatar.top);
  const hideBottom = top?.covers?.includes("bottom") ?? false;
  const layers: Layer[] = [];

  const accessory = itemById("accessory", avatar.accessory);
  if (accessory?.behind) {
    layers.push({
      key: `behind-${accessory.id}`,
      src: layerSrc("accessory", accessory.id, view),
      color: avatar.colors.accessory ?? null,
      label: accessory.name,
    });
  }

  layers.push({
    key: "body",
    src: layerSrc("body", "base", view),
    color: avatar.colors.body ?? null,
    label: "Base trainer",
  });

  const bottom = itemById("bottom", avatar.bottom);
  if (bottom && !hideBottom) {
    layers.push({
      key: `bottom-${bottom.id}`,
      src: layerSrc("bottom", bottom.id, view),
      color: avatar.colors.bottom ?? null,
      label: bottom.name,
    });
  }

  if (top) {
    layers.push({
      key: `top-${top.id}`,
      src: layerSrc("top", top.id, view),
      color: avatar.colors.top ?? null,
      label: top.name,
    });
  }

  const shoes = itemById("shoes", avatar.shoes);
  if (shoes) {
    layers.push({
      key: `shoes-${shoes.id}`,
      src: layerSrc("shoes", shoes.id, view),
      color: avatar.colors.shoes ?? null,
      label: shoes.name,
    });
  }

  const hair = itemById("hair", avatar.hair);
  if (hair) {
    layers.push({
      key: `hair-${hair.id}`,
      src: layerSrc("hair", hair.id, view),
      color: avatar.colors.hair ?? null,
      label: hair.name,
    });
  }

  if (accessory && !accessory.behind) {
    layers.push({
      key: `accessory-${accessory.id}`,
      src: layerSrc("accessory", accessory.id, view),
      color: avatar.colors.accessory ?? null,
      label: accessory.name,
    });
  }

  return layers;
}

export function chooseItem(avatar: Avatar, item: Item | null, slot: Exclude<Slot, "body">): Avatar {
  const next: Avatar = { ...avatar, colors: { ...avatar.colors }, [slot]: item?.id ?? null };
  if (slot === "bottom" && item) {
    const top = itemById("top", next.top);
    if (top?.covers?.includes("bottom")) next.top = null;
  }
  return next;
}

export function setColor(avatar: Avatar, slot: Slot, hex: string | null): Avatar {
  return { ...avatar, colors: { ...avatar.colors, [slot]: hex } };
}

export function parseAvatar(raw: string | null): Avatar {
  if (!raw) return DEFAULT_AVATAR;
  const data = JSON.parse(raw) as Partial<Avatar>;
  if (data.version !== 1) return DEFAULT_AVATAR;
  return {
    ...DEFAULT_AVATAR,
    ...data,
    version: 1,
    colors: data.colors ?? {},
  };
}
