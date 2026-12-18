// Cartoon drawing: helpers, the things you throw, and the two fighters.
const INK = '#3b1d2e', TAU = Math.PI * 2;
const pathCache = new Map();
function P(d) { let p = pathCache.get(d); if (!p) pathCache.set(d, p = new Path2D(d)); return p; }
function shp(c, d, fill, lw = 3, stroke = INK) {
  const p = P(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (lw) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(p); }
}
function ell(c, x, y, rx, ry, fill, lw = 3, rot = 0, stroke = INK) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
function ln(c, pts, col = INK, lw = 3) {
  c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.strokeStyle = col; c.lineWidth = lw; c.stroke();
}
// A shape lit from above: base colour, a shadow plane clipped inside it, then the outline.
const shadeCache = new Map();
function lit(c, d, base, dark, dx = 0, dy = -7, lw = 3) {
  const p = P(d), key = d + dx + '|' + dy;
  let q = shadeCache.get(key);
  if (!q) { q = new Path2D(); q.rect(-600, -600, 1200, 1200); q.addPath(p, new DOMMatrix([1, 0, 0, 1, dx, dy])); shadeCache.set(key, q); }
  c.fillStyle = base; c.fill(p);
  c.save(); c.clip(p); c.fillStyle = dark; c.fill(q, 'evenodd'); c.restore();
  if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(p); }
}
const circ = r => `M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0Z`;

// Each item is drawn around (0,0), roughly 16 units in radius. t is time in seconds, p the projectile if flying.
const ITEM = {
  egg(c) { lit(c, 'M0 -16C8 -16 13 -4 13 4A13 12 0 0 1 -13 4C-13 -4 -8 -16 0 -16Z', '#fff6e2', '#ecd2ad', -2, -5); ell(c, 4, -6, 3, 5, '#fff', 0, .4); },
  slime(c, t = 0) {
    const w = Math.sin(t * 14) * 1.5;
    c.save(); c.scale(1 + w * .04, 1 - w * .04);
    lit(c, 'M-15 2C-17 -12 -5 -16 3 -14C14 -14 18 -4 15 4C15 10 11 8 10 13C8 18 5 12 2 12C-2 12 -3 18 -7 15C-9 11 -14 10 -15 2Z', '#9be04f', '#5fae34', 0, -5);
    ell(c, 5, -7, 4, 3, '#e6ffc0', 0); ell(c, -6, -2, 2.5, 2.5, '#5fae34', 0); c.restore();
  },
  duck(c) {
    lit(c, 'M-19 -2C-12 2 -8 -2 -4 -4C-9 -18 12 -22 13 -8C14 -4 11 -2 12 2C13 14 2 16 -5 15C-15 15 -19 8 -19 -2Z', '#ffd93b', '#f2a81d', 0, -5);
    shp(c, 'M12 -10L22 -8L13 -4Z', '#ff7a2f', 2.5); ell(c, 6, -11, 2, 2.6, INK, 0); shp(c, 'M-10 4C-6 9 0 8 3 3', null, 2.5);
  },
  melon(c) {
    lit(c, circ(21), '#4fb155', '#2f8544', -2, -6, 0);
    c.save(); c.clip(P(circ(21)));
    for (const x of [-15, -5, 5, 15]) shp(c, `M${x} -22C${x - 5} -10 ${x + 5} 0 ${x} 8C${x - 4} 14 ${x + 2} 18 ${x} 22`, null, 4, '#1f6a39');
    c.restore(); shp(c, circ(21), null); ell(c, 8, -11, 5, 3, '#b4ec9a', 0, .6);
  },
  banana(c) { lit(c, 'M-17 -9C-12 8 4 12 17 2L19 6C10 20 -14 18 -21 -6L-19 -12L-16 -13Z', '#ffe14d', '#eeb21f', 0, -4); shp(c, 'M-19 -12L-18 -17L-14 -16L-16 -10Z', '#7c5326', 2.5); ell(c, 18, 4, 2, 2.6, '#7c5326', 0); },
  hive(c, t = 0) {
    lit(c, 'M-8 -17C0 -21 8 -17 9 -13C15 -11 17 -7 15 -3C20 1 19 7 15 9C12 18 -12 18 -15 9C-19 7 -20 1 -15 -3C-17 -7 -15 -11 -9 -13Z', '#f6b73c', '#d98a1c', 0, -5);
    shp(c, 'M-13 -11C-4 -7 4 -7 13 -11M-15 -2C-5 3 5 3 15 -2M-15 9C-5 13 5 13 15 9', null, 2.2, '#a9640f'); ell(c, 2, 5, 5, 5, INK, 0);
    for (let i = 0; i < 2; i++) bee(c, Math.cos(t * 7 + i * 3) * 24, Math.sin(t * 9 + i * 2) * 13, .6);
  },
  cactus(c) {
    lit(c, 'M-11 5L11 5L8 18L-8 18Z', '#e07a43', '#b85527', 0, -5);
    lit(c, 'M-7 5L-7 -14C-7 -22 7 -22 7 -14L7 -6L10 -6L10 -10C10 -14 16 -14 16 -10L16 -4C16 1 12 2 7 1L7 5ZM-7 0C-14 1 -17 -2 -17 -6C-17 -10 -11 -10 -11 -6L-7 -6Z', '#63bd58', '#3c8d45', 0, -4);
    ell(c, -2.5, -11, 1.6, 2, INK, 0); ell(c, 3.5, -11, 1.6, 2, INK, 0); shp(c, 'M-2 -6C0 -8 2 -8 3 -6', null, 2); shp(c, 'M-5 -20L-9 -24L-2 -22L0 -27L2 -22L8 -24L5 -20Z', '#ff7bac', 2);
  },
  sock(c, t = 0) {
    lit(c, 'M-8 -18L6 -18L7 1C10 5 18 5 18 11C18 17 8 17 2 16C-6 15 -9 10 -8 2Z', '#f4efe2', '#cfc6ad', 0, -4);
    c.save(); c.clip(P('M-8 -18L6 -18L7 1C10 5 18 5 18 11C18 17 8 17 2 16C-6 15 -9 10 -8 2Z')); c.fillStyle = '#e4504d'; c.fillRect(-12, -15, 24, 4); c.fillRect(-12, -8, 24, 4); ell(c, 15, 12, 7, 6, '#e4504d', 0); ell(c, 2, 6, 4, 3, '#a9b23a', 0); c.restore();
    shp(c, 'M-8 -18L6 -18L7 1C10 5 18 5 18 11C18 17 8 17 2 16C-6 15 -9 10 -8 2Z', null);
    const w = Math.sin(t * 8) * 2; ln(c, [12, -8, 14 + w, -12, 11 - w, -17, 14 + w, -21], '#8fa32c', 2.5);
  },
  anvil(c) { lit(c, 'M-22 -12L19 -12L19 -5C12 -4 8 -1 8 4L13 12L13 16L-13 16L-13 12L-8 4C-8 -1 -14 -3 -22 -8Z', '#8d96aa', '#5a6278', 0, -5); ln(c, [-15, -8.5, 13, -8.5], '#c9d1df', 2.5); },
  puffer(c, t = 0, p) {
    const k = p ? p.size / 16 : 1; c.save(); c.scale(k, k);
    for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * TAU / 12); shp(c, 'M-3 -14L0 -22L3 -14Z', '#fff0cf', 2); c.restore(); }
    lit(c, circ(16), '#f9b95f', '#fff0cf', 0, -9); ell(c, 4, -5, 5, 5.5, '#fff', 2); ell(c, 5.5, -5, 2, 2.6, INK, 0); ell(c, 14, 2, 3, 3.6, '#f08a6a', 2); ln(c, [0, -12, 8, -9], INK, 2.5); shp(c, 'M-15 0L-25 -6L-23 6Z', '#f29a4a', 2.5); c.restore();
  },
  popcorn(c) {
    for (const [x, y] of [[-9, -11], [0, -15], [9, -11], [-4, -9], [5, -9]]) ell(c, x, y, 6, 5.5, '#fff6d8', 2.2);
    shp(c, 'M-14 -8L14 -8L10 17L-10 17Z', '#fff'); for (const x of [-8, 1]) shp(c, `M${x} -8L${x + 6} -8L${x + 5} 17L${x + 1.5} 17Z`, '#ea4444', 0);
    shp(c, 'M-14 -8L14 -8L10 17L-10 17Z', null);
  },
  toaster(c) {
    for (const x of [-7, 4]) { c.save(); c.translate(x, -11); c.scale(.6, .6); ITEM.toast(c); c.restore(); }
    lit(c, 'M-19 -3C-19 -10 -14 -11 -10 -11L10 -11C14 -11 19 -10 19 -3L19 13L-19 13Z', '#dbe3ec', '#9aa7ba', 0, -6); ln(c, [-14, -6, 2, -6], '#fff', 3); ell(c, 10, 3, 3.5, 3.5, '#ea4444', 2); ln(c, [-12, 16, -12, 14], INK, 5); ln(c, [12, 16, 12, 14], INK, 5);
  },
  pigeon(c, t = 0, p) {
    const f = p ? Math.sin(t * 34) : .3;
    shp(c, 'M-14 0L-28 -4L-26 6Z', '#7f8ba2'); lit(c, 'M-17 1C-12 -10 2 -9 6 -10C8 -18 20 -17 20 -8C20 6 8 12 -4 11C-12 11 -16 7 -17 1Z', '#b5c0d2', '#8390a8', 0, -5);
    shp(c, 'M20 -9L27 -7L20 -5Z', '#ff9a3c', 2.2); ell(c, 14, -10, 2.4, 2.8, '#fff', 1.6); ell(c, 14.6, -10, 1.2, 1.5, INK, 0); shp(c, 'M8 -2C11 1 16 0 18 -3', null, 3, '#5ac79a');
    c.save(); c.translate(-3, -3); c.scale(1, f); shp(c, 'M-8 2C-12 -10 -8 -20 -2 -24C4 -16 8 -6 7 2Z', '#95a2b9'); c.restore();
    shp(c, 'M6 -15L20 -16L18 -21L9 -21Z', '#3f6fc9', 2.4);
  },
  chili(c) { lit(c, 'M-10 -11C0 -16 12 -8 13 4C14 11 19 14 21 14C12 20 2 15 -4 7C-9 1 -13 -4 -10 -11Z', '#ff4a33', '#c9202a', 0, -4); shp(c, 'M-12 -9C-10 -14 -6 -15 -2 -13C-6 -10 -8 -7 -11 -5Z', '#4fae4b', 2.5); ln(c, [-9, -13, -14, -19], '#3c8d45', 4); ln(c, [2, -8, 7, -2], '#ffb3a0', 2.5); },
  fish(c) {
    shp(c, 'M-11 0L-17 -7L-17 7ZM-12 0C-6 -10 8 -10 13 0C8 10 -6 10 -12 0Z', '#ff9b6a', 2.4); ell(c, 7, -2, 2, 2.4, INK, 0);
    c.globalAlpha *= .55; shp(c, 'M-19 -15L15 -17L19 14L-16 17Z', '#a9ecff', 0); c.globalAlpha /= .55;
    shp(c, 'M-19 -15L15 -17L19 14L-16 17Z', null); ln(c, [-13, -10, -5, -11], '#fff', 3.5); ln(c, [-13, -5, -12.5, -2], '#fff', 3.5);
  },
  bell(c) { ell(c, 0, 14, 4.5, 4.5, '#8a5a1c', 2.5); lit(c, 'M-7 -12L7 -12L14 12L-14 12Z', '#f3c44a', '#c98d24', 0, -5); shp(c, 'M-5 -12C-5 -20 5 -20 5 -12', null, 4); ln(c, [-5, -6, -8, 5], '#fff0b8', 3); },
  bowl(c) { lit(c, circ(18), '#5a76ea', '#34449f', -2, -6); ell(c, 4, -8, 2.6, 2.6, INK, 0); ell(c, 10, -5, 2.6, 2.6, INK, 0); ell(c, 5, -1, 2.6, 2.6, INK, 0); ell(c, -7, -9, 4, 2.6, '#cdd8ff', 0, -.7); },
  uncle(c) {
    ln(c, [-12, 10, -21, 14], '#ff9a3c', 4); ln(c, [-10, 12, -17, 19], '#ff9a3c', 4);
    lit(c, 'M-14 8C-16 -2 -6 -6 0 -6C4 -8 5 -13 7 -16C10 -22 20 -20 19 -12C18 -6 13 -4 11 2C9 12 -10 18 -14 8Z', '#f9e3a4', '#e2bd69', 0, -4);
    shp(c, 'M7 -17C6 -23 11 -24 12 -21C14 -25 19 -23 17 -18Z', '#ea4444', 2.2); shp(c, 'M19 -15L28 -17L22 -12L27 -8L18 -9Z', '#ff9a3c', 2.2); ell(c, 13, -14, 2.6, 2.8, '#fff', 1.8); ell(c, 13.4, -14, 1, 1.2, INK, 0); shp(c, 'M-8 4C-4 8 2 6 3 1', null, 2.2);
  },
  kernel(c) { for (const [x, y] of [[-4, 2], [4, 2], [0, -4]]) ell(c, x, y, 5.5, 5.5, '#fff6d8', 2); ell(c, 0, 1, 2.5, 2.5, '#f3c96a', 0); },
  toast(c) { lit(c, 'M-11 13L-11 -3C-17 -8 -12 -15 -5 -14L5 -14C12 -15 17 -8 11 -3L11 13Z', '#f4c987', '#d89a4c', 0, -3); ell(c, -3, 1, 1.6, 2, INK, 0); ell(c, 4, 1, 1.6, 2, INK, 0); shp(c, 'M-2 6C0 8 2 8 3 6', null, 2); },
  cow(c) {
    for (const x of [-26, -14, 10, 22]) ln(c, [x, 14, x, 36], INK, 12), ln(c, [x, 14, x, 33], '#fff', 6.5);
    lit(c, 'M-36 -4C-36 -22 -20 -24 0 -24C20 -24 32 -20 32 -2C32 16 22 20 0 20C-22 20 -36 16 -36 -4Z', '#ffffff', '#d9d3dd', 0, -8);
    shp(c, 'M-26 -18C-14 -24 -6 -16 -12 -8C-18 0 -32 -2 -33 -8ZM2 2C10 -4 20 2 16 10C10 18 -4 14 2 2Z', '#4a3040', 0); ell(c, -6, 20, 8, 6, '#ffb0c0', 2.5);
    ln(c, [-36, -6, -46, 6, -44, 14], INK, 3.5);
    shp(c, 'M26 -30L20 -38M46 -30L52 -38', null, 5); lit(c, 'M24 -28C30 -34 44 -34 48 -28L48 -14C50 -4 22 -4 24 -14Z', '#ffffff', '#d9d3dd', 0, -6); ell(c, 36, -8, 13, 8, '#ffb0c0'); ell(c, 31, -8, 2, 2.6, INK, 0); ell(c, 41, -8, 2, 2.6, INK, 0); ell(c, 31, -22, 4, 4.5, '#fff', 2); ell(c, 42, -22, 4, 4.5, '#fff', 2); ell(c, 31, -21, 1.6, 2, INK, 0); ell(c, 42, -23, 1.6, 2, INK, 0);
  },
};
function bee(c, x, y, k = 1) {
  c.save(); c.translate(x, y); c.scale(k, k);
  ell(c, -2, -8, 4, 6, '#e6f6ff', 1.8, -.4); ell(c, 4, -8, 4, 6, '#e6f6ff', 1.8, .4);
  ell(c, 0, 0, 9, 6.5, '#ffcf33', 2.2); ln(c, [-2, -6, -2, 6], INK, 3); ln(c, [3, -5.5, 3, 5.5], INK, 3); ell(c, 6.5, -1, 1, 1.4, INK, 0); c.restore();
}
function crateArt(c, chute, t) {
  if (chute) {
    c.save(); c.rotate(Math.sin(t * 2.4) * .08);
    for (const x of [-34, -12, 12, 34]) ln(c, [x, -74, x * .45, -20], INK, 2);
    shp(c, 'M-42 -72C-40 -112 40 -112 42 -72C34 -80 22 -80 14 -72C8 -80 -8 -80 -14 -72C-22 -80 -34 -80 -42 -72Z', '#ff6b57'); shp(c, 'M-14 -72C-16 -94 -8 -102 0 -102C8 -102 16 -94 14 -72C8 -80 -8 -80 -14 -72Z', '#fff', 2.5); c.restore();
  }
  lit(c, 'M-21 -21L21 -21L21 21L-21 21Z', '#dba15b', '#b57a3a', 0, -6); ln(c, [-21, -13, 21, -13], INK, 2.2); ln(c, [-21, 13, 21, 13], INK, 2.2);
  c.fillStyle = '#fff6dc'; c.strokeStyle = INK; c.lineWidth = 5; c.font = '28px "Lilita One",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('?', 0, 1); c.fillText('?', 0, 1);
}

// ---- Fighters. Drawn facing right with the feet at (0,0).
function eye(c, x, y, rx, ry, mode, lx, ly, lid) {
  if (mode === 'ouch') return ln(c, [x - rx * .7, y - ry * .6, x + rx * .5, y, x - rx * .7, y + ry * .6], INK, 3.6);
  if (mode === 'x') { ln(c, [x - rx * .6, y - ry * .55, x + rx * .6, y + ry * .55], INK, 3.6); return ln(c, [x + rx * .6, y - ry * .55, x - rx * .6, y + ry * .55], INK, 3.6); }
  if (mode === 'shut') { c.beginPath(); c.arc(x, y + ry * .35, rx * .75, Math.PI * 1.1, Math.PI * 1.9); c.strokeStyle = INK; c.lineWidth = 3.6; return c.stroke(); }
  if (mode === 'blink') return ln(c, [x - rx * .8, y, x + rx * .8, y], INK, 3.4);
  const wide = mode === 'wide', k = wide ? 1.18 : 1;
  ell(c, x, y, rx * k, ry * k, '#fff', 0);
  ell(c, x + lx * rx * .42, y + ly * ry * .4, wide ? rx * .26 : rx * .48, wide ? ry * .24 : ry * .5, INK, 0);
  if (!wide) ell(c, x + lx * rx * .42 + rx * .16, y + ly * ry * .4 - ry * .2, rx * .16, ry * .16, '#fff', 0);
  if (mode === 'mad') { c.save(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.clip(); c.fillStyle = lid; c.beginPath(); c.moveTo(x - rx - 1, y - ry - 2); c.lineTo(x + rx + 1, y - ry - 2); c.lineTo(x + rx + 1, y - ry * .05); c.lineTo(x - rx - 1, y - ry * .62); c.fill(); c.restore(); ln(c, [x - rx, y - ry * .62, x + rx, y - ry * .05], INK, 2.8); }
  ell(c, x, y, rx * k, ry * k, null, 2.8);
}

// f: id, look {x,y}, face, walk (phase), moving, charge 0-1, held item id, thrown 0-1 follow-through, hp, flags
function drawFighter(c, f, t) {
  const chick = f.id === 'chick', face = f.face || 'idle';
  const blink = (t * .37 + (chick ? 0 : .4)) % 1 < .035;
  const mode = { hurt: 'ouch', laugh: 'shut', ko: 'x', scared: 'wide', charge: 'mad', idle: blink ? 'blink' : 'mad', win: 'shut' }[face] || 'mad';
  const lx = f.look ? f.look.x : 1, ly = f.look ? f.look.y : 0;
  const breathe = Math.sin(t * 3 + (chick ? 0 : 1.4)) * .018;
  c.save();
  c.scale((2 - f.sq) * (1 - breathe), f.sq * (1 + breathe));
  if (f.hot) c.translate(Math.sin(t * 50) * 1.5, 0);
  if (!chick && f.moving && !f.air) c.translate(0, -Math.abs(Math.sin(f.walk)) * 17);
  const lean = face === 'laugh' || face === 'win' ? Math.sin(t * 16) * .07 : (f.charge || 0) * -.16 + (f.thrown || 0) * .28 + (chick && f.moving ? Math.sin(f.walk * 2) * .07 : 0);

  // where the raised hand is
  const ch = f.charge || 0, th = f.thrown || 0;
  const hx = 6 - ch * 34 + th * 40, hy = -106 + ch * 12 + th * 44;
  const raised = f.held || th > .05, cheer = face === 'win' || face === 'laugh';

  const wing = (x, y, a, s = 1) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(1, s); lit(c, 'M-5 -8C8 -15 28 -9 35 0L26 2L28 8L17 7L14 13C2 13 -10 5 -5 -8Z', '#ffc935', '#ee9c20', 0, -4, 2.8); c.restore(); };
  if (chick) {
    const a = f.moving || f.air ? Math.sin(f.walk * 2) * 11 : 0;
    for (const [x, s] of [[-10, a], [12, -a]]) { const up = f.air ? -5 : Math.min(0, -Math.abs(s) * .5); ln(c, [x, -10, x + s * .6, -1 + up], INK, 8); ln(c, [x, -10, x + s * .6, -1 + up], '#ff9a3c', 4); shp(c, `M${x + s * .6 - 8} ${up}L${x + s * .6 + 13} ${up}L${x + s * .6 + 3} ${up - 6}Z`, '#ff9a3c', 2.6); }
    c.rotate(lean);
    if (raised) wing(-24 + (hx + 24) * .28, -54 + (hy + 54) * .28, Math.atan2(hy + 54, hx + 24));
    shp(c, 'M-29 -40L-50 -52L-45 -38L-57 -32L-44 -27L-47 -17L-27 -20Z', '#ffc02e');
    lit(c, 'M-36 -38C-38 -64 -18 -79 4 -79C27 -79 40 -61 38 -37C37 -22 31 -13 24 -9L21 -4L13 -6L7 -1L0 -5L-8 -1L-13 -6L-22 -5C-31 -12 -36 -22 -36 -38Z', f.hot ? '#ff9a4a' : '#ffd83f', f.hot ? '#e8642c' : '#f6ab26', -3, -8);
    ell(c, 10, -20, 17, 10, f.hot ? '#ffb56b' : '#ffeb94', 0); ell(c, -8, -38, 6, 4, '#ff9d7a', 0); ell(c, 34, -40, 4, 4, '#ff9d7a', 0);
    if (f.hp < 60) bandage(c, -20, -27, -.5);
    eye(c, 6, -51, 8.5, 10.5, mode, lx, ly, '#f6ab26'); eye(c, 26, -51, 7.5, 10, mode, lx, ly, '#f6ab26');
    const open = { hurt: 8, laugh: 9 + Math.sin(t * 22) * 4, win: 9 + Math.sin(t * 18) * 5, scared: 5, ko: 4, charge: 2 }[face] || (f.talking ? 4 + Math.sin(t * 24) * 4 : 0);
    if (open > 0) { shp(c, `M12 -37L38 -36L20 ${-31 + open}Z`, '#e0662a', 2.8); if (open > 6) ell(c, 20, -33 + open * .25, 4, 2.4, '#ff8d8d', 0); }
    shp(c, 'M11 -38C18 -46 28 -45 41 -36C30 -33 20 -33 11 -38Z', '#ff9a3c', 2.8);
    // eggshell helmet
    c.save(); c.translate(1, -66); c.rotate(-.1 + Math.sin(t * 2.1) * .015);
    lit(c, 'M-27 4C-28 -18 -14 -28 2 -28C18 -28 31 -18 29 4L22 -4L15 5L7 -4L-1 6L-9 -4L-17 5L-22 -3Z', '#fffaf0', '#e5d3bd', -3, -6); ell(c, 11, -18, 5, 3, '#fff', 0, .5);
    shp(c, f.hp < 60 ? 'M-12 -24L-8 -16L-14 -11L-8 -5' : 'M-14 -23L-11 -18', null, 2.2); if (f.hp < 30) { shp(c, 'M6 -27L3 -20L10 -15L6 -8', null, 2.2); shp(c, 'M12 -27C10 -38 24 -38 22 -25Z', '#ff8d8d', 2.6); }
    c.restore();
    if (!raised) wing(-12, -34, cheer ? -2.2 + Math.sin(t * 20) * .5 : f.air ? -2.6 + Math.sin(t * 40) * .6 : face === 'hurt' ? -2.4 : 2.3 + Math.sin(t * 3) * .08, cheer || f.air || face === 'hurt' ? -1 : -1);
  } else {
    const ext = f.air ? 1 : 0;
    const G1 = f.hot ? '#ff8a5c' : '#6fcb4b', G2 = f.hot ? '#d9502f' : '#3f9a3f';
    shp(c, ext ? 'M-30 -10L-48 8L-60 6L-52 14L-34 14L-16 -6Z' : 'M-44 0C-40 -8 -20 -8 -10 0Z', G2, 3); shp(c, ext ? 'M14 -8L4 12L-8 14L4 18L18 15L28 -6Z' : 'M8 0C14 -8 32 -8 40 0Z', G2, 3);
    c.rotate(lean);
    const arm = (x, y, X, Y) => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + X) / 2 - 10, (y + Y) / 2 + 6, X, Y); c.strokeStyle = INK; c.lineWidth = 14; c.stroke(); c.strokeStyle = G1; c.lineWidth = 8.5; c.stroke(); for (const a of [-.9, 0, .9]) ell(c, X + Math.cos(a + (Y < y ? -1.57 : 1.2)) * 7, Y + Math.sin(a + (Y < y ? -1.57 : 1.2)) * 7, 4, 4, G1, 2.4); };
    if (raised) arm(-32, -40, hx - 6, hy + 15);
    lit(c, 'M-46 -24C-47 -50 -28 -64 2 -64C32 -64 48 -48 46 -24C44 -7 26 -3 0 -3C-26 -3 -45 -7 -46 -24Z', G1, G2, -2, -8);
    ell(c, 14, -18, 25, 12, '#e4f5a8', 0); ell(c, -24, -18, 20, 14, G1, 2.8, -.15); for (const [x, y, r] of [[-30, -44, 4], [-20, -52, 3], [-34, -20, 3]]) ell(c, x, y, r, r * .8, G2, 0);
    if (f.hp < 60) bandage(c, -24, -38, .5);
    // lily-pad hat
    c.save(); c.translate(-3, -70); c.rotate(-.14 + Math.sin(t * 1.9) * .02); lit(c, 'M-19 4C-28 -2 -22 -13 0 -14C22 -13 28 -2 19 4C8 8 -8 8 -19 4Z', '#2fa27a', '#1f7a62', 0, -5, 2.8); for (const a of [-1, -.35, .35, 1]) { c.save(); c.translate(0, -10); c.rotate(a); shp(c, 'M0 0C-6 -6 -4 -14 0 -18C4 -14 6 -6 0 0Z', '#ff9ac1', 2.2); c.restore(); } ell(c, 0, -11, 4, 3.5, '#ffd93b', 2); c.restore();
    for (const [x, y] of [[-13, -64], [23, -66]]) { ell(c, x, y, 15.5, 15.5, G1); eye(c, x + 1.5, y - 1, 10.5, 11, mode, lx, ly, G2); }
    if (f.hp < 30) shp(c, 'M-26 -72C-38 -78 -32 -92 -20 -84Z', '#ff8d8d', 2.6);
    ell(c, 10, -46, 1.6, 1.6, INK, 0); ell(c, 18, -46, 1.6, 1.6, INK, 0); ell(c, -12, -38, 6, 4, '#ff9d8a', 0); ell(c, 41, -38, 4, 4, '#ff9d8a', 0);
    const open = { hurt: 12, laugh: 12 + Math.sin(t * 20) * 4, win: 13 + Math.sin(t * 18) * 5, scared: 7, ko: 6 }[face] || (f.talking ? 5 + Math.sin(t * 20) * 5 : 0);
    if (open > 1) { shp(c, `M-8 -38C6 -34 26 -34 38 -40C38 ${-34 + open * 1.4} 0 ${-32 + open * 1.4} -8 -38Z`, '#8d2f45', 2.8); if (open > 8) ell(c, 16, -36 + open * .7, 9, 3.4, '#ff8d8d', 0); if (face === 'ko') shp(c, 'M14 -31C12 -14 28 -14 25 -31Z', '#ff8d8d', 2.6); }
    else shp(c, face === 'charge' ? 'M-6 -36C6 -40 24 -40 36 -37' : 'M-10 -40C4 -30 26 -30 40 -41', null, 3.4);
    if (!raised) { if (cheer || face === "hurt") arm(-30, -32, -50, -62 + Math.sin(t * 20) * 8); else arm(-24, -30, -16, -8); }
  }
  if (f.held) { c.save(); c.translate(hx, hy); c.rotate(-ch * .5); if (f.gold) { c.globalAlpha = .55; ell(c, 0, 0, 25 + Math.sin(t * 9) * 2, 25 + Math.sin(t * 9) * 2, '#ffe36b', 0); c.globalAlpha = 1; } ITEM[f.held](c, t); c.restore(); }
  if (f.ice) { c.globalAlpha = .6; shp(c, 'M-46 2L-42 -24L-18 -30L14 -27L42 -31L50 2Z', '#a9ecff', 0); c.globalAlpha = 1; shp(c, 'M-46 2L-42 -24L-18 -30L14 -27L42 -31L50 2Z', null); ln(c, [-34, -18, -24, -22], '#fff', 4); }
  if (f.shield) { c.globalAlpha = .28; ell(c, 0, -42, 62, 60, '#7fdcff', 0); c.globalAlpha = .9; ell(c, 0, -42, 62, 60, null, 3.5, 0, '#e9fbff'); c.globalAlpha = 1; }
  c.restore();
  if (f.bees) for (let i = 0; i < 3; i++) bee(c, Math.cos(t * 4 + i * 2.1) * 52, -52 + Math.sin(t * 6.1 + i * 2.1) * 26);
  if (face === 'ko') for (let i = 0; i < 3; i++) { c.save(); c.translate(Math.cos(t * 4 + i * 2.1) * 34, -96 + Math.sin(t * 4 + i * 2.1) * 9); star(c, 8, '#ffd93b', 2); c.restore(); }
}
function bandage(c, x, y, a) { c.save(); c.translate(x, y); c.rotate(a); shp(c, 'M-11 -4L11 -4C15 -4 15 4 11 4L-11 4C-15 4 -15 -4 -11 -4Z', '#ffd9b8', 2.2); ell(c, 0, 0, 3, 3, '#f0b58a', 0); c.restore(); }
function star(c, r, fill, lw = 3, n = 5, inner = .48) {
  c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, k = i % 2 ? r * inner : r; c.lineTo(Math.cos(a) * k, Math.sin(a) * k); } c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); }
}
