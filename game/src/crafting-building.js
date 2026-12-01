// Crafting and building: the campfire is the heart of the camp (light, safety,
// cooking, slow healing), fences block wolves, torches widen the safe light,
// and a tent is a cosy healing spot. The stone axe is crafted once and kept.

export const RECIPES = {
  campfire: { name: "Campfire", cost: { wood: 3, stone: 2 }, key: "1", lightRadius: 150, fuel: 60 },
  fence: { name: "Fence", cost: { wood: 2 }, key: "2", lightRadius: 0 },
  torch: { name: "Torch", cost: { wood: 1, resin: 1 }, key: "3", lightRadius: 85 },
  tent: { name: "Tent", cost: { wood: 4, stone: 2 }, key: "4", lightRadius: 0 },
  axe: { name: "Stone Axe", cost: { wood: 2, stone: 1 }, key: "5", lightRadius: 0 },
};

export function createBuilding(type, x, y) {
  const recipe = RECIPES[type];
  return { type, x, y, fuel: recipe.fuel || 0, maxFuel: recipe.fuel || 0, hp: type === "fence" ? 30 : 999 };
}

// Total light radius at a point from every lit building (campfires burn down).
export function lightRadiusAt(buildings, x, y) {
  let strongest = 0;
  for (const b of buildings) {
    const recipe = RECIPES[b.type];
    if (!recipe || !recipe.lightRadius) continue;
    if (b.type === "campfire" && b.fuel <= 0) continue;
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < recipe.lightRadius) strongest = Math.max(strongest, recipe.lightRadius - d);
  }
  return strongest;
}

export function isInLight(buildings, x, y) {
  return lightRadiusAt(buildings, x, y) > 0;
}

// Campfires burn fuel at night; standing close to a lit one heals slowly.
export function updateBuildings(state, dt) {
  for (const b of state.buildings) {
    if (b.type === "campfire" && state.phase === "night" && b.fuel > 0) b.fuel = Math.max(0, b.fuel - dt);
  }
}

// Adds one wood to the nearest campfire within reach. Returns true on success.
export function feedNearestCampfire(state) {
  const p = state.player;
  for (const b of state.buildings) {
    if (b.type === "campfire" && Math.hypot(b.x - p.x, b.y - p.y) < 80 && state.backpack.wood > 0) {
      state.backpack.wood -= 1;
      b.fuel = Math.min(b.maxFuel, b.fuel + 25);
      return true;
    }
  }
  return false;
}

// Cooks one raw meat at a lit campfire within reach. Returns true on success.
export function cookNearestMeat(state) {
  const p = state.player;
  if (state.backpack.meat <= 0) return false;
  for (const b of state.buildings) {
    if (b.type === "campfire" && b.fuel > 0 && Math.hypot(b.x - p.x, b.y - p.y) < 80) {
      state.backpack.meat -= 1;
      state.backpack.cooked += 1;
      return true;
    }
  }
  return false;
}
