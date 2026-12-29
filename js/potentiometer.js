/**
 * Interactive two-node linear potentiometer with a movable wiper,
 * accurate voltage division, and mouse, touch, and keyboard controls.
 *
 * Voltage division formula:
 *   R1 = R_total * t            (resistance from Node A to wiper)
 *   R2 = R_total * (1 - t)      (resistance from wiper to Node B)
 *   V_out = V_A + (V_B - V_A) * t
 */
class TwoNodePotentiometer {
  constructor(options = {}) {
    this.vA = options.vA ?? 0.0; // Node A voltage (V)
    this.vB = options.vB ?? 5.0; // Node B voltage (V)
    this.totalResistance = options.totalResistance ?? 10000; // 10 kΩ
    this.t = options.initialPosition ?? 0.5; // Wiper position in [0, 1]

    // Optional multi-node routing table (e.g. [0.0, 1.8, 3.4, 5.0])
    this.nodes = options.nodes ?? [this.vA, this.vB];
    this.nodeALabel = "A";
    this.nodeBLabel = this.nodes.length > 2 ? String.fromCharCode(64 + this.nodes.length) : "B";
    this.selectedLowIndex = 0;
    this.selectedHighIndex = this.nodes.length - 1;

    // Layout geometry (updated on resize)
    this.x = 0;
    this.y = 0;
    this.trackWidth = 320;
    this.scale = 1;

    // Interaction state
    this.dragging = false;
    this.hovering = false;
  }

  setLayout(centerX, centerY, trackWidth, scale = 1) {
    this.x = centerX;
    this.y = centerY;
    this.trackWidth = trackWidth;
    this.scale = scale;
  }

  setNodes(nodes) {
    if (!Array.isArray(nodes) || nodes.length < 2) return;
    this.nodes = nodes.slice();
    this.selectNodePair(0, this.nodes.length - 1);
  }

  selectNodePair(lowIdx, highIdx) {
    const max = this.nodes.length - 1;
    const lo = Math.max(0, Math.min(max, lowIdx));
    const hi = Math.max(0, Math.min(max, highIdx));
    if (lo === hi) return;
    this.selectedLowIndex = lo;
    this.selectedHighIndex = hi;
    this.vA = this.nodes[lo];
    this.vB = this.nodes[hi];
    this.nodeALabel = String.fromCharCode(65 + lo);
    this.nodeBLabel = String.fromCharCode(65 + hi);
  }

  get r1() {
    return this.totalResistance * this.t;
  }

  get r2() {
    return this.totalResistance * (1 - this.t);
  }

  get vOut() {
    return this.vA + (this.vB - this.vA) * this.t;
  }

  setPosition(value) {
    this.t = Math.max(0, Math.min(1, value));
  }

  _getTrackBounds() {
    const half = this.trackWidth / 2;
    return {
      left: this.x - half,
      right: this.x + half,
      top: this.y - 28 * this.scale,
      bottom: this.y + 28 * this.scale,
    };
  }

  _pointerToT(px) {
    const { left, right } = this._getTrackBounds();
    if (right <= left) return 0.5;
    return Math.max(0, Math.min(1, (px - left) / (right - left)));
  }

  update(dt, input) {
    // Keyboard controls (Shift enables fine precision tuning)
    const fine = input.isKeyDown("ShiftLeft") || input.isKeyDown("ShiftRight");
    const stepSpeed = fine ? 0.14 : 0.48;

    if (input.isKeyDown("ArrowLeft") || input.isKeyDown("KeyA")) {
      this.setPosition(this.t - dt * stepSpeed);
    }
    if (input.isKeyDown("ArrowRight") || input.isKeyDown("KeyD")) {
      this.setPosition(this.t + dt * stepSpeed);
    }
    if (input.wasKeyJustPressed("Home")) {
      this.setPosition(0);
    }
    if (input.wasKeyJustPressed("End")) {
      this.setPosition(1);
    }

    // Wheel fine adjustment
    if (input.wheelDelta !== 0) {
      const wheelStep = fine ? 0.01 : 0.035;
      this.setPosition(this.t - input.wheelDelta * wheelStep);
    }

    // Mouse / touch hit-test and drag
    const bounds = this._getTrackBounds();
    const wiperX = bounds.left + this.trackWidth * this.t;
    const hitWiper = Math.hypot(input.pointer.x - wiperX, input.pointer.y - this.y) <= 24 * this.scale;
    const hitTrack =
      input.pointer.x >= bounds.left - 18 * this.scale &&
      input.pointer.x <= bounds.right + 18 * this.scale &&
      input.pointer.y >= bounds.top &&
      input.pointer.y <= bounds.bottom;

    this.hovering = hitWiper || hitTrack;

    if (input.pointer.justPressed && this.hovering) {
      this.dragging = true;
      this.setPosition(this._pointerToT(input.pointer.x));
    }
    if (input.pointer.justReleased || !input.pointer.isDown) {
      this.dragging = false;
    }
    if (this.dragging) {
      this.setPosition(this._pointerToT(input.pointer.x));
    }

    input.canvas.style.cursor = this.dragging
      ? "grabbing"
      : this.hovering
      ? "grab"
      : "default";
  }

  render(ctx, targetZone = null) {
    const s = this.scale;
    const bounds = this._getTrackBounds();
    const wiperX = bounds.left + this.trackWidth * this.t;
    const padX = 52 * s;
    const plateH = 92 * s;

    ctx.save();

    // Base brass & walnut mounting plate
    ctx.fillStyle = "rgba(26, 16, 10, 0.94)";
    ctx.strokeStyle = this.hovering || this.dragging ? "#f6d482" : "#9e7331";
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.roundRect(bounds.left - padX, this.y - plateH * 0.52, this.trackWidth + padX * 2, plateH, 12 * s);
    ctx.fill();
    ctx.stroke();

    // Track groove background
    const trackH = 10 * s;
    ctx.fillStyle = "#160d07";
    ctx.beginPath();
    ctx.roundRect(bounds.left, this.y - trackH / 2, this.trackWidth, trackH, trackH / 2);
    ctx.fill();

    // Active R1 resistive segment (Node A -> Wiper)
    const r1Grad = ctx.createLinearGradient(bounds.left, 0, wiperX, 0);
    r1Grad.addColorStop(0, "#7c5520");
    r1Grad.addColorStop(1, "#f2c15d");
    ctx.fillStyle = r1Grad;
    ctx.beginPath();
    ctx.roundRect(bounds.left, this.y - trackH / 2, Math.max(0, wiperX - bounds.left), trackH, trackH / 2);
    ctx.fill();

    // Optional target zone overlay during play
    if (targetZone) {
      const zLeft = bounds.left + Math.max(0, targetZone.target - targetZone.tolerance) * this.trackWidth;
      const zRight = bounds.left + Math.min(1, targetZone.target + targetZone.tolerance) * this.trackWidth;
      ctx.fillStyle = "rgba(126, 224, 150, 0.28)";
      ctx.strokeStyle = "rgba(126, 224, 150, 0.85)";
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.roundRect(zLeft, this.y - trackH * 1.15, Math.max(2, zRight - zLeft), trackH * 2.3, 4 * s);
      ctx.fill();
      ctx.stroke();
    }

    // Ruler ticks along track
    for (let i = 0; i <= 10; i++) {
      const tx = bounds.left + (i / 10) * this.trackWidth;
      const major = i % 5 === 0;
      ctx.strokeStyle = major ? "rgba(246, 212, 130, 0.7)" : "rgba(200, 165, 110, 0.35)";
      ctx.lineWidth = (major ? 2 : 1) * s;
      ctx.beginPath();
      ctx.moveTo(tx, this.y + trackH * 0.75);
      ctx.lineTo(tx, this.y + trackH * (major ? 1.55 : 1.2));
      ctx.stroke();
    }

    // Two active routed terminal nodes with dynamic labels
    this._drawNode(ctx, bounds.left - 24 * s, this.y, this.nodeALabel, `${this.vA.toFixed(1)}V`, s);
    this._drawNode(ctx, bounds.right + 24 * s, this.y, this.nodeBLabel, `${this.vB.toFixed(1)}V`, s);

    // Movable brass wiper handle
    ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    ctx.beginPath();
    ctx.arc(wiperX + 2 * s, this.y + 4 * s, 16 * s, 0, Math.PI * 2);
    ctx.fill();

    const wiperGrad = ctx.createRadialGradient(
      wiperX - 5 * s,
      this.y - 5 * s,
      2 * s,
      wiperX,
      this.y,
      16 * s
    );
    wiperGrad.addColorStop(0, "#ffe49c");
    wiperGrad.addColorStop(0.6, "#c28c32");
    wiperGrad.addColorStop(1, "#5c3b10");
    ctx.fillStyle = wiperGrad;
    ctx.strokeStyle = this.dragging || this.hovering ? "#fff0c2" : "#2a1808";
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.arc(wiperX, this.y, 15 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wiper center pin
    ctx.fillStyle = "#221307";
    ctx.beginPath();
    ctx.arc(wiperX, this.y, 4 * s, 0, Math.PI * 2);
    ctx.fill();

    // Accurate voltage division & resistance readout
    ctx.font = `${Math.round(12 * s)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd88a";
    ctx.fillText(`Vout: ${this.vOut.toFixed(2)} V`, this.x, this.y - 28 * s);

    ctx.font = `${Math.round(10.5 * s)}px Georgia, serif`;
    ctx.fillStyle = "#d8be95";
    const r1k = (this.r1 / 1000).toFixed(2);
    const r2k = (this.r2 / 1000).toFixed(2);
    ctx.fillText(`R1: ${r1k} kΩ   |   R2: ${r2k} kΩ`, this.x, this.y + 32 * s);

    ctx.restore();
  }

  _drawNode(ctx, x, y, label, voltage, s) {
    // Terminal screw
    ctx.fillStyle = "#b98632";
    ctx.strokeStyle = "#3a240b";
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.arc(x, y, 8.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = `bold ${Math.round(11 * s)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#f6dfad";
    ctx.fillText(label, x, y - 14 * s);

    ctx.font = `${Math.round(9.5 * s)}px Georgia, serif`;
    ctx.fillStyle = "#c9a97c";
    ctx.fillText(voltage, x, y + 20 * s);
  }
}
