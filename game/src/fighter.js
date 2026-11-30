// A fighter: physics, state machine, attacks and procedural drawing.
// Poses are drawn from joint positions computed per state, so every move
// reads as a different silhouette without any image assets.
import { MOVES } from './moves.js';
import { GROUND_Y, STAGE_LEFT, STAGE_RIGHT } from './stage.js';

const WALK_SPEED = 260;
const JUMP_SPEED = 830;
const GRAVITY = 2350;
const BODY_W = 62;

export class Fighter {
  constructor(def, x, facing, rng) {
    this.def = def;
    this.rng = rng;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.state = 'idle';
    this.stateFrame = 0; // frames spent in the current state
    this.hp = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.attack = null; // { move, phase, frame, hitDone }
    this.onGround = true;
    this.walkPhase = 0;
    this.blocking = false;
    this.flash = 0; // white hit-flash frames
  }

  get height() { return this.state === 'crouch' ? 104 : this.def.height; }
  get width() { return BODY_W; }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.state = 'idle';
    this.stateFrame = 0;
    this.hp = 100;
    this.meter = 0;
    this.attack = null;
    this.onGround = true;
    this.blocking = false;
    this.flash = 0;
  }

  get alive() { return this.hp > 0; }

  hurtbox() {
    return { x: this.x - this.width / 2, y: this.y - this.height, w: this.width, h: this.height };
  }

  attackHitbox() {
    if (!this.attack || this.attack.phase !== 'active') return null;
    const move = this.attack.move;
    const front = this.x + (this.facing * this.width) / 2;
    return {
      x: this.facing > 0 ? front : front - move.range,
      y: this.y - move.height,
      w: move.range,
      h: move.height,
    };
  }

  gainMeter(n) {
    this.meter = Math.min(100, this.meter + n);
  }

  startAttack(name) {
    const move = MOVES[name];
    if (name === 'special') {
      if (this.meter < move.meterCost) return false;
      this.meter -= move.meterCost;
    }
    this.attack = { move, phase: 'startup', frame: 0, hitDone: false };
    this.state = 'attack';
    this.stateFrame = 0;
    this.vx = 0;
    return true;
  }

  // Returns 'hit' | 'block' | 'ko'. Called by the match when an attack
  // connects; knockback and stun are applied here.
  takeHit(move, attackerX) {
    const dir = this.x >= attackerX ? 1 : -1;
    if (this.blocking) {
      this.hp = Math.max(0, this.hp - 1);
      this.state = 'blockstun';
      this.stateFrame = 0;
      this.vx = dir * 110;
      this.gainMeter(4);
      return this.hp <= 0 ? 'ko' : 'block';
    }
    this.hp = Math.max(0, this.hp - move.damage);
    this.flash = 4;
    this.vx = dir * move.knockback;
    if (this.hp <= 0) {
      this.state = 'ko';
      this.stateFrame = 0;
      this.vy = -260;
      this.onGround = false;
      return 'ko';
    }
    this.state = 'hurt';
    this.stateFrame = 0;
    return 'hit';
  }

  isBlocking() { return this.blocking; }

  update(dt, input, opponent, sound) {
    this.stateFrame++;
    if (this.flash > 0) this.flash--;

    // Frozen states: only the timer and slide run.
    if (this.state === 'ko' || this.state === 'win') {
      this.x += this.vx * dt;
      this.vx *= Math.pow(0.02, dt);
      if (!this.onGround) {
        this.vy += GRAVITY * dt;
        this.y += this.vy * dt;
        if (this.y >= GROUND_Y) { this.y = GROUND_Y; this.vy = 0; this.onGround = true; }
      }
      this.x = clamp(this.x, STAGE_LEFT, STAGE_RIGHT);
      return;
    }

    if (this.state === 'hurt' || this.state === 'blockstun') {
      const stun = this.state === 'hurt' ? 16 : 12;
      this.x += this.vx * dt;
      this.vx *= Math.pow(0.001, dt);
      if (this.stateFrame >= stun) { this.state = 'idle'; this.stateFrame = 0; this.vx = 0; }
      this.x = clamp(this.x, STAGE_LEFT, STAGE_RIGHT);
      return;
    }

    if (this.state === 'attack' && this.attack) {
      const a = this.attack;
      a.frame++;
      const total = a.move.startup + a.move.active + a.move.recovery;
      if (a.frame <= a.move.startup) {
        a.phase = 'startup';
        this.vx = this.facing * a.move.lunge * 0.35;
      } else if (a.frame <= a.move.startup + a.move.active) {
        a.phase = 'active';
        this.vx = this.facing * a.move.lunge * 0.15;
      } else {
        a.phase = 'recovery';
        this.vx *= Math.pow(0.01, dt);
      }
      this.x += this.vx * dt;
      if (a.frame >= total) {
        this.attack = null;
        this.state = 'idle';
        this.stateFrame = 0;
        this.vx = 0;
      }
      this.x = clamp(this.x, STAGE_LEFT, STAGE_RIGHT);
      return;
    }

    // Neutral states: face the opponent, read movement and attacks.
    if (opponent && opponent.alive) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }
    this.blocking = Boolean(input && input.back && this.onGround);

    if (input && input.up && this.onGround) {
      this.vy = -JUMP_SPEED;
      this.onGround = false;
      this.state = 'jump';
      this.stateFrame = 0;
      if (sound) sound.jump();
    } else if (input && input.down && this.onGround) {
      this.state = 'crouch';
      this.vx = 0;
    } else if (input && input.dir !== 0 && this.onGround) {
      this.state = 'walk';
      this.vx = input.dir * WALK_SPEED;
      this.walkPhase += dt * 11;
    } else if (this.onGround) {
      this.state = 'idle';
      this.vx = 0;
    }

    if (input) {
      if (input.special && this.onGround) {
        if (this.startAttack('special') && sound) sound.superCharge();
      } else if (input.heavy && this.onGround) {
        if (this.startAttack('heavy') && sound) sound.swing();
      } else if (input.light && this.onGround) {
        if (this.startAttack('light') && sound) sound.swing();
      }
    }

    // Gravity and landing.
    if (!this.onGround) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') { this.state = 'idle'; this.stateFrame = 0; }
      }
    }
    this.x += this.vx * dt;
    this.x = clamp(this.x, STAGE_LEFT, STAGE_RIGHT);
  }

  // ---- drawing ----

  draw(ctx, time) {
    ctx.save();
    ctx.translate(this.x, this.y);
    // Ground shadow.
    const airH = Math.max(0, GROUND_Y - this.y);
    ctx.fillStyle = `rgba(0,0,0,${Math.max(0.08, 0.32 - airH / 600)})`;
    ctx.beginPath();
    ctx.ellipse(0, 2, 44, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.state === 'ko') {
      this._drawFallen(ctx);
      ctx.restore();
      return;
    }

    ctx.scale(this.facing * 1.3, 1.3);
    const t = time + (this.def.id === 'mira' ? 1.7 : 0);
    const bob = this.state === 'idle' ? Math.sin(t * 3) * 2 : 0;
    const walkBob = this.state === 'walk' ? Math.abs(Math.sin(this.walkPhase)) * 3 : 0;
    const drop = this.state === 'crouch' ? 30 : 0;
    const lean = this.state === 'hurt' ? -0.22 : this.state === 'walk' ? 0.08 : 0;
    const leanBack = this.state === 'blockstun' || (this.blocking && this.state !== 'attack') ? -0.1 : 0;
    ctx.rotate(lean + leanBack);
    ctx.translate(0, -bob - walkBob + drop);

    const hip = { x: 0, y: -78 };
    const shoulder = { x: 2, y: -120 };

    this._drawLegs(ctx, hip, t);
    this._drawTorso(ctx, hip, shoulder);
    this._drawHead(ctx, shoulder, t);
    this._drawArms(ctx, shoulder, t);

    if (this.flash > 0) {
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, -80, 27, 72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // Attack arc effect (world space, in front of the fighter).
    if (this.attack && this.attack.phase === 'active') {
      this._drawSlash(ctx, time);
    }
  }

  _limb(ctx, x1, y1, x2, y2, w, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  _drawLegs(ctx, hip, t) {
    const d = this.def;
    const dark = shade(d.secondary, -18);
    if (this.state === 'jump') {
      this._limb(ctx, hip.x, hip.y, -14, -46, 13, dark);
      this._limb(ctx, -14, -46, -26, -58, 11, dark);
      this._limb(ctx, hip.x, hip.y, 16, -50, 13, dark);
      this._limb(ctx, 16, -50, 30, -62, 11, dark);
      return;
    }
    if (this.state === 'crouch') {
      this._limb(ctx, hip.x, hip.y, -20, -30, 13, dark);
      this._limb(ctx, -20, -30, -30, -6, 11, dark);
      this._limb(ctx, hip.x, hip.y, 22, -28, 13, dark);
      this._limb(ctx, 22, -28, 34, -4, 11, dark);
      return;
    }
    const step = this.state === 'walk' ? Math.sin(this.walkPhase) * 16 : 4;
    const step2 = this.state === 'walk' ? Math.sin(this.walkPhase + Math.PI) * 16 : -4;
    this._limb(ctx, hip.x, hip.y, -8 + step * 0.4, -40, 13, dark);
    this._limb(ctx, -8 + step * 0.4, -40, -10 + step, -2, 11, dark);
    this._limb(ctx, hip.x, hip.y, 10 + step2 * 0.4, -40, 13, dark);
    this._limb(ctx, 10 + step2 * 0.4, -40, 12 + step2, -2, 11, dark);
    // Feet.
    ctx.fillStyle = '#1c1420';
    ctx.beginPath();
    ctx.ellipse(-10 + step, -2, 10, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(12 + step2, -2, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawTorso(ctx, hip, shoulder) {
    const d = this.def;
    ctx.fillStyle = d.secondary;
    ctx.beginPath();
    ctx.moveTo(shoulder.x - 17, shoulder.y - 6);
    ctx.lineTo(shoulder.x + 17, shoulder.y - 6);
    ctx.lineTo(hip.x + 24, hip.y + 6);
    ctx.lineTo(hip.x - 24, hip.y + 6);
    ctx.closePath();
    ctx.fill();
    // Sash / trim.
    ctx.fillStyle = d.primary;
    ctx.fillRect(-22, -92, 44, 7);
    ctx.fillStyle = d.accent;
    ctx.fillRect(-22, -85, 44, 2);
  }

  _drawHead(ctx, shoulder, t) {
    const d = this.def;
    const hx = shoulder.x + 3;
    const hy = shoulder.y - 16;
    // Neck.
    this._limb(ctx, shoulder.x, shoulder.y - 4, hx, hy + 6, 9, d.skin);
    // Face.
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(hx, hy, 13, 0, Math.PI * 2);
    ctx.fill();
    // Eyes (fierce, forward).
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(hx + 6, hy - 1, 2, 0, Math.PI * 2);
    ctx.fill();
    if (d.id === 'kaito') {
      // Wide-brim kasa hat.
      ctx.fillStyle = '#8a6b3a';
      ctx.beginPath();
      ctx.ellipse(hx, hy - 8, 27, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a8844a';
      ctx.beginPath();
      ctx.arc(hx, hy - 8, 10, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = d.primary;
      ctx.fillRect(hx - 10, hy - 10, 20, 3);
      // Topknot tail.
      ctx.strokeStyle = '#241a12';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(hx - 8, hy - 4);
      ctx.quadraticCurveTo(hx - 22, hy + 6 + Math.sin(t * 2) * 2, hx - 30, hy + 16);
      ctx.stroke();
    } else {
      // Hair bun + flowing hair + gold pins.
      ctx.fillStyle = '#241a12';
      ctx.beginPath();
      ctx.arc(hx - 2, hy - 11, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#241a12';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(hx - 8, hy - 6);
      ctx.quadraticCurveTo(hx - 24, hy + 4 + Math.sin(t * 2.4) * 3, hx - 34, hy + 22);
      ctx.stroke();
      ctx.fillStyle = d.accent;
      ctx.beginPath();
      ctx.arc(hx + 4, hy - 13, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Flowing scarf.
      ctx.strokeStyle = d.accent;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(hx - 6, hy + 8);
      ctx.quadraticCurveTo(hx - 30, hy + 16 + Math.sin(t * 3) * 5, hx - 52, hy + 8 + Math.sin(t * 3 + 1) * 6);
      ctx.stroke();
    }
  }

  _drawArms(ctx, shoulder, t) {
    const d = this.def;
    const skin = d.skin;
    if (this.state === 'attack' && this.attack) {
      this._drawAttackArms(ctx, shoulder);
      return;
    }
    if (this.blocking || this.state === 'blockstun') {
      // Guard: forearms crossed in front of the torso.
      this._limb(ctx, shoulder.x, shoulder.y, shoulder.x + 16, shoulder.y + 22, 10, d.secondary);
      this._limb(ctx, shoulder.x + 16, shoulder.y + 22, shoulder.x + 2, shoulder.y + 30, 9, skin);
      this._limb(ctx, shoulder.x, shoulder.y, shoulder.x + 14, shoulder.y + 34, 10, d.secondary);
      this._limb(ctx, shoulder.x + 14, shoulder.y + 34, shoulder.x - 2, shoulder.y + 40, 9, skin);
      this._drawWeapon(ctx, shoulder.x + 2, shoulder.y + 30, -0.5, 0.5);
      return;
    }
    if (this.state === 'hurt') {
      // Arms flung up.
      this._limb(ctx, shoulder.x, shoulder.y, shoulder.x + 10, shoulder.y - 26, 10, d.secondary);
      this._limb(ctx, shoulder.x + 10, shoulder.y - 26, shoulder.x + 22, shoulder.y - 40, 9, skin);
      this._limb(ctx, shoulder.x, shoulder.y, shoulder.x - 12, shoulder.y - 20, 10, d.secondary);
      this._limb(ctx, shoulder.x - 12, shoulder.y - 20, shoulder.x - 26, shoulder.y - 30, 9, skin);
      return;
    }
    if (this.state === 'win') {
      // Weapon raised high.
      this._limb(ctx, shoulder.x, shoulder.y, shoulder.x + 12, shoulder.y - 30, 10, d.secondary);
      this._limb(ctx, shoulder.x + 12, shoulder.y - 30, shoulder.x + 18, shoulder.y - 52, 9, skin);
      this._drawWeapon(ctx, shoulder.x + 18, shoulder.y - 52, -1.2, 1);
      this._limb(ctx, shoulder.x, shoulder.y, shoulder.x - 12, shoulder.y + 26, 10, d.secondary);
      this._limb(ctx, shoulder.x - 12, shoulder.y + 26, shoulder.x - 24, shoulder.y + 30, 9, skin);
      return;
    }
    // Ready stance: weapon arm forward-down, guard arm up.
    const bob = Math.sin(t * 3) * 2;
    this._limb(ctx, shoulder.x, shoulder.y, shoulder.x + 18, shoulder.y + 18 + bob * 0.5, 10, d.secondary);
    this._limb(ctx, shoulder.x + 18, shoulder.y + 18 + bob * 0.5, shoulder.x + 34, shoulder.y + 12 + bob, 9, skin);
    this._drawWeapon(ctx, shoulder.x + 34, shoulder.y + 12 + bob, 0.5, 1);
    this._limb(ctx, shoulder.x, shoulder.y, shoulder.x + 10, shoulder.y - 6, 10, d.secondary);
    this._limb(ctx, shoulder.x + 10, shoulder.y - 6, shoulder.x + 20, shoulder.y - 18, 9, skin);
  }

  _drawAttackArms(ctx, shoulder) {
    const d = this.def;
    const a = this.attack;
    const total = a.move.startup + a.move.active + a.move.recovery;
    const p = a.frame / total;
    if (a.move.name === 'light') {
      // Quick horizontal slash, arm straight out.
      const reach = 20 + 22 * Math.min(1, p * 3);
      this._limb(ctx, shoulder.x, shoulder.y, shoulder.x + reach, shoulder.y + 6, 10, d.secondary);
      this._limb(ctx, shoulder.x + reach, shoulder.y + 6, shoulder.x + reach + 16, shoulder.y + 2, 9, d.skin);
      this._drawWeapon(ctx, shoulder.x + reach + 16, shoulder.y + 2, 0.1, 1);
      this._limb(ctx, shoulder.x, shoulder.y, shoulder.x + 8, shoulder.y + 26, 10, d.secondary);
      this._limb(ctx, shoulder.x + 8, shoulder.y + 26, shoulder.x + 2, shoulder.y + 38, 9, d.skin);
    } else if (a.move.name === 'heavy') {
      if (a.phase === 'startup') {
        // Windup: weapon raised high behind.
        this._limb(ctx, shoulder.x, shoulder.y, shoulder.x - 6, shoulder.y - 28, 10, d.secondary);
        this._limb(ctx, shoulder.x - 6, shoulder.y - 28, shoulder.x - 16, shoulder.y - 48, 9, d.skin);
        this._drawWeapon(ctx, shoulder.x - 16, shoulder.y - 48, -1.6, 1);
      } else {
        // Strike: both arms driving down-forward.
        this._limb(ctx, shoulder.x, shoulder.y, shoulder.x + 22, shoulder.y + 2, 10, d.secondary);
        this._limb(ctx, shoulder.x + 22, shoulder.y + 2, shoulder.x + 38, shoulder.y + 18, 9, d.skin);
        this._drawWeapon(ctx, shoulder.x + 38, shoulder.y + 18, 0.9, 1.15);
      }
      this._limb(ctx, shoulder.x, shoulder.y, shoulder.x + 6, shoulder.y + 30, 10, d.secondary);
      this._limb(ctx, shoulder.x + 6, shoulder.y + 30, shoulder.x + 0, shoulder.y + 42, 9, d.skin);
    } else {
      // Special: both arms thrust forward, weapon glowing.
      this._limb(ctx, shoulder.x, shoulder.y, shoulder.x + 24, shoulder.y + 4, 10, d.secondary);
      this._limb(ctx, shoulder.x + 24, shoulder.y + 4, shoulder.x + 42, shoulder.y + 2, 9, d.skin);
      this._limb(ctx, shoulder.x, shoulder.y, shoulder.x + 20, shoulder.y + 20, 10, d.secondary);
      this._limb(ctx, shoulder.x + 20, shoulder.y + 20, shoulder.x + 38, shoulder.y + 16, 9, d.skin);
      this._drawWeapon(ctx, shoulder.x + 42, shoulder.y + 2, 0, 1.3, true);
    }
  }

  _drawWeapon(ctx, hx, hy, angle, scale, glowing) {
    const d = this.def;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    if (glowing) {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
      g.addColorStop(0, 'rgba(255,220,120,0.9)');
      g.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(10, 0, 30, 0, Math.PI * 2);
      ctx.fill();
    }
    if (d.weapon === 'katana') {
      ctx.fillStyle = '#3a2a1a';
      ctx.fillRect(-2, -3, 12, 6);
      ctx.fillStyle = '#e8eef4';
      ctx.beginPath();
      ctx.moveTo(10, -3);
      ctx.lineTo(52, -1.5);
      ctx.lineTo(52, 1.5);
      ctx.lineTo(10, 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(12, -2, 38, 1);
    } else {
      // Twin war-fans: two open fan arcs.
      for (const off of [-4, 6]) {
        ctx.fillStyle = d.primary;
        ctx.beginPath();
        ctx.moveTo(0, off);
        ctx.arc(0, off, 26, -0.9, 0.9);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = d.accent;
        ctx.lineWidth = 1.5;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(0, off);
          ctx.lineTo(Math.cos(i * 0.4) * 26, off + Math.sin(i * 0.4) * 26);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  _drawSlash(ctx, time) {
    const a = this.attack;
    const move = a.move;
    const activeP = (a.frame - move.startup) / move.active;
    const cx = this.x + this.facing * (this.width / 2 + move.range * 0.55);
    const cy = this.y - this.height * 0.55;
    const color = move.name === 'special' ? '#ffb347' : this.def.primary;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(this.facing, 1);
    ctx.globalAlpha = 0.9 * (1 - activeP * 0.5);
    ctx.strokeStyle = color;
    ctx.lineWidth = move.name === 'special' ? 14 : 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 10, move.range * 0.5, -1.3 + activeP * 0.9, 0.6 + activeP * 0.9);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 10, move.range * 0.5, -1.2 + activeP * 0.9, 0.5 + activeP * 0.9);
    ctx.stroke();
    if (move.name === 'special') {
      ctx.globalAlpha = 0.5 * (1 - activeP);
      ctx.fillStyle = '#ff8c1a';
      ctx.beginPath();
      ctx.arc(0, 10, move.range * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawFallen(ctx) {
    // Lying flat on the floor, weapon dropped beside the hand.
    const d = this.def;
    ctx.save();
    ctx.translate(0, -14);
    ctx.rotate(this.facing > 0 ? -0.06 : 0.06);
    ctx.fillStyle = d.secondary;
    ctx.beginPath();
    ctx.ellipse(0, 0, 62, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.primary;
    ctx.fillRect(-46, -8, 92, 7);
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(66 * this.facing, -6, 12, 0, Math.PI * 2);
    ctx.fill();
    if (d.id === 'kaito') {
      ctx.fillStyle = '#8a6b3a';
      ctx.beginPath();
      ctx.ellipse(66 * this.facing, -16, 24, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}
