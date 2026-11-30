// CPU opponent: a simple but readable brain. Every few frames it picks a
// plan from the situation (too far → walk in, in range → attack, the
// opponent winding up → block), and the plan turns into the same input
// snapshot a human player's keyboard produces.
export class CpuBrain {
  constructor(rng) {
    this.rng = rng;
    this.thinkTimer = 0;
    this.plan = 'approach';
    this.planTimer = 0;
  }

  decide(me, opponent) {
    this.thinkTimer--;
    this.planTimer--;
    if (this.thinkTimer <= 0) {
      this.thinkTimer = 8 + Math.floor(this.rng() * 8);
      const dist = Math.abs(opponent.x - me.x);
      const oppAttacking = opponent.state === 'attack';
      const r = this.rng();
      if (oppAttacking && r < 0.45) {
        this.plan = 'block';
      } else if (dist > 190) {
        this.plan = r < 0.12 ? 'jumpIn' : 'approach';
      } else if (dist > 120) {
        this.plan = r < 0.55 ? 'approach' : 'heavy';
      } else if (me.meter >= 100 && r < 0.5) {
        this.plan = 'special';
      } else if (r < 0.5) {
        this.plan = 'light';
      } else if (r < 0.75) {
        this.plan = 'heavy';
      } else {
        this.plan = 'retreat';
      }
      this.planTimer = 14 + Math.floor(this.rng() * 16);
    }
    if (this.planTimer <= 0) this.plan = 'approach';

    const dirTo = opponent.x > me.x ? 1 : -1;
    const out = { dir: 0, up: false, down: false, back: false, light: false, heavy: false, special: false };
    switch (this.plan) {
      case 'approach':
        out.dir = dirTo;
        break;
      case 'jumpIn':
        out.dir = dirTo;
        out.up = true;
        break;
      case 'retreat':
        out.dir = -dirTo;
        break;
      case 'block':
        out.back = true;
        out.dir = -dirTo;
        break;
      case 'light':
        out.dir = dirTo;
        out.light = true;
        break;
      case 'heavy':
        out.dir = dirTo;
        out.heavy = true;
        break;
      case 'special':
        out.dir = dirTo;
        out.special = true;
        break;
      default:
        break;
    }
    return out;
  }
}
