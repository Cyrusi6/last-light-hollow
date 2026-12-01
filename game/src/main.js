// Last Light Hollow — boot, game state and the main loop.
// A lamp-keeper survives three nights in a hollow: gather by day, build at
// dusk, and hold the firelight against shadow wolves at night.

import { advanceDayNightClock, phaseAt } from "./daynight-cycle.js";
import { generateHollow, nearestResource, regrowBerryBushes, createSeededRandom } from "./world-map.js";
import { createSurvivor, moveSurvivor, swingAxe, startRoll, updateSurvivorNeeds } from "./player-survivor.js";
import { createBackpack, addGatheredItem, eatBestFood } from "./inventory-backpack.js";
import { RECIPES, createBuilding, updateBuildings, feedNearestCampfire, cookNearestMeat, isInLight } from "./crafting-building.js";
import { spawnDuskBoar, spawnNightWolves, updateCreatures, applyAxeHit } from "./creatures-threats.js";
import { drawWorld, drawResourceNode, drawBuilding, drawCreature, drawSurvivor, drawDropsAndParticles, drawLightRadius, drawVignette } from "./render-canvas.js";
import { drawHealthBar, drawHungerBar, drawClockRing, drawBackpackBar, drawBuildMenu, drawBanner, drawControlsHint } from "./hud-readouts.js";
import { attachInput } from "./input-controls.js";
import { applyShotScene } from "./shot-scenes.js";
import { playPickupSound, playHitSound, playEatSound, playBuildSound, playWolfHowl, playDawnChime, setMuted, isMuted } from "./sound-synth.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 1);

function createGameState() {
  const random = createSeededRandom(seed * 31 + 7);
  const decorations = [];
  for (let i = 0; i < 130; i++) decorations.push({ x: random() * 1280, y: 140 + random() * 620 });
  const treeline = [];
  for (let x = 30; x < 1280; x += 64) treeline.push(x + random() * 22);
  return {
    width: 1280, height: 800, seed, random,
    cycleTime: 4, phase: "day", dayCount: 1, nightsSurvived: 0,
    player: createSurvivor(640, 470),
    backpack: createBackpack(),
    resources: generateHollow(seed, 1280, 800),
    buildings: [], creatures: [spawnDuskBoar({ random, width: 1280 })],
    drops: [], particles: [], decorations, treeline,
    keys: new Set(), mouse: { x: 700, y: 420, down: false },
    buildMenuOpen: false, buildChoice: null, axeDamage: 1,
    banner: { text: "Day 1 — gather wood, stone and berries!", t: 5 },
    gameOver: false, victory: false, paused: false, shotMode: false,
    swingHitApplied: true, time: 0,
  };
}

let state = createGameState();
if (params.get("shot")) applyShotScene(state, params.get("shot"));

function spawnDrop(item, x, y, color) {
  state.drops.push({ item, x, y, color });
}

const ITEM_COLORS = { wood: "#b07a3f", stone: "#9aa3ad", berry: "#c94f7c", resin: "#e8a91c", meat: "#d96a55", cooked: "#a34d28" };

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y, vx: (state.random() - 0.5) * 130, vy: -state.random() * 90 - 20,
      t: 0.55, life: 0.55, color, size: 3 + state.random() * 3,
    });
  }
}

function hitResourceNode(reachX, reachY) {
  const node = nearestResource(state.resources, reachX, reachY, 52);
  if (!node) return false;
  node.hp -= state.axeDamage;
  burst(reachX, reachY, ITEM_COLORS[node.yields], 5);
  playHitSound();
  if (node.hp <= 0) {
    node.alive = false;
    for (let i = 0; i < node.yieldCount; i++) spawnDrop(node.yields, node.x + (state.random() - 0.5) * 30, node.y + 16 + state.random() * 12, ITEM_COLORS[node.yields]);
  }
  return true;
}

function hitCreature(creature) {
  creature.hp -= state.axeDamage;
  burst(creature.x, creature.y, "#e8e2f5", 6);
  playHitSound();
  if (creature.hp <= 0) {
    const meatCount = creature.kind === "wolf" ? 1 : 2;
    for (let i = 0; i < meatCount; i++) spawnDrop("meat", creature.x + (state.random() - 0.5) * 24, creature.y + 10, ITEM_COLORS.meat);
  }
}

function doSwing() {
  if (state.paused || state.gameOver || state.victory) return;
  if (state.buildMenuOpen && state.buildChoice) { placeBuilding(); return; }
  if (swingAxe(state)) { state.swingHitApplied = false; }
}

function placeBuilding() {
  const key = state.buildChoice;
  const recipe = RECIPES[key];
  if (!recipe) return;
  if (key === "axe") {
    if (state.backpack.wood >= 2 && state.backpack.stone >= 1 && state.axeDamage < 2) {
      state.backpack.wood -= 2; state.backpack.stone -= 1;
      state.axeDamage = 2; state.banner = { text: "Stone Axe crafted — swings hit twice as hard!", t: 3 };
      playBuildSound();
    }
    return;
  }
  const x = Math.max(40, Math.min(state.width - 40, state.mouse.x));
  const y = Math.max(130, Math.min(state.height - 100, state.mouse.y));
  const cost = recipe.cost;
  if (Object.entries(cost).some(([item, n]) => (state.backpack[item] || 0) < n)) {
    state.banner = { text: `Not enough for ${recipe.name} yet`, t: 2 };
    return;
  }
  for (const [item, n] of Object.entries(cost)) state.backpack[item] -= n;
  state.buildings.push(createBuilding(key, x, y));
  burst(x, y, "#ffd23e", 10);
  playBuildSound();
  state.banner = { text: `${recipe.name} built!`, t: 2 };
}

function doInteract() {
  if (cookNearestMeat(state)) { state.banner = { text: "Meat cooked! Q to eat: +55 food", t: 2.5 }; playEatSound(); return; }
  if (feedNearestCampfire(state)) { state.banner = { text: "Fire fed — the light holds", t: 2 }; return; }
  const node = nearestResource(state.resources, state.player.x, state.player.y, 60);
  if (node && node.type === "berry") {
    node.alive = false; node.hp = 0;
    spawnDrop("berry", node.x, node.y + 14, ITEM_COLORS.berry);
    spawnDrop("berry", node.x + 12, node.y + 18, ITEM_COLORS.berry);
  }
}

function update(dt) {
  state.time += dt;
  if (state.banner.t > 0 && state.banner.t < 900) state.banner.t -= dt;
  const previousPhase = state.phase;
  const newDay = advanceDayNightClock(state, dt);
  state.phase = phaseAt(state.cycleTime);

  if (newDay) {
    state.nightsSurvived += 1;
    state.creatures = state.creatures.filter((c) => c.kind === "boar");
    state.creatures.push(spawnDuskBoar(state));
    regrowBerryBushes(state.resources);
    playDawnChime();
    if (state.nightsSurvived >= 3) { state.victory = true; state.banner = { text: "Rescue arrives — you survived all 3 nights!", t: 999 }; }
    else state.banner = { text: `You survived Night ${state.nightsSurvived}! Day ${state.dayCount} begins`, t: 4 };
  } else if (state.phase !== previousPhase && state.phase === "dusk") {
    state.banner = { text: "Dusk — build your camp, shadow wolves are coming!", t: 4 };
    playWolfHowl();
  } else if (state.phase !== previousPhase && state.phase === "night") {
    state.creatures.push(...spawnNightWolves(state));
    state.banner = { text: `Night ${state.dayCount} — stay in the firelight!`, t: 4 };
    playWolfHowl();
  }

  moveSurvivor(state, dt);
  if (state.player.swingTime > 0.1 && !state.swingHitApplied) {
    state.swingHitApplied = true;
    applyAxeHit(state, hitResourceNode, hitCreature);
  }
  updateBuildings(state, dt);
  updateCreatures(state, dt);
  const nearLitCampfire = state.buildings.some((b) => b.type === "campfire" && b.fuel > 0 && Math.hypot(b.x - state.player.x, b.y - state.player.y) < 110);
  const restingAtTent = state.buildings.some((b) => b.type === "tent" && Math.hypot(b.x - state.player.x, b.y - state.player.y) < 60);
  updateSurvivorNeeds(state, dt, nearLitCampfire || restingAtTent);

  for (const d of state.drops) {
    const dist = Math.hypot(state.player.x - d.x, state.player.y - d.y);
    if (dist < 130) { d.x += (state.player.x - d.x) * dt * 6; d.y += (state.player.y - d.y) * dt * 6; }
    if (dist < 24) { addGatheredItem(state.backpack, d.item, 1); d.collected = true; playPickupSound(); }
  }
  state.drops = state.drops.filter((d) => !d.collected);
  for (const pt of state.particles) { pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 220 * dt; }
  state.particles = state.particles.filter((pt) => pt.t > 0);
}

function render() {
  ctx.clearRect(0, 0, state.width, state.height);
  ctx.save();
  if (state.shotMode) {
    // Screenshot scenes zoom in on the survivor so every element of the
    // survival loop reads clearly even in a small thumbnail.
    const zoom = 1.45;
    ctx.translate(state.width / 2, state.height / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-state.player.x, -state.player.y + 40);
  }
  drawWorld(ctx, state);
  const sorted = [...state.resources.filter((n) => n.alive), ...state.buildings, ...state.creatures].sort((a, b) => a.y - b.y);
  for (const thing of sorted) {
    if ("yields" in thing) drawResourceNode(ctx, thing, state.time);
    else if ("kind" in thing) drawCreature(ctx, thing, state.time);
    else drawBuilding(ctx, thing, state.time);
  }
  drawSurvivor(ctx, state, state.time);
  drawDropsAndParticles(ctx, state, state.time);
  drawLightRadius(ctx, state);
  ctx.restore();
  drawVignette(ctx, state);
  drawHealthBar(ctx, state);
  drawHungerBar(ctx, state);
  drawClockRing(ctx, state);
  drawBackpackBar(ctx, state);
  drawBuildMenu(ctx, state);
  drawBanner(ctx, state);
  if (!state.shotMode) drawControlsHint(ctx, state);
  if (state.paused) overlay("PAUSED — press P to continue");
  if (state.gameOver) overlay(`The hollow claims another keeper… You fell on Night ${state.dayCount}. Press R to try again`);
  if (state.victory) overlay("☀ RESCUED! You survived all 3 nights of Last Light Hollow — press R to play again");
}

function overlay(text) {
  ctx.fillStyle = "rgba(8,10,18,0.72)"; ctx.fillRect(0, 0, state.width, state.height);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 34px system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const words = text.split(" ");
  let line = ""; let y = state.height / 2 - 20;
  for (const w of words) {
    if (ctx.measureText(line + w).width > 900) { ctx.fillText(line, state.width / 2, y); y += 44; line = ""; }
    line += w + " ";
  }
  ctx.fillText(line, state.width / 2, y);
}

attachInput(state, canvas, {
  onSwing: doSwing,
  onPrimaryAction: doSwing,
  onInteract: doInteract,
  onEat: () => { if (eatBestFood(state) > 0) playEatSound(); },
  onToggleBuild: () => { state.buildMenuOpen = !state.buildMenuOpen; if (!state.buildMenuOpen) state.buildChoice = null; },
  onNumberKey: (n) => {
    if (state.buildMenuOpen) {
      const entry = Object.entries(RECIPES).find(([, r]) => r.key === String(n));
      if (entry) { state.buildChoice = entry[0]; if (entry[0] === "axe") placeBuilding(); }
    } else state.backpack.selected = n - 1;
  },
  onRoll: () => startRoll(state),
  onTogglePause: () => { state.paused = !state.paused; },
  onToggleMute: () => setMuted(!isMuted()),
  onScreenshot: () => downloadCanvasScreenshot(),
  onRestart: () => { state = createGameState(); },
});

// Built-in screenshot export: pressing S saves the current canvas as a JPEG,
// and a screenshot scene opened with &export=1 saves itself after a few frames.
// The screenshots in the entry are produced by the game itself, never edited.
const SHOT_FILE_NAMES = { day: "1-day-gather.jpg", build: "2-dusk-build.jpg", night: "3-night-wolves.jpg", dawn: "4-dawn-feast.jpg" };

export function downloadCanvasScreenshot() {
  const name = SHOT_FILE_NAMES[params.get("shot")] || "last-light-hollow.jpg";
  canvas.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  }, "image/jpeg", 0.88);
}

let lastTimestamp = 0;
let framesRendered = 0;
let autoExported = false;
function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0);
  lastTimestamp = timestamp;
  if (!state.shotMode && !state.paused && !state.gameOver && !state.victory) update(dt);
  else state.time += dt;
  render();
  framesRendered += 1;
  if (params.get("export") === "1" && state.shotMode && !autoExported && framesRendered >= 6) {
    autoExported = true;
    downloadCanvasScreenshot();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
