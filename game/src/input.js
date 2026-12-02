// Sunset Apex — input. One clear job: keyboard + mouse into one driving
// state the race can read, with edge-triggered keys for menus.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseSteer = 0;
    this.pointerDown = false;
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.key)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    window.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = (event.clientX - rect.left) / rect.width;
      this.mouseSteer = Math.max(-1, Math.min(1, (this.mouseX - 0.5) * 2.4));
    });
    canvas.addEventListener('pointerdown', () => {
      this.pointerDown = true;
      this.pressed.add('PointerDown');
    });
    canvas.addEventListener('pointerup', () => { this.pointerDown = false; });
  }

  take(code) {
    if (this.pressed.has(code)) {
      this.pressed.delete(code);
      return true;
    }
    return false;
  }

  has(code) {
    return this.keys.has(code);
  }

  // Driving state: throttle/brake/steer in [-1, 1]. Mouse steers only
  // while the pointer is held down, so it never fights the keyboard.
  drive() {
    const throttle = this.has('ArrowUp') || this.has('KeyW') ? 1 : 0;
    const brake = this.has('ArrowDown') || this.has('KeyS') ? 1 : 0;
    let steer = 0;
    if (this.has('ArrowLeft') || this.has('KeyA')) steer -= 1;
    if (this.has('ArrowRight') || this.has('KeyD')) steer += 1;
    if (steer === 0 && this.pointerDown) steer = this.mouseSteer;
    return { steer, throttle, brake };
  }
}
