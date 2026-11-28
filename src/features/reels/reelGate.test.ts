import { applyConsume, decideScroll } from "./reelGate";

describe("reel gate", () => {
  it("lets one next-scroll through and then locks", () => {
    const first = decideScroll({ passes: 1, busy: false, direction: "next" });
    expect(first).toEqual({ allow: true, consume: true });
    const spent = applyConsume({ reelPasses: 1, spentIds: [], pendingSpends: [] }, "reel-1");
    expect(spent.granted).toBe(true);
    expect(spent.reelPasses).toBe(0);
    const second = decideScroll({ passes: spent.reelPasses, busy: false, direction: "next" });
    expect(second).toEqual({ allow: false, consume: false });
  });

  it("does not spend a second time for the same reel request", () => {
    const once = applyConsume({ reelPasses: 2, spentIds: [], pendingSpends: [] }, "reel-1");
    const again = applyConsume(once, "reel-1");
    expect(again.reelPasses).toBe(1);
    expect(again.pendingSpends).toEqual(["reel-1"]);
  });

  it("allows scrolling back without a pass", () => {
    expect(decideScroll({ passes: 0, busy: false, direction: "back" })).toEqual({ allow: true, consume: false });
  });
});
