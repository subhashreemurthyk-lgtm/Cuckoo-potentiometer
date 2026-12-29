/**
 * Clockwork motor driven by a live voltage reading, with
 * correct, near-target, and incorrect status feedback.
 */
class Motor {
  constructor({ name, targetVoltage, tolerance = 0.35, nearTolerance = 0.85 }) {
    this.name = name;
    this.targetVoltage = targetVoltage;
    this.tolerance = tolerance;
    this.nearTolerance = nearTolerance;

    this.voltage = 0;
    this.status = "incorrect"; // "correct" | "near" | "incorrect"
    this.angle = 0;
    this.pulse = 0;
  }

  evaluate(voltage) {
    const diff = Math.abs(voltage - this.targetVoltage);
    if (diff <= this.tolerance) return "correct";
    if (diff <= this.nearTolerance) return "near";
    return "incorrect";
  }

  update(dt, voltage) {
    this.voltage = voltage;
    this.status = this.evaluate(voltage);
    this.pulse += dt * (this.status === "near" ? 5 : 2.5);

    if (this.status === "correct") {
      this.angle += dt * 4.2;
    } else if (this.status === "near") {
      this.angle += dt * 2.1 + Math.sin(this.pulse) * dt * 0.6;
    } else {
      // Stalled / jittering when far from target voltage
      this.angle += Math.sin(this.pulse * 6) * dt * 0.45;
    }
  }

  getStatusMeta() {
    if (this.status === "correct") {
      return { label: "CORRECT", color: "#6ee08d", glow: "rgba(110, 224, 141, 0.35)" };
    }
    if (this.status === "near") {
      return { label: "NEAR TARGET", color: "#f6c453", glow: "rgba(246, 196, 83, 0.3)" };
    }
    return { label: "INCORRECT", color: "#e86a5d", glow: "rgba(232, 106, 93, 0.28)" };
  }

  render(ctx, x, y, scale = 1) {
    const meta = this.getStatusMeta();
    const r = 28 * scale;

    ctx.save();

    // Subtle status halo
    const halo = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 1.65);
    halo.addColorStop(0, meta.glow);
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.65, 0, Math.PI * 2);
    ctx.fill();

    // Housing card
    const cardW = 128 * scale;
    const cardH = 104 * scale;
    ctx.fillStyle = "rgba(26, 16, 10, 0.9)";
    ctx.strokeStyle = meta.color;
    ctx.lineWidth = 1.8 * scale;
    ctx.beginPath();
    ctx.roundRect(x - cardW / 2, y - r - 22 * scale, cardW, cardH, 10 * scale);
    ctx.fill();
    ctx.stroke();

    // Motor name
    ctx.font = `bold ${Math.round(10.5 * scale)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#f6dfad";
    ctx.fillText(this.name, x, y - r - 7 * scale);

    // Outer brass casing
    ctx.fillStyle = "#3a2514";
    ctx.strokeStyle = "#b98b3c";
    ctx.lineWidth = 2.5 * scale;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating rotor blades
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.angle);
    ctx.fillStyle = meta.color;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.roundRect(-3.5 * scale, -r * 0.72, 7 * scale, r * 0.56, 3 * scale);
      ctx.fill();
    }
    ctx.fillStyle = "#221307";
    ctx.beginPath();
    ctx.arc(0, 0, 5.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Live voltage vs required voltage
    ctx.font = `${Math.round(10 * scale)}px Georgia, serif`;
    ctx.fillStyle = "#e8d2ad";
    ctx.fillText(`${this.voltage.toFixed(2)}V / ${this.targetVoltage.toFixed(2)}V`, x, y + r + 14 * scale);

    // Status label
    ctx.font = `bold ${Math.round(9 * scale)}px Georgia, serif`;
    ctx.fillStyle = meta.color;
    ctx.fillText(meta.label, x, y + r + 27 * scale);

    ctx.restore();
  }
}
