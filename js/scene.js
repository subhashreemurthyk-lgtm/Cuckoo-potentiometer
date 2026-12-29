/**
 * Renders the animated Clockmaker's Attic scene with an interactive
 * cuckoo clock and brass potentiometer knob.
 */
class ClockmakerAtticScene {
  constructor() {
    this.width = 1280;
    this.height = 720;

    // Potentiometer value in [0, 1]
    this.potValue = 0.5;
    this.draggingKnob = false;
    this.hoveringKnob = false;

    // Animation state
    this.clockTime = 0;
    this.pendulumAngle = 0;
    this.gearAngle = 0;
    this.ambientTime = 0;
    this.cuckooPop = 0;
    this.lastChimeStep = 0;

    // Layout anchors computed on resize
    this.layout = {};

    // Dust motes floating in the attic sunbeam
    this.dustMotes = [];
    for (let i = 0; i < 42; i++) {
      this.dustMotes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1 + Math.random() * 2.2,
        speedX: 0.008 + Math.random() * 0.014,
        speedY: 0.004 + Math.random() * 0.012,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  resize(width, height) {
    this.width = width;
    this.height = height;

    const minDim = Math.min(width, height);
    const scale = Math.max(0.55, Math.min(1.25, minDim / 680));

    this.layout = {
      scale,
      benchY: height * 0.78,
      windowX: width * 0.2,
      windowY: height * 0.34,
      windowW: 150 * scale,
      windowH: 190 * scale,
      clockX: width * 0.52,
      clockY: height * 0.38,
      clockW: 195 * scale,
      clockH: 225 * scale,
      knobX: width * 0.52,
      knobY: height * 0.855,
      knobR: 40 * scale,
      shelfX: width * 0.72,
      shelfY: height * 0.42,
      shelfW: width * 0.24,
    };
  }

  getSpeedMultiplier() {
    // 0.0 -> paused/creep (0.1x), 0.5 -> normal (1.0x), 1.0 -> brisk (3.0x)
    return 0.1 + this.potValue * this.potValue * 2.9;
  }

  update(dt, input, isPaused) {
    // Keyboard adjustment for potentiometer
    if (input.isKeyDown("ArrowLeft") || input.isKeyDown("KeyA")) {
      this.potValue = Math.max(0, this.potValue - dt * 0.45);
    }
    if (input.isKeyDown("ArrowRight") || input.isKeyDown("KeyD")) {
      this.potValue = Math.min(1, this.potValue + dt * 0.45);
    }

    // Mouse wheel adjustment
    if (input.wheelDelta !== 0) {
      this.potValue = Math.max(0, Math.min(1, this.potValue - input.wheelDelta * 0.04));
    }

    // Pointer hit-test & drag on the brass potentiometer knob
    const { knobX, knobY, knobR } = this.layout;
    const dist = Math.hypot(input.pointer.x - knobX, input.pointer.y - knobY);
    this.hoveringKnob = dist <= knobR * 1.25;

    if (input.pointer.justPressed && this.hoveringKnob) {
      this.draggingKnob = true;
    }
    if (input.pointer.justReleased || !input.pointer.isDown) {
      this.draggingKnob = false;
    }
    if (this.draggingKnob) {
      const delta = (-input.pointer.dy + input.pointer.dx * 0.8) / (160 * this.layout.scale);
      this.potValue = Math.max(0, Math.min(1, this.potValue + delta));
    }

    // Cursor feedback
    input.canvas.style.cursor = this.draggingKnob
      ? "grabbing"
      : this.hoveringKnob
      ? "grab"
      : "default";

    // Ambient dust drift even when slightly slowed
    this.ambientTime += dt;
    for (const m of this.dustMotes) {
      m.x += m.speedX * dt * (0.4 + this.potValue * 0.6);
      m.y += (m.speedY + Math.sin(this.ambientTime * 1.1 + m.phase) * 0.005) * dt;
      if (m.x > 1.05) m.x = -0.05;
      if (m.y > 0.85) m.y = -0.05;
    }

    if (isPaused) return;

    const speed = this.getSpeedMultiplier();
    this.clockTime += dt * speed;
    this.pendulumAngle = Math.sin(this.clockTime * 3.1) * 0.34;
    this.gearAngle += dt * speed * 1.4;

    // Periodic cuckoo peek every ~8 seconds of clock time
    const chimeStep = Math.floor(this.clockTime / 8);
    if (chimeStep > this.lastChimeStep) {
      this.lastChimeStep = chimeStep;
    }
    const phase = this.clockTime % 8;
    this.cuckooPop = phase < 1.6 ? Math.sin((phase / 1.6) * Math.PI) : 0;
  }

  render(ctx) {
    const { width, height } = this;
    ctx.clearRect(0, 0, width, height);

    this._drawBackWall(ctx, width, height);
    this._drawRoofRafters(ctx, width, height);
    this._drawDormerWindow(ctx);
    this._drawWallShelf(ctx);
    this._drawBackgroundGears(ctx);
    this._drawCuckooClock(ctx);
    this._drawWorkbench(ctx, width, height);
    this._drawPotentiometer(ctx);
    this._drawSunbeamAndDust(ctx, width, height);
    this._drawVignette(ctx, width, height);
  }

  _drawBackWall(ctx, w, h) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#24160e");
    grad.addColorStop(0.5, "#332014");
    grad.addColorStop(1, "#1a100a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle vertical wood planks
    ctx.strokeStyle = "rgba(10, 5, 2, 0.35)";
    ctx.lineWidth = 2;
    const plankW = Math.max(48, w / 22);
    for (let x = 0; x < w; x += plankW) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  }

  _drawRoofRafters(ctx, w, h) {
    ctx.save();
    ctx.fillStyle = "#190f09";

    // Left angled attic ceiling beam
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.28, 0);
    ctx.lineTo(0, h * 0.34);
    ctx.closePath();
    ctx.fill();

    // Right angled attic ceiling beam
    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w * 0.72, 0);
    ctx.lineTo(w, h * 0.34);
    ctx.closePath();
    ctx.fill();

    // Top cross beam
    ctx.fillStyle = "#22140c";
    ctx.fillRect(0, 0, w, h * 0.045);
    ctx.fillStyle = "rgba(218, 174, 96, 0.08)";
    ctx.fillRect(0, h * 0.045, w, 3);
    ctx.restore();
  }

  _drawDormerWindow(ctx) {
    const { windowX: x, windowY: y, windowW: w, windowH: h, scale } = this.layout;
    ctx.save();

    // Warm golden dusk sky
    const sky = ctx.createLinearGradient(x, y - h / 2, x, y + h / 2);
    sky.addColorStop(0, "#5c6f89");
    sky.addColorStop(0.55, "#d89d60");
    sky.addColorStop(1, "#f7d08a");

    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, [w / 2, w / 2, 6 * scale, 6 * scale]);
    ctx.fillStyle = sky;
    ctx.fill();

    // Soft distant moon/sun glow
    const glow = ctx.createRadialGradient(x, y - h * 0.1, 4, x, y - h * 0.1, w * 0.55);
    glow.addColorStop(0, "rgba(255, 244, 210, 0.95)");
    glow.addColorStop(1, "rgba(255, 210, 120, 0)");
    ctx.fillStyle = glow;
    ctx.fill();

    // Window frame & mullions
    ctx.strokeStyle = "#1c120b";
    ctx.lineWidth = 10 * scale;
    ctx.stroke();

    ctx.lineWidth = 5 * scale;
    ctx.beginPath();
    ctx.moveTo(x, y - h / 2);
    ctx.lineTo(x, y + h / 2);
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.stroke();

    // Sill
    ctx.fillStyle = "#2b1a0f";
    ctx.fillRect(x - w * 0.58, y + h / 2 - 4 * scale, w * 1.16, 12 * scale);
    ctx.restore();
  }

  _drawWallShelf(ctx) {
    const { shelfX: x, shelfY: y, shelfW: w, scale } = this.layout;
    ctx.save();

    // Shelf board
    ctx.fillStyle = "#3f2616";
    ctx.fillRect(x, y, w, 12 * scale);
    ctx.fillStyle = "#23140b";
    ctx.fillRect(x, y + 12 * scale, w, 6 * scale);

    // Oil jar
    const jarX = x + w * 0.22;
    ctx.fillStyle = "rgba(218, 178, 108, 0.35)";
    ctx.strokeStyle = "rgba(255, 232, 185, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(jarX - 14 * scale, y - 38 * scale, 28 * scale, 38 * scale, 6 * scale);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#5c3b20";
    ctx.fillRect(jarX - 10 * scale, y - 46 * scale, 20 * scale, 9 * scale);

    // Small brass bell
    const bellX = x + w * 0.58;
    ctx.fillStyle = "#c9963c";
    ctx.beginPath();
    ctx.arc(bellX, y - 16 * scale, 16 * scale, Math.PI, 0);
    ctx.lineTo(bellX + 20 * scale, y);
    ctx.lineTo(bellX - 20 * scale, y);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawBackgroundGears(ctx) {
    const { clockX, clockY, scale } = this.layout;
    this._drawGear(ctx, clockX - 132 * scale, clockY - 30 * scale, 38 * scale, 12, this.gearAngle * 0.6, "#8c652a");
    this._drawGear(ctx, clockX - 96 * scale, clockY + 18 * scale, 24 * scale, 9, -this.gearAngle * 0.95, "#b38437");
    this._drawGear(ctx, clockX + 128 * scale, clockY - 40 * scale, 30 * scale, 10, -this.gearAngle * 0.75, "#7d5924");
  }

  _drawGear(ctx, x, y, radius, teeth, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.3) / teeth) * Math.PI * 2;
      const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
      const a3 = ((i + 0.8) / teeth) * Math.PI * 2;
      ctx.lineTo(Math.cos(a0) * radius * 0.84, Math.sin(a0) * radius * 0.84);
      ctx.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
      ctx.lineTo(Math.cos(a2) * radius, Math.sin(a2) * radius);
      ctx.lineTo(Math.cos(a3) * radius * 0.84, Math.sin(a3) * radius * 0.84);
    }
    ctx.closePath();
    ctx.fill();

    // Inner hub cutout
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#26170e";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 224, 150, 0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  _drawCuckooClock(ctx) {
    const { clockX: cx, clockY: cy, clockW: cw, clockH: ch, scale } = this.layout;
    ctx.save();

    // Chains & weights
    const weightOffset = Math.sin(this.clockTime * 0.35) * 14 * scale;
    ctx.strokeStyle = "#8a6d3f";
    ctx.lineWidth = 2.5 * scale;
    for (const side of [-1, 1]) {
      const wx = cx + side * cw * 0.24;
      const wy = cy + ch * 0.5 + 88 * scale + (side === 1 ? weightOffset : -weightOffset);
      ctx.beginPath();
      ctx.moveTo(wx, cy + ch * 0.42);
      ctx.lineTo(wx, wy);
      ctx.stroke();

      // Pine-cone brass weight
      ctx.fillStyle = "#7a5320";
      ctx.beginPath();
      ctx.ellipse(wx, wy + 16 * scale, 10 * scale, 20 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pendulum behind clock body
    ctx.save();
    ctx.translate(cx, cy + ch * 0.38);
    ctx.rotate(this.pendulumAngle);
    ctx.strokeStyle = "#b98b3c";
    ctx.lineWidth = 4 * scale;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 118 * scale);
    ctx.stroke();
    ctx.fillStyle = "#e0b052";
    ctx.beginPath();
    ctx.arc(0, 122 * scale, 20 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#6e4b19";
    ctx.lineWidth = 2.5 * scale;
    ctx.stroke();
    ctx.restore();

    // Clock wooden shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.roundRect(cx - cw * 0.48 + 8 * scale, cy - ch * 0.32 + 10 * scale, cw * 0.96, ch * 0.78, 8 * scale);
    ctx.fill();

    // Clock house body
    const bodyGrad = ctx.createLinearGradient(cx - cw / 2, cy, cx + cw / 2, cy);
    bodyGrad.addColorStop(0, "#4a2c16");
    bodyGrad.addColorStop(0.5, "#6b4122");
    bodyGrad.addColorStop(1, "#3f2411");
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = "#261409";
    ctx.lineWidth = 3 * scale;
    ctx.beginPath();
    ctx.roundRect(cx - cw * 0.48, cy - ch * 0.32, cw * 0.96, ch * 0.78, 8 * scale);
    ctx.fill();
    ctx.stroke();

    // Pitched chalet roof
    ctx.fillStyle = "#311b0d";
    ctx.beginPath();
    ctx.moveTo(cx, cy - ch * 0.62);
    ctx.lineTo(cx + cw * 0.62, cy - ch * 0.24);
    ctx.lineTo(cx - cw * 0.62, cy - ch * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#c9963c";
    ctx.lineWidth = 2.5 * scale;
    ctx.stroke();

    // Cuckoo door & peeking bird
    const doorX = cx;
    const doorY = cy - ch * 0.24;
    ctx.fillStyle = "#160c06";
    ctx.beginPath();
    ctx.roundRect(doorX - 20 * scale, doorY - 28 * scale, 40 * scale, 32 * scale, [16 * scale, 16 * scale, 0, 0]);
    ctx.fill();

    if (this.cuckooPop > 0.02) {
      const pop = this.cuckooPop * 20 * scale;
      ctx.save();
      ctx.translate(doorX, doorY - 10 * scale + (1 - this.cuckooPop) * 8 * scale);
      ctx.fillStyle = "#77a6c9";
      ctx.beginPath();
      ctx.ellipse(0, 0, 10 * scale + pop * 0.15, 8 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f2c14e";
      ctx.beginPath();
      ctx.moveTo(8 * scale, -1 * scale);
      ctx.lineTo(18 * scale, 2 * scale);
      ctx.lineTo(8 * scale, 5 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Clock face
    const faceR = 56 * scale;
    const faceY = cy + ch * 0.12;
    ctx.fillStyle = "#f4e6c7";
    ctx.beginPath();
    ctx.arc(cx, faceY, faceR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#c9963c";
    ctx.lineWidth = 6 * scale;
    ctx.stroke();

    // Hour tick marks
    ctx.strokeStyle = "#2b1a0e";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.lineWidth = i % 3 === 0 ? 3 * scale : 1.5 * scale;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * faceR * 0.78, faceY + Math.sin(a) * faceR * 0.78);
      ctx.lineTo(cx + Math.cos(a) * faceR * 0.9, faceY + Math.sin(a) * faceR * 0.9);
      ctx.stroke();
    }

    // Clock hands driven by potentiometer speed
    const minuteAngle = this.clockTime * 0.45 - Math.PI / 2;
    const hourAngle = this.clockTime * 0.04 - Math.PI / 2;

    ctx.strokeStyle = "#24140a";
    ctx.lineCap = "round";
    ctx.lineWidth = 4 * scale;
    ctx.beginPath();
    ctx.moveTo(cx, faceY);
    ctx.lineTo(cx + Math.cos(hourAngle) * faceR * 0.5, faceY + Math.sin(hourAngle) * faceR * 0.5);
    ctx.stroke();

    ctx.lineWidth = 2.6 * scale;
    ctx.beginPath();
    ctx.moveTo(cx, faceY);
    ctx.lineTo(cx + Math.cos(minuteAngle) * faceR * 0.74, faceY + Math.sin(minuteAngle) * faceR * 0.74);
    ctx.stroke();

    ctx.fillStyle = "#b98b3c";
    ctx.beginPath();
    ctx.arc(cx, faceY, 5 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawWorkbench(ctx, w, h) {
    const { benchY } = this.layout;
    ctx.save();

    const grad = ctx.createLinearGradient(0, benchY, 0, h);
    grad.addColorStop(0, "#4e3019");
    grad.addColorStop(0.16, "#362010");
    grad.addColorStop(1, "#1b0f07");
    ctx.fillStyle = grad;
    ctx.fillRect(0, benchY, w, h - benchY);

    // Highlighted front edge
    ctx.fillStyle = "rgba(235, 190, 110, 0.2)";
    ctx.fillRect(0, benchY, w, 3);

    ctx.restore();
  }

  _drawPotentiometer(ctx) {
    const { knobX: x, knobY: y, knobR: r, scale } = this.layout;
    ctx.save();

    // Base brass plate
    ctx.fillStyle = "#2b1b10";
    ctx.strokeStyle = this.hoveringKnob || this.draggingKnob ? "#f6d482" : "#9e7331";
    ctx.lineWidth = 2.5 * scale;
    ctx.beginPath();
    ctx.roundRect(x - r * 1.55, y - r * 1.35, r * 3.1, r * 2.55, 12 * scale);
    ctx.fill();
    ctx.stroke();

    // Arc scale ticks (-135 deg to +135 deg)
    const startA = (-135 * Math.PI) / 180 - Math.PI / 2;
    const endA = (135 * Math.PI) / 180 - Math.PI / 2;
    const valA = startA + this.potValue * (endA - startA);

    for (let i = 0; i <= 10; i++) {
      const a = startA + (i / 10) * (endA - startA);
      const inner = r * 1.06;
      const outer = r * (i % 5 === 0 ? 1.24 : 1.16);
      ctx.strokeStyle = i / 10 <= this.potValue ? "#f6c96b" : "rgba(200, 165, 110, 0.35)";
      ctx.lineWidth = (i % 5 === 0 ? 2.6 : 1.6) * scale;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
      ctx.lineTo(x + Math.cos(a) * outer, y + Math.sin(a) * outer);
      ctx.stroke();
    }

    // Knob shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    ctx.beginPath();
    ctx.arc(x + 3 * scale, y + 5 * scale, r * 0.92, 0, Math.PI * 2);
    ctx.fill();

    // Knurled brass dial body
    const dialGrad = ctx.createRadialGradient(x - r * 0.28, y - r * 0.28, r * 0.1, x, y, r * 0.95);
    dialGrad.addColorStop(0, "#f2cf7e");
    dialGrad.addColorStop(0.55, "#b38130");
    dialGrad.addColorStop(1, "#593b12");
    ctx.fillStyle = dialGrad;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.92, 0, Math.PI * 2);
    ctx.fill();

    // Indicator notch
    ctx.strokeStyle = "#221307";
    ctx.lineWidth = 4.5 * scale;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(valA) * r * 0.28, y + Math.sin(valA) * r * 0.28);
    ctx.lineTo(x + Math.cos(valA) * r * 0.78, y + Math.sin(valA) * r * 0.78);
    ctx.stroke();

    ctx.restore();
  }

  _drawSunbeamAndDust(ctx, w, h) {
    const { windowX: wx, windowY: wy, windowW: ww, windowH: wh } = this.layout;
    ctx.save();

    const beamGrad = ctx.createLinearGradient(wx, wy, wx + w * 0.45, h);
    beamGrad.addColorStop(0, "rgba(255, 222, 148, 0.22)");
    beamGrad.addColorStop(1, "rgba(255, 210, 120, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(wx - ww * 0.4, wy - wh * 0.45);
    ctx.lineTo(wx + ww * 0.45, wy - wh * 0.45);
    ctx.lineTo(w * 0.78, h);
    ctx.lineTo(w * 0.12, h);
    ctx.closePath();
    ctx.fill();

    // Floating dust motes
    for (const m of this.dustMotes) {
      const alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(this.ambientTime * 2 + m.phase));
      ctx.fillStyle = `rgba(255, 232, 175, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawVignette(ctx, w, h) {
    const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.72);
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(10, 5, 2, 0.55)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }
}
