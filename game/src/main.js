// Ember Clash — game orchestration: the state machine (title → intro →
// fight → round end → match end), hit resolution, hitstop, the round timer
// and the fixed-timestep loop. Fighters, stage, HUD, particles, audio and
// the CPU brain each live in their own module.
import { Fighter } from './fighter.js';
import { FIGHTER_DEFS } from './moves.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { CpuBrain } from './ai.js';
import { Particles } from './particles.js';
import { drawStage, GROUND_Y } from './stage.js';
import { Hud } from './hud.js';
import { SoundBank } from './audio.js';
import { makeRng } from './rng.js';
import { DemoDirector } from './demo.js';

const W = 1280;
const H = 720;
const DT = 1 / 60;
const ROUND_TIME = 60;
const ROUNDS_TO_WIN = 2;

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const SEED = Number.isFinite(seedParam) ? seedParam : Math.floor(Math.random() * 1e9);
const rng = makeRng(SEED);
const SHOT = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const input = new Input();
const sound = new SoundBank();
const particles = new Particles(rng);
const hud = new Hud();
const cpu = new CpuBrain(rng);

// Title-screen backdrop fighters, idle on the stage flanking the menu.
const titleP1 = new Fighter(FIGHTER_DEFS.kaito, 300, 1, rng);
const titleP2 = new Fighter(FIGHTER_DEFS.mira, 980, -1, rng);

const game = {
  state: 'title', // title | intro | fight | roundEnd | matchEnd
  mode: 'versus', // versus | cpu (highlighted on the title screen)
  p1: new Fighter(FIGHTER_DEFS.kaito, 420, 1, rng),
  p2: new Fighter(FIGHTER_DEFS.mira, 860, -1, rng),
  round: 1,
  timer: ROUND_TIME,
  frame: 0,
  time: 0,
  hitstop: 0,
  frozen: false,
  paused: false,
  lastHit: null,
  roundEndTimer: 0,
  roundWinner: null,
  matchWinner: null,
  introTimer: 0,
  demo: null,
  hud,
  stateFrame: 0,
};

window.__game = game;
window.__shotReady = false;

input.onFirstGesture = () => {
  sound.unlock();
  sound.startMusic();
};

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function startMatch(mode) {
  game.mode = mode;
  game.p1.roundsWon = 0;
  game.p2.roundsWon = 0;
  game.round = 1;
  game.matchWinner = null;
  startRound();
}

function startRound() {
  game.p1.reset(420, 1);
  game.p2.reset(860, -1);
  game.timer = ROUND_TIME;
  game.state = 'intro';
  game.introTimer = 0;
  hud.showBanner(`ROUND ${game.round}`, '', 1.0, '#ffffff');
  if (game.demo) game.demo.setup();
}

function endRound(winner, reason) {
  game.state = 'roundEnd';
  game.roundWinner = winner;
  game.roundEndTimer = 0;
  if (winner) winner.roundsWon++;
  const text = reason === 'time' ? 'TIME UP' : 'K.O.';
  hud.showBanner(text, winner ? `${winner.def.name} takes the round` : 'Draw', 1.8, '#ff5a3c');
  if (reason !== 'time') sound.ko();
}

function endMatch(winner) {
  game.state = 'matchEnd';
  game.matchWinner = winner;
  winner.state = 'win';
  winner.stateFrame = 0;
}

function resolveHits() {
  for (const [attacker, defender] of [[game.p1, game.p2], [game.p2, game.p1]]) {
    if (defender.state === 'ko' || attacker.state === 'ko') continue;
    const box = attacker.attackHitbox();
    if (!box || attacker.attack.hitDone) continue;
    if (!rectsOverlap(box, defender.hurtbox())) continue;
    attacker.attack.hitDone = true;
    const move = attacker.attack.move;
    const wasAlive = defender.hp > 0;
    const contactX = defender.x - defender.facing * 20;
    const contactY = defender.y - defender.height * 0.6;
    const result = defender.takeHit(move, attacker.x);
    game.lastHit = { frame: game.frame, move: move.name, result };
    attacker.gainMeter(move.meterGain);
    if (result === 'block') {
      sound.block();
      particles.burst(contactX, contactY, '#9fd8ff', 8, 260);
      particles.addShake(2);
      game.hitstop = 2;
    } else {
      const sparkColor = move.name === 'special' ? '#ffb347' : '#ffe08a';
      particles.burst(contactX, contactY, sparkColor, move.name === 'special' ? 26 : 14, move.name === 'special' ? 520 : 380);
      particles.ring(contactX, contactY, sparkColor, move.name === 'special' ? 90 : 46);
      particles.damageNumber(contactX, contactY - 30, `-${move.damage}`, '#ffffff');
      particles.addShake(move.name === 'special' ? 12 : move.name === 'heavy' ? 7 : 3);
      game.hitstop = move.hitstop;
      if (move.name === 'special') sound.superHit();
      else if (move.name === 'heavy') sound.heavyHit();
      else sound.hit();
      if (result === 'ko' && wasAlive) {
        game.roundEndTimer = -1.4; // let the KO pose read before the banner
      }
    }
  }
}

function stepFight(demoInputs) {
  // Inputs: demo script, CPU, or the keyboard.
  let in1 = null;
  let in2 = null;
  if (demoInputs) { in1 = demoInputs.p1; in2 = demoInputs.p2; }
  if (!in1) in1 = input.readFighter(P1_KEYS, game.p1.facing);
  if (!in2) {
    in2 = game.mode === 'cpu' ? cpu.decide(game.p2, game.p1) : input.readFighter(P2_KEYS, game.p2.facing);
  }

  if (game.hitstop > 0) {
    game.hitstop--;
    return;
  }

  game.p1.update(DT, in1, game.p2, sound);
  game.p2.update(DT, in2, game.p1, sound);

  // Body push: fighters never overlap.
  const minDist = 58;
  const overlap = minDist - Math.abs(game.p2.x - game.p1.x);
  if (overlap > 0 && game.p1.y === GROUND_Y && game.p2.y === GROUND_Y) {
    const push = overlap / 2;
    const dir = game.p2.x >= game.p1.x ? 1 : -1;
    game.p1.x = Math.max(90, game.p1.x - push * dir);
    game.p2.x = Math.min(1190, game.p2.x + push * dir);
  }

  resolveHits();

  game.timer -= DT;
  if (game.timer <= 0) {
    game.timer = 0;
    const winner = game.p1.hp === game.p2.hp ? null
      : game.p1.hp > game.p2.hp ? game.p1 : game.p2;
    endRound(winner, 'time');
    return;
  }

  if (game.roundEndTimer < 0) {
    game.roundEndTimer += DT;
    if (game.roundEndTimer >= 0) {
      const loser = game.p1.hp <= 0 ? game.p1 : game.p2;
      const winner = loser === game.p1 ? game.p2 : game.p1;
      endRound(winner, 'ko');
    }
  }
}

function step(dt) {
  game.frame++;
  game.time += dt;
  hud.update(dt);
  particles.update(dt);

  // Ambient embers rising from the torches and lanterns.
  if (game.frame % 12 === 0) {
    particles.ember(60 + rng() * 40, GROUND_Y - 40);
    particles.ember(1180 + rng() * 40, GROUND_Y - 40);
  }
  if (game.frame % 40 === 0) {
    particles.ember(300 + rng() * 680, 300 + rng() * 120);
  }

  if (game.frozen) return;

  if (input.wasPressed('KeyM')) sound.toggleMute();
  if (input.wasPressed('Escape') || input.wasPressed('KeyP')) {
    if (game.state === 'fight' || game.state === 'intro') game.paused = !game.paused;
  }
  if (game.paused) return;

  // The demo director runs once per step in every live state (fight and
  // round end alike) so a staged shot can watch the round end too; its
  // inputs are only consumed by the fight step.
  let demoInputs = null;
  if (game.demo) demoInputs = game.demo.update();

  switch (game.state) {
    case 'title': {
      titleP1.update(dt, null, titleP2, null);
      titleP2.update(dt, null, titleP1, null);
      titleP1.facing = 1;
      titleP2.facing = -1;
      if (input.wasPressed('Digit1')) { game.mode = 'versus'; sound.select(); }
      if (input.wasPressed('Digit2')) { game.mode = 'cpu'; sound.select(); }
      if (input.wasPressed('Enter')) {
        sound.select();
        startMatch(game.mode);
      }
      break;
    }
    case 'intro': {
      game.introTimer += dt;
      if (game.introTimer > 0.55 && !game._fightAnnounced) {
        game._fightAnnounced = true;
        hud.showBanner('FIGHT!', '', 0.6, '#ffd166');
        sound.bell();
      }
      if (game.introTimer > 1.15) {
        game.state = 'fight';
        game._fightAnnounced = false;
      }
      break;
    }
    case 'fight': {
      stepFight(demoInputs);
      break;
    }
    case 'roundEnd': {
      game.roundEndTimer += dt;
      if (game.roundEndTimer > 1.9) {
        if (game.roundWinner && game.roundWinner.roundsWon >= ROUNDS_TO_WIN) {
          endMatch(game.roundWinner);
        } else {
          game.round++;
          startRound();
        }
      }
      break;
    }
    case 'matchEnd': {
      if (input.wasPressed('Enter')) {
        sound.select();
        game.state = 'title';
      }
      break;
    }
    default:
      break;
  }
}

function render() {
  ctx.save();
  const shake = particles.offset();
  ctx.translate(shake.x, shake.y);
  drawStage(ctx, game.time, W, H);

  if (game.state === 'title') {
    titleP1.draw(ctx, game.time);
    titleP2.draw(ctx, game.time);
    hud.drawTitle(ctx, game.time, game.mode);
  } else {
    game.p1.draw(ctx, game.time);
    game.p2.draw(ctx, game.time);
    particles.draw(ctx);
    hud.draw(ctx, game.p1, game.p2, game.timer, game.mode);
    if (game.state === 'matchEnd' && game.matchWinner) {
      const loser = game.matchWinner === game.p1 ? game.p2 : game.p1;
      hud.drawMatchEnd(ctx, game.matchWinner, loser);
    }
    if (game.paused) hud.drawPaused(ctx);
  }
  ctx.restore();
}

// Title menu clicks: the two mode buttons, plus "fight again" on the
// match-end screen.
canvas.addEventListener('click', (e) => {
  sound.unlock();
  sound.startMusic();
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * W;
  const y = ((e.clientY - rect.top) / rect.height) * H;
  if (game.state === 'title') {
    if (x >= 400 && x <= 880 && y >= 330 && y <= 392) {
      sound.select();
      startMatch('versus');
    } else if (x >= 400 && x <= 880 && y >= 420 && y <= 482) {
      sound.select();
      startMatch('cpu');
    }
  } else if (game.state === 'matchEnd') {
    sound.select();
    game.state = 'title';
  }
});

// Screenshot staging: ?shot=title|fight|special|ko&seed=1
if (SHOT === 'title') {
  window.__shotReady = true; // title screen is ready as soon as it paints
} else if (SHOT === 'fight' || SHOT === 'special' || SHOT === 'ko') {
  game.demo = new DemoDirector(game, SHOT);
  startMatch('versus');
}

// Fixed-timestep loop.
let last = performance.now();
let acc = 0;
function loop(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += elapsed;
  let steps = 0;
  while (acc >= DT && steps < 5) {
    step(DT);
    acc -= DT;
    steps++;
  }
  if (steps === 5) acc = 0;
  render();
  input.endFrame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
