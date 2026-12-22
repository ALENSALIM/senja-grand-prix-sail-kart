// THE HOOK — trim your sail to the shifting dusk wind: every lap the wind
// turns, and the racing line turns with it. Each kart carries a woven sail.
// Q / E trim it; the sweet spot moves with the wind, a broad reach boosts,
// a headwind luffs and slows you, and the shortcut is only fast downwind.

export const WIND_TURN_PER_LAP = 1.85; // radians the dusk wind veers each lap
export const SAIL_TRIM_RANGE = 1.15;   // radians of sail trim either way

export function windForLap(track, lap, seed = 1) {
  const angle = track.windBase + (lap - 1) * WIND_TURN_PER_LAP + ((seed % 7) - 3) * 0.06;
  const strength = 0.75 + ((lap * 37 + seed * 11) % 5) * 0.16; // 0.75 .. 1.39
  return { angle, strength, x: Math.cos(angle), y: Math.sin(angle) };
}

export function compassName(angle) {
  const names = ["EAST", "SOUTH-EAST", "SOUTH", "SOUTH-WEST", "WEST", "NORTH-WEST", "NORTH", "NORTH-EAST"];
  const idx = ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
  return names[idx];
}

function wrapAngle(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

// Where the sail wants to be for this heading and wind. Dead astern wants
// the sail square out; a beam wind wants it eased to that side; headwind
// wants it feathered flat — and still gives almost nothing.
export function idealTrim(heading, wind) {
  const rel = wrapAngle(wind.angle - heading); // 0 = wind from behind
  return Math.max(-SAIL_TRIM_RANGE, Math.min(SAIL_TRIM_RANGE, -rel * 0.72));
}

// Returns -1..1.35 sail drive: positive is a real boost, negative is the
// headwind penalty. Trim quality multiplies it, so trimming is a decision
// you remake at every corner, not a button you hold.
export function sailDrive(heading, trim, wind, sailSize = 1) {
  const rel = wrapAngle(wind.angle - heading);
  const following = Math.cos(rel);              // 1 astern, -1 head-on
  const broadReach = Math.sin(Math.abs(rel));   // best on a reach
  const raw = following * 0.85 + broadReach * 0.45 - 0.18;
  const error = Math.abs(wrapAngle(trim - idealTrim(heading, wind)));
  const quality = Math.max(0.12, 1 - error * 1.15); // luffing when far off
  const drive = raw * quality * wind.strength * sailSize;
  return { drive, quality, rel, following };
}

export function tackName(heading, wind) {
  const rel = wrapAngle(wind.angle - heading);
  if (Math.cos(rel) < -0.45) return "HEADWIND — FEATHER THE SAIL";
  if (Math.cos(rel) > 0.72) return "DOWNWIND — SAIL SQUARE";
  return rel > 0 ? "TACK PORT FOR BOOST" : "TACK STARBOARD FOR BOOST";
}

export function windBannerText(lap, wind) {
  return lap <= 1
    ? `DUSK WIND ${compassName(wind.angle)} · TRIM YOUR SAIL (Q/E)`
    : `WIND TURNED ${compassName(wind.angle)} — THE RACING LINE TURNS WITH IT`;
}
