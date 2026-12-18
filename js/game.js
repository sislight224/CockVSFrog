// Game engine: turns, physics, the computer player, and drawing the battlefield.
const $ = id => document.getElementById(id);
const cv = $('game'), cx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const FIGHTER_R = 40, WALK = 240, STEP = 1 / 120, CHARGE_TIME = 1.15;
// How badly the computer aims (degrees, power) and how often it panic-hops.
const LEVELS = [{ ang: 11, pow: .15, hop: .08 }, { ang: 5, pow: .07, hop: .25 }, { ang: .8, pow: .01, hop: .5 }];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rand = (a, b) => a + Math.random() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / .75;
const sign = v => v < 0 ? -1 : 1;

let W = 0, H = 0, S = 1, D = 1, VW = 1280, VH = 720, VT = 0, camX = 0, back = null, now = 0;
let stage = STAGES.farm, stageId = 'farm';
let M = null; // the current match, or null on the title screen
const score = [0, 0];
const input = { left: 0, right: 0, up: 0, down: 0, px: 900, py: 300 };
const demo = [{ id: 'chick', dir: 1, held: 'egg' }, { id: 'frog', dir: -1, held: 'slime' }].map(f => ({ ...f, sq: 1, hp: 100, walk: 0 }));

// ---------- layout
function resize() {
  const r = $('stage').getBoundingClientRect();
  if (!r.width || !r.height) return;
  W = r.width; H = r.height; D = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(W * D); cv.height = Math.round(H * D);
  S = Math.min(H / 720, W / (W < 640 ? 860 : 1280)); // phones see part of the field, everyone else all of it
  VW = W / S; VH = H / S; VT = 720 - VH; back = null;
  camX = VW >= 1280 ? (1280 - VW) / 2 : clamp(camX, 0, 1280 - VW);
}
function paintBack() {
  const x0 = Math.min(0, (1280 - VW) / 2) - 24, x1 = Math.max(1280, (1280 + VW) / 2) + 24, k = S * D, c = document.createElement('canvas');
  c.width = Math.ceil((x1 - x0) * k); c.height = Math.ceil((VH + 48) * k);
  const b = c.getContext('2d');
  b.lineJoin = b.lineCap = 'round'; b.setTransform(k, 0, 0, k, -x0 * k, -(VT - 24) * k);
  stage.back(b, x0, x1, VT - 24);
  back = { c, x0, y0: VT - 24, w: c.width / k, h: c.height / k };
}

// ---------- match set-up
function makeFighter(i, ai) {
  return {
    i, id: i ? 'frog' : 'chick', name: i ? 'Frog' : 'Chick', dir: i ? -1 : 1, ai,
    min: i ? 735 : 60, max: i ? 1220 : 545, x: i ? 1040 : 240, y: 0, vx: 0, vy: 0, air: false,
    hp: 100, ang: 52, stam: WALK, hops: 3, hopped: 0, last: null,
    hand: [i ? 'slime' : 'egg', null, null, null, null], bag: [], sel: 0,
    bees: 0, spicy: 0, frozen: 0, hot: false, ice: false, shield: 0, gold: 0,
    sq: 1, sqv: 0, walk: 0, moving: false, face: '', faceT: 0, thrown: 0, charge: 0,
    shots: 0, hits: 0, dealt: 0, big: 0, turns: 0,
  };
}
function startMatch(saved) {
  const p = readSetup(); setStage(p.place);
  M = {
    setup: p, phase: 'intro', t: 0, turn: Math.random() < .5 ? 0 : 1, round: 0, wind: 0,
    f: [0, 1].map(i => makeFighter(i, p.mode === 'cpu' && i !== p.side ? p.level : null)),
    projs: [], later: [], parts: [], decals: [], plants: [], clouds: [], crates: [], props: [], pops: [], words: [], bubbles: [],
    scale: 1, shake: 0, quiet: 0, charging: false, ct: 0, dmg: [0, 0], shot: null,
  };
  if (saved) { M.turn = saved.turn; M.round = saved.round; saved.f.forEach((s, i) => Object.assign(M.f[i], s)); M.plants = saved.plants; M.clouds = saved.clouds; }
  for (const f of M.f) { f.y = stage.ground(f.x); fillHand(f); }
  $('app').className = ''; $('menu').hidden = $('over').hidden = true; $('hud').hidden = $('deck').hidden = false;
  $('windname').textContent = stage.windName || 'Wind';
  ui(); items();
  const mine = M;
  say(M.f[0], 'start');
  setTimeout(() => { if (M === mine && M.phase === 'intro') { say(M.f[1], 'start'); Sound.play('ribbit'); } }, 900);
  tell('Fighters, be silly. Be safe. Mostly be silly.'); word(640, 330, 'FIGHT!', '#ffd23f', 2); Sound.play('cheep');
}
function readSetup() { const v = n => document.querySelector(`input[name=${n}]:checked`).value; return { mode: v('mode'), side: +v('side'), level: +v('level'), place: v('place') }; }
function setStage(id) { if (stageId !== id) { stageId = id; stage = STAGES[id]; back = null; } }
function fillHand(f) {
  for (let i = 1; i < 5; i++) if (!f.hand[i]) {
    if (!f.bag.length) f.bag = SPECIALS.filter(k => !f.hand.includes(k)).sort(() => Math.random() - .5);
    f.hand[i] = f.bag.pop();
  }
}
const cur = () => M.f[M.turn], foe = f => M.f[f.i ^ 1], isHuman = f => f.ai === null;
const canAct = () => !!M && M.phase === 'aim' && isHuman(cur());

function nextTurn() {
  if (M.round++) M.turn ^= 1;
  const f = cur();
  M.phase = 'aim'; M.t = 0; M.charging = false; M.dmg = [0, 0]; M.shot = null;
  M.wind = Math.round(clamp(M.wind * .3 + rand(-9, 9), -9, 9));
  for (const L of ['plants', 'clouds']) M[L] = M[L].filter(o => --o.turns > 0);
  for (const g of M.f) { g.hopped = 0; g.charge = 0; }
  f.turns++; f.stam = WALK; f.sel = 0; fillHand(f);
  f.hot = f.spicy > 0; f.spicy = 0; f.ice = f.frozen > 0; f.frozen = 0; if (f.ice) f.stam = 0;
  tell(`${f.name}’s turn.` + (M.round <= 2 && isHuman(f) ? ' Point to aim, hold to charge, let go to throw. Walk first if you like.' : ''));
  Sound.play('turn');
  if (f.bees) { f.bees--; hurt(f, 6); word(f.x, f.y - 150, 'BZZT!', '#ffd23f'); Sound.play('buzz'); if (f.hp <= 0) return finish(); }
  if (f.ice) { say(f, 'stuck'); tell(`${f.name}’s feet are frozen. No walking this turn.`); }
  if (f.hot) tell(`${f.name} is on fire, orally. Expect wobbly aim.`);
  if (M.round > 2 && !M.crates.length && Math.random() < .38) {
    const g = M.f[Math.random() < .6 ? M.turn : M.turn ^ 1];
    M.crates.push({ x: rand(g.min + 20, g.max - 20), y: VT - 60, down: false });
  }
  if (f.ai !== null) planMove(f);
  ui(); items();
}

// ---------- flight. Shared by real throws and by the computer's practice throws.
function fly(p, dt, target) {
  const w = p.w, g = stage.g; p.t += dt;
  if (p.roll) { p.vx -= sign(p.vx) * 130 * dt; p.x += p.vx * dt; p.y = stage.ground(p.x) - w.size; p.rot += p.vx * dt / w.size; return; }
  if (w.fly === 'homing' && p.t > .45 && p.t < 5) {
    const past = (p.x - 640) * target.dir < -60; // clear the wall first, then dive
    const gx = past ? target.x : 640 - target.dir * 90, gy = past ? target.y - 45 : stage.ground(640) - stage.wall.h - 110;
    const a = Math.atan2(p.vy, p.vx); let d = Math.atan2(gy - p.y, gx - p.x) - a; d = Math.atan2(Math.sin(d), Math.cos(d));
    const b = a + clamp(d, -4.2 * dt, 4.2 * dt); p.vx = Math.cos(b) * 520; p.vy = Math.sin(b) * 520;
  } else {
    p.vy += g * w.grav * (p.drop ? 2.6 : 1) * dt;
    if (!p.drop) p.vx += M.wind * 17 * stage.windMul * w.wind * dt;
    if (w.fly === 'boomerang') p.vx -= p.dir * 300 * (g / 900) * dt;
    if (w.fly === 'drop' && !p.drop && p.vy > 0) { p.drop = true; p.vx = 0; p.vy = 160; }
    if (w.fly === 'puff') p.size = Math.min(34, w.size + Math.max(0, p.t - .35) * 40);
  }
  p.x += p.vx * dt; p.y += p.vy * dt;
}
function launch(f, w, ang, pow) {
  const a = ang * Math.PI / 180, v = (300 + 900 * pow) * w.speed * stage.speed;
  return { w, x: f.x + f.dir * 6, y: f.y - 106, vx: Math.cos(a) * v * f.dir, vy: -Math.sin(a) * v, dir: f.dir, t: 0, rot: 0, size: w.size, own: f, mult: 1, bounces: 0, bonus: 0 };
}
function hitsWall(p) { const s = stage.wall, y = stage.ground(640); return Math.abs(p.x - 640) < s.w + p.size * .6 && p.y > y - s.h - p.size * .5; }
const touches = (p, f) => Math.hypot(p.x - f.x, p.y - (f.y - 42)) < FIGHTER_R + p.size * .8;
function startRoll(p) { p.roll = true; p.vx = sign(p.vx) * clamp(Math.abs(p.vx) * .85, 240, 620); p.vy = 0; }
function bounce(p) { p.bounces++; p.y = stage.ground(p.x) - p.size; p.vy = -Math.abs(p.vy) * .68; p.vx *= .82; }
// How far from the target would this throw end up?
function rehearse(f, w, ang, pow, tx) {
  const T = { x: tx, y: stage.ground(tx), dir: foe(f).dir }, p = launch(f, w, ang, pow);
  for (let i = 0; i < 700; i++) {
    fly(p, 1 / 60, T);
    if (touches(p, T)) return 0;
    if (w.fly !== 'roll' && hitsWall(p)) return 500;
    if (p.roll) { if (Math.abs(p.vx) < 30) return Math.abs(p.x - tx); continue; }
    if (p.y > stage.ground(p.x) - p.size) {
      if (w.fly === 'roll') startRoll(p); else if (p.bounces < w.bounce) bounce(p); else return Math.abs(p.x - tx);
    }
  }
  return 600;
}

// ---------- throwing and landing
const wobble = f => f.hot ? Math.sin(now * 5.5) * 8 : 0;
function fire(f, pow) {
  const id = f.hand[f.sel], w = WEAPONS[id], p = launch(f, w, f.ang + wobble(f), pow);
  M.charging = false; f.charge = 0; f.thrown = 1; f.last = pow; f.shots++;
  p.mult = f.gold ? 1.5 : 1; p.gold = !!f.gold; f.gold = 0;
  M.projs.push(p); M.shot = id; M.phase = 'fly'; M.quiet = 0;
  if (f.sel) f.hand[f.sel] = null;
  Sound.play('throw'); Sound.play(id === 'uncle' ? 'scream' : f.i ? 'ribbit' : 'cheep');
  if (Math.random() < .75) say(f, 'throw');
  if (M.clouds.some(c => Math.abs(f.x - c.x) < c.r)) { hurt(f, 9); word(f.x, f.y - 160, 'COUGH!', '#d7e36a'); tell(`${f.name} breathed in to throw. Big mistake.`); }
  f.hot = f.ice = false; ui(); items();
}
function spawn(id, x, y, vx, vy, from, t = 0) { const w = WEAPONS[id]; M.projs.push({ w, x, y, vx, vy, dir: sign(vx), t, rot: 0, size: w.size, own: from.own, mult: from.mult, bounces: 0, bonus: 0, kid: true }); }

function stepProjectile(p) {
  const w = p.w, was = p.vy;
  fly(p, STEP, foe(p.own)); if (!p.roll && w.spin) p.rot += w.spin * p.dir * STEP;
  if (Math.random() < .12) part(p.x, p.y, { col: p.gold ? '#ffe36b' : w.id === 'chili' ? '#ffb13b' : w.id === 'sock' ? '#b7c93d' : '#ffffff', r: 4, life: .4, vy: -10, g: 0 });
  if (w.fly === 'split' && was < 0 && p.vy >= 0) {
    p.dead = true; word(p.x, p.y, 'POP POP!', w.col); Sound.play('pop');
    for (let i = 0; i < 7; i++) spawn('kernel', p.x, p.y, p.vx * (.72 + i * .09), rand(-130, 10), p);
    return;
  }
  for (const f of M.f) if ((f !== p.own || p.t > .5) && touches(p, f)) return impact(p, f);
  for (const c of M.crates) if (Math.hypot(p.x - c.x, p.y - c.y) < 26 + p.size) { smash(c); return impact(p, null); }
  if (w.fly !== 'roll' && w.id !== 'cow' && hitsWall(p)) {
    if (p.bounces < w.bounce) { p.bounces++; p.x -= sign(p.vx) * 12; p.vx *= -.6; p.vy *= .7; Sound.play('boing'); return; }
    return impact(p, null);
  }
  if (w.fly === 'roll' && !p.smash && Math.abs(p.x - 640) < stage.wall.w && p.y > stage.ground(640) - stage.wall.h) { p.smash = true; burst(p.x, p.y, stage.dust, 14); word(640, p.y - 60, 'RUDE!', '#ffd23f'); Sound.play('bonk'); }
  if (p.roll) { if (Math.abs(p.vx) < 30) { p.dead = true; burst(p.x, p.y, w.col, 6); } return; }
  if (p.y > stage.ground(p.x) - p.size) {
    if (w.fly === 'roll') { startRoll(p); Sound.play('bonk'); burst(p.x, p.y + 10, stage.dust, 8); return; }
    if (p.bounces < w.bounce) {
      bounce(p); burst(p.x, p.y + 10, stage.dust, 5); Sound.play(w.id === 'duck' ? 'squeak' : 'boing');
      if (w.id === 'duck') p.bonus += 5; else p.vx *= rand(.6, 1.35);
      return;
    }
    return impact(p, null);
  }
  if (p.t > 12 || p.x < -900 || p.x > 2180) p.dead = true;
}
function impact(p, hit) {
  const w = p.w, x = p.x, gy = stage.ground(x), y = Math.min(p.y, gy - 4), ground = !hit && y > gy - p.size - 14;
  p.dead = true; Sound.play(w.sfx);
  word(x, y - 36, pick(w.words), w.col, w.id === 'kernel' ? .7 : w.dmg > 24 ? 1.5 : 1);
  if (!p.kid) shake(w.dmg > 22 ? 13 : 6);
  if (w.id === 'bell') { // ring for the cow
    M.props.push({ type: 'target', x, y: gy, life: .95 });
    M.later.push({ t: .8, fn: () => spawn('cow', x, VT - 90, 0, 420 * stage.speed, p) });
    return;
  }
  burst(x, y, w.col, w.id === 'kernel' ? 5 : 16, w.r > 90 ? 1.5 : 1);
  boom(x, y, w.r, (w.dmg + p.bonus) * p.mult, hit, p, w);
  if (ground && ['egg', 'slime', 'melon', 'chili', 'duck'].includes(w.id)) {
    M.decals.push({ x, r: w.id === 'melon' ? 46 : 26, col: w.id === 'egg' ? '#fff6e2' : w.col, yolk: w.id === 'egg' });
    if (M.decals.length > 14) M.decals.shift();
  }
  if (w.id === 'cactus' && !hit) M.plants.push({ x: clamp(x, 40, 1240), turns: 7 });
  if (w.id === 'sock') M.clouds.push({ x, r: 115, turns: 4 });
  if (w.id === 'puffer') for (let i = 0; i < 12; i++) { const a = i * TAU / 12; part(x, y, { col: '#fff0cf', r: 4, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, life: .4, g: 0 }); }
  if (w.id === 'toaster') { M.props.push({ type: 'toaster', x, y: gy - 16, life: 1.7 }); for (const t of [.6, .85]) M.later.push({ t, fn: () => toastAt(x, gy - 34, foe(p.own), p) }); }
  if (w.id === 'cow') { shake(20); M.props.push({ type: 'cow', x, y: gy - 36, life: 2.1 }); }
}
function toastAt(x, y, e, p) { // solve the arc that lands on the target
  const dx = e.x + rand(-34, 34) - x, dy = (e.y - 40) - y, a = 64 * Math.PI / 180, ad = Math.max(8, Math.abs(dx));
  const v = Math.sqrt(clamp(stage.g * ad * ad / (2 * Math.cos(a) ** 2 * (ad * Math.tan(a) + dy + 1)), 2e4, 2.4e6));
  spawn('toast', x, y, Math.cos(a) * v * sign(dx), -Math.sin(a) * v, p, .2); Sound.play('bell'); word(x, y - 40, 'DING!', '#d99a4e');
}
function boom(x, y, r, dmg, hit, p, w) {
  for (const f of M.f) {
    const d = Math.max(0, Math.hypot(x - f.x, y - (f.y - 42)) - 34);
    let a = f === hit ? dmg : d < r ? dmg * .75 * (1 - d / r) : 0;
    if (f === p.own) a *= .5;
    a = Math.round(a); if (a < 1) continue;
    hurt(f, a, p.own);
    const k = w.knock * clamp(a / w.dmg, .3, 1.2);
    f.vx = (Math.abs(f.x - x) < 6 ? p.dir : sign(f.x - x)) * k;
    if (w.knock > 250) { f.vy = -Math.min(420, k * .7); f.air = true; }
    if (w.fx === 'bees') f.bees = 2; if (w.fx === 'spicy') f.spicy = 1; if (w.fx === 'frozen') f.frozen = 1;
  }
  for (const c of M.crates) if (w.r && Math.hypot(x - c.x, y - c.y) < w.r * .7 + 20) smash(c);
  ui();
}
function hurt(f, d, by) {
  if (f.shield && by) { d = Math.ceil(d / 2); f.shield = 0; word(f.x, f.y - 120, 'BLOOP!', '#7fdcff'); }
  d = Math.min(d, f.hp); f.hp -= d; M.dmg[f.i] += d; f.sqv -= 7; face(f, 'hurt', 1.1);
  if (d) M.pops.push({ x: f.x + rand(-12, 12), y: f.y - 110, txt: '-' + d, t: 0, col: '#ff5a4d' });
  if (by && by !== f) { by.dealt += d; by.big = Math.max(by.big, d); }
  for (let i = 0; i < 7; i++) part(f.x, f.y - 50, { col: f.i ? '#8fd14f' : '#ffe27a', r: f.i ? 5 : 7, kind: f.i ? 0 : 'feather', vx: rand(-200, 200), vy: rand(-280, -60), life: 1.1, g: f.i ? 700 : 160 });
  Sound.play(f.i ? 'ribbit' : 'cheep'); ui();
}
function smash(c) { if (c.gone) return; c.gone = true; burst(c.x, c.y, '#dba15b', 12); word(c.x, c.y - 40, 'OH NO!', '#dba15b'); }
function openCrate(f, c) {
  c.gone = true; Sound.play('crate'); say(f, 'crate'); burst(c.x, c.y, '#ffe36b', 14);
  const k = pick(f.hp < 70 ? ['soup', 'soup', 'shield', 'gold', 'hops'] : f.hp < 95 ? ['shield', 'gold', 'hops', 'soup'] : ['shield', 'gold', 'hops']);
  if (k === 'soup') { const n = Math.min(20, 100 - f.hp); f.hp += n; M.pops.push({ x: f.x, y: f.y - 120, txt: '+' + n, t: 0, col: '#7ed04f' }); tell(`Grandma’s soup! ${f.name} recovers ${n}.`); }
  if (k === 'shield') { f.shield = 1; tell(`A bubble! The next hit on ${f.name} is halved.`); }
  if (k === 'gold') { f.gold = 1; tell(`${f.name}’s next throw is golden: half as strong again.`); }
  if (k === 'hops') { f.hops += 2; tell(`Two extra panic hops for ${f.name}.`); }
  ui();
}

// ---------- after the dust settles
function wrapUp() {
  const a = cur(), v = foe(a), dv = M.dmg[v.i], da = M.dmg[a.i];
  const call = (list, d) => tell(pick(list).replaceAll('{a}', a.name).replaceAll('{v}', v.name).replaceAll('{d}', d));
  if (dv) a.hits++;
  if (dv && da) call(CALLS.both, dv); else if (dv) call(dv > 22 ? CALLS.big : CALLS.hit, dv); else if (da) call(CALLS.self, da); else call(CALLS.miss, 0);
  if (M.f.some(f => f.hp <= 0)) return finish();
  if (dv) { face(a, 'laugh', 1.5); if (Math.random() < .5) say(a, 'hit'); else say(v, v.hp < 30 ? 'low' : 'hurt'); }
  else if (da) { face(v, 'laugh', 1.5); say(a, 'self'); }
  else { face(v, 'laugh', 1.5); if (v.hopped) say(v, 'dodge'); else say(a, 'miss'); }
  M.phase = 'settle'; M.t = 0;
}
function finish() {
  if (M.phase === 'over') return;
  const [c, f] = M.f, mine = M;
  M.win = c.hp <= 0 && f.hp <= 0 ? -1 : c.hp <= 0 ? 1 : 0;
  M.phase = 'over'; M.t = 0; M.charging = false; M.scale = calm.matches ? 1 : .35; M.bubbles = []; M.projs = []; M.later = [];
  for (const g of M.f) {
    g.moving = false; g.charge = 0; g.faceT = 1e9; g.face = g.i === M.win ? 'win' : 'ko';
    if (g.face === 'ko') { g.vy = -380; g.vx = -g.dir * 130; g.air = true; }
  }
  if (M.win >= 0) { score[M.win]++; say(M.f[M.win], 'win', 4); }
  word(640, 320, M.win < 0 ? 'DOUBLE K.O.!' : 'K.O.!', '#ffd23f', 2.2); shake(18); Sound.play('boom');
  setTimeout(() => { if (M === mine) Sound.play('win'); }, 700);
  ui(); items();
}
function showResult() {
  M.shown = true; const w = M.win;
  $('overtitle').textContent = w < 0 ? 'Nobody wins' : M.f[w].name + ' wins';
  $('overline').textContent = pick(ENDINGS[w < 0 ? 'draw' : M.f[w].id]);
  const rows = [['Fights won', ...score], ['Throws that hurt', ...M.f.map(f => `${f.hits} of ${f.shots}`)], ['Damage dealt', ...M.f.map(f => f.dealt)], ['Biggest wallop', ...M.f.map(f => f.big)]];
  $('overstats').innerHTML = rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('');
  $('over').hidden = false; $('again').focus({ preventScroll: true });
}
function toMenu() {
  M = null; $('app').className = 'menu'; $('menu').hidden = false;
  $('hud').hidden = $('deck').hidden = $('over').hidden = true; setStage(readSetup().place);
}

// ---------- moving about
function walk(f, dir, dt) {
  if (!dir || f.stam <= 0) { f.moving = false; return; }
  const x = clamp(f.x + dir * Math.min(180 * dt, f.stam), f.min, f.max), d = Math.abs(x - f.x), was = f.walk;
  f.stam -= d; f.x = x; f.moving = d > 0; f.walk += d * .075;
  if (f.moving && !f.air && Math.floor(was / Math.PI) !== Math.floor(f.walk / Math.PI)) { Sound.play('step'); part(f.x, f.y, { col: stage.dust, vx: -dir * 40, vy: -40, life: .4 }); }
}
function jump(f, panic) {
  if (f.air || f.ice) return;
  if (panic) { if (f.hops <= 0 || f.hopped) return; f.hops--; f.hopped = 1; ui(); }
  f.air = true; f.vy = -Math.sqrt(2 * stage.jump * 125); f.sqv += 6; f.moving = false; Sound.play('hop'); burst(f.x, f.y, stage.dust, 5);
}
function hopPressed() {
  if (!M) return;
  if (canAct()) { if (!M.charging) jump(cur(), false); } else if (M.phase === 'fly' && isHuman(foe(cur()))) jump(foe(cur()), true);
}
function updateFighter(f, dt) {
  if (f.air) {
    if (f.hopped && M.phase === 'fly' && f !== cur()) f.x += (isHuman(f) ? input.right - input.left : f.leap || 0) * 190 * dt;
    f.vy += stage.jump * dt; f.y += f.vy * dt;
    const gy = stage.ground(f.x);
    if (f.y >= gy && f.vy > 0) { f.air = false; f.y = gy; f.vy = 0; f.sqv -= 8; burst(f.x, f.y, stage.dust, 4); }
  } else f.y = stage.ground(f.x);
  if (f.vx) { f.x += f.vx * dt; f.vx *= Math.exp(-(f.air ? 1 : 6) * dt); if (Math.abs(f.vx) < 6) f.vx = 0; }
  f.x = clamp(f.x, f.min, f.max);
  f.sqv += ((1 - f.sq) * 260 - f.sqv * 13) * dt; f.sq = clamp(f.sq + f.sqv * dt, .6, 1.35);
  f.thrown = Math.max(0, f.thrown - dt * 3);
  if (f.faceT > 0 && (f.faceT -= dt) <= 0) f.face = '';
  if (M.phase === 'over') return;
  for (const c of M.crates) if (!c.gone && Math.abs(c.x - f.x) < 48 && Math.abs(c.y - (f.y - 30)) < 70) openCrate(f, c);
  for (const h of M.plants) if (!f.air && h.turns > 0 && Math.abs(h.x - f.x) < 34) {
    h.turns = 0; hurt(f, 8); f.vx = sign(f.x - h.x) * 200; word(f.x, f.y - 120, 'YOWCH!', '#4fa34a'); Sound.play('slap'); tell(`${f.name} has found the cactus.`);
    if (f.hp <= 0 && M.phase !== 'fly') return finish();
  }
  M.plants = M.plants.filter(h => h.turns > 0);
}

// ---------- the computer player
function planMove(f) {
  const reach = WALK * .95, safe = x => { const lo = Math.min(x, f.x), hi = Math.max(x, f.x); return !M.plants.some(h => h.x > lo - 42 && h.x < hi + 42); };
  const crate = M.crates.find(c => c.x > f.min - 30 && c.x < f.max + 30 && Math.abs(c.x - f.x) < reach), gas = M.clouds.find(c => Math.abs(c.x - f.x) < c.r + 8);
  let goal = f.x + rand(-90, 90);
  if (crate && (f.ai > 0 || Math.random() < .5)) goal = crate.x;
  else if (gas) { const outs = [gas.x - gas.r - 16, gas.x + gas.r + 16].filter(x => x > f.min && x < f.max).sort((a, b) => Math.abs(a - f.x) - Math.abs(b - f.x)); if (outs.length) goal = outs[0]; }
  goal = clamp(goal, f.min, f.max); if (!safe(goal) || f.ice) goal = f.x;
  f.plan = { stage: 'walk', goal, wait: rand(.7, 1.2) };
}
function planShot(f) {
  const e = foe(f), L = LEVELS[f.ai]; let best = null;
  f.hand.forEach((id, i) => {
    const w = WEAPONS[id]; let b = { miss: 1e9 };
    for (let a = 28; a <= 80; a += 4) for (let q = .15; q <= 1; q += .04) { const miss = rehearse(f, w, a, q, e.x) + (q > .95 ? 4 : 0) + Math.random() * 3; if (miss < b.miss) b = { miss, a, q, i }; }
    b.worth = (id === 'popcorn' ? 20 : w.dmg) * (b.miss < 30 ? 1 : .3) + (w.fx ? 6 : 0) + (i ? 4 : 0) + rand(0, f.ai === 2 ? 8 : 22);
    if (!best || b.worth > best.worth) best = b;
  });
  const learn = Math.max(.55, 1.15 - f.turns * .1); // everyone's aim improves during a fight
  f.sel = best.i; f.plan = { stage: 'aim', wait: .35, a: clamp(best.a + gauss() * L.ang * learn, 8, 87), q: clamp(best.q + gauss() * L.pow * learn, .06, .98) };
  items(); Sound.play('select');
}
function think(f, dt) {
  const p = f.plan; if (!p) return; f.moving = false;
  if (p.stage === 'walk') {
    if ((p.wait -= dt) > 0) return;
    if (Math.abs(p.goal - f.x) > 4 && f.stam > 0) { const x = f.x; walk(f, sign(p.goal - f.x), dt); if (f.x !== x) return; }
    f.moving = false; planShot(f);
  } else if (p.stage === 'aim') {
    f.ang += clamp(p.a - f.ang, -70 * dt, 70 * dt);
    if (Math.abs(p.a - f.ang) < .1 && (p.wait -= dt) <= 0 && !f.air) { p.stage = 'charge'; M.charging = true; M.ct = 0; }
  } else if (powerNow() >= p.q) { f.plan = null; fire(f, p.q); }
}
function maybeDodge(f) {
  if (f.ai === null || f.hopped || f.air) return;
  for (const p of M.projs) if (p.own !== f && !p.judged && Math.hypot(p.x - f.x, p.y - f.y + 42) < 190 && (f.x - p.x) * p.vx + (f.y - 42 - p.y) * p.vy > 0) {
    p.judged = true; if (Math.random() < LEVELS[f.ai].hop) { f.leap = pick([-1, 1, 0]); jump(f, true); }
  }
}

// ---------- each tick
const powerNow = () => { const k = M.ct / CHARGE_TIME % 2; return k > 1 ? 2 - k : k; };
function update(dt) {
  M.t += dt; const f = cur(), e = foe(f);
  if (M.phase === 'intro') { if (M.t > 2.2) nextTurn(); }
  else if (M.phase === 'aim') {
    if (isHuman(f)) {
      f.moving = false; if (!M.charging) walk(f, input.right - input.left, dt);
      if (input.up - input.down) f.ang = clamp(f.ang + (input.up - input.down) * 48 * dt, 5, 88);
    } else think(f, dt);
    if (M.charging) { M.ct += dt; f.charge = powerNow(); }
  } else if (M.phase === 'fly') {
    f.moving = false; maybeDodge(e);
    for (const p of [...M.projs]) if (!p.dead) stepProjectile(p);
    M.projs = M.projs.filter(p => !p.dead);
    for (const l of [...M.later]) if ((l.t -= dt) <= 0) { l.done = true; l.fn(); }
    M.later = M.later.filter(l => !l.done);
    if (!M.projs.length && !M.later.length && !f.air && !e.air && Math.abs(f.vx) + Math.abs(e.vx) < 8) { if ((M.quiet += dt) > .5) wrapUp(); } else M.quiet = 0;
  } else if (M.phase === 'settle') { if (M.t > 1.35) nextTurn(); }
  else if (M.phase === 'over') { if (M.t > .5) M.scale = 1; if (M.t > 2.3 && !M.shown) showResult(); }
  for (const g of M.f) updateFighter(g, dt);
  for (const c of M.crates) if (!c.down) { c.y += 170 * dt; const gy = stage.ground(c.x) - 21; if (c.y >= gy) { c.y = gy; c.down = true; burst(c.x, gy + 20, stage.dust, 6); } }
  M.crates = M.crates.filter(c => !c.gone);
  for (const p of M.parts) { p.t += dt; p.vy += p.g * dt; if (p.kind === 'feather') p.vx *= Math.exp(-2 * dt); p.x += p.vx * dt; p.y += p.vy * dt; }
  M.parts = M.parts.filter(p => p.t < p.life);
  for (const L of ['pops', 'words', 'bubbles']) for (const o of M[L]) o.t += dt;
  M.pops = M.pops.filter(o => o.t < 1.2); M.words = M.words.filter(o => o.t < .95); M.bubbles = M.bubbles.filter(o => o.t < o.dur);
  for (const p of M.props) p.life -= dt;
  M.props = M.props.filter(p => p.life > 0);
  M.shake *= Math.exp(-7 * dt);
}

// ---------- little effects
function part(x, y, o) { if (M.parts.length < 260) M.parts.push({ x, y, vx: 0, vy: 0, g: 600, r: 5, life: .7, t: 0, col: '#fff', ...o }); }
function burst(x, y, col, n, k = 1) { if (calm.matches) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(60, 320) * k; part(x, y, { col, r: rand(3, 9) * k, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: rand(.35, .8) }); } }
function word(x, y, txt, col, k = 1) { M.words.push({ x, y: Math.max(VT + 150, y), txt, col, k, t: 0, rot: rand(-.14, .14) }); }
function shake(n) { if (!calm.matches) M.shake = Math.max(M.shake, n); }
function face(f, n, t) { f.face = n; f.faceT = t; }
function say(f, kind, dur = 2.3) { M.bubbles = M.bubbles.filter(b => b.f !== f); M.bubbles.push({ f, txt: pick(TALK[f.id][kind]), t: 0, dur }); }
function tell(s) { $('line').textContent = s; }

// ---------- drawing
function draw() {
  if (!W) return; if (!back) paintBack();
  const k = S * D; cx.setTransform(1, 0, 0, 1, 0, 0); cx.lineJoin = cx.lineCap = 'round';
  if (VW < 1280) { // follow the action on narrow screens
    let fx = 640;
    if (M) { const p = M.projs[0]; fx = M.phase === 'intro' ? 640 : M.phase === 'over' && M.win >= 0 ? M.f[M.win].x : p ? p.x : M.phase === 'fly' || M.phase === 'settle' ? foe(cur()).x : cur().x + cur().dir * 150; }
    camX += (clamp(fx - VW / 2, 0, 1280 - VW) - camX) * .07;
  } else camX = (1280 - VW) / 2;
  const sx = M ? rand(-1, 1) * M.shake : 0, sy = M ? rand(-1, 1) * M.shake : 0;
  cx.setTransform(k, 0, 0, k, (-camX + sx) * k, (-VT + sy) * k);
  cx.drawImage(back.c, back.x0, back.y0, back.w, back.h); ambience();
  if (!M) { at(cx, 640, 0, 1, () => stage.wallArt(cx, stage.ground(640) + 4)); return drawMenu(); }
  for (const d of M.decals) { const y = stage.ground(d.x) + 6; ell(cx, d.x, y, d.r, d.r * .26, d.col, 0); ell(cx, d.x + d.r * .7, y + 5, d.r * .3, d.r * .1, d.col, 0); if (d.yolk) ell(cx, d.x, y - 2, 10, 5, '#ffb92e', 0); }
  for (const f of M.f) ell(cx, f.x, stage.ground(f.x) + 3, 40 - clamp((stage.ground(f.x) - f.y) * .12, 0, 20), 7, 'rgba(59,29,46,.28)', 0);
  for (const h of M.plants) at(cx, h.x, stage.ground(h.x) - 16, 1.15, () => ITEM.cactus(cx));
  for (const c of M.crates) at(cx, c.x, c.y, 1, () => crateArt(cx, !c.down, now));
  for (const p of M.props) drawProp(p);
  at(cx, 640, 0, 1, () => stage.wallArt(cx, stage.ground(640) + 4));
  for (const f of M.f) drawOne(f);
  for (const c of M.clouds) {
    const y = stage.ground(c.x);
    for (let i = 0; i < 9; i++) { const a = i * .7 + now * .5; ell(cx, c.x + ((i * 4 % 9) / 4 - 1) * c.r * .78 + Math.sin(a) * 10, y - 34 - Math.sin(a + i * 2) * 24 - (i % 3) * 18, 34, 26, 'rgba(183,201,61,.42)', 0); }
    ln(cx, [c.x - c.r, y + 10, c.x + c.r, y + 10], '#b7c93d', 5);
  }
  for (const p of M.projs) {
    cx.save(); cx.translate(p.x, p.y);
    if (p.w.fly === 'homing' || p.w.fly === 'puff') cx.scale(sign(p.vx), 1); else cx.rotate(p.rot);
    if (p.gold) { cx.globalAlpha = .5; ell(cx, 0, 0, p.size + 11, p.size + 11, '#ffe36b', 0); cx.globalAlpha = 1; }
    ITEM[p.w.id](cx, now, p); cx.restore(); highMarker(p);
  }
  for (const p of M.parts) {
    cx.globalAlpha = clamp((1 - p.t / p.life) * 2, 0, 1);
    if (p.kind === 'feather') ell(cx, p.x, p.y, p.r * 1.5, p.r * .6, p.col, 1.6, p.t * 5 + p.vx * .01); else ell(cx, p.x, p.y, p.r, p.r, p.col, 0);
  }
  cx.globalAlpha = 1;
  for (const o of M.words) drawWord(o);
  const fs = Math.max(34, 22 / S);
  for (const o of M.pops) { cx.globalAlpha = clamp((1.2 - o.t) * 3, 0, 1); outlined(o.txt, o.x, o.y - o.t * 60, fs * (1 + Math.max(0, .18 - o.t) * 4), o.col); }
  cx.globalAlpha = 1;
  if (M.phase === 'aim') drawAim(cur());
  for (const b of M.bubbles) bubble(b);
}
function drawOne(f) {
  const me = f === cur(), threat = M.projs.some(p => Math.hypot(p.x - f.x, p.y - f.y + 40) < 260 && (p.own !== f || (p.vy > 0 && p.t > .6)));
  const t = M.projs[0] || foe(f), dx = (t.x - f.x) * f.dir, dy = t.y - (M.projs[0] ? 0 : 50) - (f.y - 50), m = Math.hypot(dx, dy) || 1;
  cx.save(); cx.translate(f.x, f.y); cx.scale(f.dir, 1);
  if (f.face === 'ko' && !f.air) { cx.translate(30, -30); cx.rotate(-1.35); }
  drawFighter(cx, { ...f, look: { x: dx / m, y: dy / m }, face: f.face || (threat ? 'scared' : M.charging && me ? 'charge' : 'idle'), held: me && M.phase === 'aim' ? f.hand[f.sel] : null, talking: M.bubbles.some(b => b.f === f && b.t < 1.1), ice: f.ice || f.frozen, hot: f.hot || f.spicy }, now);
  cx.restore();
  if (f.face === 'ko' && M.t > .9) ghost(f);
}
function outlined(t, x, y, size, col) {
  cx.font = `${size}px "Lilita One",Impact,sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.strokeStyle = INK; cx.lineWidth = size * .24; cx.strokeText(t, x, y); cx.fillStyle = col; cx.fillText(t, x, y);
}
function drawWord(o) {
  const k = o.t < .12 ? .4 + o.t / .12 * .8 : 1.2 - Math.min(.2, (o.t - .12) * 2), size = Math.max(36, 21 / S) * o.k * k;
  cx.font = `${size}px "Lilita One",Impact,sans-serif`; const w = cx.measureText(o.txt).width;
  cx.save(); cx.translate(clamp(o.x, camX + w / 2 + 14, camX + VW - w / 2 - 14), o.y - o.t * 18); cx.rotate(o.rot); cx.globalAlpha = clamp((.95 - o.t) * 5, 0, 1);
  cx.save(); cx.scale(w / 62, size / 27); star(cx, 48, '#fff6e2', 0, 13, .74); cx.restore();
  outlined(o.txt, 0, 2, size, o.col); cx.restore();
}
function bubble(b) {
  const fs = Math.max(19, 13.5 / S), f = b.f, max = Math.min(fs * 13, VW * .5), lines = []; let l = '';
  cx.font = `800 ${fs}px Nunito,"Trebuchet MS",sans-serif`;
  for (const w of b.txt.split(' ')) { const n = l ? l + ' ' + w : w; if (cx.measureText(n).width > max && l) { lines.push(l); l = w; } else l = n; } lines.push(l);
  const w = Math.max(...lines.map(q => cx.measureText(q).width)) + fs * 1.4, h = lines.length * fs * 1.22 + fs * .9, up = M.phase === 'aim' && f === cur() ? 170 : 122;
  const x = clamp(f.x - f.dir * 46, camX + w / 2 + 10, camX + VW - w / 2 - 10), y = f.y - up - h, k = clamp(Math.min(b.t, b.dur - b.t) * 9, 0, 1);
  cx.save(); cx.translate(f.x, y + h + 18); cx.scale(k, k); cx.translate(-f.x, -(y + h + 18));
  cx.beginPath(); cx.roundRect(x - w / 2, y, w, h, 16); cx.fillStyle = '#fff'; cx.strokeStyle = INK; cx.lineWidth = 3.5; cx.fill(); cx.stroke();
  const tx = clamp(f.x, x - w / 2 + 24, x + w / 2 - 24);
  cx.beginPath(); cx.moveTo(tx - 11, y + h - 2); cx.lineTo(f.x, y + h + 18); cx.lineTo(tx + 11, y + h - 2); cx.fill(); cx.stroke(); cx.fillRect(tx - 10, y + h - 6, 20, 5);
  cx.fillStyle = INK; cx.textAlign = 'center'; cx.textBaseline = 'middle'; lines.forEach((q, i) => cx.fillText(q, x, y + fs * 1.1 + i * fs * 1.22)); cx.restore();
}
function drawAim(f) {
  const human = isHuman(f), ang = f.ang + wobble(f), x = f.x - f.dir * 74, y = f.y - 112, h = 104;
  if (human || M.charging) {
    const pow = M.charging ? powerNow() : f.last ?? .55, p = launch(f, WEAPONS[f.hand[f.sel]], ang, pow), n = M.setup.level === 0 && M.setup.mode === 'cpu' ? 13 : 8;
    for (let i = 0; i < n; i++) { for (let j = 0; j < 4; j++) fly(p, (stage.g < 600 ? 1.5 : 1) / 60, foe(f)); ell(cx, p.x, p.y, 7.5 - i * .4, 7.5 - i * .4, i % 2 ? '#fff' : '#ffd23f', 2.5); }
    cx.save(); cx.beginPath(); cx.roundRect(x - 11, y, 22, h, 11); cx.fillStyle = '#fff6e2'; cx.fill(); cx.clip();
    if (M.charging) { const q = powerNow(); cx.fillStyle = q > .75 ? '#e4504d' : q > .4 ? '#ffb13b' : '#7ed04f'; cx.fillRect(x - 11, y + h * (1 - q), 22, h * q); }
    cx.restore(); cx.beginPath(); cx.roundRect(x - 11, y, 22, h, 11); cx.strokeStyle = INK; cx.lineWidth = 3.5; cx.stroke();
    if (f.last !== null && human) ln(cx, [x - 17, y + h * (1 - f.last), x + 17, y + h * (1 - f.last)], INK, 4); // your last throw
  }
  if (human) {
    outlined(Math.round(ang) + '°', x, y - 18, Math.max(20, 14 / S), '#fff');
    const bw = 84, by = stage.ground(f.x) + 22;
    cx.beginPath(); cx.roundRect(f.x - bw / 2, by, bw, 11, 6); cx.fillStyle = INK; cx.fill();
    if (f.stam > 2) { cx.beginPath(); cx.roundRect(f.x - bw / 2 + 2.5, by + 2.5, (bw - 5) * f.stam / WALK, 6, 3); cx.fillStyle = '#7fdcff'; cx.fill(); }
  }
  if (VW < 1280) { // point at an opponent who is off screen
    const e = foe(f), off = e.x > camX + VW - 20 ? 1 : e.x < camX + 20 ? -1 : 0;
    if (off) { const ex = off > 0 ? camX + VW - 78 : camX + 78, ey = stage.ground(640) - 250; ell(cx, ex, ey, 42, 42, '#fff6e2', 4); cx.save(); cx.translate(ex, ey + 32); cx.scale(.6 * e.dir, .6); drawFighter(cx, { ...e, sq: 1, held: null, shield: 0 }, now); cx.restore(); pointer(ex + off * 50, ey, off < 0 ? Math.PI : 0); }
  }
}
function pointer(x, y, a) { cx.save(); cx.translate(x, y); cx.rotate(a); shp(cx, 'M-6 -13L10 0L-6 13Z', '#e4504d'); cx.restore(); }
function highMarker(p) { // it has left the top of the screen
  if (p.y > VT - 20) return; const y = VT + 120;
  ell(cx, p.x, y, 27, 27, '#fff6e2', 3.5); cx.save(); cx.translate(p.x, y); cx.scale(.85, .85); ITEM[p.w.id](cx, now); cx.restore(); pointer(p.x, y - 38, -Math.PI / 2);
}
function drawProp(p) {
  if (p.type === 'target') { const r = 20 + (1 - p.life) * 60; ell(cx, p.x, p.y + 5, r, r * .22, 'rgba(59,29,46,.4)', 0); }
  if (p.type === 'toaster') at(cx, p.x + (p.life > 1 ? Math.sin(now * 60) * 1.5 : 0), p.y, 1, () => { cx.globalAlpha = Math.min(1, p.life * 4); ITEM.toaster(cx); });
  if (p.type === 'cow') { // a job well done, then home
    const up = Math.max(0, 1.1 - p.life);
    if (up) { cx.fillStyle = 'rgba(255,243,150,.45)'; cx.beginPath(); cx.moveTo(p.x - 26, VT); cx.lineTo(p.x + 26, VT); cx.lineTo(p.x + 82, p.y + 40); cx.lineTo(p.x - 82, p.y + 40); cx.fill(); }
    at(cx, p.x, p.y - up * up * 900, 1, () => { const q = p.life > 1.95 ? .7 : 1; cx.translate(0, (1 - q) * 36); cx.scale(2 - q, q); cx.rotate(up * Math.sin(now * 5) * .4); ITEM.cow(cx); });
  }
}
function ghost(f) {
  const t = M.t - .9, y = f.y - 60 - t * 46; if (y < VT - 60) return;
  cx.save(); cx.translate(f.x + Math.sin(t * 3) * 14, y); shp(cx, 'M-22 18C-26 -22 -14 -38 0 -38C14 -38 26 -22 22 18L14 10L7 19L0 11L-7 19L-14 10Z', '#fff');
  ell(cx, -7, -16, 3, 5, INK, 0); ell(cx, 7, -16, 3, 5, INK, 0); ell(cx, 0, -4, 4, 3, INK, 0); ell(cx, 0, -50, 16, 5, null, 7); ell(cx, 0, -50, 16, 5, null, 3.5, 0, '#ffd93b'); cx.restore();
}
function ambience() {
  const x0 = camX - 100, w = VW + 200;
  if (stage.clouds) for (let i = 0; i < 5; i++) puff(cx, x0 + (rnd(i) * w + now * (7 + i * 3)) % w, Math.min(VT + 150, 60) + 50 + rnd(i + 9) * 170, .7 + rnd(i + 4) * .7, stage.clouds, stage.cloudDark);
  if (stage.fireflies) for (let i = 0; i < 22; i++) { cx.globalAlpha = .4 + .6 * Math.sin(now * 2 + i * 1.7) ** 2; ell(cx, x0 + rnd(i) * w + Math.sin(now * .5 + i) * 50, 330 + rnd(i + 30) * 230 + Math.cos(now * .7 + i * 2) * 22, 3.4, 3.4, '#fff6a0', 0); }
  if (stage.steam) for (let i = 0; i < 5; i++) { const q = (now * .22 + i / 5) % 1; cx.globalAlpha = (1 - q) * .5; ell(cx, 1134 + Math.sin(q * 7 + i) * 22, 450 - q * 170, 14 + q * 24, 12 + q * 20, '#fff', 0); }
  cx.globalAlpha = 1;
  if (M && M.wind && !calm.matches) for (let i = 0; i < 9; i++) { const v = M.wind * 34, X = x0 + (((rnd(i) * w + now * v * (1 + rnd(i + 2))) % w) + w) % w, y = 170 + rnd(i + 6) * 330 + Math.sin(now * 3 + i) * 14; ln(cx, [X, y, X + M.wind * 5, y + Math.sin(now * 3 + i) * 3], 'rgba(255,255,255,.65)', 3.5); }
}
function drawMenu() {
  const top = $('stage').getBoundingClientRect().top, box = document.querySelector('.setup').getBoundingClientRect(), title = document.querySelector('h1').getBoundingClientRect().bottom - top, side = W > 860, room = side ? (W - box.width) / 2 : W / 2;
  demo.forEach((f, i) => {
    const px = side ? (i ? W - room * .5 : room * .5) : (i ? W * .76 : W * .24), feet = side ? H * .9 : box.top - top - 2;
    const k = (side ? Math.min(room / 135, H / 200) : clamp((feet - title - 4) / 128, 0, 1.6)) / S; if (k * S < .25) return;
    const x = camX + px / S, y = VT + feet / S, mx = input.px / S + camX - x, my = input.py / S + VT - (y - 50 * k), m = Math.max(60, Math.hypot(mx, my));
    ell(cx, x, y + 2, 46 * k, 8 * k, 'rgba(59,29,46,.3)', 0);
    cx.save(); cx.translate(x, y); cx.scale(f.dir * k, k);
    drawFighter(cx, { ...f, face: Math.sin(now * .9 + i * 2.4) > .86 ? 'laugh' : 'idle', look: { x: mx / m * f.dir, y: my / m }, charge: .12 + .12 * Math.sin(now * 2.2 + i) }, now); cx.restore();
  });
}

// ---------- panels
function ui() {
  M.f.forEach((f, i) => {
    $('hp' + i).textContent = f.hp; const b = $('bar' + i); b.style.width = f.hp + '%'; b.className = f.hp < 30 ? 'low' : '';
    b.closest('.hp').classList.toggle('now', i === M.turn && M.phase === 'aim');
    const chips = [[`Panic hops ${f.hops}`, ''], f.bees && ['Bees', 'bad'], (f.hot || f.spicy) && ['Spicy', 'bad'], (f.ice || f.frozen) && ['Frozen', 'bad'], f.shield && ['Bubble', 'good'], f.gold && ['Golden throw', 'good']].filter(Boolean);
    $('chips' + i).innerHTML = chips.map(([t, k]) => `<span class="${k}">${t}</span>`).join('');
  });
  const a = $('windarrow'); a.style.transform = `scaleX(${M.wind < 0 ? -1 : 1})`; a.style.opacity = M.wind ? 1 : .25; $('windnum').textContent = Math.abs(M.wind);
}
function icon(id) {
  const c = document.createElement('canvas'), d = 2; c.width = c.height = 58 * d;
  const b = c.getContext('2d'); b.lineJoin = b.lineCap = 'round'; b.setTransform(d * 1.12, 0, 0, d * 1.12, 29 * d, 31 * d); ITEM[id](b, .2); return c;
}
function items() {
  const me = isHuman(cur()) ? cur() : foe(cur()), mine = canAct(); $('deck').classList.toggle('off', !mine);
  $('items').replaceChildren(...me.hand.map((id, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'item' + i; b.disabled = !id;
    if (id) { b.append(icon(id), WEAPONS[id].name); b.setAttribute('aria-label', WEAPONS[id].name); b.title = WEAPONS[id].desc; }
    b.setAttribute('aria-pressed', mine && i === me.sel); b.onclick = () => choose(i); return b;
  }));
  const w = WEAPONS[M.shot || cur().hand[cur().sel]], [t, d] = $('info').children;
  t.textContent = w.name + (w.id === 'popcorn' ? ', 7 × 6 damage' : `, ${w.dmg} damage`); d.textContent = w.desc;
}
function choose(i) {
  if (!canAct() || M.charging || !cur().hand[i]) return;
  const had = document.activeElement?.id; cur().sel = i; Sound.play('select'); items(); if (had === 'item' + i) $(had).focus({ preventScroll: true });
}

// ---------- input
function aimAt(e) {
  const r = cv.getBoundingClientRect(); input.px = e.clientX - r.left; input.py = e.clientY - r.top; if (!canAct()) return;
  const f = cur(), x = (input.px / S + camX - f.x) * f.dir, y = f.y - 106 - input.py / S - VT;
  f.ang = x < 0 && y < 0 ? 5 : clamp(Math.atan2(y, x) * 180 / Math.PI, 5, 88);
}
function charge() { if (!canAct() || M.charging || cur().air) return; M.charging = true; M.ct = 0; }
function cancel() { if (canAct() && M.charging) { M.charging = false; cur().charge = 0; } }
function release() { if (!canAct() || !M.charging) return; if (M.ct < .1) { cancel(); tell('Hold a little longer to throw.'); return; } fire(cur(), powerNow()); }
cv.addEventListener('pointerdown', e => {
  if (e.button) return; Sound.init(); document.activeElement?.blur(); aimAt(e); if (!canAct()) return;
  try { cv.setPointerCapture(e.pointerId); } catch { } charge();
});
$('stage').addEventListener('pointermove', aimAt);
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', cancel);
cv.addEventListener('contextmenu', e => { e.preventDefault(); cancel(); });
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyS: 'down' };
const onButton = () => !!document.activeElement?.matches('button:focus-visible'); // Space then belongs to the button
addEventListener('keydown', e => {
  if (!M || $('guide').open || !$('over').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
  if (KEYS[e.code]) { input[KEYS[e.code]] = 1; e.preventDefault(); return; }
  if (e.code === 'Space' && !onButton()) { e.preventDefault(); if (e.repeat) return; if (M.phase === 'fly') hopPressed(); else charge(); return; }
  if (e.repeat) return;
  if (e.code === 'KeyW') hopPressed();
  if (e.code === 'Escape') cancel();
  if (/^Digit[1-5]$/.test(e.code)) choose(+e.code[5] - 1);
});
addEventListener('keyup', e => { if (KEYS[e.code]) input[KEYS[e.code]] = 0; if (e.code === 'Space' && M && !onButton() && $('over').hidden && !$('guide').open) { e.preventDefault(); release(); } });
addEventListener('blur', () => { input.left = input.right = input.up = input.down = 0; cancel(); });
for (const k of ['left', 'right']) {
  const b = $(k), off = () => { input[k] = 0; b.classList.remove('down'); };
  b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); input[k] = 1; b.classList.add('down'); });
  for (const n of ['pointerup', 'pointercancel', 'keyup', 'blur']) b.addEventListener(n, off);
  b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('keydown', e => { if (e.code === 'Space' || e.code === 'Enter') { input[k] = 1; e.preventDefault(); } });
}
$('hop').addEventListener('pointerdown', hopPressed); $('hop').addEventListener('click', e => { if (!e.detail) hopPressed(); });
$('deck').addEventListener('click', e => { if (e.detail) e.target.closest('button')?.blur(); });

// ---------- set-up, settings and saved preferences
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('chickfrog-' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('chickfrog-' + k, JSON.stringify(v)); } catch { } },
};
function applySetup(p) { if (p) for (const [n, v] of Object.entries(p)) { const e = [...document.querySelectorAll(`input[name="${n}"]`)].find(o => o.value === String(v)); if (e) e.checked = true; } showSetup(); }
function showSetup() { const p = readSetup(); document.querySelectorAll('.solo').forEach(e => { e.hidden = p.mode === 'two'; }); setStage(p.place); }
$('menu').addEventListener('change', () => { showSetup(); store.set('setup', readSetup()); Sound.init(); Sound.play('select'); });
$('menu').addEventListener('submit', e => { e.preventDefault(); Sound.init(); score[0] = score[1] = 0; startMatch(); });
$('again').onclick = () => startMatch(); $('tomenu').onclick = $('quit').onclick = toMenu;
for (const [id, k, n] of [['music', 'music', 'Music'], ['sound', 'sfx', 'Sound']]) {
  const b = $(id), show = () => { b.textContent = `${n} ${Sound.on[k] ? 'on' : 'off'}`; b.setAttribute('aria-pressed', Sound.on[k]); };
  if (store.get(k) === false) Sound.on[k] = false; show();
  b.onclick = () => { Sound.init(); store.set(k, Sound.toggle(k)); show(); };
}
$('guidelist').append(...Object.values(WEAPONS).filter(w => !w.hidden).map(w => {
  const li = document.createElement('li'), d = document.createElement('div'), b = document.createElement('b'); b.textContent = w.name; d.append(b, w.desc); li.append(icon(w.id), d); return li;
}));
$('help0').onclick = $('help1').onclick = () => { cancel(); $('guide').showModal(); }; $('closeguide').onclick = () => $('guide').close();

// ---------- main loop
let lastT = 0, acc = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (ms - lastT) / 1000 || 0); lastT = ms; if ($('guide').open) return; now += dt;
  if (M) {
    acc += dt * M.scale; while (acc >= STEP) { acc -= STEP; update(STEP); }
    const d = foe(cur()); $('hop').classList.toggle('alarm', M.phase === 'fly' && isHuman(d) && d.hops > 0 && !d.hopped);
  }
  draw();
}
// On claude.ai a new version reloads the page, so hand the fight over at the start of its current turn.
const keep = () => ({
  setup: readSetup(), score: [...score],
  match: M && M.phase !== 'over' ? { turn: M.turn ^ (M.round ? 1 : 0), round: M.round, plants: M.plants, clouds: M.clouds, f: M.f.map(({ x, hp, hand, hops, bees, shield, gold, shots, hits, dealt, big, turns }) => ({ x, hp, hand, hops, bees, shield, gold, shots, hits, dealt, big, turns })) } : null,
});
function boot(d) {
  new ResizeObserver(resize).observe($('stage')); resize(); applySetup(d?.setup || store.get('setup'));
  if (d?.score) { score[0] = d.score[0]; score[1] = d.score[1]; }
  if (d?.match) startMatch(d.match);
  requestAnimationFrame(frame);
}
document.fonts?.ready.then(() => { back = null; });
const hot = window.claude?.hot; hot?.snapshot?.(keep);
if (hot?.ready) hot.ready(boot); else boot(hot?.data ?? {});
