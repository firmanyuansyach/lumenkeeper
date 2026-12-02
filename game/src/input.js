// input.js — keyboard + mouse, in canvas coordinates.
// The game reads this object every frame; controls answer in the same
// frame a key or button changes, which is the whole feel of the game.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    // Edge queue: a quick tap must survive until the next frame consumes
    // it — a key pressed and released between two frames would otherwise
    // never be seen, and R / P / E taps would randomly do nothing.
    this.pressed = new Set();
    this.mouseX = 640;
    this.mouseY = 240;
    this.mouseDown = false;
    this.anyGesture = false;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      this.anyGesture = true;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('mousemove', (e) => this.updateMouse(e));
    canvas.addEventListener('mousedown', (e) => {
      this.updateMouse(e);
      this.mouseDown = true;
      this.anyGesture = true;
    });
    window.addEventListener('mouseup', () => { this.mouseDown = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  updateMouse(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = ((e.clientX - rect.left) / rect.width) * 1280;
    this.mouseY = ((e.clientY - rect.top) / rect.height) * 720;
  }

  down(code) {
    return this.keys.has(code);
  }

  // Movement vector from WASD or the arrow keys, normalised.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.down('KeyA') || this.down('ArrowLeft')) x -= 1;
    if (this.down('KeyD') || this.down('ArrowRight')) x += 1;
    if (this.down('KeyW') || this.down('ArrowUp')) y -= 1;
    if (this.down('KeyS') || this.down('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  firing() {
    return this.mouseDown || this.down('Space');
  }

  // Edge-triggered keys: main.js consumes them once per press. Reads the
  // press queue, not the held set, so a tap between frames still counts.
  consume(code) {
    if (this.pressed.has(code)) {
      this.pressed.delete(code);
      this.keys.delete(code);
      return true;
    }
    return false;
  }
}
