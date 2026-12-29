/**
 * Main game loop, responsive DPR canvas sizing, HUD controller,
 * and reusable StateMachine wiring.
 */
class UIController {
  constructor() {
    this.overlay = document.getElementById("uiOverlay");
    this.playHud = document.getElementById("playHud");
    this.harmonyWrap = document.getElementById("harmonyBarWrap");
    this.harmonyFill = document.getElementById("harmonyFill");
    this.harmonyPct = document.getElementById("harmonyPct");
    this.levelBadge = document.getElementById("levelBadge");
    this.timerBox = document.getElementById("timerBox");
    this.timerValue = document.getElementById("timerValue");
    this.scoreValue = document.getElementById("scoreValue");
    this.comboValue = document.getElementById("comboValue");
    this.targetValue = document.getElementById("targetValue");
    this.dialValue = document.getElementById("dialValue");
    this.dialReadout = this.dialValue.closest(".dial-readout");
    this.motorABadge = document.getElementById("motorABadge");
    this.motorBBadge = document.getElementById("motorBBadge");
    this.rewardToast = document.getElementById("rewardToast");
    this.toastTimer = null;
  }

  showToast(message, durationMs = 1800) {
    this.rewardToast.textContent = message;
    this.rewardToast.classList.remove("hidden");
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.rewardToast.classList.add("hidden");
    }, durationMs);
  }

  setOverlay(html, handlers = {}) {
    this.overlay.innerHTML = html;
    this.overlay.querySelectorAll("[data-action]").forEach((el) => {
      const action = el.dataset.action;
      if (handlers[action]) {
        el.addEventListener("click", handlers[action]);
      }
    });
  }

  clearOverlay() {
    this.overlay.innerHTML = "";
  }

  showPlayHud(visible) {
    this.playHud.classList.toggle("hidden", !visible);
    this.harmonyWrap.classList.toggle("hidden", !visible);
    if (!visible) {
      this.levelBadge.textContent = "Clockmaker's Attic";
    }
  }

  updatePlayHud({ levelName, dial, target, timeLeft, harmony, inZone, score = 0, combo = 1, motorAStatus = "incorrect", motorBStatus = "incorrect" }) {
    this.levelBadge.textContent = levelName;
    this.timerValue.textContent = `${Math.ceil(timeLeft)}s`;
    this.timerBox.classList.toggle("urgent", timeLeft <= 10);
    this.scoreValue.textContent = `${Math.floor(score)}`;
    this.comboValue.textContent = `x${combo}`;
    this.targetValue.textContent = `${Math.round(target * 100)}%`;
    this.dialValue.textContent = `${Math.round(dial * 100)}%`;
    this.dialReadout.classList.toggle("in-zone", Boolean(inZone));

    this._setMotorBadge(this.motorABadge, "A", motorAStatus);
    this._setMotorBadge(this.motorBBadge, "B", motorBStatus);

    const pct = Math.round(harmony * 100);
    this.harmonyFill.style.width = `${pct}%`;
    this.harmonyPct.textContent = `${pct}%`;
  }

  _setMotorBadge(el, label, status) {
    el.classList.remove("correct", "near", "incorrect");
    el.classList.add(status);
    const short = status === "correct" ? "OK" : status === "near" ? "NEAR" : "OFF";
    el.textContent = `${label}: ${short}`;
  }
}

class Game {
  constructor() {
    this.canvas = document.getElementById("sceneCanvas");
    this.ctx = this.canvas.getContext("2d");
    this.pauseBtn = document.getElementById("pauseBtn");

    this.input = new InputManager(this.canvas);
    this.scene = new ClockmakerAtticScene();
    this.ui = new UIController();

    this.currentLevelIndex = 0;
    this.unlockedLevel = 0;

    this.machine = new StateMachine(this);
    this.machine.register(new MenuState(this.machine));
    this.machine.register(new LevelSelectState(this.machine));
    this.machine.register(new InstructionsState(this.machine));
    this.machine.register(new PlayState(this.machine));
    this.machine.register(new PauseState(this.machine));
    this.machine.register(new WinState(this.machine));
    this.machine.register(new LoseState(this.machine));

    this.lastTimestamp = 0;
    this.rafId = null;

    this._bindUI();
    this._handleResize();
    window.addEventListener("resize", () => this._handleResize());

    this.machine.transition("menu");
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  _bindUI() {
    this.pauseBtn.addEventListener("click", () => {
      if (this.machine.current && this.machine.current.name === "play") {
        this.machine.transition("pause");
      } else if (this.machine.current && this.machine.current.name === "pause") {
        this.machine.transition("play");
      }
    });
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
    this.machine.update(dt, this.input);
    this.machine.render(this.ctx);
    this.input.endFrame();

    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new Game();
});
