// Scripted staging for screenshots (?shot=title|fight|special|ko&seed=1).
// The director drives both fighters with fixed input scripts, so a shot
// lands on the same frame every run. When its target moment arrives it sets
// window.__shotReady and freezes the match, leaving the frame up for the
// screenshot. It never runs in normal play (no ?shot= in the URL).
export class DemoDirector {
  constructor(game, shot) {
    this.game = game;
    this.shot = shot;
    this.frame0 = 0;
    this.phase = 0;
    this.waitFrames = 0;
    this.done = false;
  }

  // Per-shot setup, called right after the match starts.
  setup() {
    const g = this.game;
    this.frame0 = g.frame;
    if (this.shot === 'fight') {
      g.p1.x = 470;
      g.p2.x = 800;
      g.p2.hp = 100;
    } else if (this.shot === 'special') {
      g.p1.x = 540;
      g.p2.x = 730;
      g.p1.meter = 100;
    } else if (this.shot === 'ko') {
      g.p1.x = 560;
      g.p2.x = 730;
      g.p2.hp = 5;
    }
    g.p1.vx = 0;
    g.p2.vx = 0;
  }

  emptyInput() {
    return { dir: 0, up: false, down: false, back: false, light: false, heavy: false, special: false };
  }

  // Returns { p1, p2 } input snapshots for this frame, or null once the
  // shot is captured (the match is frozen from then on). The script only
  // advances while a fight (or its round-end) is live, never during the
  // intro, so a staged attack is never spent before the round starts.
  update() {
    if (this.done) return null;
    const g = this.game;
    if (g.state !== 'fight' && g.state !== 'roundEnd') {
      return { p1: this.emptyInput(), p2: this.emptyInput() };
    }
    const f = g.frame - this.frame0;
    const p1 = this.emptyInput();
    const p2 = this.emptyInput();

    if (this.shot === 'fight') {
      const dist = Math.abs(g.p2.x - g.p1.x);
      if (this.phase === 0) {
        // Walk into heavy range.
        p1.dir = g.p2.x > g.p1.x ? 1 : -1;
        if (dist < 150) this.phase = 1;
      } else if (this.phase === 1) {
        // Throw the heavy; the moment it lands, hold the frame.
        p1.heavy = true;
        this.phase = 2;
      } else if (this.phase === 2) {
        if (g.lastHit && g.frame - g.lastHit.frame <= 2) {
          this.finish();
        }
        // Safety: if the heavy whiffed, try again.
        if (f > 400) this.phase = 0;
      }
    } else if (this.shot === 'special') {
      if (this.phase === 0) {
        p1.special = true;
        this.phase = 1;
      } else if (this.phase === 1) {
        // Catch the super at its brightest: first active frame.
        if (g.p1.attack && g.p1.attack.phase === 'active') {
          this.finish();
        }
        if (f > 300) this.finish();
      }
    } else if (this.shot === 'ko') {
      if (this.phase === 0) {
        p1.dir = g.p2.x > g.p1.x ? 1 : -1;
        if (Math.abs(g.p2.x - g.p1.x) < 120) this.phase = 1;
      } else if (this.phase === 1) {
        p1.light = true;
        this.phase = 2;
      } else if (this.phase === 2) {
        if (g.state === 'roundEnd' && g.hud.banner && g.hud.banner.text === 'K.O.') {
          this.waitFrames++;
          if (this.waitFrames > 30) this.finish();
        }
        if (f > 500) this.finish();
      }
    }
    return { p1, p2 };
  }

  finish() {
    this.done = true;
    this.game.frozen = true;
    window.__shotReady = true;
  }
}
