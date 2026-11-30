// The stage: "Lantern Festival Rooftop" — a night rooftop over a festival
// town. Drawn in three parallax layers so the scene has depth: a gradient
// sky with a moon and drifting clouds, distant pagoda silhouettes, then the
// rooftop floor with planks, lanterns and torches in the foreground.
export const GROUND_Y = 600;
export const STAGE_LEFT = 90;
export const STAGE_RIGHT = 1190;

const LANTERNS = [
  { x: 150, y: 300, sway: 0.9, color: '#ff5a4e' },
  { x: 320, y: 260, sway: 1.3, color: '#ffb347' },
  { x: 640, y: 240, sway: 1.0, color: '#ff5a4e' },
  { x: 960, y: 260, sway: 1.2, color: '#ffb347' },
  { x: 1130, y: 300, sway: 0.8, color: '#ff5a4e' },
];

export function drawStage(ctx, time, width, height) {
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#0b1026');
  sky.addColorStop(0.45, '#1c2450');
  sky.addColorStop(0.75, '#3a2b55');
  sky.addColorStop(1, '#120e1e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Stars.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173.3) % width;
    const sy = (i * 97.7) % 300;
    ctx.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(i * 1.7 + time * 0.6));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Moon with halo.
  const mx = 1050, my = 110;
  const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 120);
  halo.addColorStop(0, 'rgba(255,244,200,0.55)');
  halo.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 130, my - 130, 260, 260);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(mx, my, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8d89a';
  ctx.beginPath();
  ctx.arc(mx - 14, my - 8, 8, 0, Math.PI * 2);
  ctx.arc(mx + 12, my + 14, 6, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(120,130,190,0.16)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + time * 8) % (width + 320)) - 160;
    const cy = 90 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 110, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 60, cy + 8, 80, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant mountains.
  ctx.fillStyle = '#141a38';
  ctx.beginPath();
  ctx.moveTo(0, 480);
  ctx.lineTo(180, 330); ctx.lineTo(330, 470); ctx.lineTo(520, 350);
  ctx.lineTo(700, 480); ctx.lineTo(880, 360); ctx.lineTo(1060, 480);
  ctx.lineTo(1280, 380); ctx.lineTo(1280, 620); ctx.lineTo(0, 620);
  ctx.closePath();
  ctx.fill();

  // Pagoda silhouettes.
  drawPagoda(ctx, 210, 470, 0.8);
  drawPagoda(ctx, 1060, 460, 1.0);
  drawPagoda(ctx, 620, 490, 0.62);

  // Festival town glow on the horizon.
  const glow = ctx.createLinearGradient(0, 470, 0, 620);
  glow.addColorStop(0, 'rgba(255,150,60,0)');
  glow.addColorStop(1, 'rgba(255,150,60,0.28)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 470, width, 150);

  // Rooftop floor: wooden planks with a warm rim light.
  ctx.fillStyle = '#4a3226';
  ctx.fillRect(0, GROUND_Y, width, height - GROUND_Y);
  ctx.fillStyle = '#5a3d2c';
  for (let i = 0; i < 10; i++) {
    ctx.fillRect(0, GROUND_Y + 4 + i * 12, width, 5);
  }
  ctx.fillStyle = '#6b4a35';
  for (let x = 0; x < width; x += 90) {
    ctx.fillRect(x, GROUND_Y, 3, height - GROUND_Y);
  }
  ctx.fillStyle = 'rgba(255,180,90,0.35)';
  ctx.fillRect(0, GROUND_Y, width, 3);

  // Hanging lanterns (sway gently, glow).
  for (const lamp of LANTERNS) {
    const sway = Math.sin(time * lamp.sway) * 7;
    const lx = lamp.x + sway;
    ctx.strokeStyle = '#2a1c12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lamp.x, 190);
    ctx.lineTo(lx, lamp.y);
    ctx.stroke();
    const lg = ctx.createRadialGradient(lx, lamp.y + 16, 4, lx, lamp.y + 16, 60);
    lg.addColorStop(0, 'rgba(255,160,70,0.5)');
    lg.addColorStop(1, 'rgba(255,160,70,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(lx - 62, lamp.y - 46, 124, 124);
    ctx.fillStyle = lamp.color;
    ctx.beginPath();
    ctx.ellipse(lx, lamp.y + 16, 15, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(lx - 2, lamp.y - 2, 4, 36);
    ctx.fillStyle = '#2a1c12';
    ctx.fillRect(lx - 6, lamp.y - 8, 12, 5);
    ctx.fillRect(lx - 6, lamp.y + 32, 12, 5);
  }

  // Torch flames at the floor edges.
  drawTorch(ctx, 60, GROUND_Y, time, 0);
  drawTorch(ctx, 1220, GROUND_Y, time, 1.4);
}

function drawPagoda(ctx, x, baseY, scale) {
  ctx.fillStyle = '#0e1330';
  const w = 90 * scale;
  const h = 130 * scale;
  ctx.fillRect(x - w * 0.28, baseY - h, w * 0.56, h);
  for (let i = 0; i < 3; i++) {
    const ry = baseY - h + i * (h / 3);
    const rw = w * (1 - i * 0.16);
    ctx.beginPath();
    ctx.moveTo(x - rw / 2 - 12, ry);
    ctx.lineTo(x + rw / 2 + 12, ry);
    ctx.lineTo(x + rw / 2 - 4, ry + 10);
    ctx.lineTo(x - rw / 2 + 4, ry + 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(x, baseY - h - 26 * scale);
  ctx.lineTo(x + 8 * scale, baseY - h);
  ctx.lineTo(x - 8 * scale, baseY - h);
  ctx.closePath();
  ctx.fill();
}

function drawTorch(ctx, x, y, time, phase) {
  ctx.fillStyle = '#3a2818';
  ctx.fillRect(x - 3, y - 34, 6, 34);
  const flick = Math.sin(time * 9 + phase) * 2 + Math.sin(time * 17 + phase * 2);
  const fg = ctx.createRadialGradient(x, y - 44, 2, x, y - 44, 26);
  fg.addColorStop(0, 'rgba(255,200,90,0.8)');
  fg.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = fg;
  ctx.fillRect(x - 28, y - 72, 56, 56);
  ctx.fillStyle = '#ff9a2a';
  ctx.beginPath();
  ctx.ellipse(x + flick, y - 44, 6, 12 + flick * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe08a';
  ctx.beginPath();
  ctx.ellipse(x + flick, y - 40, 3, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}
