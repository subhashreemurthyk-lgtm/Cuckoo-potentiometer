/**
 * Main game loop, responsive DPR canvas sizing, and HUD wiring.
 */
class Game {
  constructor() {
    this.canvas = document.getElementById("sceneCanvas");
    this.ctx = this.canvas.getContext("2d");
    this.pauseBtn = document.getElementById("pauseBtn");
    this.dialValueEl = document.getElementById("dialValue");

    this.input = new InputManager(this.canvas);
    this.scene = new ClockmakerAtticScene();

    this.isPaused = false;
    this.lastTimestamp = 0;
    this.rafId = null;

    this._bindUI();
    this._handleResize();
    window.addEventListener("resize", () => this._handleResize());

    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  _bindUI() {
    this.pauseBtn.addEventListener("click", () => this.togglePause());
  }

  togglePause() {
    this.isPaused = !this.isPaused;
    this.pauseBtn.textContent = this.isPaused ? "Resume" : "Pause";
  }

  _handleResize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.scene.resize(width, height);
  }

  _loop(timestamp) {
    if (!this.lastTimestamp) this.lastTimestamp = timestamp;
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;

    // Clamp delta time to avoid huge jumps after tab switching
    const dt = Math.min(rawDt, 0.05);

    this.input.updateFrameDeltas();

    if (this.input.wasKeyJustPressed("Space")) {
      this.togglePause();
    }

    this.scene.update(dt, this.input, this.isPaused);
    this.scene.render(this.ctx);

    this.dialValueEl.textContent = `${Math.round(this.scene.potValue * 100)}%`;
    this.input.endFrame();

    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new Game();
});
