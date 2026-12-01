// Canvas rendering: the hollow in three moods (warm day, purple-orange dusk,
// deep-blue night with firelight pools), the survivor, resources, buildings
// and creatures. Night darkness is a separate light canvas with holes cut
// where fires burn, so wolves at the light's edge stay visible and scary.

import { skyColorsFor } from "./daynight-cycle.js";
import { RECIPES } from "./crafting-building.js";

let lightCanvas = null;

export function drawWorld(ctx, state) {
  const colors = skyColorsFor(state.phase);
  const sky = ctx.createLinearGradient(0, 0, 0, state.height);
  sky.addColorStop(0, colors.top); sky.addColorStop(1, colors.bottom);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, state.width, 108);
  drawSunAndMoon(ctx, state);
  ctx.fillStyle = colors.ground; ctx.fillRect(0, 108, state.width, state.height - 108);
  ctx.fillStyle = colors.groundDark;
  for (const tuft of state.decorations) ctx.fillRect(tuft.x, tuft.y, 14, 4);
  // Treeline at the back of the hollow.
  for (const treeX of state.treeline) drawPine(ctx, treeX, 96, 1.15, state.phase);
}

function drawSunAndMoon(ctx, state) {
  const t = state.cycleTime / 180;
  const x = 90 + t * (state.width - 180);
  ctx.fillStyle = state.phase === "night" ? "#e8ecf5" : "#ffd23e";
  ctx.beginPath(); ctx.arc(x, 52, state.phase === "night" ? 20 : 26, 0, Math.PI * 2); ctx.fill();
  if (state.phase === "night") { ctx.fillStyle = "#cdd6ea"; ctx.beginPath(); ctx.arc(x - 7, 46, 5, 0, Math.PI * 2); ctx.fill(); }
}

function drawPine(ctx, x, y, scale, phase) {
  ctx.fillStyle = phase === "night" ? "#16281c" : "#2e6b34";
  ctx.beginPath();
  ctx.moveTo(x, y - 58 * scale); ctx.lineTo(x - 24 * scale, y); ctx.lineTo(x + 24 * scale, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#6b4a2b"; ctx.fillRect(x - 4, y, 8, 12);
}

export function drawResourceNode(ctx, node, time) {
  const sway = Math.sin(time * 1.4 + node.wobble) * 2;
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath(); ctx.ellipse(node.x, node.y + 15, node.radius * 0.95, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (node.type === "tree") {
    ctx.fillStyle = "#6b4a2b"; ctx.fillRect(node.x - 6, node.y - 6, 12, 30);
    ctx.fillStyle = "#3d7d3a";
    ctx.beginPath(); ctx.arc(node.x + sway, node.y - 30, 31, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#4c9147";
    ctx.beginPath(); ctx.arc(node.x - 17 + sway, node.y - 16, 20, 0, Math.PI * 2); ctx.fill();
  } else if (node.type === "resin") {
    drawPine(ctx, node.x, node.y + 16, 1.05, "day");
    ctx.fillStyle = "#e8a91c";
    ctx.beginPath(); ctx.arc(node.x + 8, node.y - 2, 6, 0, Math.PI * 2); ctx.fill();
  } else if (node.type === "rock") {
    ctx.fillStyle = "#8d97a3";
    ctx.beginPath();
    ctx.moveTo(node.x - 22, node.y + 14); ctx.lineTo(node.x - 10, node.y - 14);
    ctx.lineTo(node.x + 12, node.y - 18); ctx.lineTo(node.x + 23, node.y + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#a9b3bf"; ctx.fillRect(node.x - 8, node.y - 12, 14, 6);
  } else if (node.type === "berry") {
    ctx.fillStyle = "#3f7d3c";
    ctx.beginPath(); ctx.arc(node.x, node.y, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c94f7c";
    for (const [ox, oy] of [[-11, -5], [8, -11], [2, 8], [13, 5]]) { ctx.beginPath(); ctx.arc(node.x + ox, node.y + oy, 5.5, 0, Math.PI * 2); ctx.fill(); }
  }
  if (node.hp < node.maxHp) { // harvest progress ring
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(node.x, node.y - 4, node.radius + 7, -Math.PI / 2, -Math.PI / 2 + (node.hp / node.maxHp) * Math.PI * 2); ctx.stroke();
  }
}

export function drawBuilding(ctx, b, time) {
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 17, b.type === "tent" ? 38 : 27, 7, 0, 0, Math.PI * 2); ctx.fill();
  if (b.type === "campfire") {
    ctx.fillStyle = "#7d8590";
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 24, b.y + Math.sin(a) * 14, 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = "#6b4a2b"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(b.x - 16, b.y + 8); ctx.lineTo(b.x + 16, b.y - 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(b.x - 16, b.y - 6); ctx.lineTo(b.x + 16, b.y + 8); ctx.stroke();
    if (b.fuel > 0) {
      const flick = 1 + Math.sin(time * 11 + b.x) * 0.16;
      ctx.fillStyle = "#ff8c42";
      ctx.beginPath(); ctx.ellipse(b.x, b.y - 12 * flick, 11, 19 * flick, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd23e";
      ctx.beginPath(); ctx.ellipse(b.x, b.y - 7 * flick, 6, 11 * flick, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.font = "bold 14px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(`fuel ${Math.ceil(b.fuel)}`, b.x, b.y + 38);
    } else {
      ctx.fillStyle = "#cfd6df"; ctx.font = "bold 14px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("OUT — press E with wood", b.x, b.y + 38);
    }
  } else if (b.type === "fence") {
    ctx.fillStyle = "#8a6136";
    ctx.fillRect(b.x - 24, b.y - 12, 48, 9); ctx.fillRect(b.x - 24, b.y + 3, 48, 9);
    ctx.fillRect(b.x - 22, b.y - 18, 8, 36); ctx.fillRect(b.x + 14, b.y - 18, 8, 36);
  } else if (b.type === "torch") {
    ctx.strokeStyle = "#6b4a2b"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(b.x, b.y + 18); ctx.lineTo(b.x, b.y - 16); ctx.stroke();
    ctx.fillStyle = "#ff8c42";
    ctx.beginPath(); ctx.ellipse(b.x, b.y - 24, 7, 12, 0, 0, Math.PI * 2); ctx.fill();
  } else if (b.type === "tent") {
    ctx.fillStyle = "#c96f2e";
    ctx.beginPath(); ctx.moveTo(b.x - 34, b.y + 20); ctx.lineTo(b.x, b.y - 26); ctx.lineTo(b.x + 34, b.y + 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8a4a1d";
    ctx.beginPath(); ctx.moveTo(b.x - 11, b.y + 20); ctx.lineTo(b.x, b.y - 8); ctx.lineTo(b.x + 11, b.y + 20); ctx.closePath(); ctx.fill();
  }
}

export function drawCreature(ctx, c, time) {
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 17, 32, 8, 0, 0, Math.PI * 2); ctx.fill();
  if (c.kind === "boar") {
    const hx = c.x + Math.cos(c.angle) * 28; const hy = c.y + Math.sin(c.angle) * 12;
    ctx.fillStyle = "#7a5230";
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 33, 21, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#5d3d22"; // dark bristle stripe along the back
    ctx.beginPath(); ctx.ellipse(c.x - 2, c.y - 13, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7a5230";
    ctx.beginPath(); ctx.arc(hx, hy, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7a5230"; // ear
    ctx.beginPath(); ctx.moveTo(hx - 8, hy - 10); ctx.lineTo(hx - 2, hy - 19); ctx.lineTo(hx + 3, hy - 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#96684a"; // snout
    ctx.beginPath(); ctx.arc(hx + Math.cos(c.angle) * 12, hy + Math.sin(c.angle) * 5 + 2, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f5eeda"; // curved tusk
    ctx.beginPath(); ctx.moveTo(hx + 8, hy + 7); ctx.lineTo(hx + 17, hy - 2); ctx.lineTo(hx + 12, hy + 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#1c1c1c"; ctx.beginPath(); ctx.arc(hx + 3, hy - 4, 3.4, 0, Math.PI * 2); ctx.fill();
    if (c.state === "wander") return;
    ctx.fillStyle = "rgba(200,180,150,0.5)"; // charge dust
    ctx.beginPath(); ctx.arc(c.x - Math.cos(c.angle) * 30, c.y + 12, 9 + Math.sin(time * 16) * 2, 0, Math.PI * 2); ctx.fill();
  } else {
    // Shadow wolf: deep purple body, tall ears, glowing red eyes.
    ctx.fillStyle = "#241a3d";
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 34, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(c.x + Math.cos(c.angle) * 30, c.y + Math.sin(c.angle) * 10, 15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(c.x + 14, c.y - 12); ctx.lineTo(c.x + 18, c.y - 24); ctx.lineTo(c.x + 23, c.y - 11); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#241a3d"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(c.x - 24, c.y - 4); ctx.lineTo(c.x - 38, c.y - 12 + Math.sin(time * 6 + c.x) * 3); ctx.stroke();
    ctx.fillStyle = "#ff3b30";
    ctx.beginPath(); ctx.arc(c.x + 34, c.y - 4, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(c.x + 26, c.y - 6, 3.4, 0, Math.PI * 2); ctx.fill();
    if (c.state === "lunge" && c.lungeWarn > 0) { // telegraphed pounce arc
      ctx.strokeStyle = "rgba(255,59,48,0.75)"; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(c.x, c.y);
      ctx.quadraticCurveTo(c.x + Math.cos(c.angle) * 70, c.y + Math.sin(c.angle) * 70 - 26, c.x + Math.cos(c.angle) * 130, c.y + Math.sin(c.angle) * 130);
      ctx.stroke(); ctx.setLineDash([]);
    }
  }
}

export function drawSurvivor(ctx, state, time) {
  const p = state.player;
  const bob = p.moving ? Math.sin(p.walkPhase) * 2.4 : 0;
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 18, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.hurtFlash > 0 ? "#e5484d" : "#31597f"; // coat
  ctx.beginPath(); ctx.arc(p.x, p.y + bob, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f2c79b"; // head
  ctx.beginPath(); ctx.arc(p.x, p.y - 15 + bob, 11.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5b3a22"; ctx.fillRect(p.x - 11.5, p.y - 26 + bob, 23, 7); // cap brim
  ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 7; // the yellow scarf, his signature
  ctx.beginPath(); ctx.arc(p.x, p.y - 5 + bob, 12.5, 0.25, Math.PI - 0.25); ctx.stroke();
  // Stone axe toward the aim; swings in an arc.
  const swing = p.swingTime > 0 ? Math.sin((0.22 - p.swingTime) / 0.22 * Math.PI) * 0.9 : 0;
  const a = p.aimAngle + swing - 0.5;
  const hx = p.x + Math.cos(p.aimAngle) * 15; const hy = p.y + bob + Math.sin(p.aimAngle) * 8;
  ctx.strokeStyle = "#6b4a2b"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(a) * 24, hy + Math.sin(a) * 24); ctx.stroke();
  ctx.fillStyle = "#9aa3ad";
  ctx.beginPath(); ctx.arc(hx + Math.cos(a) * 26, hy + Math.sin(a) * 26, 7, 0, Math.PI * 2); ctx.fill();
  // Little lamp in the other hand: his keeper's light.
  ctx.fillStyle = "#ffd23e";
  ctx.beginPath(); ctx.arc(p.x - Math.cos(p.aimAngle) * 13, p.y + 6 + bob, 4.5, 0, Math.PI * 2); ctx.fill();
}

export function drawDropsAndParticles(ctx, state, time) {
  for (const d of state.drops) {
    const bobY = Math.sin(time * 5 + d.x) * 3;
    ctx.fillStyle = d.color;
    ctx.beginPath(); ctx.arc(d.x, d.y + bobY, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(d.x, d.y + bobY, 11 + Math.sin(time * 5 + d.x) * 1.6, 0, Math.PI * 2); ctx.stroke();
  }
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.t / pt.life);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
    ctx.globalAlpha = 1;
  }
}

// A soft vignette darkens the corners so the lit center of the hollow —
// the survivor and his fire — pulls the eye in every screenshot.
export function drawVignette(ctx, state) {
  const g = ctx.createRadialGradient(state.width / 2, state.height / 2, state.height * 0.42, state.width / 2, state.height / 2, state.height * 0.98);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.20)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, state.width, state.height);
}

// Night darkness with firelight holes, plus a small lamp glow at the player.
export function drawLightRadius(ctx, state) {
  if (state.phase === "day") return;
  const darkness = state.phase === "dusk" ? 0.34 : 0.78;
  if (!lightCanvas) lightCanvas = document.createElement("canvas");
  lightCanvas.width = state.width; lightCanvas.height = state.height;
  const lc = lightCanvas.getContext("2d");
  lc.clearRect(0, 0, state.width, state.height);
  lc.fillStyle = `rgba(5,8,26,${darkness})`;
  lc.fillRect(0, 0, state.width, state.height);
  lc.globalCompositeOperation = "destination-out";
  const cut = (x, y, r, strength) => {
    const g = lc.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${strength})`); g.addColorStop(1, "rgba(0,0,0,0)");
    lc.fillStyle = g; lc.beginPath(); lc.arc(x, y, r, 0, Math.PI * 2); lc.fill();
  };
  for (const b of state.buildings) {
    const recipe = RECIPES[b.type];
    if (recipe && recipe.lightRadius && (b.type !== "campfire" || b.fuel > 0)) cut(b.x, b.y, recipe.lightRadius, 0.96);
  }
  cut(state.player.x, state.player.y, 74, 0.8);
  lc.globalCompositeOperation = "source-over";
  ctx.drawImage(lightCanvas, 0, 0);
  // Warm tint inside campfire light.
  for (const b of state.buildings) {
    if (b.type === "campfire" && b.fuel > 0) {
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, RECIPES.campfire.lightRadius);
      g.addColorStop(0, "rgba(255,150,50,0.20)"); g.addColorStop(1, "rgba(255,150,50,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, RECIPES.campfire.lightRadius, 0, Math.PI * 2); ctx.fill();
    }
  }
}
