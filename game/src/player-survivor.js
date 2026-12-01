// The survivor: a lamp-keeper with a yellow scarf. Moves with WASD, aims with
// the mouse, swings a stone axe, rolls with Space, and slowly gets hungry.

export function createSurvivor(x, y) {
  return {
    x, y, radius: 16, speed: 175,
    health: 100, hunger: 100,
    aimAngle: 0, swingTime: 0, swingCooldown: 0, rollTime: 0, rollCooldown: 0,
    hurtFlash: 0, hasAxe: true, walkPhase: 0, moving: false,
  };
}

// Moves the survivor from the pressed keys; Space starts a short roll with
// invulnerability frames in the facing direction.
export function moveSurvivor(state, dt) {
  const p = state.player;
  const keys = state.keys;
  let dx = 0; let dy = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp")) dy -= 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) dy += 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) dx -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) dx += 1;
  const len = Math.hypot(dx, dy) || 1;
  p.moving = dx !== 0 || dy !== 0;

  if (p.rollTime > 0) {
    p.rollTime -= dt;
    p.x += Math.cos(p.aimAngle) * 420 * dt;
    p.y += Math.sin(p.aimAngle) * 420 * dt;
  } else if (p.moving) {
    p.x += (dx / len) * p.speed * dt;
    p.y += (dy / len) * p.speed * dt;
    p.walkPhase += dt * 10;
  }
  p.x = Math.max(30, Math.min(state.width - 30, p.x));
  p.y = Math.max(120, Math.min(state.height - 90, p.y));

  p.aimAngle = Math.atan2(state.mouse.y - p.y, state.mouse.x - p.x);
  p.swingTime = Math.max(0, p.swingTime - dt);
  p.swingCooldown = Math.max(0, p.swingCooldown - dt);
  p.rollCooldown = Math.max(0, p.rollCooldown - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
}

export function startRoll(state) {
  const p = state.player;
  if (p.rollCooldown <= 0 && p.rollTime <= 0) { p.rollTime = 0.22; p.rollCooldown = 0.8; }
}

// Starts an axe swing; the main loop applies its hit once per swing.
export function swingAxe(state) {
  const p = state.player;
  if (p.swingCooldown > 0) return false;
  p.swingTime = 0.22; p.swingCooldown = 0.38;
  return true;
}

export function takeDamage(state, amount) {
  const p = state.player;
  if (p.rollTime > 0 || state.gameOver) return;
  p.health = Math.max(0, p.health - amount);
  p.hurtFlash = 0.25;
  if (p.health <= 0) state.gameOver = true;
}

// Hunger drains all the time, faster at night; starving costs health.
// A lit campfire nearby slowly restores health: safety traded against hunger.
export function updateSurvivorNeeds(state, dt, nearWarmFire) {
  const p = state.player;
  p.hunger = Math.max(0, p.hunger - dt * (state.phase === "night" ? 0.5 : 0.35));
  if (p.hunger <= 0) p.health = Math.max(0, p.health - dt * 1);
  if (p.health <= 0) state.gameOver = true;
  if (nearWarmFire && p.health > 0) p.health = Math.min(100, p.health + dt * 1);
}
