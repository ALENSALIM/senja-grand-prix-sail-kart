// Three Senja Cup circuits above a sunset sea: a floating-island loop with a
// rope-bridge hairpin shortcut, a banyan-tunnel loop, and a lighthouse
// seaside loop. Each layout is a closed spline; the wind decides which line
// through it is fast this lap.

export const SENJA_CUP_TRACKS = [
  {
    id: "pulau-senja",
    name: "Pulau Senja Circuit",
    subtitle: "Floating island · rope-bridge hairpin shortcut",
    laps: 3,
    width: 118,
    sky: ["#2b1055", "#7597de"],
    sea: "#1d4e6e",
    sand: "#e8c07a",
    grass: "#3e7d4e",
    road: "#5b4a68",
    roadEdge: "#f4e3c1",
    windBase: -0.5,
    points: [
      [800, 1050], [1150, 980], [1420, 800], [1460, 540], [1280, 330],
      [1010, 430], [880, 250], [620, 180], [380, 300], [300, 560],
      [430, 760], [330, 960], [540, 1080],
    ],
    shortcut: { from: 0.30, to: 0.42, name: "Rope-bridge shortcut" },
    feature: "bridge",
  },
  {
    id: "beringin",
    name: "Beringin Tunnel Circuit",
    subtitle: "Hollow banyan tunnel · root chicane",
    laps: 3,
    width: 112,
    sky: ["#123524", "#7fb069"],
    sea: "#14532d",
    sand: "#d9b878",
    grass: "#2f6b3a",
    road: "#4a4238",
    roadEdge: "#efe0b8",
    windBase: 0.9,
    points: [
      [820, 1060], [1200, 1020], [1450, 830], [1330, 560], [1450, 320],
      [1150, 190], [880, 330], [640, 200], [360, 260], [240, 520],
      [430, 700], [300, 920], [560, 1070],
    ],
    shortcut: { from: 0.55, to: 0.66, name: "Root-gap shortcut" },
    feature: "tunnel",
  },
  {
    id: "mercusuar",
    name: "Mercusuar Seaside Circuit",
    subtitle: "Lighthouse straight · fishing-boat harbour",
    laps: 3,
    width: 122,
    sky: ["#3a1c71", "#d76d77"],
    sea: "#155e75",
    sand: "#eec27f",
    grass: "#4c8055",
    road: "#54455e",
    roadEdge: "#f7e7c3",
    windBase: 2.2,
    points: [
      [800, 1080], [1250, 1040], [1500, 860], [1480, 520], [1240, 300],
      [940, 380], [760, 190], [470, 210], [260, 430], [330, 720],
      [520, 860], [430, 1040], [620, 1100],
    ],
    shortcut: { from: 0.72, to: 0.83, name: "Harbour-plank shortcut" },
    feature: "lighthouse",
  },
];

export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Catmull-Rom closed spline sampled evenly enough for physics, minimap and
// progress tracking. Returns points with tangent, normal and arc position.
export function buildCenterline(track, samples = 720) {
  const pts = track.points;
  const n = pts.length;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const steps = Math.ceil(samples / n);
    for (let j = 0; j < steps; j++) {
      const t = j / steps, t2 = t * t, t3 = t2 * t;
      raw.push([
        0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  const line = raw.map(([x, y], i) => {
    const prev = raw[(i - 1 + raw.length) % raw.length];
    const next = raw[(i + 1) % raw.length];
    const dx = next[0] - prev[0], dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    return { x, y, tx: dx / len, ty: dy / len, nx: -dy / len, ny: dx / len, i };
  });
  // Curvature ahead, so rivals brake for hairpins and the racing line bends.
  for (let i = 0; i < line.length; i++) {
    const a = line[i], b = line[(i + 26) % line.length];
    a.curve = Math.abs(Math.atan2(b.ty, b.tx) - Math.atan2(a.ty, a.tx));
    if (a.curve > Math.PI) a.curve = 2 * Math.PI - a.curve;
  }
  return line;
}

export function pointAt(line, fraction, lateral = 0) {
  const idx = ((Math.floor(fraction * line.length) % line.length) + line.length) % line.length;
  const p = line[idx];
  return { x: p.x + p.nx * lateral, y: p.y + p.ny * lateral, angle: Math.atan2(p.ty, p.tx), idx, p };
}

// Decor is seeded per track so screenshots reproduce: palms leaning with
// the wind, lanterns, boats, rocks and woven boost mats on the racing line.
export function scatterDecor(track, line, seed) {
  const rnd = seededRandom(seed * 7919 + track.id.length * 131);
  const palms = [], lanterns = [], rocks = [], boats = [];
  for (let k = 0; k < 90; k++) {
    const f = rnd();
    const side = rnd() < 0.5 ? -1 : 1;
    const lat = side * (track.width * (0.72 + rnd() * 0.9));
    const at = pointAt(line, f, lat);
    if (at.x > 60 && at.x < 1640 && at.y > 60 && at.y < 1240) palms.push({ ...at, s: 0.7 + rnd() * 0.7, lean: rnd() * 0.5 });
  }
  for (let k = 0; k < 36; k++) {
    const at = pointAt(line, k / 36, (k % 2 ? 1 : -1) * track.width * 0.62);
    lanterns.push(at);
  }
  for (let k = 0; k < 26; k++) rocks.push({ x: 80 + rnd() * 1540, y: 80 + rnd() * 1140, r: 8 + rnd() * 22 });
  for (let k = 0; k < 9; k++) boats.push({ x: 90 + rnd() * 1520, y: 90 + rnd() * 1100, a: rnd() * 6.28, hue: rnd() });
  return { palms, lanterns, rocks, boats };
}

export function shortcutSegment(track, line) {
  const a = pointAt(line, track.shortcut.from, 0);
  const b = pointAt(line, track.shortcut.to, 0);
  return { a, b, name: track.shortcut.name };
}

export function distanceToSegment(px, py, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - a.x) * dx + (py - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const x = a.x + dx * t, y = a.y + dy * t;
  return { dist: Math.hypot(px - x, py - y), t, x, y };
}
