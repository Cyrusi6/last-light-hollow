// Day/night cycle for Last Light Hollow.
// One full cycle lasts 180 seconds: 90s of day, 30s of dusk warning, 60s of night.
// The phase drives the sky colours, the light level and when shadow wolves may spawn.

export const DAY_LENGTH_SECONDS = 90;
export const DUSK_LENGTH_SECONDS = 30;
export const NIGHT_LENGTH_SECONDS = 60;
export const CYCLE_LENGTH_SECONDS = DAY_LENGTH_SECONDS + DUSK_LENGTH_SECONDS + NIGHT_LENGTH_SECONDS;

// Returns "day", "dusk" or "night" for a position inside the cycle.
export function phaseAt(cycleTime) {
  if (cycleTime < DAY_LENGTH_SECONDS) return "day";
  if (cycleTime < DAY_LENGTH_SECONDS + DUSK_LENGTH_SECONDS) return "dusk";
  return "night";
}

// Seconds left inside the current phase.
export function phaseTimeLeft(cycleTime) {
  const phase = phaseAt(cycleTime);
  if (phase === "day") return DAY_LENGTH_SECONDS - cycleTime;
  if (phase === "dusk") return DAY_LENGTH_SECONDS + DUSK_LENGTH_SECONDS - cycleTime;
  return CYCLE_LENGTH_SECONDS - cycleTime;
}

// 1.0 in full daylight, about 0.55 at dusk, 0.12 deep in the night.
export function lightLevelAt(cycleTime) {
  const phase = phaseAt(cycleTime);
  if (phase === "day") return 1;
  if (phase === "dusk") {
    const t = (cycleTime - DAY_LENGTH_SECONDS) / DUSK_LENGTH_SECONDS;
    return 1 - 0.45 * t;
  }
  const t = (cycleTime - DAY_LENGTH_SECONDS - DUSK_LENGTH_SECONDS) / NIGHT_LENGTH_SECONDS;
  return 0.55 - 0.43 * Math.min(1, t * 1.6);
}

// Advances the clock; returns true when a new day begins (a night was survived).
export function advanceDayNightClock(state, dt) {
  state.cycleTime += dt;
  if (state.cycleTime >= CYCLE_LENGTH_SECONDS) {
    state.cycleTime -= CYCLE_LENGTH_SECONDS;
    state.dayCount += 1;
    return true;
  }
  return false;
}

// Sky colours for each phase, blended by the renderer.
export function skyColorsFor(phase) {
  if (phase === "day") return { top: "#79bfe8", bottom: "#cfeec9", ground: "#69a856", groundDark: "#598f47" };
  if (phase === "dusk") return { top: "#5b4a8a", bottom: "#f2a65e", ground: "#5d8148", groundDark: "#4c6c3b" };
  return { top: "#0d1531", bottom: "#23355e", ground: "#2c4630", groundDark: "#223826" };
}
