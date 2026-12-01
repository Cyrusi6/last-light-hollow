// Deterministic screenshot scenes, opened with ?shot=day|build|night|dawn&seed=1.
// Each scene freezes gameplay and stages one moment of the survival loop so
// the four screenshots together show all six required elements: a day/night
// world with the survivor, health and hunger readouts, the little backpack,
// gathered things, built things, and an on-screen threat.

import { createBuilding } from "./crafting-building.js";

function addTree(state, x, y) {
  state.resources.push({ type: "tree", x, y, hp: 2, maxHp: 3, yields: "wood", yieldCount: 3, radius: 26, alive: true, wobble: 1.2 });
}

function wolfAt(x, y, angle, wolfState) {
  return { kind: "wolf", x, y, hp: 2, state: wolfState || "stalk", t: 0, angle, speed: 70, lungeWarn: wolfState === "lunge" ? 0.3 : 0 };
}

export function applyShotScene(state, name) {
  state.shotMode = true;
  const p = state.player;
  if (name === "day") {
    state.cycleTime = 28; state.phase = "day";
    p.x = 505; p.y = 440; p.aimAngle = 0.15; p.swingTime = 0.12; p.health = 100; p.hunger = 82;
    addTree(state, 585, 420);
    state.backpack.wood = 2; state.backpack.stone = 1; state.backpack.berry = 2;
    state.drops.push({ item: "wood", x: 560, y: 478, color: "#b07a3f" });
    state.drops.push({ item: "wood", x: 540, y: 492, color: "#b07a3f" });
    state.creatures.push({ kind: "boar", x: 268, y: 500, hp: 3, state: "charge", t: 1, angle: 0.1, speed: 55 });
  } else if (name === "build") {
    state.cycleTime = 104; state.phase = "dusk";
    p.x = 690; p.y = 535; p.aimAngle = -0.6; p.health = 96; p.hunger = 64;
    state.buildings.push(createBuilding("campfire", 700, 425));
    state.buildings.push(createBuilding("fence", 596, 478));
    state.buildings.push(createBuilding("fence", 806, 478));
    state.backpack.wood = 5; state.backpack.stone = 3; state.backpack.berry = 1; state.backpack.resin = 1;
    state.buildMenuOpen = true; state.buildChoice = "torch";
    state.banner = { text: "Dusk — shadow wolves are coming!", t: 999 };
    state.creatures.push(wolfAt(1150, 268, Math.PI, "stalk"));
  } else if (name === "night") {
    state.cycleTime = 152; state.phase = "night";
    p.x = 648; p.y = 478; p.aimAngle = 0.5; p.swingTime = 0.1; p.health = 72; p.hunger = 41;
    const fire = createBuilding("campfire", 648, 392); fire.fuel = 38;
    state.buildings.push(fire);
    state.buildings.push(createBuilding("torch", 512, 486));
    state.buildings.push(createBuilding("tent", 792, 356));
    state.buildings.push(createBuilding("fence", 566, 452));
    state.buildings.push(createBuilding("fence", 736, 452));
    state.backpack.wood = 4; state.backpack.stone = 2; state.backpack.berry = 1; state.backpack.meat = 1;
    state.creatures.push(wolfAt(438, 330, 0.6, "stalk"));
    state.creatures.push(wolfAt(872, 322, 2.4, "stalk"));
    state.creatures.push(wolfAt(905, 520, -2.6, "lunge"));
    state.banner = { text: "Night 1 — stay in the firelight!", t: 999 };
  } else if (name === "dawn") {
    state.cycleTime = 8; state.phase = "day"; state.dayCount = 2;
    p.x = 590; p.y = 470; p.aimAngle = 0.4; p.health = 88; p.hunger = 67;
    const fire = createBuilding("campfire", 672, 408); fire.fuel = 22;
    state.buildings.push(fire);
    state.buildings.push(createBuilding("tent", 800, 372));
    state.backpack.wood = 3; state.backpack.stone = 2; state.backpack.meat = 1; state.backpack.cooked = 1;
    state.drops.push({ item: "meat", x: 612, y: 512, color: "#d96a55" });
    state.drops.push({ item: "cooked", x: 700, y: 452, color: "#a34d28" });
    state.creatures.push(wolfAt(140, 232, 2.8, "retreat"));
    state.banner = { text: "You survived Night 1!  Cooked meat: +55 food", t: 999 };
    for (let i = 0; i < 10; i++) {
      state.particles.push({ x: 660 + (i % 5) * 7, y: 388 - i * 3, vx: 0, vy: -14, t: 2, life: 2, color: "#ffb066", size: 4 });
    }
  }
}
