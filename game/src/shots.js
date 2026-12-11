// The screenshot scenes behind ?shot=play|encounter|return|end. Each one plays
// the real rules forward from a fresh world: a breadth-first autopilot walks
// the adventurer through the real move function — picking gear up, reading the
// clue, opening encounters — so every frame is what a short game really looks
// like, and the same seed always gives the same frame.

import { REGION } from './config.js';
import { foeAt, terrainWalkable, gateFor } from './world.js';
import { gateBlock } from './gear.js';
import { move, waitTurn, startPlay } from './driver.js';

const OPPOSITE = { N: 'S', S: 'N', W: 'E', E: 'W' };
const STEPS = [[0, -1], [0, 1], [-1, 0], [1, 0]];

function crossingGate(fromId, dir, toId) {
  return gateFor(fromId, dir) ?? gateFor(toId, OPPOSITE[dir]);
}

const keyOf = (region, x, y) => `${region},${x},${y}`;

/**
 * A route of {dx, dy} steps from the player to a tile, across regions, through
 * exits the player can actually cross. Foe tiles are walls unless the target
 * itself is a foe (the encounter scene walks into one on purpose).
 */
function findRoute(state, targetRegion, tx, ty, allowFoeTarget) {
  const world = state.world;
  const start = { region: state.region, x: state.player.x, y: state.player.y };
  const prev = new Map();
  prev.set(keyOf(start.region, start.x, start.y), null);
  const queue = [start];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.region === targetRegion && cur.x === tx && cur.y === ty) {
      const steps = [];
      let k = keyOf(cur.region, cur.x, cur.y);
      while (prev.get(k) !== null) {
        const step = prev.get(k);
        steps.unshift({ dx: step.dx, dy: step.dy });
        k = step.from;
      }
      return steps;
    }
    const region = world.regions[cur.region];
    for (const [dx, dy] of STEPS) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const exit = region.exits.find((e) => e.x === nx && e.y === ny);
      if (exit) {
        const gate = crossingGate(cur.region, exit.dir, exit.to);
        const block = gateBlock(state, gate);
        if (block && block.startsWith('locked:')) continue;
        const dest = world.regions[exit.to];
        const entry = dest.exits.find((e) => e.to === cur.region && e.dir === OPPOSITE[exit.dir]);
        const nk = keyOf(exit.to, entry.x, entry.y);
        if (!prev.has(nk)) {
          prev.set(nk, { from: keyOf(cur.region, cur.x, cur.y), dx, dy });
          queue.push({ region: exit.to, x: entry.x, y: entry.y });
        }
        continue;
      }
      if (!terrainWalkable(region, nx, ny)) continue;
      const foe = foeAt(region, nx, ny);
      if (foe && !(allowFoeTarget && cur.region === targetRegion && nx === tx && ny === ty)) continue;
      const nk = keyOf(cur.region, nx, ny);
      if (!prev.has(nk)) {
        prev.set(nk, { from: keyOf(cur.region, cur.x, cur.y), dx, dy });
        queue.push({ region: cur.region, x: nx, y: ny });
      }
    }
  }
  return null;
}

/** Walk a route through the real move function; stop if a scene opens or ends. */
function walkRoute(state, steps) {
  if (!steps) return false;
  for (const step of steps) {
    if (state.screen !== 'play') return false;
    move(state, step.dx, step.dy);
  }
  return state.screen === 'play';
}

/** Where an item of this kind lies in a region. */
function findItem(world, regionId, kind, key) {
  const region = world.regions[regionId];
  for (const [pos, item] of region.items) {
    if (item.kind === kind && (key === undefined || item.key === key)) {
      const [x, y] = pos.split(',').map(Number);
      return { x, y };
    }
  }
  return null;
}

/** Walk to an item and step on it. */
function fetchItem(state, regionId, kind, key) {
  const spot = findItem(state.world, regionId, kind, key);
  if (!spot) return false;
  return walkRoute(state, findRoute(state, regionId, spot.x, spot.y, false));
}

/** Walk to a foe and step onto it, opening its encounter. */
function meetFoe(state, regionId, kind) {
  const region = state.world.regions[regionId];
  const foe = region.foes.find((f) => f.kind === kind);
  if (!foe) return false;
  return walkRoute(state, findRoute(state, regionId, foe.x, foe.y, true));
}

/** A walkable open tile near a point in a region, for a resting view. */
function openTileNear(state, regionId, cx, cy) {
  const region = state.world.regions[regionId];
  for (let r = 0; r < 12; r += 1) {
    for (let y = cy - r; y <= cy + r; y += 1) {
      for (let x = cx - r; x <= cx + r; x += 1) {
        if (x < 1 || y < 1 || x >= REGION.width - 1 || y >= REGION.height - 1) continue;
        if (region.grid[y][x] !== '.') continue;
        if (foeAt(region, x, y)) continue;
        if (region.exits.some((e) => e.x === x && e.y === y)) continue;
        return { x, y };
      }
    }
  }
  return { x: cx, y: cy };
}

/** Collect the gear on the way up, in pass order, then finish the quest. */
function completeQuest(state) {
  fetchItem(state, 1, 'clue');
  fetchItem(state, 1, 'gear', 'crampons');
  fetchItem(state, 2, 'gear', 'lantern');
  fetchItem(state, 5, 'gear', 'cloak');
  fetchItem(state, 4, 'gear', 'rope');
  fetchItem(state, state.world.targetRegion, 'quest');
}

/**
 * Set `state` to the named scene (play, encounter, return or end; any other
 * name is play). The state is a fresh game; staging plays it forward.
 */
export function stageShot(name, state) {
  startPlay(state);
  if (name === 'encounter') {
    // Crampons open the ice shelf; the wolf waits in Howling Gully (R4).
    fetchItem(state, 1, 'gear', 'crampons');
    meetFoe(state, 3, 'wolf');
    return;
  }
  if (name === 'return' || name === 'end') {
    completeQuest(state);
    if (name === 'return') {
      // Walk back into a visited region: the pass changes behind you.
      const spot = openTileNear(state, 4, 21, 11);
      walkRoute(state, findRoute(state, 4, spot.x, spot.y, false));
      return;
    }
    // Walk all the way home to the trailhead: the run ends in victory.
    const spot = openTileNear(state, 0, 21, 11);
    walkRoute(state, findRoute(state, 0, spot.x, spot.y, false));
    return;
  }
  // Play: read the true clue, take the first gear, and stand in region 3
  // with the pass ahead of you.
  fetchItem(state, 1, 'clue');
  fetchItem(state, 1, 'gear', 'crampons');
  fetchItem(state, 2, 'gear', 'lantern');
  const spot = openTileNear(state, 2, 21, 11);
  walkRoute(state, findRoute(state, 2, spot.x, spot.y, false));
  waitTurn(state);
}
