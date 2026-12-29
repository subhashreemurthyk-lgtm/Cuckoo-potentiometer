/**
 * Handles pointer (mouse + touch), wheel, and keyboard input
 * normalized to CSS pixel coordinates on the target canvas.
 */
class InputManager {
  constructor(canvas) {
    this.canvas = canvas;

    this.pointer = {
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      dx: 0,
      dy: 0,
      isDown: false,
      justPressed: false,
      justReleased: false,
      activeId: null,
    };

    this.wheelDelta = 0;
    this.keys = new Set();
    this.justPressedKeys = new Set();

    this._bindEvents();
  }

  _bindEvents() {
    this.canvas.addEventListener("pointerdown", (e) => this._onPointerDown(e));
    window.addEventListener("pointermove", (e) => this._onPointerMove(e));
    window.addEventListener("pointerup", (e) => this._onPointerUp(e));
    window.addEventListener("pointercancel", (e) => this._onPointerUp(e));
    this.canvas.addEventListener("wheel", (e) => this._onWheel(e), { passive: false });

    window.addEventListener("keydown", (e) => this._onKeyDown(e));
    window.addEventListener("keyup", (e) => this._onKeyUp(e));
    window.addEventListener("blur", () => this.keys.clear());
  }

  _toCanvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  _onPointerDown(e) {
    if (this.pointer.activeId !== null && this.pointer.activeId !== e.pointerId) return;
    const pos = this._toCanvasCoords(e);
    this.pointer.activeId = e.pointerId;
    this.pointer.x = pos.x;
    this.pointer.y = pos.y;
    this.pointer.prevX = pos.x;
    this.pointer.prevY = pos.y;
    this.pointer.isDown = true;
    this.pointer.justPressed = true;
    if (this.canvas.setPointerCapture) {
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is not supported
      }
    }
  }

  _onPointerMove(e) {
    if (this.pointer.activeId !== null && this.pointer.activeId !== e.pointerId) return;
    const pos = this._toCanvasCoords(e);
    this.pointer.x = pos.x;
    this.pointer.y = pos.y;
  }

  _onPointerUp(e) {
    if (this.pointer.activeId !== null && this.pointer.activeId !== e.pointerId) return;
    this.pointer.activeId = null;
    this.pointer.isDown = false;
    this.pointer.justReleased = true;
  }

  _onWheel(e) {
    e.preventDefault();
    this.wheelDelta += Math.sign(e.deltaY);
  }

  _onKeyDown(e) {
    if (!this.keys.has(e.code)) {
      this.justPressedKeys.add(e.code);
    }
    this.keys.add(e.code);
  }

  _onKeyUp(e) {
    this.keys.delete(e.code);
  }

  isKeyDown(code) {
    return this.keys.has(code);
  }

  wasKeyJustPressed(code) {
    return this.justPressedKeys.has(code);
  }

  updateFrameDeltas() {
    this.pointer.dx = this.pointer.x - this.pointer.prevX;
    this.pointer.dy = this.pointer.y - this.pointer.prevY;
    this.pointer.prevX = this.pointer.x;
    this.pointer.prevY = this.pointer.y;
  }

  endFrame() {
    this.pointer.justPressed = false;
    this.pointer.justReleased = false;
    this.wheelDelta = 0;
    this.justPressedKeys.clear();
  }
}
