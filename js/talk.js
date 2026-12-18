// What the fighters and the commentator say.
const TALK = {
  chick: {
    start: ['I hatched for this.', 'Two days old. Zero regrets.', 'My mum thinks I’m at choir.'],
    throw: ['Express delivery!', 'Catch, you damp potato!', 'This one’s free range!', 'For the coop!', 'Peep peep, pal.', 'Sunny side DOWN!'],
    hit: ['Ha! Scrambled!', 'Put that on your lily pad!', 'I aimed for the other eye.', 'Nature is healing.', 'Who’s tiny NOW?'],
    miss: ['That was a warning shot.', 'The wind is against poultry.', 'I was testing gravity. It works.', 'My wing slipped.', 'Nobody saw that.'],
    hurt: ['My FLUFF!', 'I’m telling Mum!', 'Rude! I’m a baby!', 'That’s a health code violation!', 'Ow! My good feathers!'],
    dodge: ['Can’t touch fluff!', 'Technically, I flew!', 'Too cute to hit!'],
    self: ['I meant to do that.', 'Don’t write that down.', 'Friendly fire isn’t friendly!'],
    low: ['I see a bright light. Is it a heat lamp?', 'Tell the egg I loved it.', 'I smell… rosemary?'],
    crate: ['Mine! Finders keepers!', 'Ooh, is it corn?'],
    stuck: ['My feet are popsicles!'],
    win: ['Winner winner, NOT dinner!'],
  },
  frog: {
    start: ['I was having a nice soak.', 'Let’s be quick. I have flies at noon.', 'I’ve eaten things scarier than you.'],
    throw: ['Ribbit, and I mean that.', 'Return to sender.', 'Mind your beak.', 'This was in my pond.', 'Hop out of THIS.', 'With warm, wet regards.'],
    hit: ['Croak and dagger.', 'Splendid. Sit down.', 'I’d clap, but I’m sticky.', 'That’ll leave a lump.', 'Ten points. I counted.'],
    miss: ['I blame the humidity.', 'A bold new direction.', 'That was art. You wouldn’t get it.', 'My eyes point two ways, all right?', 'Hm. No.'],
    hurt: ['My moisturiser!', 'I JUST dried off!', 'Right in the ribbits!', 'That’s my good wart!', 'How very dare you.'],
    dodge: ['Legs like springs, dear.', 'I do this for a living.', 'Leap year, baby.'],
    self: ['We shall not discuss this.', 'I have outwitted myself.', 'Physics is a bully.'],
    low: ['Is that… garlic butter?', 'Bury me somewhere soggy.', 'I’m not sweating. I’m always like this.'],
    crate: ['A parcel! I do hope it’s moths.', 'I’ll be having that.'],
    stuck: ['I can’t feel my flippers.'],
    win: ['I shall now return to my puddle.'],
  },
};
const CALLS = {
  big: ['{v} loses {d}. That’s going in the group chat.', '{d} damage! {v} briefly saw tomorrow.', '{v} takes {d}. Somewhere, a vet sits up.'],
  hit: ['{v} takes {d} and it looked personal.', '{d} damage. {v} will be writing a letter.', 'A clean {d}. {v} is less clean.'],
  miss: ['{a} has defeated the ground.', 'A fine throw, if you dislike hitting things.', 'The scenery takes full damage.', 'Missed! The worms are furious.'],
  self: ['{a} loses {d} to {a}. A worthy opponent.', 'Own goal! {a} is {d} down and won’t make eye contact.'],
  both: ['Damage for everybody! {a} is calling it a strategy.'],
};
const ENDINGS = {
  chick: ['Frog has gone to live on a farm. Wait.', 'The pond is available for rent.', 'A baby did this. A literal baby.'],
  frog: ['Chick is now a pillow, emotionally.', 'The puddle remains undefeated.', 'The coop will hear of this. Slowly, by post.'],
  draw: ['Everybody lost. The worms have seized power.'],
};
const pick = a => a[Math.random() * a.length | 0];
