// The game itself: state, turns and rules. The driver knows nothing about the
// canvas — render.js draws the state it is handed — so the same code plays a
// live game and stages the screenshot scenes.

import { REGION, PLAYER, GEAR, FOES } from './config.js';
import { createWorld, tileAt, foeAt, itemAt, setTile, terrainWalkable, applyPassChange, gateFor } from './world.js';
import { clueText } from './quest.js';
import { takeGear, gateBlock, hasGear } from './gear.js';
import { encounterMenu, resolveChoice } from './encounter.js';

const OPPOSITE = { N: 'S', S: 'N', W: 'E', E: 'W' };

/** A gate bars the crossing in both directions, whichever side you stand on. */
function crossingGate(fromId, dir, toId) {
  return gateFor(fromId, dir) ?? gateFor(toId, OPPOSITE[dir]);
}

export function createGame(seed) {
  const world = createWorld(seed);
  const cx = Math.floor(REGION.width / 2);
  const cy = Math.floor(REGION.height / 2);
  return {
    world,
    region: 0,
    player: { x: cx, y: cy },
    prevX: cx,
    prevY: cy,
    hp: PLAYER.maxHp,
    maxHp: PLAYER.maxHp,
    stamina: PLAYER.maxStamina,
    maxStamina: PLAYER.maxStamina,
    rations: PLAYER.startRations,
    gearFound: [],
    clueKnown: false,
    clue: '',
    questDone: false,
    passChanged: false,
    turns: 0,
    visited: new Set([0]),
    encountersResolved: 0,
    log: [],
    screen: 'title',
    encounter: null,
    encounterMenu: null,
    outcome: null,
    banner: '',
    lastHarm: 'the mountain',
    coldTicks: 0,
  };
}

function log(state, message) {
  state.log.push(message);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

function checkDeath(state) {
  if (state.hp > 0 || state.screen === 'over') return;
  state.hp = 0;
  state.outcome = { win: false, cause: `Killed by ${state.lastHarm}.` };
  state.screen = 'over';
  log(state, state.outcome.cause);
}

function winGame(state) {
  state.outcome = { win: true, cause: '' };
  state.screen = 'over';
  log(state, 'You come back down to the trailhead, quest done.');
}

function enterRegion(state) {
  const first = !state.visited.has(state.region);
  state.visited.add(state.region);
  state.banner = '';
  if (!first && state.passChanged) {
    const change = applyPassChange(state.world, state.region);
    if (change) {
      state.banner = `THE TRAIL BEHIND YOU HAS CHANGED: ${change}.`;
      log(state, `The trail behind you has changed: ${change}.`);
    }
  }
  if (state.questDone && state.region === 0) winGame(state);
}

function handleItem(state) {
  const region = state.world.regions[state.region];
  const { x, y } = state.player;
  const item = itemAt(region, x, y);
  if (!item) return;
  region.items.delete(`${x},${y}`);
  setTile(region, x, y, '.');
  if (item.kind === 'gear') {
    const line = takeGear(state, item.key);
    if (line) log(state, line);
  } else if (item.kind === 'rations') {
    state.rations += item.amount;
    log(state, `Found ${item.amount} rations.`);
  } else if (item.kind === 'clue') {
    state.clueKnown = true;
    state.clue = clueText(state.world);
    log(state, 'You read the carved stone. The clue is true — trust it.');
  } else if (item.kind === 'quest') {
    state.questDone = true;
    state.passChanged = true;
    log(state, state.world.quest.doneLine);
    log(state, 'The mountain shifts behind you — the way back will not be the way up.');
    state.banner = 'THE MOUNTAIN SHIFTS BEHIND YOU — the way back will not be the way up.';
  }
}

function afterStep(state) {
  handleItem(state);
  // The summit is bitter cold without a warm cloak.
  if (state.region === 8 && !hasGear(state, 'cloak')) {
    state.coldTicks += 1;
    if (state.coldTicks % 3 === 0) {
      state.hp -= 1;
      state.lastHarm = 'the mountain cold';
      log(state, 'The cold bites through you. (-1 HP)');
    }
  }
  checkDeath(state);
}

function crossExit(state, exit) {
  const gate = crossingGate(state.region, exit.dir, exit.to);
  const block = gateBlock(state, gate);
  if (block && block.startsWith('locked:')) {
    log(state, `The ${gate.label} is shut — ${block.slice('locked:'.length)}.`);
    return;
  }
  if (block && block.startsWith('no-gear-cost:')) {
    const cost = gate.cost;
    state.hp -= cost;
    state.lastHarm = `the ${gate.label}`;
    log(state, `You push through the ${gate.label} without ${GEAR[gate.gear].name}. (-${cost} HP)`);
  }
  const fromRegion = state.region;
  const dest = state.world.regions[exit.to];
  const entry = dest.exits.find((e) => e.to === fromRegion && e.dir === OPPOSITE[exit.dir]);
  state.prevX = state.player.x;
  state.prevY = state.player.y;
  state.region = exit.to;
  state.player.x = entry.x;
  state.player.y = entry.y;
  state.turns += 1;
  log(state, `You cross into ${dest.name} (R${exit.to + 1}).`);
  enterRegion(state);
  checkDeath(state);
}

function openEncounter(state, foe) {
  state.encounter = foe;
  state.encounterMenu = encounterMenu(state, foe.kind);
  state.screen = 'encounter';
  log(state, `A ${FOES[foe.kind].name} bars the trail!`);
}

/** One step in a direction: move, bump, meet a foe, or cross into a new region. */
export function move(state, dx, dy) {
  if (state.screen !== 'play') return;
  const region = state.world.regions[state.region];
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  const exit = region.exits.find((e) => e.x === nx && e.y === ny);
  if (exit) {
    crossExit(state, exit);
    return;
  }
  if (!terrainWalkable(region, nx, ny)) {
    const glyph = tileAt(region, nx, ny);
    const names = { '#': 'solid rock', '^': 'a sheer peak', '~': 'a fast stream', T: 'a pine', X: 'fresh rockfall' };
    log(state, `Blocked by ${names[glyph] ?? 'rock'}.`);
    return;
  }
  const foe = foeAt(region, nx, ny);
  if (foe) {
    openEncounter(state, foe);
    return;
  }
  state.prevX = state.player.x;
  state.prevY = state.player.y;
  state.player.x = nx;
  state.player.y = ny;
  state.turns += 1;
  afterStep(state);
}

/** Stand still for a turn and catch your breath. */
export function waitTurn(state) {
  if (state.screen !== 'play') return;
  state.turns += 1;
  state.stamina = Math.min(state.maxStamina, state.stamina + 1);
  log(state, 'You wait and catch your breath. (+1 stamina)');
}

/** Rest where you stand: slow, but it mends you. */
export function rest(state) {
  if (state.screen !== 'play') return;
  state.turns += 3;
  state.hp = Math.min(state.maxHp, state.hp + 4);
  state.stamina = state.maxStamina;
  log(state, 'You rest a while. (+4 HP, stamina restored)');
}

/** Answer the open encounter with keys 1–4. */
export function choose(state, key) {
  if (state.screen !== 'encounter' || !state.encounter) return;
  const foe = state.encounter;
  state.lastHarm = { goat: 'a mountain goat', wolf: 'a hungry wolf', spirit: 'a wind spirit', rockfall: 'a rockfall' }[foe.kind];
  const text = resolveChoice(state, state.world, foe, key);
  if (text === null) return;
  log(state, text);
  state.encounter = null;
  state.encounterMenu = null;
  state.screen = 'play';
  checkDeath(state);
}

/** Leave the title screen and start playing. */
export function startPlay(state) {
  if (state.screen !== 'title') return;
  state.screen = 'play';
  log(state, 'You stand at the trailhead. Nine regions climb ahead of you.');
  log(state, `Your quest: ${state.world.quest.name}. Find the carved stone in R2.`);
}
