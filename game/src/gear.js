// Gear: what it is, where it was found, and what it opens. Each piece of gear
// is a key to one gate of the pass — without it, that way is shut (or costly).

import { GEAR } from './config.js';

/** The gear the player carries, as a list of names in the order it was found. */
export function gearList(state) {
  return state.gearFound.map((key) => GEAR[key].name);
}

/** Does the player carry this piece of gear? */
export function hasGear(state, key) {
  return state.gearFound.includes(key);
}

/** Pick a piece of gear up: record it and say what it opens. */
export function takeGear(state, key) {
  if (hasGear(state, key)) return null;
  state.gearFound.push(key);
  const gear = GEAR[key];
  return `Picked up ${gear.name} — it opens ${gear.opens}.`;
}

/** Can the player cross this gate? Returns null when open, else the reason. */
export function gateBlock(state, gate) {
  if (gate === null) return null;
  if (hasGear(state, gate.gear)) return null;
  const gear = GEAR[gate.gear];
  if (gate.cost > 0) return `no-gear-cost:${gear.name}:${gate.cost}`;
  return `locked:${gear.name} needed to pass the ${gate.label}`;
}
