// The Senja Cup: 3 tracks, 8 karts, 3 laps each, points on the table and a
// choice of 1 of 3 woven upgrades between races that visibly changes your
// kart and how it handles in the next wind.

export const CUP_POINTS = [15, 12, 10, 8, 6, 4, 2, 1];

export const WOVEN_UPGRADES = [
  { id: "big-sail", icon: "⛵", name: "Bigger Woven Sail", effect: "+45% wind boost", cost: "Headwind bites 35% harder", sailSize: 1.45, headwind: 1.35, color: "#ffd166" },
  { id: "brass-keel", icon: "⚓", name: "Brass Keel", effect: "Drift charges 60% faster, steadier", cost: "Top speed −2%", driftCharge: 1.6, grip: 1.25, topSpeed: 0.98, color: "#e9c46a" },
  { id: "light-hull", icon: "🪁", name: "Light Teak Hull", effect: "Top speed +6%, quicker steering", cost: "Spins last 50% longer", topSpeed: 1.06, steer: 1.18, spinTime: 1.5, color: "#f4a261" },
  { id: "storm-trim", icon: "🧭", name: "Storm-Trim Rigging", effect: "Sail sweet spot 70% wider", cost: "Boost pads 25% weaker", trimForgiveness: 1.7, padBoost: 0.75, color: "#90e0ef" },
  { id: "chili-rudder", icon: "🔥", name: "Chili-Lacquer Rudder", effect: "Item boosts last 50% longer", cost: "Off-track slows you more", itemBoost: 1.5, offTrack: 1.3, color: "#ff5d47" },
  { id: "lantern-guard", icon: "🏮", name: "Lantern Guard", effect: "Start each race shielded", cost: "Acceleration −8%", startShield: true, accel: 0.92, color: "#ffe45e" },
];

export function emptyCupTable(drivers) {
  return drivers.map((d, i) => ({ index: i, name: d.name, color: d.color, points: 0, wins: 0, podiums: 0, bestFinish: 99 }));
}

export function awardCupPoints(table, finishOrder) {
  finishOrder.forEach((kartIndex, place) => {
    const row = table[kartIndex];
    row.points += CUP_POINTS[place] || 0;
    if (place === 0) row.wins += 1;
    if (place < 3) row.podiums += 1;
    row.bestFinish = Math.min(row.bestFinish, place + 1);
  });
  return table;
}

export function sortedCupTable(table) {
  return [...table].sort((a, b) => b.points - a.points || b.wins - a.wins || a.bestFinish - b.bestFinish);
}

export function offerThreeUpgrades(ownedIds, rnd) {
  const pool = WOVEN_UPGRADES.filter((u) => !ownedIds.includes(u.id));
  const picks = [];
  const copy = [...pool];
  while (picks.length < 3 && copy.length) {
    picks.push(copy.splice(Math.floor(rnd() * copy.length), 1)[0]);
  }
  return picks;
}

export function applyUpgrades(base, owned) {
  const stats = { ...base };
  for (const u of owned) {
    for (const key of ["sailSize", "headwind", "driftCharge", "grip", "topSpeed", "steer", "spinTime", "trimForgiveness", "padBoost", "itemBoost", "offTrack", "accel"]) {
      if (u[key]) stats[key] = (stats[key] || 1) * u[key];
    }
    if (u.startShield) stats.startShield = true;
  }
  return stats;
}
