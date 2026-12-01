// Keyboard and mouse input: WASD/arrows move, mouse aims, click swings or
// places a building, E interacts, Q eats, 1-5 select, B builds, Space rolls.

export function attachInput(state, canvas, handlers) {
  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) event.preventDefault();
    state.keys.add(event.code);
    if (event.code === "Space") handlers.onRoll();
    else if (event.code === "KeyE") handlers.onInteract();
    else if (event.code === "KeyQ") handlers.onEat();
    else if (event.code === "KeyB") handlers.onToggleBuild();
    else if (event.code === "KeyP") handlers.onTogglePause();
    else if (event.code === "KeyM") handlers.onToggleMute();
    else if (event.code === "KeyS") handlers.onScreenshot();
    else if (event.code === "KeyR" && (state.gameOver || state.victory)) handlers.onRestart();
    else if (event.code.startsWith("Digit")) {
      const n = Number(event.code.slice(5));
      if (n >= 1 && n <= 5) handlers.onNumberKey(n);
    }
  });
  window.addEventListener("keyup", (event) => state.keys.delete(event.code));
  canvas.addEventListener("mousemove", (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    state.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener("mousedown", (event) => {
    state.mouse.down = true;
    handlers.onPrimaryAction();
  });
  window.addEventListener("mouseup", () => { state.mouse.down = false; });
}
