import { readReelGrants } from "../features/reels/reelGrants";
import { CREATURES } from "./collectionService";
import { createDemoBackend, resetDemoSave } from "./gameService";

describe("catchWithPass", () => {
  beforeEach(() => resetDemoSave());

  it("spends one pass and adds the Scrollie", async () => {
    const backend = createDemoBackend();
    const before = await backend.load();
    const target = CREATURES[CREATURES.length - 1];
    expect(target).toBeDefined();
    const { state } = await backend.catchWithPass(target!.id);
    expect(state.reelPasses).toBe(before.reelPasses - 1);
    const owned = state.collection.find((item) => item.creatureId === target!.id);
    const previous = before.collection.find((item) => item.creatureId === target!.id)?.quantity ?? 0;
    expect(owned?.quantity).toBe(previous + 1);
  });

  it("does not change the save when no passes remain", async () => {
    const backend = createDemoBackend();
    const start = await backend.load();
    for (let i = 0; i < start.reelPasses; i++) {
      await backend.catchWithPass(CREATURES[0]!.id);
    }
    const empty = await backend.load();
    expect(empty.reelPasses).toBe(0);
    await expect(backend.catchWithPass(CREATURES[0]!.id)).rejects.toThrow(/Scroll Pass/);
    const after = await backend.load();
    expect(after.reelPasses).toBe(0);
    const beforeQty = empty.collection.find((item) => item.creatureId === CREATURES[0]!.id)?.quantity;
    const afterQty = after.collection.find((item) => item.creatureId === CREATURES[0]!.id)?.quantity;
    expect(afterQty).toBe(beforeQty);
  });

  it("unlocks one Reel per spot and does not spend it to keep the Scrollie", async () => {
    localStorage.removeItem("scrollies:reel-grants:v1");
    const backend = createDemoBackend();
    const before = await backend.load();
    const first = await backend.grantReelPass("spawn-a");
    const repeat = await backend.grantReelPass("spawn-a");
    expect(first.granted).toBe(true);
    expect(repeat.granted).toBe(false);
    expect(repeat.state.reelPasses).toBe(before.reelPasses + 1);
    expect(readReelGrants()).toContain("spawn-a");
    const target = CREATURES[0];
    const kept = await backend.collectCreature(target!.id);
    expect(kept.state.reelPasses).toBe(before.reelPasses + 1);
  });
});
