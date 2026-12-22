// Five woven-basket items that create comebacks, and a drift that pays out
// in tiers: hold SHIFT through a corner, sparks turn blue then gold, and
// releasing cleanly fires the mini-boost. Items read before they hit.

export const WOVEN_ITEMS = {
  angin:   { id: "angin",   icon: "≋", name: "Angin Buritan", gloss: "tailwind boost", color: "#7bf1a8", blurb: "A gust fills your sail: big boost, speed lines." },
  sambal:  { id: "sambal",  icon: "🔥", name: "Sambal Sprint", gloss: "chili-trail boost", color: "#ff5d47", blurb: "Fiery boost; the chili trail slows karts behind." },
  perisai: { id: "perisai", icon: "🍃", name: "Perisai Daun", gloss: "leaf shield", color: "#52b788", blurb: "A leaf shield that blocks exactly one hit." },
  petir:   { id: "petir",   icon: "⚡", name: "Petir Botol", gloss: "bottled lightning", color: "#ffd60a", blurb: "Lightning slows the kart ahead of you." },
  jangkar: { id: "jangkar", icon: "⚓", name: "Jangkar Mini", gloss: "dropped anchor", color: "#adb5bd", blurb: "Drop an anchor: the next kart to touch it spins." },
};

// Comeback table: leaders mostly draw defence, the back of the pack draws
// the race-changing items. Position 1 can still win — it just cannot run
// away behind a wall of lightning.
export function rollWovenItem(position, fieldSize, rnd) {
  const back = (position - 1) / Math.max(1, fieldSize - 1); // 0 leader, 1 last
  const table = [
    ["angin", 26 - back * 6],
    ["sambal", 10 + back * 22],
    ["perisai", 30 - back * 18],
    ["petir", 4 + back * 26],
    ["jangkar", 16 - back * 4],
  ];
  let total = table.reduce((s, [, w]) => s + Math.max(1, w), 0);
  let roll = rnd() * total;
  for (const [id, w] of table) {
    roll -= Math.max(1, w);
    if (roll <= 0) return id;
  }
  return "angin";
}

export const DRIFT_TIERS = [
  { charge: 0.55, name: "BLUE SPARKS", color: "#4cc9f0", boost: 0.85 },
  { charge: 1.25, name: "GOLD SPARKS", color: "#ffd60a", boost: 1.5 },
  { charge: 2.1, name: "SENJA FLAME", color: "#ff7b54", boost: 2.2 },
];

export function driftTierFor(charge) {
  let tier = null;
  for (const t of DRIFT_TIERS) if (charge >= t.charge) tier = t;
  return tier;
}

export function itemCrateSpots(line, width) {
  // Baskets sit in rows across the road at four points a lap, so choosing a
  // line is also choosing whether to gamble for an item off the fast line.
  const spots = [];
  for (const f of [0.18, 0.40, 0.63, 0.82]) {
    for (const lat of [-0.34, 0, 0.34]) {
      const idx = Math.floor(f * line.length) % line.length;
      const p = line[idx];
      spots.push({ x: p.x + p.nx * lat * width, y: p.y + p.ny * lat * width, f, taken: 0, bob: f * 20 + lat * 9 });
    }
  }
  return spots;
}

export function boostPadSpots(line, width) {
  const spots = [];
  for (const f of [0.10, 0.30, 0.52, 0.74, 0.90]) {
    const idx = Math.floor(f * line.length) % line.length;
    const p = line[idx];
    spots.push({ x: p.x, y: p.y, angle: Math.atan2(p.ty, p.tx), f, width: width * 0.42 });
  }
  return spots;
}

export function coconutHusks(line, width, rnd) {
  const husks = [];
  for (let k = 0; k < 10; k++) {
    const f = 0.05 + rnd() * 0.9;
    const idx = Math.floor(f * line.length) % line.length;
    const p = line[idx];
    const lat = (rnd() - 0.5) * width * 0.7;
    husks.push({ x: p.x + p.nx * lat, y: p.y + p.ny * lat, r: 13, spin: rnd() * 6.28 });
  }
  return husks;
}
