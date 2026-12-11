// The renderer: everything the player sees, drawn as text on one canvas. The
// layout is fixed at 1280x720 and scaled to the window: the map on the left, a
// HUD panel on the right naming the seed, the region, the quest, the clue and
// the gear, and a log underneath. Title, encounter and end screens are drawn
// by the same code the game plays with.

import { CANVAS, REGION, TERRAIN, FOES, PALETTE, FONT, CREDITS, REGION_NAMES, GATES } from './config.js';
import { gateFor } from './world.js';
import { questLine } from './quest.js';
import { gearList } from './gear.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const MAP_X = 20;
const MAP_Y = 78;
const CELL_W = 15;
const CELL_H = 24;
const PANEL_X = 700;
const PANEL_W = 564;

/** Short labels for the 3x3 region mini-map, so none is cut off. */
const SHORT_NAMES = ['Trail', 'Pines', 'Shrine', 'Gully', 'Ice', 'Wind', 'Dark', 'Bridge', 'Summit'];

const TITLE_ART = [  '            /\\',
  '           /  \\        /\\',
  '          /    \\      /  \\      /\\',
  '         /      \\    /    \\    /  \\',
  '        /   /\\   \\  /  /\\  \\  /    \\',
  '       /   /  \\   \\/  /  \\  \\/  /\\  \\',
  '      /___/    \\______/    \\___/  \\__\\',
];

function wrap(text, maxChars) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > maxChars && line.length > 0) {
      lines.push(line);
      line = word;
    } else {
      line = (line + ' ' + word).trim();
    }
  }
  if (line.length > 0) lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  canvas.width = CANVAS.width;
  canvas.height = CANVAS.height;
  const ctx = canvas.getContext('2d');

  function text(str, x, y, color, font, align = 'left') {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.fillText(str, x, y);
  }

  function panel(x, y, w, h, fill = PALETTE.panel) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function sectionLabel(str, x, y) {
    text(str, x, y, PALETTE.hudLabel, `bold 13px ${FONT}`);
  }

  function drawHeader(state) {
    text('WHEN THE MOUNTAIN CALLS', 20, 10, PALETTE.title, `bold 22px ${FONT}`);
    text('an ASCII roguelike', 330, 16, PALETTE.muted, `14px ${FONT}`);
    const right = `SEED ${state.world.seed}  ·  TURN ${state.turns}`;
    text(right, CANVAS.width - 16, 14, PALETTE.text, `bold 15px ${FONT}`, 'right');
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(16, 40);
    ctx.lineTo(CANVAS.width - 16, 40);
    ctx.stroke();
  }

  function drawMap(state) {
    const region = state.world.regions[state.region];
    const label = `REGION ${state.region + 1} — ${region.name.toUpperCase()}  (R${state.region + 1} of 9)`;
    text(label, MAP_X, 50, PALETTE.text, `bold 16px ${FONT}`);
    if (region.changed) {
      text('THE PASS HAS CHANGED HERE', MAP_X + 470, 52, PALETTE.warn, `bold 13px ${FONT}`);
    }
    // The map itself: one glyph per tile, coloured by terrain.
    for (let y = 0; y < REGION.height; y += 1) {
      for (let x = 0; x < REGION.width; x += 1) {
        const glyph = region.grid[y][x];
        const terrain = TERRAIN[glyph];
        const px = MAP_X + x * CELL_W;
        const py = MAP_Y + y * CELL_H;
        if (glyph === 'Q') {
          ctx.fillStyle = '#3a1520';
          ctx.fillRect(px - 1, py - 1, CELL_W, CELL_H);
        }
        text(glyph, px + 2, py + 3, terrain ? terrain.color : PALETTE.map, `bold 16px ${FONT}`);
      }
    }
    // Foes stand on the trail.
    for (const foe of region.foes) {
      const px = MAP_X + foe.x * CELL_W;
      const py = MAP_Y + foe.y * CELL_H;
      const color = foe.kind === 'wolf' ? '#ff8a7a' : foe.kind === 'spirit' ? '#7fd4e8' : foe.kind === 'rockfall' ? '#ffb454' : '#d8b28c';
      ctx.fillStyle = '#2a1a12';
      ctx.fillRect(px - 1, py - 1, CELL_W, CELL_H);
      text(FOES[foe.kind].glyph, px + 2, py + 3, color, `bold 16px ${FONT}`);
    }
    // The adventurer.
    const px = MAP_X + state.player.x * CELL_W;
    const py = MAP_Y + state.player.y * CELL_H;
    ctx.fillStyle = '#3a2f00';
    ctx.fillRect(px - 1, py - 1, CELL_W, CELL_H);
    text('@', px + 2, py + 3, PALETTE.player, `bold 17px ${FONT}`);

    // Legend, under the map: two lines, so nothing is cut off.
    text('. trail   , grass   * snow   : ice   = bridge   ~ stream', MAP_X, MAP_Y + REGION.height * CELL_H + 10, PALETTE.muted, `12px ${FONT}`);
    text('# rock   ^ peak   T pine   o shrine   ? clue   ! gear   Q quest   X rockfall', MAP_X, MAP_Y + REGION.height * CELL_H + 28, PALETTE.muted, `12px ${FONT}`);
    // Exits from this region, with gate warnings.
    const exits = region.exits.map((e) => {
      const gate = gateFor(state.region, e.dir);
      const locked = gate && !state.gearFound.includes(gate.gear);
      return `${e.dir}→R${e.to + 1}${locked ? ` (needs ${gate.gear})` : ''}`;
    }).join('   ');
    text(`Exits: ${exits}`, MAP_X, MAP_Y + REGION.height * CELL_H + 48, PALETTE.text, `13px ${FONT}`);
    text('Move: arrows / WASD / hjkl   . wait   R rest   1-4 choose', MAP_X, MAP_Y + REGION.height * CELL_H + 68, PALETTE.muted, `13px ${FONT}`);
  }

  function drawBanner(state) {
    if (!state.banner) return;
    const y = 692;
    ctx.fillStyle = '#3a2f00';
    ctx.fillRect(16, y, CANVAS.width - 32, 24);
    text(state.banner, 24, y + 5, PALETTE.warn, `bold 13px ${FONT}`);
  }

  function drawHud(state) {
    let y = 50;
    panel(PANEL_X, 44, PANEL_W, 652);
    // Quest.
    sectionLabel('QUEST', PANEL_X + 16, y);
    y += 20;
    for (const line of wrap(questLine(state.world), 58)) {
      text(line, PANEL_X + 16, y, PALETTE.quest, `bold 15px ${FONT}`);
      y += 20;
    }
    y += 8;
    // Clue.
    sectionLabel('CLUE', PANEL_X + 16, y);
    y += 20;
    const clue = state.clueKnown ? state.clue : '??? — find the carved stone in Pinewood Slope (R2).';
    for (const line of wrap(clue, 58)) {
      text(line, PANEL_X + 16, y, state.clueKnown ? PALETTE.good : PALETTE.muted, `14px ${FONT}`);
      y += 19;
    }
    y += 8;
    // Gear.
    sectionLabel('GEAR CARRIED', PANEL_X + 16, y);
    y += 20;
    const gear = gearList(state);
    text(gear.length > 0 ? gear.join('  ·  ') : 'nothing yet — gear opens the gates of the pass', PANEL_X + 16, y, PALETTE.text, `14px ${FONT}`);
    y += 24;
    text(`Rations: ${state.rations}`, PANEL_X + 16, y, PALETTE.text, `14px ${FONT}`);
    y += 10;
    // Status.
    sectionLabel('STATUS', PANEL_X + 16, y + 14);
    y += 36;
    const hpBar = '#'.repeat(state.hp) + '-'.repeat(Math.max(0, state.maxHp - state.hp));
    text(`HP  [${hpBar}] ${state.hp}/${state.maxHp}`, PANEL_X + 16, y, state.hp <= 5 ? PALETTE.bad : PALETTE.text, `bold 14px ${FONT}`);
    y += 22;
    const stBar = '#'.repeat(state.stamina) + '-'.repeat(Math.max(0, state.maxStamina - state.stamina));
    text(`STA [${stBar}] ${state.stamina}/${state.maxStamina}`, PANEL_X + 16, y, PALETTE.text, `14px ${FONT}`);
    y += 34;
    // The nine regions, at a glance.
    sectionLabel('THE PASS — 9 REGIONS', PANEL_X + 16, y);
    y += 22;
    const cell = 58;
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const id = row * 3 + col;
        const cx = PANEL_X + 16 + col * (cell + 6);
        const cy = y + row * 44;
        const isHere = id === state.region;
        const visited = state.visited.has(id);
        const isTarget = id === state.world.targetRegion;
        ctx.fillStyle = isHere ? '#3a2f00' : visited ? '#16241a' : '#10141c';
        ctx.fillRect(cx, cy, cell, 36);
        ctx.strokeStyle = isHere ? PALETTE.title : PALETTE.panelEdge;
        ctx.lineWidth = isHere ? 2 : 1;
        ctx.strokeRect(cx + 0.5, cy + 0.5, cell - 1, 35);
        text(`R${id + 1}`, cx + 6, cy + 4, isHere ? PALETTE.title : PALETTE.text, `bold 14px ${FONT}`);
        if (isTarget) text('!', cx + cell - 16, cy + 4, PALETTE.quest, `bold 14px ${FONT}`);
        if (state.world.regions[id].changed) text('x', cx + cell - 16, cy + 20, PALETTE.warn, `bold 12px ${FONT}`);
        text(SHORT_NAMES[id], cx + 6, cy + 20, PALETTE.muted, `10px ${FONT}`);
      }
    }
    y += 3 * 44 + 12;
    // Log: the last few lines, capped so they stay inside the panel.
    sectionLabel('LOG', PANEL_X + 16, y);
    y += 20;
    const lines = state.log.slice(-4);
    let shown = 0;
    for (const line of lines) {
      for (const wrapped of wrap(line, 58)) {
        if (shown >= 5) break;
        text(wrapped, PANEL_X + 16, y, PALETTE.muted, `13px ${FONT}`);
        y += 18;
        shown += 1;
      }
      if (shown >= 5) break;
    }
    // Credits, at the foot of the panel.
    const creditLines = wrap(CREDITS, 58);
    if (creditLines[0]) text(creditLines[0], PANEL_X + 16, 660, PALETTE.muted, `12px ${FONT}`);
    if (creditLines[1]) text(creditLines[1], PANEL_X + 16, 676, PALETTE.muted, `12px ${FONT}`);
  }

  function drawEncounter(state) {
    const menu = state.encounterMenu;
    const w = 760;
    const h = 300;
    const x = (CANVAS.width - w) / 2;
    const y = 170;
    ctx.fillStyle = 'rgba(8, 10, 14, 0.72)';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    panel(x, y, w, h, '#1d1420');
    ctx.strokeStyle = PALETTE.quest;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    text(`ENCOUNTER — ${menu.name.toUpperCase()}`, x + 24, y + 18, PALETTE.quest, `bold 20px ${FONT}`);
    text(menu.intent, x + 24, y + 50, PALETTE.text, `15px ${FONT}`);
    text('Choose — every choice changes how this ends:', x + 24, y + 82, PALETTE.muted, `14px ${FONT}`);
    let oy = y + 112;
    for (const option of menu.options) {
      const disabled = option.need !== null;
      const color = disabled ? '#5a6270' : PALETTE.text;
      text(`${option.key}) ${option.label}`, x + 24, oy, color, `bold 16px ${FONT}`);
      const detail = disabled ? `— ${option.need}` : `— ${option.detail}`;
      text(detail, x + 280, oy, disabled ? '#5a6270' : PALETTE.muted, `14px ${FONT}`);
      oy += 34;
    }
    text('Press 1–4. Fighting always costs health; gear and rations buy safety.', x + 24, y + h - 32, PALETTE.warn, `13px ${FONT}`);
  }

  function drawTitle(state) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    let y = 90;
    for (const line of TITLE_ART) {
      text(line, CANVAS.width / 2, y, '#8d99ae', `bold 20px ${FONT}`, 'center');
      y += 26;
    }
    y += 30;
    text('WHEN THE MOUNTAIN CALLS', CANVAS.width / 2, y, PALETTE.title, `bold 40px ${FONT}`, 'center');
    y += 56;
    text('An ASCII roguelike: nine regions, one @, one quest.', CANVAS.width / 2, y, PALETTE.text, `18px ${FONT}`, 'center');
    y += 30;
    text('Cross the pass. Read the true clue. Mind your gear. Come back changed.', CANVAS.width / 2, y, PALETTE.muted, `16px ${FONT}`, 'center');
    y += 64;
    text('Press ENTER to begin', CANVAS.width / 2, y, PALETTE.good, `bold 20px ${FONT}`, 'center');
    y += 44;
    text('Arrows / WASD / hjkl move · . waits · R rests · 1–4 answer encounters', CANVAS.width / 2, y, PALETTE.muted, `15px ${FONT}`, 'center');
    y += 30;
    text(`Seed ${state.world.seed} — a new mountain every seed.`, CANVAS.width / 2, y, PALETTE.muted, `14px ${FONT}`, 'center');
    text(CREDITS, CANVAS.width / 2, CANVAS.height - 28, PALETTE.muted, `13px ${FONT}`, 'center');
  }

  function drawOver(state) {
    const outcome = state.outcome;
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    let y = 110;
    if (outcome.win) {
      text('THE MOUNTAIN LETS YOU GO', CANVAS.width / 2, y, PALETTE.good, `bold 38px ${FONT}`, 'center');
      y += 56;
      text('You did it — and you came back down to tell of it.', CANVAS.width / 2, y, PALETTE.text, `18px ${FONT}`, 'center');
    } else {
      text('THE MOUNTAIN KEEPS YOU', CANVAS.width / 2, y, PALETTE.bad, `bold 38px ${FONT}`, 'center');
      y += 56;
      text(outcome.cause, CANVAS.width / 2, y, PALETTE.text, `18px ${FONT}`, 'center');
    }
    y += 70;
    const stats = [
      ['Outcome', outcome.win ? `Won — ${state.world.quest.name}` : 'Died'],
      ['Quest', questLine(state.world)],
      ['Turns taken', String(state.turns)],
      ['Regions visited', `${state.visited.size} of 9`],
      ['Gear found', gearList(state).join(', ') || 'none'],
      ['Encounters resolved', String(state.encountersResolved)],
      ['Health left', `${state.hp}/${state.maxHp}`],
    ];
    for (const [label, value] of stats) {
      text(label, CANVAS.width / 2 - 20, y, PALETTE.hudLabel, `bold 16px ${FONT}`, 'right');
      text(value, CANVAS.width / 2 + 20, y, PALETTE.text, `16px ${FONT}`);
      y += 30;
    }
    y += 40;
    text('Press ENTER for a new mountain (N for a new seed)', CANVAS.width / 2, y, PALETTE.good, `bold 18px ${FONT}`, 'center');
    text(CREDITS, CANVAS.width / 2, CANVAS.height - 28, PALETTE.muted, `13px ${FONT}`, 'center');
  }

  function drawPlay(state) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    drawHeader(state);
    drawMap(state);
    drawHud(state);
    drawBanner(state);
    if (state.screen === 'encounter') drawEncounter(state);
  }

  return {
    draw(state) {
      if (state.screen === SCREEN_TITLE) drawTitle(state);
      else if (state.screen === SCREEN_OVER) drawOver(state);
      else drawPlay(state);
    },
  };
}
