// Battlefields. The world is 1280 wide with the bottom edge at y=720. Scenery is painted once
// into a cached canvas from x0 to x1 (which can be wider than the world) and up to `top`.
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function sky(c, x0, x1, top, stops, to = 640) { const g = c.createLinearGradient(0, Math.min(top, 0), 0, to); stops.forEach(([o, k]) => g.addColorStop(o, k)); c.fillStyle = g; c.fillRect(x0, top, x1 - x0, 720 - top); }
function ridge(c, x0, x1, fn, fill, lw = 0, stroke = INK) {
  c.beginPath(); c.moveTo(x0 - 10, 760); for (let x = x0 - 10; x <= x1 + 10; x += 8) c.lineTo(x, fn(x)); c.lineTo(x1 + 10, 760); c.closePath(); c.fillStyle = fill; c.fill();
  if (lw) { c.beginPath(); for (let x = x0 - 10; x <= x1 + 10; x += 8) c.lineTo(x, fn(x)); c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
const at = (c, x, y, k, fn) => { c.save(); c.translate(x, y); c.scale(k, Math.abs(k)); fn(c); c.restore(); };
function puff(c, x, y, k, fill, dark) { at(c, x, y, k, () => { c.fillStyle = dark; c.beginPath(); for (const [a, b, r] of [[-46, 6, 24], [-14, 0, 34], [26, 4, 30], [56, 10, 18]]) { c.moveTo(a + r, b); c.arc(a, b, r, 0, TAU); } c.fill(); c.fillStyle = fill; c.beginPath(); for (const [a, b, r] of [[-44, 1, 21], [-12, -6, 31], [27, -2, 27], [56, 6, 14]]) { c.moveTo(a + r, b); c.arc(a, b, r, 0, TAU); } c.fill(); }); }
function tuft(c, x, y, col, h = 16) { shp(c, `M${x - 7} ${y}L${x - 9} ${y - h * .7}L${x - 2} ${y - 3}L${x} ${y - h}L${x + 3} ${y - 3}L${x + 10} ${y - h * .75}L${x + 7} ${y}Z`, col, 0); }
function words(c, txt, x, y, size, fill, rot = 0) { c.save(); c.translate(x, y); c.rotate(rot); c.font = `${size}px "Lilita One",Impact,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fill; c.fillText(txt, 0, 0); c.restore(); }

const STAGES = {
  farm: {
    name: 'Farmyard', g: 900, speed: 1, windMul: 1, jump: 1400, wall: { w: 34, h: 168 }, clouds: '#ffffff', cloudDark: '#d8eef6', dust: '#c98f55',
    ground: x => 610 + 9 * Math.sin(x / 170) + 5 * Math.sin(x / 61 + 1),
    back(c, x0, x1, top) {
      sky(c, x0, x1, top, [[0, '#49b8ee'], [.6, '#9fe0f5'], [1, '#fff0c4']]);
      ell(c, 980, 150, 110, 110, '#fff3b8', 0); ell(c, 980, 150, 74, 74, '#ffdf57', 0);
      ridge(c, x0, x1, x => 430 - 46 * Math.sin(x / 210 + 1) - 18 * Math.sin(x / 90), '#b9e3b0');
      ridge(c, x0, x1, x => 486 - 34 * Math.sin(x / 260 + 3), '#93d083');
      c.save(); c.beginPath(); for (let x = x0 - 10; x < x1 + 10; x += 8) c.lineTo(x, 486 - 34 * Math.sin(x / 260 + 3)); c.lineTo(x1, 640); c.lineTo(x0, 640); c.clip();
      for (let i = -20; i < 30; i++) ln(c, [640 + i * 30, 430, 640 + i * 110, 640], '#7fc26f', 5); c.restore();
      for (let x = Math.floor(x0 / 170) * 170; x < x1; x += 170) { const k = .7 + rnd(x) * .5, X = x + rnd(x + 5) * 90, y = 500 - 34 * Math.sin(X / 260 + 3); if (X > 190 && X < 520) continue; ln(c, [X, y + 34, X, y - 8], '#8a5a3c', 12 * k); ell(c, X, y - 46 * k, 40 * k, 44 * k, '#4f9f5a', 0); ell(c, X + 5 * k, y - 54 * k, 31 * k, 32 * k, '#6bbb62', 0); }
      at(c, 350, 560, 1.15, () => { // barn and silo
        shp(c, 'M92 10L92 -150C92 -182 142 -182 142 -150L142 10Z', '#cfd8df'); shp(c, 'M118 8L118 -172C134 -172 141 -162 141 -150L141 8Z', '#aab8c4', 0); for (const y of [-120, -80, -40]) ln(c, [92, y, 142, y], INK, 2);
        shp(c, 'M-100 10L-100 -88L-70 -142L0 -176L70 -142L100 -88L100 10Z', '#d9433f'); shp(c, 'M40 8L40 -150L70 -138L98 -86L98 8Z', '#b32f38', 0); shp(c, 'M-112 -80L-76 -146L0 -184L76 -146L112 -80L98 -74L66 -132L0 -164L-66 -132L-98 -74Z', '#6b3a43');
        shp(c, 'M-38 10L-38 -66L38 -66L38 10Z', '#b32f38'); ln(c, [-38, -66, 38, 10], '#fff', 5); ln(c, [38, -66, -38, 10], '#fff', 5); shp(c, 'M-38 10L-38 -66L38 -66L38 10Z', null, 5, '#fff'); shp(c, 'M-20 -92L-20 -126L20 -126L20 -92Z', '#4d2531', 4, '#fff');
        words(c, 'NOT A RESTAURANT', 0, -79, 15, '#fff');
      });
      for (let x = Math.floor(x0 / 74) * 74; x < x1; x += 74) { const y = 586 + 5 * Math.sin(x / 100); ln(c, [x, y - 18, x + 74, y - 18 + (rnd(x) - .5) * 6], '#f6e6c8', 7); ln(c, [x, y - 36, x + 74, y - 36], '#f6e6c8', 7); shp(c, `M${x - 6} ${y + 20}L${x - 6} ${y - 48}L${x} ${y - 56}L${x + 6} ${y - 48}L${x + 6} ${y + 20}Z`, '#fff6e2', 0); }
      const g = this.ground; ridge(c, x0, x1, g, '#b9763f'); ridge(c, x0, x1, x => g(x) + 46 + 6 * Math.sin(x / 33), '#9a5c31');
      c.beginPath(); for (let x = x0 - 10; x <= x1 + 10; x += 8) c.lineTo(x, g(x)); for (let x = x1 + 10; x >= x0 - 10; x -= 14) c.lineTo(x, g(x) + 18 + (Math.abs(Math.round(x / 14)) % 2) * 10); c.closePath(); c.fillStyle = '#6cbf45'; c.fill();
      ridge2(c, x0, x1, g, '#a6e066', 5, 3); ridge2(c, x0, x1, g, INK, 3.5, 0);
      for (let x = Math.floor(x0 / 46) * 46; x < x1; x += 46) { const X = x + rnd(x) * 40; tuft(c, X, g(X) + 2, '#58a83a', 12 + rnd(x + 2) * 10); if (rnd(x + 3) > .6) { const y = g(X) - 10; for (let a = 0; a < 5; a++) ell(c, X + 12 + Math.cos(a * 1.257) * 4.5, y + Math.sin(a * 1.257) * 4.5, 3.4, 3.4, rnd(x + 4) > .5 ? '#ff8fb4' : '#fff', 0); ell(c, X + 12, y, 2.8, 2.8, '#ffc531', 0); } if (rnd(x + 6) > .6) ell(c, X, g(X) + 70, 9, 6, '#c99362', 0); }
    },
    wallArt(c, y) {
      for (const [dx, i] of [[0, 0], [-4, 1], [3, 2]]) { c.save(); c.translate(dx, y - i * 56); lit(c, 'M-38 0L-38 -56L38 -56L38 0Z', '#f5cf5c', '#d79f34', 0, -10); for (let k = 0; k < 7; k++) ln(c, [-32 + k * 10, -46 + rnd(k + i) * 12, -26 + k * 10, -34 + rnd(k * 3 + i) * 20], '#fff0a6', 2.5); for (const x of [-18, 18]) ln(c, [x, -55, x, -1], '#c2453f', 4); c.restore(); }
      for (const x of [-34, -12, 20, 36]) ln(c, [x, y, x + 8, y - 9], '#e8bd4a', 3);
    },
  },

  swamp: {
    name: 'Swamp', g: 900, speed: 1, windMul: 1, jump: 1400, wall: { w: 36, h: 188 }, dust: '#7c8f4a', fireflies: 1,
    ground: x => 612 + 11 * Math.sin(x / 140 + 2) + 4 * Math.sin(x / 48),
    back(c, x0, x1, top) {
      sky(c, x0, x1, top, [[0, '#23506e'], [.45, '#c9607a'], [.75, '#ffb168'], [1, '#ffe2a0']]);
      ell(c, 420, 330, 120, 120, '#ffd58a', 0); ell(c, 420, 330, 92, 92, '#fff0c0', 0);
      const tree = (X, k, col, base) => at(c, X, base, k, () => { shp(c, 'M-60 0C-26 -20 -24 -120 -26 -260C-50 -330 -110 -330 -130 -370C-80 -350 -40 -350 -14 -330C-10 -400 -40 -430 -50 -480L50 -480C40 -440 16 -400 18 -340C50 -370 90 -360 130 -400C110 -340 50 -320 26 -262C22 -130 30 -20 70 0Z', col, 0); ell(c, -60, -470, 130, 60, col, 0); ell(c, 80, -440, 140, 66, col, 0); for (const v of [-110, -70, 60, 110, 150]) ln(c, [v, -440, v + 4, -360 + rnd(v) * 90], col, 5); });
      for (let x = Math.floor(x0 / 300) * 300; x < x1; x += 300) tree(x + rnd(x) * 140, .8, '#b0627a', 520);
      ridge(c, x0, x1, x => 486 - 10 * Math.sin(x / 120), '#8c4f6e');
      const w = c.createLinearGradient(0, 490, 0, 620); w.addColorStop(0, '#f7a66b'); w.addColorStop(1, '#3f7377'); c.fillStyle = w; c.fillRect(x0, 500, x1 - x0, 140);
      for (let i = 0; i < 34; i++) { const y = 508 + rnd(i) * 90, X = x0 + rnd(i + 50) * (x1 - x0), l = 30 + rnd(i + 9) * 90; ln(c, [X, y, X + l, y], i % 3 ? '#ffd7a0' : '#5c8f8c', 3); }
      for (let i = 0; i < 14; i++) { const X = x0 + rnd(i + 80) * (x1 - x0), y = 530 + rnd(i + 70) * 60; ell(c, X, y, 34, 9, '#3a8a64', 0); ell(c, X, y - 2, 28, 6, '#58ad78', 0); if (i % 3 === 0) { shp(c, `M${X - 11} ${y - 4}L${X - 7} ${y - 18}L${X} ${y - 8}L${X + 2} ${y - 22}L${X + 6} ${y - 8}L${X + 13} ${y - 17}L${X + 12} ${y - 4}Z`, '#ff9ac1', 0); } }
      tree(90, 1.15, '#533451', 606); tree(1210, 1.2, '#533451', 606); if (x0 < -100) tree(-210, 1.1, '#533451', 606); if (x1 > 1400) tree(1500, 1.1, '#533451', 606);
      for (let x = Math.floor(x0 / 90) * 90; x < x1; x += 90) { const X = x + rnd(x) * 70; for (const k of [0, 14, -12]) { const h = 60 + rnd(x + k) * 46; ln(c, [X + k, 616, X + k * 1.6, 610 - h], '#2d6b58', 4); ln(c, [X + k * 1.6, 610 - h, X + k * 1.6, 588 - h], '#7a4630', 10); } }
      at(c, 830, 590, 1, () => { ln(c, [0, 0, 0, -78], '#7a5238', 10); lit(c, 'M-74 -104L62 -110L78 -86L64 -62L-74 -66Z', '#b98552', '#94633a', 0, -8); words(c, 'SWIM AT YOUR', -6, -95, 15, INK, -.03); words(c, 'OWN RIBBIT', -6, -77, 15, INK, -.02); });
      const g = this.ground; ridge(c, x0, x1, g, '#5d4a3a'); ridge(c, x0, x1, x => g(x) + 48 + 8 * Math.sin(x / 40), '#49382f');
      c.beginPath(); for (let x = x0 - 10; x <= x1 + 10; x += 8) c.lineTo(x, g(x)); for (let x = x1 + 10; x >= x0 - 10; x -= 8) c.lineTo(x, g(x) + 20 + 8 * Math.sin(x / 17)); c.closePath(); c.fillStyle = '#6f9a3e'; c.fill(); ridge2(c, x0, x1, g, '#a9cf57', 5, 3); ridge2(c, x0, x1, g, INK, 3.5, 0);
      for (let x = Math.floor(x0 / 60) * 60; x < x1; x += 60) { const X = x + rnd(x) * 50; tuft(c, X, g(X) + 2, '#557f33', 18); if (rnd(x + 8) > .55) { ln(c, [X + 20, g(X + 20), X + 20, g(X + 20) - 12], '#fff0d8', 6); shp(c, `M${X + 7} ${g(X + 20) - 10}C${X + 9} ${g(X + 20) - 28} ${X + 31} ${g(X + 20) - 28} ${X + 33} ${g(X + 20) - 10}Z`, '#e4504d', 2.5); ell(c, X + 16, g(X + 20) - 17, 2.6, 2, '#fff', 0); ell(c, X + 25, g(X + 20) - 15, 2.2, 1.8, '#fff', 0); } }
    },
    wallArt(c, y) {
      c.save(); c.translate(0, y); lit(c, 'M-58 4C-38 -8 -36 -60 -36 -176L-24 -190L-12 -178L2 -194L16 -180L28 -188L36 -174C36 -70 38 -10 60 4Z', '#a26a45', '#77472f', -10, 0); for (const x of [-20, -4, 14]) shp(c, `M${x} -164C${x + 5} -120 ${x - 5} -70 ${x} -20`, null, 2.5, '#6a3d29');
      ell(c, 2, -104, 15, 19, '#432430'); ell(c, -3, -108, 4, 5, '#fff', 0); ell(c, 8, -108, 4, 5, '#fff', 0); ell(c, -2, -107, 1.8, 2.4, INK, 0); ell(c, 9, -107, 1.8, 2.4, INK, 0);
      for (const [x, yy, s] of [[36, -60, 1], [38, -80, .8], [-36, -130, -1]]) shp(c, `M${x} ${yy}C${x + 6 * s} ${yy - 14} ${x + 26 * s} ${yy - 12} ${x + 26 * s} ${yy}Z`, '#f2a65a', 2.6); shp(c, 'M-36 -172C-30 -150 -20 -168 -14 -154C-6 -144 4 -168 12 -156C20 -146 32 -164 36 -172L28 -188L16 -180L2 -194L-12 -178L-24 -190Z', '#7fae45', 2.6); c.restore();
    },
  },

  kitchen: {
    name: 'Kitchen', g: 900, speed: 1, windMul: .8, jump: 1400, wall: { w: 38, h: 196 }, dust: '#e7d3b3', steam: 1,
    ground: () => 612,
    back(c, x0, x1, top) {
      c.fillStyle = '#ffd9c2'; c.fillRect(x0, top, x1 - x0, 720 - top);
      for (let y = 590; y > top - 70; y -= 66) for (let x = Math.floor(x0 / 66) * 66; x < x1; x += 66) { c.fillStyle = rnd(x * 3.1 + y) > .86 ? '#ff9d86' : rnd(x + y * 2) > .5 ? '#ffe6d4' : '#ffdfc9'; c.beginPath(); c.roundRect(x + 2, y - 64, 62, 62, 7); c.fill(); }
      at(c, 640, 200, 1, () => { // window at night
        shp(c, 'M-150 -150L150 -150L150 120L-150 120Z', '#fff6e8', 4); const g = c.createLinearGradient(0, -130, 0, 100); g.addColorStop(0, '#24407c'); g.addColorStop(1, '#6f86c9'); shp(c, 'M-132 -132L132 -132L132 102L-132 102Z', g, 4); ell(c, 64, -70, 32, 32, '#fff3c4', 0); ell(c, 52, -78, 28, 28, '#2f4c8c', 0); for (let i = 0; i < 14; i++) ell(c, -120 + rnd(i) * 230, -120 + rnd(i + 20) * 130, 2, 2, '#fff', 0); shp(c, 'M-132 102L-132 60C-80 30 -30 70 20 54C70 40 100 60 132 46L132 102Z', '#1c2f5c', 0); ln(c, [0, -132, 0, 102], '#fff6e8', 12); ln(c, [-132, -14, 132, -14], '#fff6e8', 12);
        shp(c, 'M-176 -166L-90 -166C-92 -100 -130 -40 -172 -20ZM176 -166L90 -166C92 -100 130 -40 172 -20Z', '#e4504d', 3.5); shp(c, 'M-170 118L170 118L170 134L-170 134Z', '#fff6e8', 4);
      });
      const shelf = (x, y, w) => { shp(c, `M${x} ${y}L${x + w} ${y}L${x + w} ${y + 15}L${x} ${y + 15}Z`, '#b8753f', 3.5); };
      at(c, 120, 340, 1, () => { // cookbooks
        shelf(-130, 0, 330); const bk = [['OMELETTES', '#f6b73c', 128, 34], ['FROG LEGS II', '#4fa763', 142, 36], ['SOUPS', '#e4504d', 110, 30], ['ROAST CHICK', '#5a76ea', 146, 38], ['SORRY', '#a565c9', 100, 28]]; let x = -112; for (const [n, col, h, w] of bk) { shp(c, `M${x} 0L${x} ${-h}L${x + w} ${-h}L${x + w} 0Z`, col, 3.5); ln(c, [x, -h + 10, x + w, -h + 10], '#fff6dc', 3); words(c, n, x + w / 2, -h / 2 + 5, 16, '#fff6dc', -Math.PI / 2); x += w + 3; }
        shp(c, 'M96 0C84 -30 88 -56 100 -62L146 -62C158 -56 162 -30 150 0Z', '#bfe8ef', 3.5); shp(c, 'M94 -62L152 -62L152 -76L94 -76Z', '#e4504d', 3.5); ell(c, 123, -22, 20, 14, '#c9904e', 0); words(c, 'FLIES', 123, -42, 14, INK);
      });
      ln(c, [900, 96, 1290, 96], '#7b8494', 9); for (const [x, r, col] of [[960, 46, '#5a6278'], [1070, 58, '#c9653a'], [1190, 40, '#5a6278']]) { ln(c, [x, 96, x, 190], INK, 12); ln(c, [x, 100, x, 190], col, 6); ell(c, x, 188 + r, r, r, col, 4); ell(c, x + 4, 184 + r, r * .72, r * .72, 'rgba(255,255,255,.18)', 0); }
      if (x0 < -20) at(c, -150, 612, 1, () => { shp(c, 'M-110 0L-110 -330L90 -330L90 0Z', '#8ed1c8', 4); ln(c, [-110, -210, 90, -210], INK, 4); ln(c, [70, -240, 70, -290], '#fff', 8); ln(c, [70, -120, 70, -180], '#fff', 8); });
      at(c, 1130, 612, 1, () => { // hob with a suspiciously empty pot
        shp(c, 'M-96 0L-96 -22L104 -22L104 0Z', '#4a5060', 3.5); for (let i = -3; i < 4; i++) shp(c, `M${i * 18 - 7} -22C${i * 18 - 9} -34 ${i * 18} -36 ${i * 18} -44C${i * 18 + 8} -34 ${i * 18 + 8} -30 ${i * 18 + 7} -22Z`, '#4fa8ff', 0); lit(c, 'M-72 -44L-72 -136L80 -136L80 -44C60 -34 -52 -34 -72 -44Z', '#cfd8e2', '#98a5b8', 0, -14); shp(c, 'M-84 -136L92 -136L92 -150L-84 -150Z', '#e6ecf2', 3.5); words(c, 'RESERVED', 4, -88, 26, '#e4504d', -.06); });
      const g = 612; c.fillStyle = '#c98a4f'; c.fillRect(x0, g, x1 - x0, 120); c.fillStyle = '#e8b271'; c.fillRect(x0, g, x1 - x0, 24); c.fillStyle = '#9f6535'; c.fillRect(x0, g + 70, x1 - x0, 50);
      for (let i = 0; i < 30; i++) { const X = x0 + rnd(i) * (x1 - x0), y = g + 34 + rnd(i + 30) * 30; ln(c, [X, y, X + 40 + rnd(i + 7) * 90, y], '#b0733d', 3); } ln(c, [x0, g, x1, g], INK, 4); ln(c, [x0, g + 70, x1, g + 70], INK, 3.5);
      for (let i = 0; i < 26; i++) ell(c, x0 + rnd(i + 5) * (x1 - x0), g + 6 + rnd(i + 60) * 12, 3, 2, '#fff2d6', 0);
    },
    wallArt(c, y) {
      c.save(); c.translate(0, y); lit(c, 'M-38 0L-38 -146L38 -146L38 0Z', '#ffffff', '#c9d9ee', -14, 0); shp(c, 'M-38 -146L-20 -180L20 -180L38 -146Z', '#e9f1fb', 3.2); shp(c, 'M-20 -180L-20 -196L20 -196L20 -180Z', '#fff', 3.2); c.save(); c.clip(P('M-38 0L-38 -146L38 -146L38 0Z')); shp(c, 'M-40 -44C-20 -62 0 -30 20 -46C30 -54 36 -46 42 -50L42 4L-42 4Z', '#4fa8ff', 0); c.restore(); shp(c, 'M-38 0L-38 -146L38 -146L38 0Z', null, 3.2); words(c, 'MILK', 0, -112, 30, '#3b6fc9'); words(c, 'probably', 0, -86, 14, INK); words(c, 'MISSING:', 0, -32, 13, '#fff'); words(c, 'my keys', 0, -16, 13, '#fff'); c.restore();
    },
  },

  moon: {
    name: 'Moon', g: 400, speed: .74, windMul: .42, jump: 720, wall: { w: 34, h: 190 }, dust: '#c9c3dc', windName: 'Solar wind',
    ground: x => 606 + 13 * Math.sin(x / 130) + 6 * Math.sin(x / 47 + 2),
    back(c, x0, x1, top) {
      sky(c, x0, x1, top, [[0, '#1d1440'], [.6, '#43296f'], [1, '#8a4a94']]);
      for (let i = 0; i < 170; i++) { const r = .8 + rnd(i + 3) * 2; ell(c, x0 + rnd(i) * (x1 - x0), top + rnd(i + 400) * (560 - top), r, r, i % 9 ? '#f3e9ff' : '#ffe08a', 0); }
      at(c, 930, 190, 1, () => { // Earth, unimpressed
        ell(c, 0, 0, 112, 112, 'rgba(140,210,255,.16)', 0); lit(c, circ(92), '#4fb6f2', '#2c6fc4', 12, -14); c.save(); c.clip(P(circ(92))); shp(c, 'M-70 -60C-40 -90 0 -70 -10 -40C-20 -14 -54 -20 -60 4C-66 30 -100 10 -96 -20ZM20 -84C60 -90 90 -50 70 -34C50 -24 30 -40 22 -56ZM-30 50C0 34 50 44 44 70C30 96 -40 96 -46 76Z', '#7ccc6a', 0); c.restore(); shp(c, circ(92), null, 4); ell(c, -24, -2, 12, 14, '#fff'); ell(c, 24, -2, 12, 14, '#fff'); ell(c, -26, 4, 5, 6, INK, 0); ell(c, 22, 4, 5, 6, INK, 0); ln(c, [-38, -14, -11, -12], INK, 5); ln(c, [38, -18, 11, -14], INK, 5); ln(c, [-14, 34, 16, 31], INK, 4.5); });
      ridge(c, x0, x1, x => 486 - 50 * Math.abs(Math.sin(x / 150)) - 14 * Math.sin(x / 40), '#7b5aa0'); ridge(c, x0, x1, x => 540 - 20 * Math.sin(x / 110 + 1) - 12 * Math.sin(x / 36), '#9a80bd');
      at(c, 250, 576, 1, () => { for (const s of [-1, 1]) { ln(c, [s * 30, -40, s * 70, 14], INK, 10); ln(c, [s * 30, -40, s * 70, 14], '#e0b24a', 5); ell(c, s * 72, 16, 16, 6, '#e0b24a'); } lit(c, 'M-52 -30L-52 -74L-34 -92L34 -92L52 -74L52 -30Z', '#f3c65a', '#c8922f', 0, -14); lit(c, 'M-40 -92L-46 -136L-20 -160L20 -160L46 -136L40 -92Z', '#e7e3f2', '#b1a8cc', 0, -14); ell(c, 0, -124, 17, 17, '#4b3a78'); ell(c, 5, -130, 5, 4, '#cfc4ff', 0); ln(c, [24, -160, 40, -192], INK, 4); ell(c, 40, -194, 5, 5, '#ff6b57', 2.5); words(c, 'EGG-LE 1', 0, -54, 21, INK); });
      at(c, 1120, 590, 1, () => { ln(c, [0, 10, 0, -110], '#e7e3f2', 6); shp(c, 'M2 -108C24 -118 44 -96 78 -108L78 -58C44 -46 24 -68 2 -58Z', '#8fd14f', 3.2); words(c, 'POND 2', 40, -82, 18, INK, -.04); });
      const g = this.ground; ridge(c, x0, x1, g, '#cfc7e2'); ridge(c, x0, x1, x => g(x) + 40 + 8 * Math.sin(x / 45), '#ada2c9'); ridge2(c, x0, x1, g, '#f4f0ff', 6, 4); ridge2(c, x0, x1, g, INK, 3.5, 0);
      for (let i = 0; i < 22; i++) { const X = x0 + (i + rnd(i)) / 22 * (x1 - x0), y = g(X) + 26 + rnd(i + 8) * 56, r = 14 + rnd(i + 2) * 26; ell(c, X, y, r, r * .32, '#9588b6', 0); ell(c, X, y + r * .09, r * .86, r * .2, '#b9aed3', 0); }
    },
    wallArt(c, y) {
      c.save(); c.translate(0, y); c.rotate(.05); shp(c, 'M-30 -60L-58 -8L-30 -20ZM30 -60L58 -8L30 -20Z', '#ff6b57', 3.2); lit(c, 'M-30 -10C-40 -80 -32 -150 0 -192C32 -150 40 -80 30 -10Z', '#f7f3ff', '#b9b0d6', -10, 0); shp(c, 'M-22 -154C-15 -172 -8 -184 0 -192C8 -184 15 -172 22 -154C8 -148 -8 -148 -22 -154Z', '#ff6b57', 3.2); ell(c, 0, -112, 17, 17, '#ffd93b'); ell(c, 0, -112, 11, 11, '#4b3a78', 2.5); words(c, 'RENTAL', 0, -62, 16, '#e4504d'); ln(c, [-34, -10, 34, -10], INK, 8); c.restore();
      ell(c, 0, y + 4, 66, 10, '#9588b6', 0);
    },
  },
};
function ridge2(c, x0, x1, fn, col, lw, dy) { c.beginPath(); for (let x = x0 - 10; x <= x1 + 10; x += 8) c.lineTo(x, fn(x) + dy); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); }
