// Deterministic screenshot scenes, opened with ?shot=day|build|night|dawn&seed=1.
// Each scene freezes gameplay and stages one moment of the survival loop so
// the four screenshots together show all six required elements: a day/night
// world with the survivor, health and hunger readouts, the little backpack,
// gathered things, built things, and an on-screen threat. The camera zooms
// in on the survivor in shot mode, so every scene keeps its whole story —
// gather, build, danger — inside the zoomed frame around him.

import { createBuilding } from "./crafting-building.js";

function addTree(state, x, y) {
  state.resources.push({ type: "tree", x, y, hp: 2, maxHp: 3, yields: "wood", yieldCount: 3, radius: 26, alive: true, wobble: 1.2 });
}

function addBerryBush(state, x, y) {
  state.resources.push({ type: "berry", x, y, hp: 1, maxHp: 1, yields: "berry", yieldCount: 2, radius: 22, alive: true, wobble: 0.7 });
}

function addRock(state, x, y) {
  state.resources.push({ type: "rock", x, y, hp: 3, maxHp: 3, yields: "stone", yieldCount: 2, radius: 24, alive: true, wobble: 0.3 });
}

function wolfAt(x, y, angle, wolfState) {
  return { kind: "wolf", x, y, hp: 2, state: wolfState || "stalk", t: 0, angle, speed: 70, lungeWarn: wolfState === "lunge" ? 0.3 : 0 };
}

function woodChips(state, x, y) {
  // Frozen mid-chop: chips bursting off the tree show the hit feedback.
  const spots = [[-16, -18], [10, -26], [22, -6], [-4, -34], [16, -16], [-24, -4]];
  for (const [ox, oy] of spots) {
    state.particles.push({ x: x + ox, y: y + oy, vx: 0, vy: 0, t: 2, life: 2, color: "#b07a3f", size: 6 });
  }
}

export function applyShotScene(state, name) {
  state.shotMode = true;
  const p = state.player;
  if (name === "day") {
    // The gather beat: mid-chop on a tree, berries and stone in reach, a
    // fence already built, drops on the ground — and a boar charging in.
    state.cycleTime = 28; state.phase = "day";
    p.x = 640; p.y = 470; p.aimAngle = 0.15; p.swingTime = 0.12; p.health = 100; p.hunger = 82;
    addTree(state, 726, 446);
    addBerryBush(state, 540, 420);
    addRock(state, 776, 540);
    woodChips(state, 726, 446);
    state.buildings.push(createBuilding("fence", 540, 556));
    state.backpack.wood = 2; state.backpack.stone = 1; state.backpack.berry = 2;
    state.drops.push({ item: "wood", x: 596, y: 516, color: "#b07a3f" });
    state.drops.push({ item: "wood", x: 574, y: 530, color: "#b07a3f" });
    state.creatures.push({ kind: "boar", x: 466, y: 522, hp: 3, state: "charge", t: 1, angle: 0.08, speed: 55 });
    state.banner = { text: "Day 1 — chop, gather, build before dark!", t: 999 };
  } else if (name === "build") {
    // The build beat: campfire lit, fences up, the build menu open with its
    // costs — and the first wolf already watching from the frame's edge.
    state.cycleTime = 104; state.phase = "dusk";
    p.x = 640; p.y = 500; p.aimAngle = -0.6; p.health = 96; p.hunger = 64;
    const fire = createBuilding("campfire", 640, 408); fire.fuel = 44;
    state.buildings.push(fire);
    state.buildings.push(createBuilding("fence", 540, 472));
    state.buildings.push(createBuilding("fence", 744, 472));
    state.backpack.wood = 5; state.backpack.stone = 3; state.backpack.berry = 1; state.backpack.resin = 1;
    state.buildMenuOpen = true; state.buildChoice = "torch";
    state.banner = { text: "Dusk — wolves fear firelight. Build your camp!", t: 999 };
    state.creatures.push(wolfAt(1004, 348, Math.PI, "stalk"));
    // Fireflies drift in the dusk air.
    for (const [fx, fy] of [[520, 360], [760, 330], [880, 430], [470, 470], [700, 560], [960, 520]]) {
      state.particles.push({ x: fx, y: fy, vx: 0, vy: 0, t: 2, life: 2, color: "#d8f79a", size: 4 });
    }
  } else if (name === "night") {
    // The danger beat: the camp holds a ring of light, wolves stalk the
    // edge and one lunges in along its telegraphed arc.
    state.cycleTime = 152; state.phase = "night";
    p.x = 640; p.y = 480; p.aimAngle = 0.5; p.swingTime = 0.1; p.health = 72; p.hunger = 41;
    const fire = createBuilding("campfire", 640, 392); fire.fuel = 38;
    state.buildings.push(fire);
    state.buildings.push(createBuilding("torch", 516, 488));
    state.buildings.push(createBuilding("tent", 786, 360));
    state.buildings.push(createBuilding("fence", 560, 452));
    state.buildings.push(createBuilding("fence", 728, 452));
    state.backpack.wood = 4; state.backpack.stone = 2; state.backpack.berry = 1; state.backpack.meat = 1;
    state.creatures.push(wolfAt(452, 336, 0.6, "stalk"));
    state.creatures.push(wolfAt(852, 330, 2.4, "stalk"));
    state.creatures.push(wolfAt(884, 548, -2.6, "lunge"));
    state.banner = { text: "Night 1 — stay in the firelight! Feed it wood", t: 999 };
    // Embers rise off the campfire into the night air.
    for (let i = 0; i < 8; i++) {
      state.particles.push({ x: 622 + (i % 4) * 11, y: 372 - i * 4, vx: 0, vy: -14, t: 2, life: 2, color: "#ffb066", size: 4 });
    }
  } else if (name === "dawn") {
    // The payoff beat: the fire still burns, cooked meat is ready, the
    // hunger bar is recovering and the last wolf retreats into the trees.
    state.cycleTime = 8; state.phase = "day"; state.dayCount = 2; state.nightsSurvived = 1;
    p.x = 620; p.y = 470; p.aimAngle = 0.4; p.health = 88; p.hunger = 67;
    const fire = createBuilding("campfire", 700, 408); fire.fuel = 22;
    state.buildings.push(fire);
    state.buildings.push(createBuilding("tent", 812, 372));
    addBerryBush(state, 512, 416);
    state.backpack.wood = 3; state.backpack.stone = 2; state.backpack.meat = 1; state.backpack.cooked = 1;
    state.drops.push({ item: "meat", x: 628, y: 524, color: "#d96a55" });
    state.drops.push({ item: "cooked", x: 676, y: 530, color: "#a34d28" });
    state.creatures.push(wolfAt(330, 302, 2.8, "retreat"));
    state.banner = { text: "You survived Night 1!  Cooked meat: +55 food", t: 999 };
    for (let i = 0; i < 10; i++) {
      state.particles.push({ x: 688 + (i % 5) * 7, y: 388 - i * 3, vx: 0, vy: -14, t: 2, life: 2, color: "#ffb066", size: 4 });
    }
  }
}
