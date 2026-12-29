/**
 * Reusable game state machine and all core game states:
 * menu, levelSelect, instructions, play, pause, win, lose.
 */

const LEVELS = [
  {
    id: 1,
    name: "Attic Beginner",
    description: "One potentiometer, two stationary motors, wide target, and generous time.",
    target: 0.5,
    tolerance: 0.16,
    duration: 60,
    fillRate: 0.48,
    driftSpeed: 0,
    driftAmp: 0,
  },
  {
    id: 2,
    name: "Dawn Chime",
    description: "Changing target tempo with stricter accuracy and a shorter clock.",
    target: 0.42,
    tolerance: 0.1,
    duration: 42,
    fillRate: 0.36,
    driftSpeed: 0.35,
    driftAmp: 0.1,
  },
  {
    id: 3,
    name: "Noon Gears",
    description: "A steady pendulum with a slow harmonic drift.",
    target: 0.62,
    tolerance: 0.09,
    duration: 40,
    fillRate: 0.34,
    driftSpeed: 0.45,
    driftAmp: 0.12,
  },
  {
    id: 4,
    name: "Midnight Grand",
    description: "Fast, restless chimework. Keep pace until harmony peaks.",
    target: 0.5,
    tolerance: 0.075,
    duration: 38,
    fillRate: 0.3,
    driftSpeed: 0.85,
    driftAmp: 0.24,
  },
  {
    id: 5,
    name: "Multi-Node Relay",
    description: "Selectable circuit points (A/B/C/D), tighter target, and a short timer.",
    target: 0.72,
    tolerance: 0.06,
    duration: 28,
    fillRate: 0.32,
    driftSpeed: 1.05,
    driftAmp: 0.22,
    nodes: [0.0, 1.8, 3.4, 5.0],
  },
  {
    id: 6,
    name: "Grand Belfry",
    description: "Larger attic with moving cuckoo weights, blocked routes, and hazard warnings.",
    target: 0.56,
    tolerance: 0.07,
    duration: 38,
    fillRate: 0.28,
    driftSpeed: 1.2,
    driftAmp: 0.28,
    nodes: [0.0, 1.5, 3.2, 5.0],
    hazards: {
      movingWeights: true,
      blockedRoutes: ["B-C"],
      warning: "⚠ Watch moving cuckoo weights! Route B–C is blocked.",
    },
  },
  {
    id: 7,
    name: "Master Escapement",
    description: "Hard precision level: sequential calibration, tight ±3.8% range, short timer, and independent weights.",
    target: 0.64,
    tolerance: 0.038,
    duration: 28,
    fillRate: 0.22,
    driftSpeed: 1.15,
    driftAmp: 0.24,
    nodes: [0.0, 1.25, 2.5, 3.75, 5.0],
    sequentialCalibration: true,
    hazards: {
      movingWeights: true,
      independentWeights: true,
      warning: "⚠ HARD: Independent weight cycles! Hold Motor A then Motor B within ±3.8%.",
    },
  },
];

class GameState {
  constructor(name, machine) {
    this.name = name;
    this.machine = machine;
  }

  enter() {}
  exit() {}
  update() {}
  render() {}
}

class StateMachine {
  constructor(game) {
    this.game = game;
    this.states = new Map();
    this.current = null;
  }

  register(state) {
    this.states.set(state.name, state);
  }

  transition(name, params = {}) {
    const next = this.states.get(name);
    if (!next) {
      throw new Error(`Unknown game state: ${name}`);
    }
    if (this.current) {
      this.current.exit(next.name);
    }
    const prevName = this.current ? this.current.name : null;
    this.current = next;
    this.current.enter(prevName, params);
  }

  update(dt, input) {
    if (this.current) {
      this.current.update(dt, input);
    }
  }

  render(ctx) {
    if (this.current) {
      this.current.render(ctx);
    }
  }
}

class MenuState extends GameState {
  constructor(machine) {
    super("menu", machine);
  }

  enter() {
    const { ui, scene } = this.machine.game;
    scene.targetZone = null;
    ui.showPlayHud(false);
    ui.setOverlay(`
      <div class="panel">
        <p class="eyebrow">Clockmaker's Attic</p>
        <h2>Cuckoo Potentiometer</h2>
        <p class="copy">Tune the brass potentiometer knob to harmonize the attic clockwork before the chime runs out.</p>
        <div class="btn-group">
          <button class="btn primary" data-action="play">Play</button>
          <button class="btn" data-action="levels">Level Select</button>
          <button class="btn" data-action="instructions">Instructions</button>
        </div>
      </div>
    `, {
      play: () => this.machine.transition("play", { levelIndex: this.machine.game.currentLevelIndex }),
      levels: () => this.machine.transition("levelSelect"),
      instructions: () => this.machine.transition("instructions"),
    });
  }

  update(dt, input) {
    this.machine.game.scene.update(dt, input, false);
    if (input.wasKeyJustPressed("Enter")) {
      this.machine.transition("play", { levelIndex: this.machine.game.currentLevelIndex });
    }
  }

  render(ctx) {
    this.machine.game.scene.render(ctx);
  }
}

class LevelSelectState extends GameState {
  constructor(machine) {
    super("levelSelect", machine);
  }

  enter() {
    const { ui, scene, unlockedLevel } = this.machine.game;
    scene.targetZone = null;
    ui.showPlayHud(false);

    const cards = LEVELS.map((level, idx) => {
      const locked = idx > unlockedLevel;
      return `
        <button class="level-card ${locked ? "locked" : ""}" data-action="start-${idx}" ${locked ? "disabled" : ""}>
          <span class="level-num">Level ${level.id}</span>
          <strong>${level.name}</strong>
          <span class="level-desc">${level.description}</span>
          <span class="level-meta">${level.duration}s &middot; &plusmn;${Math.round(level.tolerance * 100)}%</span>
        </button>
      `;
    }).join("");

    const handlers = {
      back: () => this.machine.transition("menu"),
    };
    LEVELS.forEach((_, idx) => {
      handlers[`start-${idx}`] = () => this.machine.transition("play", { levelIndex: idx });
    });

    ui.setOverlay(`
      <div class="panel wide">
        <p class="eyebrow">Choose a Clock</p>
        <h2>Level Select</h2>
        <div class="level-grid">${cards}</div>
        <div class="btn-row">
          <button class="btn" data-action="back">Back to Menu</button>
        </div>
      </div>
    `, handlers);
  }

  update(dt, input) {
    this.machine.game.scene.update(dt, input, false);
    if (input.wasKeyJustPressed("Escape")) {
      this.machine.transition("menu");
    }
  }

  render(ctx) {
    this.machine.game.scene.render(ctx);
  }
}

class InstructionsState extends GameState {
  constructor(machine) {
    super("instructions", machine);
  }

  enter() {
    const { ui, scene } = this.machine.game;
    scene.targetZone = null;
    ui.showPlayHud(false);
    ui.setOverlay(`
      <div class="panel">
        <p class="eyebrow">How to Play</p>
        <h2>Instructions</h2>
        <ul class="instructions-list">
          <li><strong>Wiper Movement:</strong> Drag the brass wiper, click the track, scroll, or press <strong>&larr; / &rarr;</strong> (<strong>A / D</strong>). Hold <strong>Shift</strong> for fine control, or press <strong>Home / End</strong> to jump to 0% / 100%.</li>
          <li><strong>Voltage Reading:</strong> The two-node divider splits <strong>5.0 V</strong> across <strong>R1</strong> and <strong>R2</strong>. Watch <strong>Vout</strong> above the wiper as it updates in real time.</li>
          <li><strong>Motor Calibration:</strong> Match both motors to their target voltage. Green (<strong>OK</strong>) spins smoothly, amber (<strong>NEAR</strong>) pulses slowly, and red (<strong>OFF</strong>) stalls.</li>
          <li><strong>Clean Passes:</strong> Hold both motors inside the green target band for <strong>2.2s</strong> without slipping out to earn a <strong>Clean Pass</strong> bonus.</li>
          <li><strong>Combo Multiplier:</strong> Each consecutive Clean Pass boosts your combo (up to <strong>x5</strong>), multiplying your score gain.</li>
          <li><strong>Timer Bonuses:</strong> Every Clean Pass adds <strong>+5s</strong> to the countdown clock, helping you finish higher levels.</li>
        </ul>
        <div class="btn-row">
          <button class="btn primary" data-action="back">Back to Menu</button>
        </div>
      </div>
    `, {
      back: () => this.machine.transition("menu"),
    });
  }

  update(dt, input) {
    this.machine.game.scene.update(dt, input, false);
    if (input.wasKeyJustPressed("Escape")) {
      this.machine.transition("menu");
    }
  }

  render(ctx) {
    this.machine.game.scene.render(ctx);
  }
}

class PlayState extends GameState {
  constructor(machine) {
    super("play", machine);
    this.elapsed = 0;
    this.harmony = 0;
    this.timeLeft = 45;
    this.currentTarget = 0.5;
    this.score = 0;
    this.combo = 1;
    this.bestCombo = 1;
    this.inZoneTime = 0;
    this.streakTime = 0;
    this.cleanPasses = 0;
    this.wasInZone = false;
    this.calibrationStep = 0;
    this.calibrationSteps = null;
  }

  enter(prevName, params = {}) {
    const game = this.machine.game;
    if (typeof params.levelIndex === "number") {
      game.currentLevelIndex = params.levelIndex;
    }

    const level = LEVELS[game.currentLevelIndex];
    if (prevName !== "pause") {
      this.elapsed = 0;
      this.harmony = 0;
      this.timeLeft = level.duration;
      this.currentTarget = level.target;
      this.score = 0;
      this.combo = 1;
      this.bestCombo = 1;
      this.inZoneTime = 0;
      this.streakTime = 0;
      this.cleanPasses = 0;
      this.wasInZone = false;
      this.calibrationStep = 0;
      this.calibrationSteps = level.sequentialCalibration
        ? [
            { label: "Motor A", target: 0.32, hold: 2.2 },
            { label: "Motor B", target: 0.72, hold: 2.2 },
          ]
        : null;
      game.scene.potValue = 0.5;
      game.scene.independentWeights = Boolean(level.hazards && level.hazards.independentWeights);
      if (Array.isArray(level.nodes) && level.nodes.length >= 2) {
        game.scene.pot.setNodes(level.nodes);
      } else {
        game.scene.pot.setNodes([0.0, 5.0]);
      }
    }

    game.ui.clearOverlay();
    game.ui.showPlayHud(true);
    game.ui.updatePlayHud({
      levelName: `${level.id}. ${level.name}`,
      dial: game.scene.potValue,
      target: this.currentTarget,
      timeLeft: this.timeLeft,
      harmony: this.harmony,
      inZone: false,
      score: this.score,
      combo: this.combo,
      motorAStatus: game.scene.motorA.status,
      motorBStatus: game.scene.motorB.status,
    });
  }

  update(dt, input) {
    if (input.wasKeyJustPressed("Space") || input.wasKeyJustPressed("Escape")) {
      this.machine.transition("pause");
      return;
    }

    const game = this.machine.game;
    const level = LEVELS[game.currentLevelIndex];

    this.elapsed += dt;
    this.timeLeft = Math.max(0, this.timeLeft - dt);

    // Optional harmonic drift on higher levels, or ordered multi-step target
    const activeStep = this.calibrationSteps ? this.calibrationSteps[this.calibrationStep] : null;
    const baseTarget = activeStep ? activeStep.target : level.target;
    const drift = activeStep ? 0 : level.driftAmp * Math.sin(this.elapsed * level.driftSpeed);
    this.currentTarget = Math.max(0.12, Math.min(0.88, baseTarget + drift));
    game.scene.targetZone = { target: this.currentTarget, tolerance: level.tolerance };

    // Sync motor target voltages with current level target
    const targetV = this.currentTarget * game.scene.pot.vB;
    const tolV = level.tolerance * game.scene.pot.vB;
    game.scene.motorA.targetVoltage = targetV;
    game.scene.motorA.tolerance = tolV;
    game.scene.motorA.nearTolerance = tolV * 2.2;
    game.scene.motorB.targetVoltage = game.scene.pot.vB - targetV;
    game.scene.motorB.tolerance = tolV;
    game.scene.motorB.nearTolerance = tolV * 2.2;

    game.scene.update(dt, input, false);

    const diff = Math.abs(game.scene.potValue - this.currentTarget);
    const inZone = diff <= level.tolerance;

    if (inZone) {
      this.harmony = Math.min(1, this.harmony + level.fillRate * dt);
      this.score += 45 * this.combo * dt;
      this.inZoneTime += dt;
      this.streakTime += dt;
      this.wasInZone = true;

      // Ordered multi-step calibration validation
      if (activeStep && this.streakTime >= activeStep.hold) {
        this.streakTime = 0;
        if (this.calibrationStep + 1 < this.calibrationSteps.length) {
          this.calibrationStep += 1;
          game.ui.showToast(`Step ${this.calibrationStep}/${this.calibrationSteps.length} verified! Next: ${this.calibrationSteps[this.calibrationStep].label}`);
        } else {
          this.harmony = 1;
        }
      } else if (!activeStep && this.streakTime >= 2.2) {
        // Stable target calibration & clean-pass detection (2.2s uninterrupted hold)
        this.streakTime = 0;
        this.cleanPasses += 1;
        this.combo = Math.min(5, this.combo + 1);
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        const bonus = 150 * this.combo;
        // Balanced timer reward: shorter on harder levels, slightly tapered at high streaks
        const baseExt = level.id <= 2 ? 4 : 3;
        const timeExt = Math.max(2, baseExt - Math.floor((this.cleanPasses - 1) / 3));
        this.score += bonus;
        this.timeLeft = Math.min(level.duration + 15, this.timeLeft + timeExt);
        game.ui.showToast(`Clean Pass #${this.cleanPasses}! +${bonus} pts & +${timeExt}s`);
      }
    } else {
      this.harmony = Math.max(0, this.harmony - 0.1 * dt);
      if (this.wasInZone) {
        if (this.combo > 1) {
          game.ui.showToast("Combo broken — re-center in the green band", 1200);
        }
        this.streakTime = 0;
        this.combo = 1;
        this.wasInZone = false;
      }
    }

    const stepLabel = this.calibrationSteps
      ? ` — Step ${this.calibrationStep + 1}/${this.calibrationSteps.length}: ${this.calibrationSteps[this.calibrationStep].label}`
      : "";

    game.ui.updatePlayHud({
      levelName: `${level.id}. ${level.name}${stepLabel}`,
      dial: game.scene.potValue,
      target: this.currentTarget,
      timeLeft: this.timeLeft,
      harmony: this.harmony,
      inZone,
      score: this.score,
      combo: this.combo,
      motorAStatus: game.scene.motorA.status,
      motorBStatus: game.scene.motorB.status,
    });

    const accuracy = this.elapsed > 0 ? Math.round((this.inZoneTime / this.elapsed) * 100) : 0;

    if (this.harmony >= 1) {
      const timeBonus = Math.ceil(this.timeLeft) * 10;
      this.score += timeBonus;
      game.unlockedLevel = Math.min(LEVELS.length - 1, Math.max(game.unlockedLevel, game.currentLevelIndex + 1));
      this.machine.transition("win", {
        levelIndex: game.currentLevelIndex,
        timeLeft: this.timeLeft,
        elapsed: this.elapsed,
        accuracy,
        score: Math.floor(this.score),
        combo: this.bestCombo,
        cleanPasses: this.cleanPasses,
      });
    } else if (this.timeLeft <= 0) {
      this.machine.transition("lose", {
        levelIndex: game.currentLevelIndex,
        harmony: this.harmony,
        elapsed: this.elapsed,
        accuracy,
        score: Math.floor(this.score),
        combo: this.bestCombo,
      });
    }
  }

  render(ctx) {
    this.machine.game.scene.render(ctx);
  }
}

class PauseState extends GameState {
  constructor(machine) {
    super("pause", machine);
  }

  enter() {
    const { ui } = this.machine.game;
    ui.setOverlay(`
      <div class="panel">
        <p class="eyebrow">Clock Stopped</p>
        <h2>Paused</h2>
        <div class="btn-group">
          <button class="btn primary" data-action="resume">Resume</button>
          <button class="btn" data-action="restart">Restart Level</button>
          <button class="btn" data-action="menu">Main Menu</button>
        </div>
      </div>
    `, {
      resume: () => this.machine.transition("play"),
      restart: () => this.machine.transition("play", { levelIndex: this.machine.game.currentLevelIndex }),
      menu: () => this.machine.transition("menu"),
    });
  }

  update(dt, input) {
    this.machine.game.scene.update(dt, input, true);
    if (input.wasKeyJustPressed("Space") || input.wasKeyJustPressed("Escape")) {
      this.machine.transition("play");
    }
  }

  render(ctx) {
    this.machine.game.scene.render(ctx);
  }
}

class WinState extends GameState {
  constructor(machine) {
    super("win", machine);
  }

  enter(prevName, params = {}) {
    const game = this.machine.game;
    const idx = typeof params.levelIndex === "number" ? params.levelIndex : game.currentLevelIndex;
    const level = LEVELS[idx];
    const hasNext = idx + 1 < LEVELS.length;
    const timeBonus = Math.ceil(params.timeLeft || 0);
    const acc = params.accuracy || 0;
    const grade = acc >= 90 && (params.combo || 1) >= 2 ? "S" : acc >= 75 ? "A" : acc >= 55 ? "B" : "C";

    const eyebrow = hasNext ? `Harmony Restored &middot; Grade ${grade}` : `Final Victory &middot; Grade ${grade}`;
    const heading = hasNext ? "Level Complete!" : "Master Clockmaker!";

    game.ui.showPlayHud(false);
    game.ui.setOverlay(`
      <div class="panel">
        <p class="eyebrow">${eyebrow}</p>
        <h2>${heading}</h2>
        <p class="copy">${level.name} chimed in sync in <strong>${Math.round(params.elapsed || 0)}s</strong> (${timeBonus}s time bonus).<br/>Grade: <strong>${grade}</strong> &middot; Accuracy: <strong>${acc}%</strong> &middot; Score: <strong>${params.score || 0}</strong> &middot; Best Combo: <strong>x${params.combo || 1}</strong> &middot; Clean Passes: <strong>${params.cleanPasses || 0}</strong></p>
        <div class="btn-group">
          ${hasNext ? `<button class="btn primary" data-action="next">Next Level</button>` : ""}
          <button class="btn ${hasNext ? "" : "primary"}" data-action="replay">Replay Level</button>
          <button class="btn" data-action="restart">Restart Game</button>
          <button class="btn" data-action="levels">Level Select</button>
          <button class="btn" data-action="menu">Main Menu</button>
        </div>
      </div>
    `, {
      next: () => this.machine.transition("play", { levelIndex: idx + 1 }),
      replay: () => this.machine.transition("play", { levelIndex: idx }),
      restart: () => this.machine.transition("play", { levelIndex: 0 }),
      levels: () => this.machine.transition("levelSelect"),
      menu: () => this.machine.transition("menu"),
    });
  }

  update(dt, input) {
    this.machine.game.scene.update(dt, input, false);
  }

  render(ctx) {
    this.machine.game.scene.render(ctx);
  }
}

class LoseState extends GameState {
  constructor(machine) {
    super("lose", machine);
  }

  enter(prevName, params = {}) {
    const game = this.machine.game;
    const idx = typeof params.levelIndex === "number" ? params.levelIndex : game.currentLevelIndex;
    const level = LEVELS[idx];
    const pct = Math.round((params.harmony || 0) * 100);

    game.ui.showPlayHud(false);
    game.ui.setOverlay(`
      <div class="panel">
        <p class="eyebrow">Out of Time</p>
        <h2>Clock Out of Sync</h2>
        <p class="copy">${level.name} reached <strong>${pct}%</strong> harmony in <strong>${Math.round(params.elapsed || 0)}s</strong>.<br/>Accuracy: <strong>${params.accuracy || 0}%</strong> &middot; Final Score: <strong>${params.score || 0}</strong> &middot; Best Combo: <strong>x${params.combo || 1}</strong></p>
        <div class="btn-group">
          <button class="btn primary" data-action="retry">Try Again</button>
          <button class="btn" data-action="levels">Level Select</button>
          <button class="btn" data-action="menu">Main Menu</button>
        </div>
      </div>
    `, {
      retry: () => this.machine.transition("play", { levelIndex: idx }),
      levels: () => this.machine.transition("levelSelect"),
      menu: () => this.machine.transition("menu"),
    });
  }

  update(dt, input) {
    this.machine.game.scene.update(dt, input, true);
  }

  render(ctx) {
    this.machine.game.scene.render(ctx);
  }
}
