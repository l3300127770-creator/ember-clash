// HUD: health bars, names, round pips, the timer, super meters and the
// big centre banners (ROUND 1, FIGHT!, K.O., the winner). All drawn on the
// same canvas as the fight so the screenshots read at a glance.
export class Hud {
  constructor() {
    this.banner = null; // { text, sub, t, dur, color }
  }

  showBanner(text, sub, dur, color) {
    this.banner = { text, sub: sub || '', t: 0, dur, color: color || '#ffffff' };
  }

  update(dt) {
    if (this.banner) {
      this.banner.t += dt;
      if (this.banner.t >= this.banner.dur) this.banner = null;
    }
  }

  drawBar(ctx, x, y, w, h, frac, color, alignRight) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    const fillW = Math.max(0, (w - 6) * Math.max(0, frac));
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    if (alignRight) {
      grad.addColorStop(0, '#ffb347');
      grad.addColorStop(1, color);
    } else {
      grad.addColorStop(0, color);
      grad.addColorStop(1, '#ffb347');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    if (alignRight) {
      ctx.roundRect(x + 3 + (w - 6 - fillW), y + 3, fillW, h - 6, 4);
    } else {
      ctx.roundRect(x + 3, y + 3, fillW, h - 6, 4);
    }
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.stroke();
    ctx.restore();
  }

  drawMeter(ctx, x, y, w, h, frac, alignRight) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.fill();
    const fillW = Math.max(0, (w - 4) * Math.max(0, frac));
    ctx.fillStyle = frac >= 1 ? '#ffd166' : '#7ec8e3';
    if (frac >= 1) ctx.shadowColor = '#ffd166';
    if (frac >= 1) ctx.shadowBlur = 12;
    ctx.beginPath();
    if (alignRight) {
      ctx.roundRect(x + 2 + (w - 4 - fillW), y + 2, fillW, h - 4, 3);
    } else {
      ctx.roundRect(x + 2, y + 2, fillW, h - 4, 3);
    }
    ctx.fill();
    ctx.restore();
  }

  drawPips(ctx, cx, y, won, total) {
    for (let i = 0; i < total; i++) {
      ctx.beginPath();
      ctx.arc(cx + (i - (total - 1) / 2) * 22, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = i < won ? '#ffd166' : 'rgba(255,255,255,0.25)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  draw(ctx, p1, p2, timerSeconds, mode) {
    const W = 1280;
    // Health bars.
    this.drawBar(ctx, 40, 26, 500, 26, p1.hp / 100, p1.def.primary, false);
    this.drawBar(ctx, W - 540, 26, 500, 26, p2.hp / 100, p2.def.primary, true);
    // Names.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(p1.def.name, 44, 78);
    ctx.textAlign = 'right';
    ctx.fillText(p2.def.name, W - 44, 78);
    ctx.font = '13px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'left';
    ctx.fillText(p1.def.title, 44, 98);
    ctx.textAlign = 'right';
    ctx.fillText(p2.def.title, W - 44, 98);
    // Timer in the middle.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.arc(W / 2, 46, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(timerSeconds))), W / 2, 56);
    // Round pips under the timer.
    this.drawPips(ctx, W / 2, 92, p1.roundsWon, 2);
    // Super meters, bottom corners.
    this.drawMeter(ctx, 40, 678, 220, 14, p1.meter / 100, false);
    this.drawMeter(ctx, W - 260, 678, 220, 14, p2.meter / 100, true);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(p1.meter >= 100 ? 'SUPER READY — press H' : 'SUPER', 44, 670);
    ctx.textAlign = 'right';
    ctx.fillText(p2.meter >= 100 ? (mode === 'cpu' ? 'SUPER READY' : 'SUPER READY — press ;') : 'SUPER', W - 44, 670);

    // Centre banner.
    if (this.banner) {
      const b = this.banner;
      const pop = Math.min(1, b.t * 6);
      const alpha = b.t > b.dur - 0.25 ? Math.max(0, (b.dur - b.t) / 0.25) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(W / 2, 330);
      ctx.scale(pop, pop);
      ctx.textAlign = 'center';
      ctx.font = 'bold 92px "Trebuchet MS", sans-serif';
      ctx.lineWidth = 10;
      ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      ctx.strokeText(b.text, 0, 0);
      ctx.fillStyle = b.color;
      ctx.fillText(b.text, 0, 0);
      if (b.sub) {
        ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
        ctx.lineWidth = 6;
        ctx.strokeText(b.sub, 0, 44);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(b.sub, 0, 44);
      }
      ctx.restore();
    }
  }

  drawTitle(ctx, time, mode) {
    const W = 1280;
    ctx.save();
    // Dim the stage behind the menu.
    ctx.fillStyle = 'rgba(8,8,20,0.55)';
    ctx.fillRect(0, 0, W, 720);
    ctx.textAlign = 'center';
    // Logo.
    const glow = 0.6 + 0.4 * Math.sin(time * 2);
    ctx.shadowColor = '#ff5a1f';
    ctx.shadowBlur = 30 * glow;
    ctx.fillStyle = '#ffe9c4';
    ctx.font = 'bold 108px "Trebuchet MS", sans-serif';
    ctx.fillText('EMBER CLASH', W / 2, 210);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.fillText('— A TWO-PLAYER FIGHTING GAME —', W / 2, 258);
    // Mode buttons.
    const modes = [
      { id: 'versus', label: '2P VERSUS', sub: 'Two players, one keyboard', y: 330 },
      { id: 'cpu', label: '1P vs CPU', sub: 'Fight the computer', y: 420 },
    ];
    for (const m of modes) {
      const selected = mode === m.id;
      ctx.fillStyle = selected ? 'rgba(255,90,31,0.9)' : 'rgba(20,20,40,0.85)';
      ctx.beginPath();
      ctx.roundRect(W / 2 - 240, m.y, 480, 62, 10);
      ctx.fill();
      ctx.strokeStyle = selected ? '#ffd166' : 'rgba(255,255,255,0.5)';
      ctx.lineWidth = selected ? 3 : 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
      ctx.fillText(m.label, W / 2, m.y + 34);
      ctx.fillStyle = '#ffd166';
      ctx.font = '16px "Trebuchet MS", sans-serif';
      ctx.fillText(m.sub, W / 2, m.y + 56);
    }
    // Controls.
    ctx.fillStyle = '#e8e8f0';
    ctx.font = '17px "Trebuchet MS", sans-serif';
    ctx.fillText('P1 — A/D move · W jump · S crouch · F light · G heavy · H special', W / 2, 540);
    ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ crouch · K light · L heavy · ; special', W / 2, 568);
    ctx.fillStyle = '#9a9ab0';
    ctx.font = '15px "Trebuchet MS", sans-serif';
    ctx.fillText('First to 2 rounds wins · 60 second rounds · Hold away to block · M mute · Esc pause', W / 2, 606);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.fillText('Click a mode, or press 1 / 2', W / 2, 650);
    ctx.restore();
  }

  drawMatchEnd(ctx, winner, loser) {
    const W = 1280;
    ctx.save();
    ctx.fillStyle = 'rgba(8,8,20,0.6)';
    ctx.fillRect(0, 0, W, 720);
    ctx.textAlign = 'center';
    ctx.shadowColor = winner.def.primary;
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
    ctx.fillText(`${winner.def.name} WINS`, W / 2, 300);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
    ctx.fillText(winner.def.title + ' takes the rooftop', W / 2, 348);
    ctx.fillStyle = '#e8e8f0';
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillText(`Final score — ${winner.def.name} ${winner.roundsWon} : ${loser.roundsWon} ${loser.def.name}`, W / 2, 400);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText('Press Enter or click to fight again', W / 2, 470);
    ctx.restore();
  }

  drawPaused(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(8,8,20,0.65)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
    ctx.fillText('PAUSED', 640, 340);
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#e8e8f0';
    ctx.fillText('Esc to resume · M to mute', 640, 390);
    ctx.restore();
  }
}
