import { CREATURES } from "../../../services/collectionService";
import { creatureForSpawn } from "./spawnCreature";

describe("creatureForSpawn", () => {
  it("hides the same Scrollie for the same spawn", () => {
    expect(CREATURES.length).toBeGreaterThan(0);
    const first = creatureForSpawn("spawn:cell:1");
    expect(creatureForSpawn("spawn:cell:1")).toEqual(first);
    expect(CREATURES.some((creature) => creature.id === first.id)).toBe(true);
  });
});
