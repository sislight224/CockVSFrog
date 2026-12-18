// Everything that can be thrown.
//   dmg    damage on a direct hit        r      splash radius (0 = direct hits only)
//   grav   gravity multiplier            wind   how much the wind pushes it
//   speed  launch speed multiplier       size   collision radius
//   knock  how far it shoves the victim  spin   rotation speed in flight
//   bounce number of ground bounces      hidden spawned by another weapon, never dealt
const WEAPONS = {
  egg:     { name: 'Egg', dmg: 16, r: 60, size: 13, spin: 7, col: '#ffc531', sfx: 'splat', words: ['SPLAT!', 'CRACK!'], desc: 'The classic. Never runs out, which raises questions.' },
  slime:   { name: 'Slimeball', dmg: 16, r: 60, size: 13, spin: 4, col: '#8fd14f', sfx: 'splat', words: ['SPLORT!', 'GLOOP!'], desc: 'Homemade. Never runs out. Please do not ask how.' },

  duck:    { name: 'Rubber duck', dmg: 13, r: 45, size: 16, spin: 5, bounce: 3, col: '#ffd93b', sfx: 'squeak', words: ['SQUEAK!'], desc: 'Bounces three times and gets 5 angrier with every bounce.' },
  melon:   { name: 'Watermelon', dmg: 25, r: 120, size: 22, spin: 3, wind: .4, speed: .96, col: '#f2485b', sfx: 'boom', words: ['SPLOOSH!', 'KER-MELON!'], desc: 'Huge splash. Ignores most of the wind, like a professional.' },
  banana:  { name: 'Boomerbanana', dmg: 21, r: 40, size: 15, spin: 14, grav: .75, speed: 1.2, fly: 'boomerang', col: '#ffe14d', sfx: 'slap', words: ['FWAP!', 'PEELED!'], desc: 'Curls back toward you. Throw it high to hit from behind.' },
  hive:    { name: 'Beehive', dmg: 10, r: 80, size: 18, spin: 3, fx: 'bees', col: '#f0a11f', sfx: 'buzz', words: ['BZZZZ!', 'BEES!'], desc: 'Bees follow the victim home: 6 more damage for two turns.' },
  cactus:  { name: 'Cactus', dmg: 18, r: 0, size: 17, spin: 5, col: '#4fa34a', sfx: 'slap', words: ['OUCHIE!', 'PRICKED!'], desc: 'Miss, and it takes root. Walking into it costs 8.' },
  sock:    { name: 'Gym sock', dmg: 9, r: 50, size: 15, spin: 6, wind: 1.3, col: '#b7c93d', sfx: 'splat', words: ['EWWW!', 'PHEW!'], desc: 'Leaves a cloud. Anyone who throws from inside it takes 9.' },
  anvil:   { name: 'Anvil', dmg: 32, r: 48, size: 19, spin: 0, wind: .1, fly: 'drop', col: '#7d8597', sfx: 'clang', words: ['CLANG!', 'BONNNG!'], desc: 'Flies up, remembers it is an anvil, falls straight down.' },
  puffer:  { name: 'Pufferfish', dmg: 20, r: 75, size: 14, spin: 0, grav: .8, speed: .93, wind: 1.2, fly: 'puff', col: '#f7b267', sfx: 'pop', words: ['POP!', 'PFFFT!'], desc: 'Inflates in mid-air out of pure indignation. Hard to dodge.' },
  popcorn: { name: 'Popcorn', dmg: 9, r: 45, size: 17, spin: 3, fly: 'split', col: '#fff1c9', sfx: 'pop', words: ['POP POP!'], desc: 'Bursts into seven kernels at the top of its arc.' },
  toaster: { name: 'Toaster', dmg: 14, r: 45, size: 18, spin: 4, col: '#c3ccd8', sfx: 'clang', words: ['DING!'], desc: 'Lands, waits politely, then fires toast at your enemy.' },
  pigeon:  { name: 'Homing pigeon', dmg: 14, r: 0, size: 15, spin: 0, fly: 'homing', col: '#a9b4c6', sfx: 'coo', words: ['DELIVERED!', 'SIGN HERE!'], desc: 'Finds its own way there. Just get it into the air.' },
  chili:   { name: 'Ghost chili', dmg: 15, r: 65, size: 14, spin: 9, fx: 'spicy', col: '#ff4d2e', sfx: 'fire', words: ['HOT HOT HOT!', 'SPICY!'], desc: 'The victim’s aim wobbles on their next turn. So does their lip.' },
  fish:    { name: 'Frozen fish', dmg: 14, r: 55, size: 17, spin: 5, fx: 'frozen', col: '#9be3f7', sfx: 'ice', words: ['BRRR!', 'FISH STICK!'], desc: 'Freezes the victim’s feet: no walking on their next turn.' },
  bell:    { name: 'Cowbell', dmg: 28, r: 90, size: 14, spin: 8, col: '#e8b23a', sfx: 'bell', words: ['DING-A-LING!'], desc: 'Harmless. The cow that answers it is not.' },
  bowl:    { name: 'Bowling ball', dmg: 22, r: 0, size: 18, spin: 8, wind: .2, fly: 'roll', col: '#4059c9', sfx: 'bonk', words: ['STRIKE!', 'BONK!'], desc: 'Keeps rolling after it lands and goes straight through walls.' },
  uncle:   { name: 'Rubber chicken', dmg: 15, r: 40, size: 17, spin: 12, bounce: 1, knock: 620, col: '#f6dc9a', sfx: 'scream', words: ['AAAAGH!', 'WHAPPO!'], desc: 'Screams the whole way. Slaps the victim across the map.' },

  kernel:  { name: 'Kernel', hidden: 1, dmg: 6, r: 40, size: 9, spin: 9, col: '#fff1c9', sfx: 'tick', words: ['POP!'] },
  toast:   { name: 'Toast', hidden: 1, dmg: 8, r: 30, size: 13, spin: 9, wind: 0, col: '#d99a4e', sfx: 'slap', words: ['CRUNCH!', 'TOASTED!'] },
  cow:     { name: 'Cow', hidden: 1, dmg: 28, r: 100, size: 40, spin: 0, wind: 0, knock: 300, col: '#ffffff', sfx: 'moo', words: ['MOOOO!'] },
};
for (const id in WEAPONS) WEAPONS[id] = { id, grav: 1, wind: 1, speed: 1, knock: 170, bounce: 0, ...WEAPONS[id] };
const SPECIALS = Object.keys(WEAPONS).filter(k => !WEAPONS[k].hidden && k !== 'egg' && k !== 'slime');
