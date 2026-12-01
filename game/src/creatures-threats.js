// Threats of the hollow: by day a boar charges anything that comes close;
// by night shadow wolves slip out of the treeline but fear firelight, so they
// circle the campfire's glow and lunge only at its edge or in the dark.

import { isInLight } from "./crafting-building.js";
import { takeDamage } from "./player-survivor.js";

export function spawnDuskBoar(state) {
  const side = state.random() < 0.5 ? 40 : state.width - 40;
  return { kind: "boar", x: side, y: 240 + state.random() * 320, hp: 3, state: "wander", t: 0, angle: 0, speed: 55 };
}

// Wolves for the night: later nights bring more, slightly faster wolves.
export function spawnNightWolves(state) {
  const count = 2 + state.dayCount;
  const wolves = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + state.random() * 0.6;
    wolves.push({
      kind: "wolf",
      x: state.width / 2 + Math.cos(angle) * 560,
      y: state.height / 2 + Math.sin(angle) * 330,
      hp: 2, state: "stalk", t: 0, angle, speed: 68 + state.dayCount * 6, lungeWarn: 0,
    });
  }
  return wolves;
}

// A wolf fears light: inside the glow it will not step, it only circles.
export function wolfFearsLight(state, wolf) {
  return isInLight(state.buildings, wolf.x, wolf.y);
}

export function updateCreatures(state, dt) {
  const p = state.player;
  for (const c of state.creatures) {
    c.t += dt;
    if (c.kind === "boar") updateBoar(state, c, dt);
    else updateWolf(state, c, dt);
  }
  // Fences block creatures: push them out of fence tiles.
  for (const c of state.creatures) {
    for (const b of state.buildings) {
      if (b.type !== "fence") continue;
      const d = Math.hypot(c.x - b.x, c.y - b.y);
      if (d < 30) { const a = Math.atan2(c.y - b.y, c.x - b.x); c.x = b.x + Math.cos(a) * 30; c.y = b.y + Math.sin(a) * 30; }
    }
  }
  state.creatures = state.creatures.filter((c) => c.hp > 0);
}

function updateBoar(state, boar, dt) {
  const p = state.player;
  const d = Math.hypot(p.x - boar.x, p.y - boar.y);
  boar.angle = Math.atan2(p.y - boar.y, p.x - boar.x);
  if (d < 170 && boar.t > 0.6) { // charge
    boar.x += Math.cos(boar.angle) * 165 * dt;
    boar.y += Math.sin(boar.angle) * 165 * dt;
    if (d < 30) { takeDamage(state, 8); boar.t = -1.2; }
  } else {
    boar.x += Math.cos(boar.angle + 1.2) * boar.speed * dt * 0.4;
    boar.y += Math.sin(boar.angle + 1.2) * boar.speed * dt * 0.4;
  }
  boar.x = Math.max(24, Math.min(state.width - 24, boar.x));
  boar.y = Math.max(120, Math.min(state.height - 90, boar.y));
}

function updateWolf(state, wolf, dt) {
  const p = state.player;
  const d = Math.hypot(p.x - wolf.x, p.y - wolf.y);
  const playerLit = isInLight(state.buildings, p.x, p.y);
  const wolfLit = wolfFearsLight(state, wolf);

  if (wolf.state === "lunge") {
    wolf.x += Math.cos(wolf.angle) * 330 * dt;
    wolf.y += Math.sin(wolf.angle) * 330 * dt;
    if (d < 28) { takeDamage(state, 12); wolf.state = "retreat"; wolf.t = 0; }
    if (wolf.t > 0.45) { wolf.state = "stalk"; wolf.t = 0; }
    return;
  }
  if (wolf.state === "retreat") {
    wolf.x -= Math.cos(wolf.angle) * 150 * dt;
    wolf.y -= Math.sin(wolf.angle) * 150 * dt;
    if (wolf.t > 0.7) { wolf.state = "stalk"; wolf.t = 0; }
    return;
  }
  // Stalking: approach until the edge of the light, then circle it.
  wolf.angle = Math.atan2(p.y - wolf.y, p.x - wolf.x);
  if (wolfLit) {
    const orbit = wolf.angle + Math.PI / 2;
    wolf.x += Math.cos(orbit) * wolf.speed * dt;
    wolf.y += Math.sin(orbit) * wolf.speed * dt;
  } else {
    wolf.x += Math.cos(wolf.angle) * wolf.speed * dt;
    wolf.y += Math.sin(wolf.angle) * wolf.speed * dt;
  }
  // In the dark, or when the player strays from the fire, the wolf lunges.
  if (d < 190 && d > 60 && (!playerLit || !wolfLit) && wolf.t > 1.6) {
    wolf.state = "lunge"; wolf.t = 0; wolf.lungeWarn = 0.3;
  }
  if (d <= 60 && !playerLit) { takeDamage(state, 12); wolf.state = "retreat"; wolf.t = 0; }
  wolf.x = Math.max(16, Math.min(state.width - 16, wolf.x));
  wolf.y = Math.max(110, Math.min(state.height - 80, wolf.y));
}

// Applies one axe swing: hits a creature or resource node in front of the player.
export function applyAxeHit(state, hitResource, hitCreature) {
  const p = state.player;
  const reachX = p.x + Math.cos(p.aimAngle) * 52;
  const reachY = p.y + Math.sin(p.aimAngle) * 52;
  for (const c of state.creatures) {
    if (Math.hypot(c.x - reachX, c.y - reachY) < 34) { hitCreature(c); return "creature"; }
  }
  return hitResource(reachX, reachY) ? "resource" : "air";
}
