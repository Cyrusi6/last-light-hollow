// World generation for the hollow: a single-screen valley with seeded placement
// of trees, rocks, berry bushes and rare resin pines, so screenshots and runs
// with the same seed are reproducible.

// Small deterministic PRNG (mulberry32).
export function createSeededRandom(seed) {
  let a = (seed >>> 0) || 1;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RESOURCE_KINDS = [
  { type: "tree", count: 9, hp: 3, yields: "wood", yieldCount: 3, radius: 26 },
  { type: "rock", count: 6, hp: 3, yields: "stone", yieldCount: 2, radius: 22 },
  { type: "berry", count: 5, hp: 1, yields: "berry", yieldCount: 2, radius: 20 },
  { type: "resin", count: 3, hp: 2, yields: "resin", yieldCount: 1, radius: 24 },
];

// Generates the resource nodes of the hollow, kept away from the centre camp.
export function generateHollow(seed, width, height) {
  const random = createSeededRandom(seed * 7919 + 13);
  const resources = [];
  for (const kind of RESOURCE_KINDS) {
    for (let i = 0; i < kind.count; i++) {
      let x = 0; let y = 0; let tries = 0;
      do {
        x = 60 + random() * (width - 120);
        y = 150 + random() * (height - 260);
        tries += 1;
      } while (tries < 20 && Math.hypot(x - width / 2, y - height / 2) < 120);
      resources.push({
        type: kind.type, x, y, hp: kind.hp, maxHp: kind.hp,
        yields: kind.yields, yieldCount: kind.yieldCount, radius: kind.radius,
        alive: true, wobble: random() * Math.PI * 2,
      });
    }
  }
  return resources;
}

// Berry bushes regrow at dawn; trees and rocks stay harvested.
export function regrowBerryBushes(resources) {
  for (const node of resources) {
    if (node.type === "berry" && !node.alive) { node.alive = true; node.hp = node.maxHp; }
  }
}

// Finds the nearest living resource node within reach of a point.
export function nearestResource(resources, x, y, reach) {
  let best = null; let bestDist = reach;
  for (const node of resources) {
    if (!node.alive) continue;
    const d = Math.hypot(node.x - x, node.y - y) - node.radius;
    if (d < bestDist) { best = node; bestDist = d; }
  }
  return best;
}
