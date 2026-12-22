// Seven rival sailors with names, colours and readable intent: an
// aggressor who dives inside, a cautious line-holder, an item hoarder who
// saves lightning for the leader, a rubber-band chaser, a drift artist, a
// shortcut gambler and a steady veteran. Their tags say what they are doing.

export const RIVAL_DRIVERS = [
  { name: "KALA", title: "the aggressor", color: "#e63946", sail: "#ffd166", skill: 0.99, aggression: 0.95, caution: 0.25, itemPatience: 0.25, driftLove: 0.5, shortcutLove: 0.4 },
  { name: "BIMO", title: "the line-holder", color: "#2a9d8f", sail: "#f1fa8c", skill: 0.97, aggression: 0.3, caution: 0.9, itemPatience: 0.5, driftLove: 0.25, shortcutLove: 0.1 },
  { name: "SARI", title: "the item hoarder", color: "#9b5de5", sail: "#f15bb5", skill: 0.96, aggression: 0.45, caution: 0.55, itemPatience: 0.95, driftLove: 0.35, shortcutLove: 0.3 },
  { name: "RIZAL", title: "the chaser", color: "#f77f00", sail: "#fcbf49", skill: 0.98, aggression: 0.7, caution: 0.4, itemPatience: 0.4, driftLove: 0.55, shortcutLove: 0.55 },
  { name: "DEWI", title: "the drift artist", color: "#00bbf9", sail: "#ffffff", skill: 0.985, aggression: 0.55, caution: 0.35, itemPatience: 0.45, driftLove: 0.95, shortcutLove: 0.35 },
  { name: "JAKA", title: "the shortcut gambler", color: "#80b918", sail: "#ffe45e", skill: 0.955, aggression: 0.65, caution: 0.2, itemPatience: 0.35, driftLove: 0.4, shortcutLove: 0.95 },
  { name: "MBAH TUN", title: "the veteran", color: "#bc6c25", sail: "#fefae0", skill: 0.975, aggression: 0.4, caution: 0.75, itemPatience: 0.65, driftLove: 0.3, shortcutLove: 0.2 },
];

export const PLAYER_DRIVER = { name: "YOU", title: "sail-trimmer", color: "#ffb703", sail: "#fff3d6", skill: 1, aggression: 0.5, caution: 0.5, itemPatience: 0.5, driftLove: 0.5, shortcutLove: 0.5 };

// Lateral offset a rival aims for: aggressors cut inside, cautious drivers
// leave room, everyone drifts toward the downwind side of the road where
// the sail pulls hardest — so the pack visibly moves when the wind turns.
export function rivalRacingLine(driver, curveAhead, windSide, time, index) {
  const inside = -Math.sign(curveAhead || 1) * 26 * driver.aggression;
  const room = 18 * driver.caution;
  const windLine = windSide * 24;
  const wander = Math.sin(time * 0.35 + index * 1.7) * 10 * (1 - driver.caution);
  return inside + room + windLine + wander;
}

export function rivalTopSpeed(driver, position, fieldSize, rubberBand = 1) {
  // Comeback rubber-banding: the back of the pack finds a little more sail,
  // the leader sails into calmer air. Bounded so skill still decides.
  const behind = (position - 1) / Math.max(1, fieldSize - 1);
  return driver.skill * (0.965 + behind * 0.055) * rubberBand;
}

export function rivalWantsItem(driver, itemId, position, gapAhead, heldFor) {
  if (itemId === "petir") return position > 1 && gapAhead < 420 && heldFor > driver.itemPatience * 6;
  if (itemId === "perisai") return heldFor > 1.2;
  if (itemId === "jangkar") return position <= 4 && heldFor > 2;
  return heldFor > 1.5 + driver.itemPatience * 5;
}

export function rivalIntentTag(driver, state) {
  if (state.spinning) return "SPUN OUT!";
  if (state.boosting) return "BOOSTING";
  if (state.shielded) return "SHIELDED";
  if (state.onShortcut) return "SHORTCUT!";
  if (state.sailDrive > 0.55) return "WIND BOOST";
  if (state.item) return "HOLDING ITEM";
  return driver.title.toUpperCase();
}
