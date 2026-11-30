// Keyboard input. Two players share one keyboard; the mapping is shown on
// the title screen and the pause overlay.
//
//   P1: A/D move, W jump, S crouch, F light, G heavy, H (or F+G) special
//   P2: arrows move/jump/crouch, K light, L heavy, ; (or K+L) special
//   Enter: start / confirm / rematch    Esc or P: pause    M: mute
export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set(); // edge-triggered: cleared once per frame
    this.onFirstGesture = null;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) {
        this.down.add(e.code);
        this.pressed.add(e.code);
        if (this.onFirstGesture) { this.onFirstGesture(); this.onFirstGesture = null; }
      }
    });
    window.addEventListener('keyup', (e) => {
      this.down.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.down.clear();
    });
  }

  isDown(code) { return this.down.has(code); }
  wasPressed(code) { return this.pressed.has(code); }
  endFrame() { this.pressed.clear(); }

  // Reads the movement + attack buttons for one player slot and returns a
  // plain input snapshot the fighter consumes. `keys` is one of the two
  // maps below; `facing` is +1 (right) or -1 (left) so "back" means block.
  readFighter(keys, facing) {
    const left = this.isDown(keys.left);
    const right = this.isDown(keys.right);
    let dir = 0;
    if (left && !right) dir = -1;
    if (right && !left) dir = 1;
    return {
      dir,
      up: this.wasPressed(keys.up),
      down: this.isDown(keys.down),
      back: dir === -facing, // holding away from the opponent = block
      light: this.wasPressed(keys.light),
      heavy: this.wasPressed(keys.heavy),
      special: this.wasPressed(keys.special)
        || (this.wasPressed(keys.light) && this.isDown(keys.heavy))
        || (this.wasPressed(keys.heavy) && this.isDown(keys.light)),
    };
  }
}

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  light: 'KeyF', heavy: 'KeyG', special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  light: 'KeyK', heavy: 'KeyL', special: 'Semicolon',
};
