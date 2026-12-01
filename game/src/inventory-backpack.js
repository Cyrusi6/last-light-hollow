// The little backpack: five visible slots plus food, shown along the bottom
// of the screen. Everything the survivor gathers lands here.

export const BACKPACK_SLOTS = [
  { item: "wood", label: "Wood", color: "#b07a3f" },
  { item: "stone", label: "Stone", color: "#9aa3ad" },
  { item: "berry", label: "Berry", color: "#c94f7c" },
  { item: "resin", label: "Resin", color: "#e8a91c" },
  { item: "meat", label: "Meat", color: "#d96a55" },
];

export const FOOD_VALUES = { berry: 18, meat: 20, cooked: 55 };

export function createBackpack() {
  return { wood: 0, stone: 0, berry: 0, resin: 0, meat: 0, cooked: 0, selected: 0 };
}

export function addGatheredItem(backpack, item, count) {
  backpack[item] = (backpack[item] || 0) + count;
  return backpack[item];
}

export function countOf(backpack, item) {
  return backpack[item] || 0;
}

// Can the backpack pay a recipe cost like { wood: 3, stone: 2 }?
export function canAfford(backpack, cost) {
  return Object.entries(cost).every(([item, n]) => countOf(backpack, item) >= n);
}

export function payCost(backpack, cost) {
  if (!canAfford(backpack, cost)) return false;
  for (const [item, n] of Object.entries(cost)) backpack[item] -= n;
  return true;
}

// Eats the best food available (cooked meat first, then berries, then raw meat).
// Returns the hunger restored, or 0 when there is nothing to eat.
export function eatBestFood(state) {
  const { backpack, player } = state;
  for (const food of ["cooked", "berry", "meat"]) {
    if (countOf(backpack, food) > 0) {
      backpack[food] -= 1;
      const restored = FOOD_VALUES[food];
      player.hunger = Math.min(100, player.hunger + restored);
      if (food === "meat" && state.random() < 0.3) player.health = Math.max(1, player.health - 5);
      return restored;
    }
  }
  return 0;
}
