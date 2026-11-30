// Particles: hit sparks, ember drift, shockwave rings and floating damage
// numbers, plus the screen shake that sells a heavy hit. All positions are
// in stage space; the renderer applies the shake offset.
export class Particles {
  constructor(rng) {
    this.rng = rng;
    this.list = [];
    this.shake = 0;
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const s = speed * (0.35 + this.rng() * 0.85);
      this.list.push({
        type: 'spark', x, y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60,
        life: 0, maxLife: 0.28 + this.rng() * 0.22,
        size: 2 + this.rng() * 3, color,
      });
    }
  }

  ring(x, y, color, maxRadius) {
    this.list.push({ type: 'ring', x, y, life: 0, maxLife: 0.35, size: 6, color, maxRadius });
  }

  ember(x, y) {
    this.list.push({
      type: 'ember', x, y,
      vx: (this.rng() - 0.5) * 14, vy: -18 - this.rng() * 26,
      life: 0, maxLife: 1.6 + this.rng() * 1.6,
      size: 1.5 + this.rng() * 2.5,
      color: this.rng() < 0.5 ? '#ffb347' : '#ff7a3c',
    });
  }

  damageNumber(x, y, text, color) {
    this.list.push({ type: 'text', x, y, vx: 0, vy: -70, life: 0, maxLife: 0.7, size: 22, color, text });
  }

  addShake(amount) {
    this.shake = Math.min(16, this.shake + amount);
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 42);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life += dt;
      if (p.life >= p.maxLife) { this.list.splice(i, 1); continue; }
      if (p.type === 'spark') { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      if (p.type === 'ember') { p.x += p.vx * dt + Math.sin(p.life * 6) * 8 * dt; p.y += p.vy * dt; }
      if (p.type === 'text') { p.y += p.vy * dt; }
    }
  }

  // Shake offset for this frame (decays with the shake value itself).
  offset() {
    if (this.shake < 0.4) return { x: 0, y: 0 };
    const s = this.shake;
    return {
      x: (this.rng() * 2 - 1) * s,
      y: (this.rng() * 2 - 1) * s * 0.6,
    };
  }

  draw(ctx) {
    for (const p of this.list) {
      const t = 1 - p.life / p.maxLife;
      if (p.type === 'spark') {
        ctx.globalAlpha = t;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      } else if (p.type === 'ember') {
        ctx.globalAlpha = t * 0.8;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'ring') {
        ctx.globalAlpha = t;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6 + (p.maxRadius - 6) * (1 - t), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.type === 'text') {
        ctx.globalAlpha = Math.min(1, t * 2);
        ctx.fillStyle = p.color;
        ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
      }
    }
    ctx.globalAlpha = 1;
  }
}
