// Every tuning number, name and colour in one place. The game draws on a fixed
// 1280x720 logical canvas; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const CANVAS = { width: 1280, height: 720 };

/** One region's map, in tiles. Nine regions make the pass. */
export const REGION = { width: 42, height: 22 };

export const PLAYER = { maxHp: 20, maxStamina: 10, startRations: 2 };

/** The three quests a seed can set. The target region is seeded among the high three. */
export const QUESTS = {
  relic: {
    key: 'relic',
    name: 'Recover the Relic',
    verb: 'recover',
    targetName: 'the Sunken Relic',
    landmark: 'the frozen shrine',
    doneLine: 'You lift the Sunken Relic from the ice. It is warm as a coal.',
  },
  curse: {
    key: 'curse',
    name: 'Break the Curse',
    verb: 'break',
    targetName: 'the White Curse',
    landmark: 'the white shrine',
    doneLine: 'The white shrine cracks open and the curse spills out like smoke.',
  },
  beast: {
    key: 'beast',
    name: 'Drive Out the Beast',
    verb: 'drive out',
    targetName: 'the Beast of the Pass',
    landmark: 'the beast’s den',
    doneLine: 'The beast bares its teeth, thinks better of it, and melts into the dark.',
  },
};

/** The nine regions of the pass, in a 3x3 grid, numbered in serpentine order. */
export const REGION_NAMES = [
  'Trailhead Meadow',
  'Pinewood Slope',
  'Old Shrine Hollow',
  'Howling Gully',
  'Ice Shelf',
  'Wind Spirit Ridge',
  'The Hollow Dark',
  'Broken Bridge Crossing',
  'The Summit',
];

/** Serpentine walking order across the 3x3 grid: R1 R2 R3 / R6 R5 R4 / R7 R8 R9. */
export const GRID_ORDER = [0, 1, 2, 5, 4, 3, 6, 7, 8];

/** Gear found in the pass, and what each one opens. */
export const GEAR = {
  crampons: { name: 'Crampons', glyph: '!', foundIn: 1, opens: 'the ice shelf' },
  lantern: { name: 'Storm Lantern', glyph: '!', foundIn: 2, opens: 'the dark cave' },
  rope: { name: 'Climbing Rope', glyph: '!', foundIn: 4, opens: 'the broken bridge' },
  cloak: { name: 'Warm Cloak', glyph: '!', foundIn: 5, opens: 'the blizzard col' },
};

/**
 * Gated exits: stepping from one region into the next through these exits needs
 * gear. {from, dir, gear, cost} — cost is the HP lost crossing without the gear
 * (0 means the gate simply will not open).
 */
export const GATES = [
  { from: 3, dir: 'E', gear: 'crampons', cost: 0, label: 'ice shelf' },
  { from: 5, dir: 'E', gear: 'lantern', cost: 0, label: 'dark cave mouth' },
  { from: 6, dir: 'E', gear: 'rope', cost: 0, label: 'broken bridge' },
  { from: 7, dir: 'E', gear: 'cloak', cost: 4, label: 'blizzard col' },
];

/** Terrain glyphs: what they are, whether you can walk on them, and their colour. */
export const TERRAIN = {
  '.': { name: 'trail', walk: true, color: '#9aa3ad' },
  ',': { name: 'grass', walk: true, color: '#7ba05b' },
  '*': { name: 'snow', walk: true, color: '#dfe9f2' },
  ':': { name: 'ice', walk: true, color: '#7fd4e8' },
  '=': { name: 'bridge', walk: true, color: '#c9a35c' },
  'o': { name: 'shrine', walk: true, color: '#e8c85a' },
  'O': { name: 'lit shrine', walk: true, color: '#ffd94d' },
  '?': { name: 'carved stone', walk: true, color: '#e8c85a' },
  '!': { name: 'gear', walk: true, color: '#ff9f43' },
  'Q': { name: 'quest mark', walk: true, color: '#ff5d73' },
  '#': { name: 'rock wall', walk: false, color: '#6b7280' },
  '^': { name: 'peak', walk: false, color: '#8d99ae' },
  '~': { name: 'stream', walk: false, color: '#4aa3df' },
  'T': { name: 'pine', walk: false, color: '#3f7d4e' },
  'X': { name: 'rockfall', walk: false, color: '#a89f91' },
};

/** Encounter kinds: the glyph on the map and the name shown in the choice menu. */
export const FOES = {
  goat: { glyph: 'g', name: 'Mountain Goat', hp: 6 },
  wolf: { glyph: 'w', name: 'Hungry Wolf', hp: 10 },
  spirit: { glyph: 's', name: 'Wind Spirit', hp: 12 },
  rockfall: { glyph: 'R', name: 'Rockfall!', hp: 0 },
};

export const PALETTE = {
  backdrop: '#0d1117',
  panel: '#161c26',
  panelEdge: '#2c3648',
  title: '#ffd94d',
  text: '#e8ecf1',
  muted: '#8b93a3',
  good: '#7be495',
  bad: '#ff6b6b',
  warn: '#ffb454',
  map: '#9aa3ad',
  player: '#ffd94d',
  quest: '#ff5d73',
  hudLabel: '#7fd4e8',
};

export const FONT = '"DejaVu Sans Mono", "Courier New", monospace';

export const CREDITS = 'Art: original ASCII drawn for this game — no external art packs. A make.fun entry.';
