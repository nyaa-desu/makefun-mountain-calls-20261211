// The mountain pass: nine connected regions, generated from one seed. A region is
// a tile grid with rock walls, open floor, scattered obstacles, exits to its
// neighbours, and the features the seed puts in it: gear, the clue stone, foes,
// shrines and the quest mark. Corridors are carved from each region's centre to
// every exit, so no exit is ever walled off.

import { createRandom } from './random.js';
import { REGION, REGION_NAMES, GEAR, GATES, FOES, QUESTS } from './config.js';

const W = REGION.width;
const H = REGION.height;

/** Grid position of a region id: row and column in the 3x3 grid. */
export function gridPos(id) {
  return { row: Math.floor(id / 3), col: id % 3 };
}

/** The walking links of the pass: the serpentine path plus two shortcuts. */
const LINKS = [
  [0, 1], [1, 2], [2, 5], [5, 4], [4, 3], [3, 6], [6, 7], [7, 8],
  [1, 4], [4, 7],
];

const DIRS = {
  N: { dx: 0, dy: -1 },
  S: { dx: 0, dy: 1 },
  W: { dx: -1, dy: 0 },
  E: { dx: 1, dy: 0 },
};
const OPPOSITE = { N: 'S', S: 'N', W: 'E', E: 'W' };

/** Every exit of a region: direction, destination, and the edge tile it sits on. */
export function exitsOf(world, id) {
  return world.regions[id].exits;
}

export function gateFor(fromId, dir) {
  return GATES.find((g) => g.from === fromId && g.dir === dir) ?? null;
}

/** A tile's glyph, or '#' outside the grid. */
export function tileAt(region, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return '#';
  return region.grid[y][x];
}

export function setTile(region, x, y, glyph) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  region.grid[y][x] = glyph;
}

/** The foe standing on a tile, if any. */
export function foeAt(region, x, y) {
  return region.foes.find((f) => f.x === x && f.y === y) ?? null;
}

/** The item lying on a tile: gear, rations, the clue stone or the quest mark. */
export function itemAt(region, x, y) {
  return region.items.get(`${x},${y}`) ?? null;
}

/** Can the player walk onto this tile (before gates and foes are considered)? */
export function terrainWalkable(region, x, y) {
  const glyph = tileAt(region, x, y);
  if (glyph === '#') return false;
  if (glyph === '^' || glyph === '~' || glyph === 'T' || glyph === 'X') return false;
  return true;
}

/** A random open floor tile, away from the centre and from every exit. */
function openSpot(rng, region, minFromCentre) {
  const cx = Math.floor(W / 2);
  const cy = Math.floor(H / 2);
  for (let tries = 0; tries < 400; tries += 1) {
    const x = 2 + rng.int(W - 4);
    const y = 2 + rng.int(H - 4);
    if (Math.abs(x - cx) + Math.abs(y - cy) < minFromCentre) continue;
    if (region.grid[y][x] !== '.') continue;
    if (region.exits.some((e) => e.x === x && e.y === y)) continue;
    return { x, y };
  }
  return { x: cx, y: cy };
}

function carveCorridor(region, x0, y0, x1, y1, rng) {
  // Horizontal first, then vertical — an L from the centre to the exit.
  let x = x0;
  const stepX = x1 > x0 ? 1 : -1;
  while (x !== x1) {
    if (region.grid[y0][x] === '#' || region.grid[y0][x] === '^') region.grid[y0][x] = '.';
    x += stepX;
  }
  let y = y0;
  const stepY = y1 > y0 ? 1 : -1;
  while (y !== y1) {
    if (region.grid[y][x1] === '#' || region.grid[y][x1] === '^') region.grid[y][x1] = '.';
    y += stepY;
  }
  region.grid[y1][x1] = '.';
}

function scatter(region, rng, glyph, count, minFromCentre) {
  const cx = Math.floor(W / 2);
  const cy = Math.floor(H / 2);
  let placed = 0;
  for (let tries = 0; tries < count * 12 && placed < count; tries += 1) {
    const x = 1 + rng.int(W - 2);
    const y = 1 + rng.int(H - 2);
    if (Math.abs(x - cx) + Math.abs(y - cy) < minFromCentre) continue;
    if (region.grid[y][x] !== '.') continue;
    region.grid[y][x] = glyph;
    placed += 1;
  }
}

function patch(region, rng, glyph, count) {
  let placed = 0;
  for (let tries = 0; tries < count * 10 && placed < count; tries += 1) {
    const x = 1 + rng.int(W - 2);
    const y = 1 + rng.int(H - 2);
    if (region.grid[y][x] !== '.') continue;
    region.grid[y][x] = glyph;
    placed += 1;
  }
}

function buildRegion(world, id, rng) {
  const grid = [];
  for (let y = 0; y < H; y += 1) grid.push(new Array(W).fill('#'));
  const region = {
    id,
    name: REGION_NAMES[id],
    grid,
    exits: [],
    foes: [],
    items: new Map(),
    changed: false,
  };

  // Open floor, with terrain flavour that climbs with the region number.
  for (let y = 1; y < H - 1; y += 1) {
    for (let x = 1; x < W - 1; x += 1) grid[y][x] = '.';
  }
  if (id <= 2) patch(region, rng, ',', 26 + rng.int(14));
  if (id >= 3) patch(region, rng, '*', 22 + rng.int(14));
  if (id >= 4) patch(region, rng, ':', 10 + rng.int(8));
  scatter(region, rng, 'T', id <= 2 ? 8 : 2, 3);
  scatter(region, rng, '^', 6 + id, 3);
  scatter(region, rng, '#', 9 + rng.int(5), 3);

  // Exits: one on the edge facing each neighbour.
  const here = gridPos(id);
  for (const [a, b] of LINKS) {
    if (a !== id && b !== id) continue;
    const other = a === id ? b : a;
    const there = gridPos(other);
    let dir;
    if (there.col > here.col) dir = 'E';
    else if (there.col < here.col) dir = 'W';
    else if (there.row > here.row) dir = 'S';
    else dir = 'N';
    let x;
    let y;
    if (dir === 'E') { x = W - 1; y = 4 + rng.int(H - 8); }
    else if (dir === 'W') { x = 0; y = 4 + rng.int(H - 8); }
    else if (dir === 'S') { y = H - 1; x = 6 + rng.int(W - 12); }
    else { y = 0; x = 6 + rng.int(W - 12); }
    region.exits.push({ dir, to: other, x, y });
  }

  // Corridors from the centre to every exit, so the region is always traversable.
  const cx = Math.floor(W / 2);
  const cy = Math.floor(H / 2);
  for (const exit of region.exits) carveCorridor(region, cx, cy, exit.x, exit.y, rng);

  // A stream across the Broken Bridge Crossing, bridged where the trail crosses it.
  if (id === 7) {
    const sx = 8 + rng.int(W - 16);
    for (let y = 1; y < H - 1; y += 1) {
      if (grid[y][sx] === '.') grid[y][sx] = '~';
    }
    grid[cy][sx] = '=';
  }
  // A stream across Old Shrine Hollow, bridged the same way.
  if (id === 2) {
    const sy = 4 + rng.int(H - 8);
    for (let x = 1; x < W - 1; x += 1) {
      if (grid[sy][x] === '.') grid[sy][x] = '~';
    }
    grid[sy][cx] = '=';
  }

  // One shrine in every region: unlit now, lit when the pass changes.
  const shrine = openSpot(rng, region, 4);
  grid[shrine.y][shrine.x] = 'o';

  return region;
}

function placeItems(world, rng) {
  const { regions } = world;
  // Gear, one piece per region, on the way up the pass.
  for (const [key, gear] of Object.entries(GEAR)) {
    const region = regions[gear.foundIn];
    const spot = openSpot(rng, region, 3);
    region.grid[spot.y][spot.x] = '!';
    region.items.set(`${spot.x},${spot.y}`, { kind: 'gear', key });
  }
  // Rations to find: trailhead, gully, dark hollow.
  for (const regionId of [0, 3, 6]) {
    const region = regions[regionId];
    const spot = openSpot(rng, region, 3);
    region.grid[spot.y][spot.x] = '!';
    region.items.set(`${spot.x},${spot.y}`, { kind: 'rations', amount: 2 });
  }
  // The true clue: a carved stone in Pinewood Slope.
  const clueRegion = regions[1];
  const clueSpot = openSpot(rng, clueRegion, 3);
  clueRegion.grid[clueSpot.y][clueSpot.x] = '?';
  clueRegion.items.set(`${clueSpot.x},${clueSpot.y}`, { kind: 'clue' });

  // The quest mark, in the seeded target region.
  const target = regions[world.targetRegion];
  const questSpot = openSpot(rng, target, 4);
  target.grid[questSpot.y][questSpot.x] = 'Q';
  target.items.set(`${questSpot.x},${questSpot.y}`, { kind: 'quest' });

  // One ordinary foe per middle region, standing on the trail.
  const foes = [
    { kind: 'goat', region: 1 },
    { kind: 'wolf', region: 3 },
    { kind: 'spirit', region: 5 },
    { kind: 'rockfall', region: 7 },
  ];
  for (const foe of foes) {
    const region = regions[foe.region];
    const spot = openSpot(rng, region, 3);
    region.foes.push({ kind: foe.kind, x: spot.x, y: spot.y });
  }
}

/** Build the whole pass from a seed. */
export function createWorld(seed) {
  const rng = createRandom(seed);
  const questKeys = Object.keys(QUESTS);
  const questKey = questKeys[seed % questKeys.length];
  const targetRegion = 6 + (Math.floor(seed / 3) % 3);
  const world = {
    seed,
    rng,
    quest: QUESTS[questKey],
    targetRegion,
    regions: [],
  };
  for (let id = 0; id < 9; id += 1) world.regions.push(buildRegion(world, id, rng));
  placeItems(world, rng);
  return world;
}

/**
 * Change a revisited region once the pass has shifted: rockfall blocks part of
 * the old trail, a shrine lights, a bridge (if any) is out. Returns a line
 * describing the change, or null when nothing changed.
 */
export function applyPassChange(world, regionId) {
  const region = world.regions[regionId];
  if (region.changed) return null;
  region.changed = true;
  const rng = world.rng;
  const changes = [];
  // Rockfall across the old trail.
  let blocked = 0;
  for (let tries = 0; tries < 60 && blocked < 3; tries += 1) {
    const x = 2 + rng.int(W - 4);
    const y = 2 + rng.int(H - 4);
    if (region.grid[y][x] !== '.') continue;
    if (region.exits.some((e) => e.x === x && e.y === y)) continue;
    if (region.items.has(`${x},${y}`)) continue;
    region.grid[y][x] = 'X';
    blocked += 1;
  }
  if (blocked > 0) changes.push('rockfall blocks the old path');
  // A shrine lights.
  for (let y = 1; y < H - 1; y += 1) {
    for (let x = 1; x < W - 1; x += 1) {
      if (region.grid[y][x] === 'o') region.grid[y][x] = 'O';
    }
  }
  changes.push('a shrine burns lit');
  // A bridge is out.
  let bridgeOut = false;
  for (let y = 1; y < H - 1 && !bridgeOut; y += 1) {
    for (let x = 1; x < W - 1; x += 1) {
      if (region.grid[y][x] === '=') {
        region.grid[y][x] = '~';
        bridgeOut = true;
        break;
      }
    }
  }
  if (bridgeOut) changes.push('a bridge is out');
  return changes.join('; ');
}
