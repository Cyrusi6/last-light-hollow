// Heads-up display, drawn big so it stays readable in thumbnails:
// health and hunger bars with numbers, the day/night clock ring, the
// five-slot backpack along the bottom, the build menu and banners.

import { BACKPACK_SLOTS } from "./inventory-backpack.js";
import { RECIPES } from "./crafting-building.js";
import { phaseAt, phaseTimeLeft } from "./daynight-cycle.js";

function bar(ctx, x, y, w, h, ratio, fill, label, value) {
  ctx.fillStyle = "rgba(12,16,24,0.72)";
  ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  ctx.fillStyle = "#3a3f47"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), h);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 25px system-ui, sans-serif";
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText(`${label} ${Math.ceil(value)}`, x + 10, y + h / 2 + 1);
}

export function drawHealthBar(ctx, state) {
  bar(ctx, 22, 20, 340, 36, state.player.health / 100, "#e5484d", "♥ HP", state.player.health);
}

export function drawHungerBar(ctx, state) {
  bar(ctx, 22, 66, 340, 36, state.player.hunger / 100, "#f29c1d", "🍖 FOOD", state.player.hunger);
}

// A ring clock: the filled arc is the part of the cycle already gone.
export function drawClockRing(ctx, state) {
  const cx = state.width - 158; const cy = 52; const r = 34;
  const phase = phaseAt(state.cycleTime);
  ctx.fillStyle = "rgba(12,16,24,0.72)";
  ctx.beginPath(); ctx.arc(cx, cy, r + 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#565e6a"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = phase === "day" ? "#ffd23e" : phase === "dusk" ? "#ff8c42" : "#7aa2ff";
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (state.cycleTime / 180) * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.font = "26px system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(phase === "day" ? "☀" : phase === "dusk" ? "🌇" : "🌙", cx, cy);
  ctx.font = "bold 19px system-ui, sans-serif";
  ctx.fillText(`Day ${state.dayCount} · ${phase.toUpperCase()} ${Math.ceil(phaseTimeLeft(state.cycleTime))}s`, cx, cy + r + 22);
  ctx.font = "bold 16px system-ui, sans-serif"; ctx.fillStyle = "#ffd23e";
  ctx.fillText(`Nights survived ${state.nightsSurvived}/3`, cx, cy + r + 44);
}

export function drawBackpackBar(ctx, state) {
  const slot = 68; const gap = 10;
  const totalW = BACKPACK_SLOTS.length * slot + (BACKPACK_SLOTS.length - 1) * gap + 170;
  const x0 = (state.width - totalW) / 2; const y = state.height - slot - 16;
  ctx.fillStyle = "rgba(12,16,24,0.72)";
  ctx.fillRect(x0 - 8, y - 8, totalW + 16, slot + 16);
  BACKPACK_SLOTS.forEach((s, i) => {
    const x = x0 + i * (slot + gap);
    ctx.fillStyle = i === state.backpack.selected ? "#4c5a75" : "#2b3038";
    ctx.fillRect(x, y, slot, slot);
    ctx.strokeStyle = i === state.backpack.selected ? "#ffd23e" : "#596270";
    ctx.lineWidth = 2; ctx.strokeRect(x, y, slot, slot);
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(x + slot / 2, y + 26, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 22px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(state.backpack[s.item] || 0), x + slot - 12, y + 16);
    ctx.font = "13px system-ui, sans-serif"; ctx.fillStyle = "#cfd6df";
    ctx.fillText(s.label, x + slot / 2, y + slot - 8);
  });
  // Cooked meat rides beside the backpack.
  const x = x0 + BACKPACK_SLOTS.length * (slot + gap) + 6;
  ctx.fillStyle = "#2b3038"; ctx.fillRect(x, y, 150, slot);
  ctx.strokeStyle = "#596270"; ctx.strokeRect(x, y, 150, slot);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 19px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(`🍗 Cooked × ${state.backpack.cooked}`, x + 75, y + slot / 2);
}

export function drawBuildMenu(ctx, state) {
  if (!state.buildMenuOpen) return;
  const entries = Object.entries(RECIPES);
  const cardW = 168; const cardH = 96; const gap = 12;
  const totalW = entries.length * cardW + (entries.length - 1) * gap;
  const x0 = (state.width - totalW) / 2; const y = state.height - 220;
  ctx.fillStyle = "rgba(10,13,20,0.88)";
  ctx.fillRect(x0 - 12, y - 40, totalW + 24, cardH + 52);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 22px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("BUILD — press number, click ground to place, B to close", state.width / 2, y - 18);
  entries.forEach(([key, recipe], i) => {
    const x = x0 + i * (cardW + gap);
    const afford = Object.entries(recipe.cost).every(([item, n]) => (state.backpack[item] || 0) >= n);
    ctx.fillStyle = state.buildChoice === key ? "#54678c" : "#2b3038";
    ctx.fillRect(x, y, cardW, cardH);
    ctx.strokeStyle = afford ? "#ffd23e" : "#596270"; ctx.lineWidth = 2; ctx.strokeRect(x, y, cardW, cardH);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 20px system-ui, sans-serif";
    ctx.fillText(`${recipe.key} · ${recipe.name}`, x + cardW / 2, y + 26);
    ctx.font = "16px system-ui, sans-serif"; ctx.fillStyle = afford ? "#b7f0ad" : "#ff9d9d";
    ctx.fillText(Object.entries(recipe.cost).map(([item, n]) => `${item}×${n}`).join("  "), x + cardW / 2, y + 56);
    ctx.fillStyle = "#cfd6df"; ctx.font = "14px system-ui, sans-serif";
    ctx.fillText(key === "axe" ? "stronger swings" : key === "campfire" ? "light · cook · heal" : key === "fence" ? "blocks wolves" : key === "torch" ? "small light" : "rest & heal", x + cardW / 2, y + 78);
  });
}

export function drawBanner(ctx, state) {
  if (!state.banner || state.banner.t <= 0) return;
  ctx.fillStyle = "rgba(10,13,20,0.78)";
  const w = 760; const x = (state.width - w) / 2;
  ctx.fillRect(x, 108, w, 60);
  ctx.fillStyle = "#ffd23e"; ctx.font = "bold 31px system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(state.banner.text, state.width / 2, 139);
}

export function drawControlsHint(ctx, state) {
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "15px system-ui, sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "alphabetic";
  ctx.fillText("WASD move · Mouse aim · Click chop/attack · E gather/feed/cook · Q eat · B build · Space roll", state.width - 18, state.height - 14);
}
