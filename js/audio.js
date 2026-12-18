// All sound is synthesised, so there are no audio files to load.
const Sound = (() => {
  let ac, sfxBus, musBus, buf, timer, next = 0, step = 0;
  const on = { sfx: true, music: true };
  function init() {
    if (ac) { ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ac = new A();
    const out = ac.createDynamicsCompressor(); out.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.connect(out);
    musBus = ac.createGain(); musBus.connect(out);
    buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    apply();
    timer = setInterval(music, 90);
  }
  function apply() { if (ac) { sfxBus.gain.value = on.sfx ? .55 : 0; musBus.gain.value = on.music ? .13 : 0; } }
  function env(g, t, v, d) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); }
  function tone(type, a, b, d, v = .3, at = 0, vib = 0, bus = sfxBus) {
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + d);
    if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vib; lg.gain.value = a * .12; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + d); }
    env(g, t, v, d); o.connect(g).connect(bus); o.start(t); o.stop(t + d + .02);
  }
  function noise(f, f2, d, v = .4, at = 0, type = 'lowpass') {
    const t = ac.currentTime + at, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; s.loop = true; q.type = type; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d);
    env(g, t, v, d); s.connect(q).connect(g).connect(sfxBus); s.start(t); s.stop(t + d + .02);
  }
  const FX = {
    throw: () => { noise(500, 2600, .22, .3, 0, 'bandpass'); tone('sine', 260, 620, .18, .14); },
    splat: () => { noise(1500, 180, .25, .6); tone('sine', 210, 60, .16, .4); },
    squeak: () => { tone('square', 900, 1700, .09, .13); tone('square', 1600, 800, .12, .13, .09); },
    boing: () => tone('triangle', 170, 520, .24, .35, 0, 18),
    boom: () => { noise(900, 60, .55, .9); tone('sine', 130, 34, .45, .7); },
    slap: () => { noise(3200, 700, .1, .6); tone('triangle', 300, 110, .1, .3); },
    buzz: () => { for (let i = 0; i < 4; i++) tone('sawtooth', 180 + i * 23, 230 + i * 14, .5, .07, i * .05, 28); },
    clang: () => { [523, 1311, 1877, 2490].forEach((f, i) => tone('square', f, f * .99, .5 - i * .08, .08)); noise(5000, 900, .08, .4); },
    pop: () => { tone('sine', 420, 1300, .07, .4); noise(2600, 900, .07, .4); },
    tick: () => tone('sine', 700 + Math.random() * 500, 1500, .05, .22),
    coo: () => { tone('sine', 420, 360, .2, .3, 0, 22); tone('sine', 460, 340, .26, .3, .22, 22); },
    fire: () => { noise(700, 2600, .5, .45, 0, 'bandpass'); tone('sawtooth', 160, 420, .3, .08); },
    ice: () => [1900, 2500, 3300, 2900].forEach((f, i) => tone('triangle', f, f * 1.02, .25, .12, i * .045)),
    bell: () => { for (let i = 0; i < 3; i++) { tone('square', 620, 600, .2, .12, i * .16); tone('triangle', 930, 900, .2, .12, i * .16); } },
    bonk: () => { tone('triangle', 420, 130, .14, .6); tone('square', 820, 500, .05, .1); },
    scream: () => { tone('sawtooth', 620, 1180, .18, .13, 0, 26); tone('sawtooth', 1180, 480, .42, .13, .18, 26); },
    moo: () => { tone('sawtooth', 150, 188, .3, .24, 0, 5); tone('sawtooth', 188, 104, .75, .24, .28, 5); noise(600, 60, .4, .7); },
    cheep: () => { tone('sine', 2300, 3300, .07, .2); tone('sine', 2600, 3500, .08, .2, .11); },
    ribbit: () => { tone('sawtooth', 130, 190, .13, .22, 0, 44); tone('sawtooth', 150, 260, .17, .22, .16, 50); },
    hop: () => tone('sine', 240, 560, .13, .22),
    step: () => tone('triangle', 190 + Math.random() * 60, 120, .05, .12),
    crate: () => [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f, .12, .09, i * .07)),
    select: () => tone('triangle', 520, 700, .06, .2),
    turn: () => { tone('triangle', 392, 392, .1, .2); tone('triangle', 587, 587, .16, .2, .1); },
    win: () => [523, 523, 523, 698, 880, 784, 880, 1047].forEach((f, i) => tone('square', f, f, i > 6 ? .6 : .13, .1, [0, .13, .26, .39, .58, .77, .9, 1.04][i])),
  };
  // A small bouncy polka: oom-pah bass with a plucked tune on top.
  const BASS = [48, 43, 48, 43, 53, 48, 55, 43, 48, 43, 45, 40, 50, 43, 48, 43];
  const TUNE = [72, 0, 76, 79, 0, 76, 72, 0, 77, 0, 81, 77, 79, 0, 74, 0, 72, 76, 79, 84, 81, 0, 76, 0, 77, 74, 71, 74, 72, 0, 0, 0];
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  function music() {
    if (!on.music || ac.state !== 'running' || document.hidden) { next = 0; return; }
    if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .25) {
      const at = next - ac.currentTime, b = BASS[(step >> 1) % 16];
      if (step % 2 === 0) tone('triangle', hz(b), hz(b), .18, .8, at, 0, musBus);
      else for (const k of [12, 16, 19]) tone('triangle', hz(b + k), hz(b + k), .08, .22, at, 0, musBus);
      const n = TUNE[step % 32]; if (n) tone('square', hz(n), hz(n), .15, .2, at, 0, musBus);
      step++; next += .205;
    }
  }
  return {
    init, on,
    play(n) { if (ac && on.sfx && ac.state === 'running' && FX[n]) FX[n](); },
    toggle(k) { on[k] = !on[k]; apply(); return on[k]; },
  };
})();
