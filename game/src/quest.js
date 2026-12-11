// The seed's one quest and its true clue. The clue is carved on a stone in
// Pinewood Slope (region 2) and names the target region and the landmark, so a
// player who reads it knows exactly where the quest ends.

import { REGION_NAMES } from './config.js';

/** The true clue for this world's quest, as carved on the stone. */
export function clueText(world) {
  const { quest } = world;
  const region = world.targetRegion + 1;
  return `“${quest.targetName} waits at ${quest.landmark} in REGION ${region} — ${REGION_NAMES[world.targetRegion]}. Trust the stone, not the wind.”`;
}

/** One line naming the quest and where it ends, for the HUD. */
export function questLine(world) {
  return `${world.quest.name} — ${world.quest.targetName} in R${world.targetRegion + 1}`;
}

/** Has the player reached the quest mark? */
export function atQuestMark(world, regionId, x, y) {
  if (regionId !== world.targetRegion) return false;
  const item = world.regions[regionId].items.get(`${x},${y}`);
  return item !== null && item !== undefined && item.kind === 'quest';
}
