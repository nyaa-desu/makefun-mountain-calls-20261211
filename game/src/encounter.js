// Ordinary encounters: the tactical heart of the game. Each foe offers four
// choices with different costs and outcomes — fighting always hurts, gear and
// rations buy safety, and patience costs turns. One choice ends the encounter.

import { FOES } from './config.js';

/** What each choice costs, shown in the menu before the player picks it. */
function opt(key, label, detail, need, run) {
  return { key, label, detail, need: need ?? null, run };
}

function needGear(state, key) {
  return state.gearFound.includes(key);
}

const TABLES = {
  goat: (state) => [
    opt('1', 'Fight it off', 'HP -2 to -4 · the goat is driven off', null, (s, rng) => ({
      text: 'You beat the goat back with your staff. It clatters away down the slope.',
      hp: -(2 + rng.int(3)), done: true,
    })),
    opt('2', 'Offer rations', 'Spend 1 ration · the goat leaves, unharmed', state.rations < 1 ? 'needs 1 ration' : null, (s) => ({
      text: 'The goat eats from your hand, snorts, and trots off. No blood spilled.',
      rations: -1, done: true,
    })),
    opt('3', 'Shout and wave your arms', '50% it bolts · 50% it charges (HP -3)', null, (s, rng) => (rng.chance(0.5)
      ? { text: 'Your shout echoes off the rocks. The goat startles and bolts.', done: true }
      : { text: 'The goat lowers its horns and charges. You take the hit and it flees.', hp: -3, done: true })),
    opt('4', 'Wait it out', 'Costs 2 turns, 1 stamina · the goat wanders off', state.stamina < 1 ? 'needs 1 stamina' : null, (s) => ({
      text: 'You stand still and let the goat lose interest. Two turns gone, but whole.',
      stamina: -1, turns: 2, done: true,
    })),
  ],
  wolf: (state) => [
    opt('1', 'Fight with your knife', 'HP -3 to -5 · the wolf is driven off', null, (s, rng) => ({
      text: 'Steel flashes. The wolf yelps, snaps once more, and limps into the pines.',
      hp: -(3 + rng.int(3)), done: true,
    })),
    opt('2', 'Lure it with rations', 'Spend 1 ration · the wolf takes it and leaves', state.rations < 1 ? 'needs 1 ration' : null, (s) => ({
      text: 'You toss the rations far down the slope. The wolf chases the smell, not you.',
      rations: -1, done: true,
    })),
    opt('3', 'Climb around it (rope)', 'Needs Climbing Rope · safe, no cost', needGear(state, 'rope') ? null : 'needs Climbing Rope', (s) => ({
      text: 'You rope up and pick your way around the ledge above the wolf. It never sees you.',
      done: true,
    })),
    opt('4', 'Sneak past', 'Needs 2 stamina · 70% safe, else caught (HP -3)', state.stamina < 2 ? 'needs 2 stamina' : null, (s, rng) => (rng.chance(0.7)
      ? { text: 'Low and slow, downwind. The wolf never lifts its head.', stamina: -2, done: true }
      : { text: 'A stone turns under your boot. The wolf is on you before you can run.', hp: -3, stamina: -2, done: true })),
  ],
  spirit: (state) => [
    opt('1', 'Strike at it', 'HP -4 to -6 · the spirit is banished', null, (s, rng) => ({
      text: 'Your staff passes through cold smoke. The spirit shrieks and tears apart.',
      hp: -(4 + rng.int(3)), done: true,
    })),
    opt('2', 'Raise the lantern', 'Needs Storm Lantern · the spirit calms', needGear(state, 'lantern') ? null : 'needs Storm Lantern', (s) => ({
      text: 'Lantern light steadies the wind. The spirit bows — almost politely — and fades.',
      done: true,
    })),
    opt('3', 'Shelter and wait', 'Costs 2 turns, 1 HP cold · it drifts off', null, (s) => ({
      text: 'You crouch behind a boulder until the howling moves on. The cold bites.',
      hp: -1, turns: 2, done: true,
    })),
    opt('4', 'Run back the way you came', 'No cost · the spirit stays where it is', null, (s) => ({
      text: 'You back away down the trail. The spirit keeps its ridge.',
      retreat: true, done: false,
    })),
  ],
  rockfall: (state) => [
    opt('1', 'Dodge to the side', 'Needs 2 stamina · slip clear of the stones', state.stamina < 2 ? 'needs 2 stamina' : null, (s) => ({
      text: 'You throw yourself sideways as the slope lets go. Stones hammer past.',
      stamina: -2, done: true,
    })),
    opt('2', 'Brace under your cloak', 'Needs Warm Cloak · the stones glance off', needGear(state, 'cloak') ? null : 'needs Warm Cloak', (s) => ({
      text: 'You pull the cloak over your head and hunker down. The stones patter off.',
      done: true,
    })),
    opt('3', 'Anchor with rope', 'Needs Climbing Rope · hold fast, no harm', needGear(state, 'rope') ? null : 'needs Climbing Rope', (s) => ({
      text: 'You clip in and brace. The rockfall washes around you like a river.',
      done: true,
    })),
    opt('4', 'Sprint through it', '50% clear · 50% caught (HP -4)', null, (s, rng) => (rng.chance(0.5)
      ? { text: 'You run the gauntlet and come out the other side, dusty and grinning.', done: true }
      : { text: 'A stone clips your shoulder and spins you to the ground. You get up slowly.', hp: -4, done: true })),
  ],
};

/** The menu for this foe: name, intent line, and the four choices. */
export function encounterMenu(state, foeKind) {
  const foe = FOES[foeKind];
  const intents = {
    goat: 'It blocks the trail, head down, horns out.',
    wolf: 'It circles you, hungry, waiting for a mistake.',
    spirit: 'It howls around the ridge, cold as a grave.',
    rockfall: 'The slope above you is coming down — now.',
  };
  return {
    name: foe.name,
    intent: intents[foeKind],
    options: TABLES[foeKind](state),
  };
}

/**
 * Resolve one choice. Mutates the player (hp, stamina, rations, turns), removes
 * the foe when the encounter ends, and returns the outcome line for the log.
 */
export function resolveChoice(state, world, foe, optionKey) {
  const menu = encounterMenu(state, foe.kind);
  const option = menu.options.find((o) => o.key === optionKey);
  if (!option || option.need) return null;
  const out = option.run(state, world.rng);
  if (out.hp) state.hp = Math.max(0, state.hp + out.hp);
  if (out.stamina) state.stamina = Math.max(0, state.stamina + out.stamina);
  if (out.rations) state.rations = Math.max(0, state.rations + out.rations);
  state.turns += out.turns ?? 1;
  if (out.retreat) {
    state.player.x = state.prevX;
    state.player.y = state.prevY;
  }
  if (out.done) {
    const region = world.regions[state.region];
    region.foes = region.foes.filter((f) => f !== foe);
    state.encountersResolved += 1;
  }
  return out.text;
}
