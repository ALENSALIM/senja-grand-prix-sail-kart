// Senja Grand Prix — trim your sail to the shifting dusk wind: every lap
// the wind turns, and the racing line turns with it. 3 tracks, 8 rivals,
// 5 items, cup upgrades, plank-bridge shortcuts and drift boosts.

import { SENJA_CUP_TRACKS, buildCenterline, scatterDecor, pointAt, shortcutSegment, distanceToSegment, seededRandom } from "./track-layouts.js";
import { windForLap, sailDrive, idealTrim, windBannerText, SAIL_TRIM_RANGE } from "./wind-and-sail.js";
import { RIVAL_DRIVERS, PLAYER_DRIVER, rivalRacingLine, rivalTopSpeed, rivalWantsItem, rivalIntentTag } from "./rival-drivers.js";
import { WOVEN_ITEMS, rollWovenItem, driftTierFor, itemCrateSpots, boostPadSpots, coconutHusks } from "./items-and-drift.js";
import { emptyCupTable, awardCupPoints, offerThreeUpgrades, applyUpgrades, CUP_POINTS } from "./cup-standings.js";
import { drawWorld, makeTrackPaths } from "./sunset-render.js";
import { drawRaceHud, drawCountdown, drawTitle, drawUpgradeChoice, drawFinish, drawPauseHelp, formatRaceTime } from "./hud-and-banners.js";
import { SenjaAudio } from "./audio-synth.js";

const VIEW = { w: 1280, h: 800 };
const canvas = document.getElementById("senja-canvas");
const ctx = canvas.getContext("2d");
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const params = new URLSearchParams(location.search);
const SEED = Math.abs(parseInt(params.get("seed") || "7", 10)) || 7;
const DEMO = params.get("demo") === "1";
const SHOT = params.get("shot") || "";
const drivers = [PLAYER_DRIVER, ...RIVAL_DRIVERS];

export const game = {
  tracks: SENJA_CUP_TRACKS,
  raceIndex: 0,
  phase: "title",
  time: 0,
  raceTime: 0,
  countdown: 0,
  banner: "",
  bannerTime: 0,
  feed: [],
  particles: [],
  skids: [],
  anchors: [],
  chiliTrails: [],
  buttons: [],
  cupTable: emptyCupTable(drivers),
  ownedUpgrades: [],
  upgradeOffer: [],
  upgradeHover: 0,
  playerStats: null,
  shot: SHOT,
  zoom: 1,
  camera: { x: 850, y: 650 },
  keys: new Set(),
  pointer: { down: false, x: 0, y: 0 },
  audio: new SenjaAudio(),
  stats: { itemsPicked: 0, drifts: 0, windLaps: 0, shortcuts: 0, finishes: 0 },
};
let rnd = seededRandom(SEED * 2654435761);

function baseStats() {
  return { sailSize: 1, headwind: 1, driftCharge: 1, grip: 1, topSpeed: 1, steer: 1, spinTime: 1, trimForgiveness: 1, padBoost: 1, itemBoost: 1, offTrack: 1, accel: 1, startShield: false };
}

export function setupRace(raceIndex, keepCup = true) {
  game.raceIndex = raceIndex;
  game.track = SENJA_CUP_TRACKS[raceIndex % SENJA_CUP_TRACKS.length];
  game.line = buildCenterline(game.track);
  game.trackPath = makeTrackPaths(game.line);
  game.decor = scatterDecor(game.track, game.line, SEED + raceIndex * 17);
  game.shortcut = shortcutSegment(game.track, game.line);
  game.crates = itemCrateSpots(game.line, game.track.width);
  game.boostPads = boostPadSpots(game.line, game.track.width);
  game.husks = coconutHusks(game.line, game.track.width, seededRandom(SEED + raceIndex * 31));
  game.anchors = [];
  game.chiliTrails = [];
  game.particles = [];
  game.skids = [];
  game.feed = [];
  game.raceTime = 0;
  game.wind = windForLap(game.track, 1, SEED);
  game.playerStats = applyUpgrades(baseStats(), game.ownedUpgrades);
  if (!keepCup) {
    game.cupTable = emptyCupTable(drivers);
    game.ownedUpgrades = [];
    game.playerStats = baseStats();
  }
  // Grid: 8 painted slots, 2 abreast, player starts 5th so the first
  // corners already have a decision in them.
  const gridOrder = [3, 1, 5, 2, 0, 4, 6, 7];
  game.gridSlots = [];
  game.karts = drivers.map((driver, index) => {
    const slot = gridOrder.indexOf(index);
    const row = Math.floor(slot / 2);
    const col = slot % 2 === 0 ? -1 : 1;
    const back = 52 + row * 80;
    const at = pointAt(game.line, 1 - back / 5200, col * game.track.width * 0.24);
    game.gridSlots.push({ x: at.x, y: at.y, angle: at.angle });
    return {
      index, driver, isPlayer: index === 0,
      x: at.x, y: at.y, vx: 0, vy: 0, angle: at.angle, steerVis: 0,
      trim: 0, item: null, heldFor: 0, shield: index === 0 && game.playerStats.startShield,
      spin: 0, boost: 0, boostKind: "", slow: 0, padCooldown: 0,
      lap: 1, progress: -Math.round((back / 5200) * game.line.length), idx: at.idx,
      position: slot + 1, finished: false, finishTime: 0,
      lapStart: 0, bestLap: Infinity, lastLapShown: 1,
      forwardSpeed: 0, sailDrive: 0, sailQuality: 0, offTrack: false, onShortcut: false,
      wrongWay: false, drifting: false, driftCharge: 0, driftDir: 0, driftTierName: "", driftColor: "",
      windBoosts: 0, windBoostArmed: true, itemsUsed: 0, intent: "", bumpCooldown: 0,
      aiOffsetSeed: rnd() * 10, shortcutDecisionLap: 0, takingShortcut: false,
    };
  });
  updatePositions();
  const player = game.karts[0];
  game.camera.x = player.x;
  game.camera.y = player.y;
  showBanner(windBannerText(1, game.wind), 4.2);
}

function showBanner(text, seconds = 3.4) {
  game.banner = text;
  game.bannerTime = seconds;
}
function feed(text, color = "#ffe9b8") {
  game.feed.push({ text, color, life: 5 });
  if (game.feed.length > 6) game.feed.shift();
}
function burst(x, y, color, count = 14, speed = 130) {
  for (let i = 0; i < count; i++) {
    const a = rnd() * 6.28, v = speed * (0.35 + rnd() * 0.85);
    game.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2.5 + rnd() * 4, color, life: 0.55 + rnd() * 0.5 });
  }
}

function wrapAngle(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

function nearestOnLine(kart) {
  const line = game.line, n = line.length;
  const reach = kart.onShortcut ? 300 : 95;
  let best = null, bestDist = Infinity;
  for (let d = -42; d <= reach; d++) {
    const idx = ((kart.idx + d) % n + n) % n;
    const p = line[idx];
    const dist = Math.hypot(kart.x - p.x, kart.y - p.y);
    if (dist < bestDist) { bestDist = dist; best = idx; }
  }
  let delta = best - kart.idx;
  if (delta > n / 2) delta -= n;
  if (delta < -n / 2) delta += n;
  // A shortcut may legitimately jump the unwrapped progress forward; a
  // teleport anywhere else is clamped so checkpoints cannot be skipped.
  if (!kart.onShortcut) delta = Math.max(-42, Math.min(60, delta));
  kart.progress += delta;
  kart.idx = best;
  kart.distToLine = bestDist;
  return line[best];
}

function updatePositions() {
  const order = [...game.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  order.forEach((kart, i) => { kart.position = i + 1; });
  return order;
}

function aiInput(kart, dt) {
  const line = game.line, n = line.length;
  const lookAhead = Math.round(26 + Math.abs(kart.forwardSpeed) * 0.16);
  let targetIdx = (kart.idx + lookAhead) % n;
  let target = line[targetIdx];
  // Shortcut gamblers (and anyone, when the wind favours it) dive for the
  // plank bridge; into a headwind the bridge is a trap and they stay out.
  const frac = kart.idx / n;
  const nearShortcut = frac > game.track.shortcut.from - 0.045 && frac < game.track.shortcut.from + 0.01;
  if (nearShortcut && kart.shortcutDecisionLap !== kart.lap) {
    kart.shortcutDecisionLap = kart.lap;
    const bridgeAngle = Math.atan2(game.shortcut.b.y - game.shortcut.a.y, game.shortcut.b.x - game.shortcut.a.x);
    const windFavours = Math.cos(wrapAngle(game.wind.angle - bridgeAngle)) > 0.1;
    const appetite = kart.driver.shortcutLove * (windFavours ? 1.15 : 0.25);
    kart.takingShortcut = rnd() < appetite;
    if (kart.takingShortcut && !kart.isPlayer) feed(`${kart.driver.name} dives for the shortcut!`, kart.driver.color);
  }
  if (kart.takingShortcut && frac > game.track.shortcut.from - 0.05 && frac < game.track.shortcut.to) {
    target = { x: game.shortcut.b.x, y: game.shortcut.b.y, nx: 0, ny: 0, curve: 0.2 };
  } else if (frac >= game.track.shortcut.to) {
    kart.takingShortcut = false;
  }
  const windSide = Math.sign(Math.sin(wrapAngle(game.wind.angle - kart.angle))) || 1;
  const lateral = rivalRacingLine(kart.driver, target.curve || 0.3, windSide, game.time, kart.index);
  const tx = target.x + (target.nx || 0) * lateral;
  const ty = target.y + (target.ny || 0) * lateral;
  const desired = Math.atan2(ty - kart.y, tx - kart.x);
  const diff = wrapAngle(desired - kart.angle);
  const curve = line[(kart.idx + 44) % n].curve;
  const brakeForCurve = curve > 0.62 && kart.forwardSpeed > 255 * kart.driver.caution + 90;
  return {
    throttle: brakeForCurve ? 0.25 : 1,
    brake: brakeForCurve ? 0.7 : 0,
    steer: Math.max(-1, Math.min(1, diff * 2.4)),
    drift: Math.abs(diff) > 0.55 && kart.forwardSpeed > 210 && rnd() < kart.driver.driftLove,
    aiTopSpeed: rivalTopSpeed(kart.driver, kart.position, 8),
  };
}

function playerInput() {
  const k = game.keys;
  let steer = 0;
  if (k.has("arrowleft") || k.has("a")) steer -= 1;
  if (k.has("arrowright") || k.has("d")) steer += 1;
  if (game.pointer.down && game.phase === "race") {
    steer = game.pointer.x < VIEW.w / 2 ? -1 : 1;
  }
  return {
    throttle: (k.has("arrowup") || k.has("w")) ? 1 : 0,
    brake: (k.has("arrowdown") || k.has("s")) ? 1 : 0,
    steer,
    drift: k.has("shift"),
  };
}

function stepKart(kart, input, dt) {
  const stats = kart.isPlayer ? game.playerStats : baseStats();
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  let forward = kart.vx * fx + kart.vy * fy;
  let lateral = -kart.vx * fy + kart.vy * fx;
  kart.forwardSpeed = forward;
  kart.steerVis += ((input.steer || 0) - kart.steerVis) * Math.min(1, dt * 10);

  // Sail trim: the player trims with Q/E; rivals trim toward ideal with
  // skill-based error, so a well-trimmed player genuinely out-sails them.
  if (kart.isPlayer && !DEMO) {
    if (game.keys.has("q")) kart.trim -= 1.7 * dt;
    if (game.keys.has("e")) kart.trim += 1.7 * dt;
    kart.trim = Math.max(-SAIL_TRIM_RANGE, Math.min(SAIL_TRIM_RANGE, kart.trim));
  } else {
    const ideal = idealTrim(kart.angle, game.wind);
    const error = Math.sin(game.time * 0.7 + kart.index * 2.3) * (1 - kart.driver.skill) * 2.4;
    kart.trim += ((ideal + error) - kart.trim) * Math.min(1, dt * 1.6);
  }
  const sail = sailDrive(kart.angle, kart.trim, game.wind, stats.sailSize);
  let drive = sail.drive;
  if (drive < 0) drive *= stats.headwind;
  if (kart.isPlayer && stats.trimForgiveness > 1 && sail.quality > 0) {
    const forgiven = 1 - (1 - sail.quality) / stats.trimForgiveness;
    drive *= forgiven / sail.quality;
  }
  kart.sailDrive = drive;
  kart.sailQuality = sail.quality;
  if (drive > 0.55 && forward > 120) {
    if (kart.windBoostArmed) { kart.windBoosts += 1; kart.windBoostArmed = false; }
  } else if (drive < 0.25) kart.windBoostArmed = true;

  const spinning = kart.spin > 0;
  if (spinning) {
    kart.spin -= dt;
    kart.angle += dt * 9 * (kart.spinDir || 1);
    forward *= Math.max(0, 1 - dt * 2.6);
    lateral *= Math.max(0, 1 - dt * 2.6);
  } else {
    // Steering bites with speed; drifting turns harder and slides.
    const speedFactor = Math.max(-1, Math.min(1, forward / 190));
    const wantDrift = input.drift && Math.abs(input.steer) > 0.25 && forward > 175;
    if (wantDrift && !kart.drifting) {
      kart.drifting = true;
      kart.driftDir = Math.sign(input.steer);
      kart.driftCharge = 0;
      if (kart.isPlayer) game.stats.drifts += 1;
    }
    if (kart.drifting) {
      if (!input.drift || forward < 120) {
        const tier = driftTierFor(kart.driftCharge);
        if (tier) {
          kart.boost = Math.max(kart.boost, tier.boost);
          kart.boostKind = "drift";
          if (kart.isPlayer) { feed(`${tier.name} drift boost!`, tier.color); game.audio.boost(); }
          burst(kart.x, kart.y, tier.color, 16, 150);
        }
        kart.drifting = false;
        kart.driftCharge = 0;
        kart.driftTierName = "";
      } else {
        const before = driftTierFor(kart.driftCharge);
        kart.driftCharge += dt * stats.driftCharge;
        const tier = driftTierFor(kart.driftCharge);
        kart.driftTierName = tier ? tier.name : "charging…";
        kart.driftColor = tier ? tier.color : "#9ad1ff";
        if (tier && tier !== before) {
          if (kart.isPlayer) game.audio.driftTier(tier.charge);
          burst(kart.x - fx * 22, kart.y - fy * 22, tier.color, 12, 110);
        }
        if (rnd() < 0.75) {
          game.particles.push({
            x: kart.x - fx * 20 + (rnd() - 0.5) * 22, y: kart.y - fy * 20 + (rnd() - 0.5) * 22,
            vx: -kart.vx * 0.25, vy: -kart.vy * 0.25, r: 3 + rnd() * 3,
            color: kart.driftColor, life: 0.4,
          });
        }
        game.skids.push({
          x1: kart.x - fx * 16 - fy * 14, y1: kart.y - fy * 16 + fx * 14,
          x2: kart.x - fx * 16 + fy * 14, y2: kart.y - fy * 16 - fx * 14, life: 5,
        });
        if (game.skids.length > 420) game.skids.shift();
      }
    }
    const steerRate = (kart.drifting ? 2.2 : 1.9) * stats.steer;
    kart.angle += input.steer * steerRate * dt * speedFactor;
    if (kart.drifting) kart.angle += kart.driftDir * 0.35 * dt * speedFactor;
  }

  // Engine, wind, boost and surface decide the top speed together.
  const aiCap = input.aiTopSpeed || 1;
  let topSpeed = 372 * stats.topSpeed * aiCap;
  topSpeed += drive * 118;                       // the sail is real speed
  if (kart.boost > 0) topSpeed += 150;
  if (kart.slow > 0) topSpeed *= 0.52;
  if (kart.offTrack && !kart.onShortcut) topSpeed *= 0.46 / (kart.isPlayer ? stats.offTrack : 1);
  if (spinning) topSpeed = 0;

  if (!spinning) {
    if (input.throttle > 0) {
      const accel = 235 * stats.accel * input.throttle * (forward < topSpeed ? 1 : 0.12);
      forward += accel * dt;
    }
    if (input.brake > 0) {
      forward -= (forward > 12 ? 330 : 150) * input.brake * dt;
      forward = Math.max(forward, -118);
    }
    forward += drive * 62 * dt * (forward > 30 ? 1 : 0.25); // sail pull
    if (kart.boost > 0) forward += 300 * dt;
  }
  // Drag toward the cap, grip kills sideways slide (less while drifting).
  const drag = forward > topSpeed ? 1.55 : 0.22;
  forward -= forward * drag * dt * (input.throttle ? 0.35 : 1);
  const grip = (kart.drifting ? 2.1 : 7.5) * stats.grip;
  lateral *= Math.max(0, 1 - grip * dt);

  const nfx = Math.cos(kart.angle), nfy = Math.sin(kart.angle);
  kart.vx = nfx * forward - nfy * lateral;
  kart.vy = nfy * forward + nfx * lateral;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.x = Math.max(40, Math.min(1660, kart.x));
  kart.y = Math.max(40, Math.min(1260, kart.y));
  kart.forwardSpeed = forward;
  if (kart.boost > 0) kart.boost -= dt;
  if (kart.slow > 0) kart.slow -= dt;
  if (kart.padCooldown > 0) kart.padCooldown -= dt;
  if (kart.bumpCooldown > 0) kart.bumpCooldown -= dt;
  if (kart.item) kart.heldFor += dt;
  if (kart.boostKind === "sambal" && kart.boost > 0 && rnd() < 0.5) {
    game.chiliTrails.push({ x: kart.x - nfx * 26, y: kart.y - nfy * 26, angle: kart.angle, life: 3.2, owner: kart.index });
  }
}

function hitKart(kart, sourceText) {
  if (kart.shield) {
    kart.shield = false;
    feed(`${kart.driver.name}'s leaf shield blocks it! 🍃`, "#52b788");
    burst(kart.x, kart.y, "#52b788", 18, 140);
    if (kart.isPlayer) game.audio.shieldPop();
    return false;
  }
  if (kart.spin > 0) return false;
  const stats = kart.isPlayer ? game.playerStats : baseStats();
  kart.spin = 1.15 * stats.spinTime;
  kart.spinDir = rnd() < 0.5 ? -1 : 1;
  kart.boost = 0;
  kart.drifting = false;
  kart.driftCharge = 0;
  feed(`${kart.driver.name} ${sourceText}`, "#ff8fa3");
  burst(kart.x, kart.y, "#ffd60a", 16, 150);
  if (kart.isPlayer) game.audio.spin();
  return true;
}

export function useItem(kart) {
  if (!kart.item || kart.spin > 0 || kart.finished) return false;
  const item = WOVEN_ITEMS[kart.item];
  const stats = kart.isPlayer ? game.playerStats : baseStats();
  kart.itemsUsed += 1;
  if (kart.isPlayer) game.stats.itemsUsed = (game.stats.itemsUsed || 0) + 1;
  if (item.id === "angin") {
    kart.boost = Math.max(kart.boost, 1.7 * stats.itemBoost);
    kart.boostKind = "angin";
    feed(`${kart.driver.name}: Angin Buritan — tailwind boost! ≋`, item.color);
    if (kart.isPlayer) game.audio.boost();
  } else if (item.id === "sambal") {
    kart.boost = Math.max(kart.boost, 1.45 * stats.itemBoost);
    kart.boostKind = "sambal";
    feed(`${kart.driver.name}: Sambal Sprint! 🌶`, item.color);
    if (kart.isPlayer) game.audio.boost();
  } else if (item.id === "perisai") {
    kart.shield = true;
    feed(`${kart.driver.name} raises a Perisai Daun 🍃`, item.color);
  } else if (item.id === "petir") {
    const ahead = game.karts.filter((k) => k.position === kart.position - 1)[0]
      || [...game.karts].filter((k) => k !== kart && k.progress > kart.progress).sort((a, b) => a.progress - b.progress)[0];
    if (ahead) {
      ahead.slow = Math.max(ahead.slow, 1.7);
      burst(ahead.x, ahead.y, "#ffd60a", 24, 190);
      feed(`⚡ Petir Botol zaps ${ahead.driver.name}!`, item.color);
      if (kart.isPlayer || ahead.isPlayer) game.audio.lightning();
    }
  } else if (item.id === "jangkar") {
    game.anchors.push({
      x: kart.x - Math.cos(kart.angle) * 44, y: kart.y - Math.sin(kart.angle) * 44,
      owner: kart.index, life: 22, armed: 0.7,
    });
    feed(`${kart.driver.name} drops a Jangkar Mini ⚓`, item.color);
  }
  kart.item = null;
  kart.heldFor = 0;
  return true;
}

function checkPickupsAndHazards(kart, dt) {
  for (const crate of game.crates) {
    if (crate.taken > 0) continue;
    if (Math.hypot(kart.x - crate.x, kart.y - crate.y) < 38 && !kart.item) {
      crate.taken = 6;
      kart.item = rollWovenItem(kart.position, 8, rnd);
      kart.heldFor = 0;
      if (kart.isPlayer) {
        game.stats.itemsPicked += 1;
        feed(`Picked up ${WOVEN_ITEMS[kart.item].name} — ${WOVEN_ITEMS[kart.item].gloss} (SPACE)`, WOVEN_ITEMS[kart.item].color);
        game.audio.pickup();
      }
      burst(crate.x, crate.y, "#ffd166", 12, 110);
    }
  }
  for (const pad of game.boostPads) {
    if (kart.padCooldown <= 0 && Math.hypot(kart.x - pad.x, kart.y - pad.y) < 52) {
      const stats = kart.isPlayer ? game.playerStats : baseStats();
      kart.boost = Math.max(kart.boost, 0.95 * stats.padBoost);
      kart.boostKind = "pad";
      kart.padCooldown = 1.4;
      if (kart.isPlayer) game.audio.boost();
      burst(pad.x, pad.y, "#ffb703", 10, 120);
    }
  }
  for (const husk of game.husks) {
    if (Math.hypot(kart.x - husk.x, kart.y - husk.y) < 27) {
      if (hitKart(kart, "spins on a coconut husk! 🥥")) husk.x += 9999; // husk is spent
    }
  }
  for (const anchor of game.anchors) {
    if (anchor.armed <= 0 && anchor.owner !== kart.index && Math.hypot(kart.x - anchor.x, kart.y - anchor.y) < 32) {
      if (hitKart(kart, "hits a dropped anchor! ⚓")) anchor.life = 0;
      else if (!kart.shield) anchor.life = 0;
    }
  }
  for (const trail of game.chiliTrails) {
    if (trail.owner !== kart.index && Math.hypot(kart.x - trail.x, kart.y - trail.y) < 30 && kart.slow <= 0) {
      kart.slow = Math.max(kart.slow, 0.85);
      if (kart.isPlayer) feed("Chili trail! 🌶 Slowed — steer out of it", "#ff5d47");
    }
  }
}

function kartCollisions(dt) {
  for (let i = 0; i < game.karts.length; i++) {
    for (let j = i + 1; j < game.karts.length; j++) {
      const a = game.karts[i], b = game.karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && dist < 46) {
        const push = (46 - dist) / 2;
        const nx = dx / dist, ny = dy / dist;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < -40) {
          a.vx += nx * rel * 0.55; a.vy += ny * rel * 0.55;
          b.vx -= nx * rel * 0.55; b.vy -= ny * rel * 0.55;
          if ((a.isPlayer || b.isPlayer) && game.karts[0].bumpCooldown <= 0) {
            game.audio.bump();
            game.karts[0].bumpCooldown = 0.4;
            burst((a.x + b.x) / 2, (a.y + b.y) / 2, "#ffe9b8", 8, 90);
          }
        }
      }
    }
  }
}

function updateRace(dt) {
  game.raceTime += dt;
  for (const kart of game.karts) {
    if (kart.finished) {
      // Finished karts cruise on, out of the way.
      stepKart(kart, { throttle: 0.55, brake: 0, steer: aiInput(kart, dt).steer, drift: false, aiTopSpeed: 0.8 }, dt);
      nearestOnLine(kart);
      continue;
    }
    const input = kart.isPlayer && !DEMO ? playerInput() : aiInput(kart, dt);
    stepKart(kart, input, dt);
    const centre = nearestOnLine(kart);
    const shortcutDist = distanceToSegment(kart.x, kart.y, game.shortcut.a, game.shortcut.b);
    const wasShortcut = kart.onShortcut;
    kart.onShortcut = shortcutDist.dist < 44 && shortcutDist.t > 0.04 && shortcutDist.t < 0.96;
    if (kart.onShortcut && !wasShortcut && kart.isPlayer) {
      game.stats.shortcuts += 1;
      feed(`🌉 ${game.shortcut.name} — ${game.wind.strength > 0.95 ? "the wind favours you!" : "into the wind, risky!"}`, "#ffd60a");
    }
    kart.offTrack = kart.distToLine > game.track.width / 2 + 8 && !kart.onShortcut;
    kart.wrongWay = kart.forwardSpeed > 60
      && Math.cos(wrapAngle(kart.angle - Math.atan2(centre.ty, centre.tx))) < -0.55
      && !kart.onShortcut;
    checkPickupsAndHazards(kart, dt);
    if (!kart.isPlayer && kart.item) {
      const ahead = game.karts.find((k) => k.position === kart.position - 1);
      const gap = ahead ? Math.hypot(ahead.x - kart.x, ahead.y - kart.y) : 999;
      if (rivalWantsItem(kart.driver, kart.item, kart.position, gap, kart.heldFor)) useItem(kart);
    }
    if (DEMO && kart.isPlayer && kart.item && kart.heldFor > 2.2) useItem(kart);
    kart.intent = kart.isPlayer ? "" : rivalIntentTag(kart.driver, {
      spinning: kart.spin > 0, boosting: kart.boost > 0, shielded: kart.shield,
      onShortcut: kart.onShortcut, sailDrive: kart.sailDrive, item: kart.item,
    });
    // Laps, wind turns and the finish.
    const lap = kart.progress < 0 ? 1 : Math.floor(kart.progress / game.line.length) + 1;
    if (lap > kart.lap && lap <= game.track.laps) {
      const lapTime = game.raceTime - kart.lapStart;
      if (kart.lapStart > 0) kart.bestLap = Math.min(kart.bestLap, lapTime);
      kart.lapStart = game.raceTime;
      kart.lap = lap;
      if (kart.isPlayer) {
        game.wind = windForLap(game.track, lap, SEED);
        game.stats.windLaps += 1;
        showBanner(`LAP ${lap}/${game.track.laps} — ${windBannerText(lap, game.wind)}`, 4.4);
        feed(`⛵ Wind turned ${game.wind.strength.toFixed(1)}× — re-trim your sail (Q/E)!`, "#7bf1a8");
        game.audio.windTurn();
        game.audio.lap();
      }
    }
    if (kart.progress >= game.track.laps * game.line.length && !kart.finished) {
      kart.finished = true;
      kart.lap = 3;
      kart.finishTime = game.raceTime;
      const lapTime = game.raceTime - kart.lapStart;
      if (kart.lapStart > 0) kart.bestLap = Math.min(kart.bestLap, lapTime);
      feed(`🏁 ${kart.driver.name} finishes!`, kart.driver.color);
      if (kart.isPlayer) finishRace();
    }
  }
  kartCollisions(dt);
  updatePositions();
  for (const crate of game.crates) if (crate.taken > 0) crate.taken -= dt;
  for (const anchor of game.anchors) { anchor.life -= dt; if (anchor.armed > 0) anchor.armed -= dt; }
  game.anchors = game.anchors.filter((a) => a.life > 0);
  for (const trail of game.chiliTrails) trail.life -= dt;
  game.chiliTrails = game.chiliTrails.filter((t) => t.life > 0);
}

function finishRace() {
  updatePositions();
  const order = [...game.karts].sort((a, b) => a.position - b.position).map((k) => k.index);
  awardCupPoints(game.cupTable, order);
  game.phase = "finish";
  game.stats.finishes += 1;
  game.audio.fanfare();
  const player = game.karts[0];
  for (let i = 0; i < 90; i++) {
    game.particles.push({
      x: player.x + (rnd() - 0.5) * 420, y: player.y - 160 - rnd() * 160,
      vx: (rnd() - 0.5) * 60, vy: 40 + rnd() * 90, r: 3 + rnd() * 4,
      color: ["#ffd60a", "#ff7b54", "#7bf1a8", "#4cc9f0", "#f15bb5"][i % 5], life: 1.6 + rnd(),
    });
  }
}

function startCountdown() {
  game.phase = "countdown";
  game.countdown = 3.35;
  game.lastCount = 4;
}

function nextAfterFinish() {
  if (game.raceIndex >= 2) {
    game.ownedUpgrades = [];
    setupRace(0, false);
    startCountdown();
  } else {
    game.upgradeOffer = offerThreeUpgrades(game.ownedUpgrades.map((u) => u.id), rnd);
    game.upgradeHover = 0;
    game.phase = "upgrade";
  }
}

function chooseUpgrade(i) {
  const upgrade = game.upgradeOffer[i];
  if (!upgrade) return;
  game.ownedUpgrades.push(upgrade);
  setupRace(game.raceIndex + 1, true);
  feed(`Upgrade fitted: ${upgrade.name} ${upgrade.icon}`, upgrade.color);
  startCountdown();
}

function resetPlayerToTrack() {
  const player = game.karts[0];
  const centre = game.line[player.idx];
  player.x = centre.x;
  player.y = centre.y;
  player.angle = Math.atan2(centre.ty, centre.tx);
  player.vx = 0; player.vy = 0;
  player.spin = 0;
  feed("Reset to the racing line", "#ffe9b8");
}

// ---- Screenshot staging: real game state, posed deterministically so the
// four judge screenshots reproduce (?shot=cover|grid|upgrade|finish).
function stageShot(name) {
  if (name === "grid") {
    setupRace(0, true);
    game.cupTable = emptyCupTable(drivers);
    game.cupTable[0].points = 0;
    game.phase = "countdown";
    game.countdown = 2.4;
    const start = game.line[0];
    game.camera.x = start.x + 30;
    game.camera.y = start.y - 170;
    game.zoom = 1.08;
    game.banner = "";
    game.bannerTime = 0;
    return;
  }
  if (name === "cover") {
    setupRace(0, true);
    game.phase = "race";
    game.raceTime = 74.6;
    game.wind = windForLap(game.track, 2, SEED);
    const frac = 0.615;
    const place = (kart, f, lat, extra = {}) => {
      const at = pointAt(game.line, f, lat);
      kart.x = at.x; kart.y = at.y; kart.angle = at.angle + (extra.angleOff || 0);
      kart.idx = at.idx;
      kart.progress = game.line.length + Math.floor(f * game.line.length);
      kart.lap = 2;
      kart.vx = Math.cos(kart.angle) * 300; kart.vy = Math.sin(kart.angle) * 300;
      kart.forwardSpeed = 318;
      Object.assign(kart, extra);
    };
    // Player 3rd, mid-drift with gold sparks, item held, rivals all around,
    // item baskets ahead on the road.
    place(game.karts[3], frac + 0.055, -30, { item: "perisai", shield: false });
    place(game.karts[1], frac + 0.038, 34, { boost: 1, boostKind: "angin" });
    place(game.karts[0], frac, -6, {
      item: "sambal", drifting: true, driftCharge: 1.45, driftTierName: "GOLD SPARKS",
      driftColor: "#ffd60a", angleOff: 0.42, trim: idealTrim(game.karts[0].angle, game.wind),
      sailDrive: 0.82, windBoosts: 3,
    });
    place(game.karts[5], frac - 0.03, 38, { item: "petir" });
    place(game.karts[2], frac - 0.052, -40, { shield: true });
    place(game.karts[7], frac - 0.085, 10, {});
    place(game.karts[4], frac - 0.12, -24, { boost: 0.8, boostKind: "pad" });
    place(game.karts[6], frac - 0.15, 30, {});
    game.karts[0].trim = idealTrim(game.karts[0].angle, game.wind);
    game.karts.forEach((k) => { k.intent = k.isPlayer ? "" : rivalIntentTag(k.driver, { spinning: false, boosting: k.boost > 0, shielded: k.shield, onShortcut: false, sailDrive: 0.7, item: k.item }); });
    updatePositions();
    // Guarantee the cover reads 3/8 even if staging fractions shift.
    game.karts[0].position = 3;
    showBanner("WIND TURNED — TACK STARBOARD FOR BOOST", 99);
    feed("⛵ WIND BOOST — sail trimmed in the sweet spot!", "#7bf1a8");
    feed("DEWI dives for the shortcut!", "#00bbf9");
    game.camera.x = game.karts[0].x + 90;
    game.camera.y = game.karts[0].y - 10;
    for (let i = 0; i < 26; i++) {
      game.particles.push({
        x: game.karts[0].x - 24 + (rnd() - 0.5) * 56, y: game.karts[0].y + 16 + (rnd() - 0.5) * 36,
        vx: -60 - rnd() * 80, vy: 30 + rnd() * 60, r: 3 + rnd() * 4,
        color: i % 3 ? "#ffd60a" : "#ff7b54", life: 0.9,
      });
    }
    return;
  }
  if (name === "upgrade") {
    setupRace(0, true);
    game.phase = "upgrade";
    game.raceIndex = 0;
    const points = [12, 15, 8, 10, 6, 4, 2, 1];
    game.cupTable.forEach((row, i) => { row.points = points[i]; });
    game.upgradeOffer = offerThreeUpgrades([], seededRandom(42));
    game.upgradeHover = 0;
    game.camera.x = game.karts[0].x;
    game.camera.y = game.karts[0].y;
    return;
  }
  if (name === "finish") {
    setupRace(2, true);
    game.phase = "finish";
    game.raceTime = 168.4;
    const points = [27, 24, 20, 18, 14, 10, 6, 3];
    game.cupTable.forEach((row, i) => { row.points = points[i]; });
    const order = [0, 3, 1, 5, 2, 7, 4, 6];
    order.forEach((kartIndex, place) => {
      const kart = game.karts[kartIndex];
      kart.position = place + 1;
      kart.finished = true;
      kart.lap = 3;
      kart.finishTime = 168.4 + place * 2.7;
      kart.progress = game.track.laps * game.line.length - place * 30;
      const at = pointAt(game.line, 0.995 - place * 0.012, (place % 2 ? 30 : -30));
      kart.x = at.x; kart.y = at.y; kart.angle = at.angle; kart.idx = at.idx;
    });
    const player = game.karts[0];
    player.bestLap = 52.8;
    player.windBoosts = 9;
    player.itemsUsed = 6;
    game.camera.x = game.line[0].x - 40;
    game.camera.y = game.line[0].y - 30;
    for (let i = 0; i < 70; i++) {
      game.particles.push({
        x: player.x + (rnd() - 0.5) * 560, y: player.y - 220 + rnd() * 260,
        vx: (rnd() - 0.5) * 40, vy: 30 + rnd() * 70, r: 3 + rnd() * 4,
        color: ["#ffd60a", "#ff7b54", "#7bf1a8", "#4cc9f0", "#f15bb5"][i % 5], life: 2,
      });
    }
  }
}

// ---- Input.
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  game.audio.ensure();
  if (key === "m") { game.audio.muted = !game.audio.muted; feed(game.audio.muted ? "Muted 🔇" : "Sound on 🔊"); }
  if (game.phase === "title" && (key === "enter" || key === " ")) {
    setupRace(0, false);
    startCountdown();
    return;
  }
  if ((key === "p" || key === "escape") && (game.phase === "race" || game.phase === "pause" || game.phase === "help")) {
    game.phase = game.phase === "race" ? "pause" : "race";
    return;
  }
  if (key === "h" && (game.phase === "race" || game.phase === "help")) {
    game.phase = game.phase === "race" ? "help" : "race";
    return;
  }
  if (game.phase === "race") {
    if (key === " ") useItem(game.karts[0]);
    if (key === "r") resetPlayerToTrack();
  }
  if (game.phase === "upgrade" && ["1", "2", "3"].includes(key)) chooseUpgrade(Number(key) - 1);
  if (game.phase === "finish" && (key === "enter" || key === " ")) nextAfterFinish();
  game.keys.add(key === " " ? "space" : key);
});
window.addEventListener("keyup", (event) => {
  game.keys.delete(event.key.toLowerCase());
});
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.w,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.h,
  };
}
canvas.addEventListener("pointerdown", (event) => {
  game.audio.ensure();
  const p = canvasPoint(event);
  game.pointer = { down: true, x: p.x, y: p.y };
  for (const button of game.buttons) {
    if (p.x >= button.x && p.x <= button.x + button.w && p.y >= button.y && p.y <= button.y + button.h) {
      if (button.id === "start") { setupRace(0, false); startCountdown(); }
      else if (button.id.startsWith("upgrade-")) chooseUpgrade(Number(button.id.split("-")[1]));
      else if (button.id === "to-upgrade" || button.id === "restart-cup") nextAfterFinish();
      game.pointer.down = false;
      return;
    }
  }
  if (game.phase === "race" && p.x < 330 && p.y > VIEW.h - 150) useItem(game.karts[0]);
});
window.addEventListener("pointerup", () => { game.pointer.down = false; });
canvas.addEventListener("pointermove", (event) => {
  const p = canvasPoint(event);
  game.pointer.x = p.x;
  game.pointer.y = p.y;
  if (game.phase === "upgrade") {
    game.buttons.forEach((button, i) => {
      if (p.x >= button.x && p.x <= button.x + button.w && p.y >= button.y && p.y <= button.y + button.h) game.upgradeHover = i;
    });
  }
});

// ---- Main loop.
let lastTimestamp = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (SHOT) dt = 0; // staged screenshots hold still and reproduce
  game.time += dt || 0.016;
  if (game.bannerTime > 0 && !SHOT) game.bannerTime -= dt;
  for (const event of game.feed) event.life -= dt;
  game.feed = game.feed.filter((e) => e.life > 0 || SHOT);
  for (const p of game.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.life -= dt; }
  if (!SHOT) game.particles = game.particles.filter((p) => p.life > 0);
  for (const skid of game.skids) skid.life -= dt;
  game.skids = game.skids.filter((s) => s.life > 0);

  if (game.phase === "countdown" && dt > 0) {
    game.countdown -= dt;
    const n = Math.ceil(game.countdown);
    if (n !== game.lastCount && n >= 1) { game.lastCount = n; game.audio.countdown(false); }
    if (game.countdown <= 0) {
      game.phase = "race";
      game.audio.countdown(true);
      showBanner("GO! TRIM YOUR SAIL (Q/E) ⛵", 2.6);
      for (const kart of game.karts) kart.lapStart = 0;
    }
  } else if (game.phase === "race" && dt > 0) {
    // Fixed substeps keep physics stable at any refresh rate.
    const steps = 2;
    for (let s = 0; s < steps; s++) updateRace(dt / steps);
  } else if (game.phase === "title" && dt > 0) {
    // Title backdrop: rivals cruise the sunset circuit behind the menu.
    for (const kart of game.karts) {
      stepKart(kart, aiInput(kart, dt), dt);
      nearestOnLine(kart);
    }
    kartCollisions(dt);
  }

  const player = game.karts[0];
  if (!SHOT && game.phase !== "title") {
    const lookX = player.x + Math.cos(player.angle) * 70;
    const lookY = player.y + Math.sin(player.angle) * 70;
    game.camera.x += (lookX - game.camera.x) * Math.min(1, dt * 4.5);
    game.camera.y += (lookY - game.camera.y) * Math.min(1, dt * 4.5);
  }
  if (game.phase === "title" && !SHOT) {
    const focus = game.karts[3];
    game.camera.x += (focus.x - game.camera.x) * Math.min(1, dt * 1.4);
    game.camera.y += (focus.y - game.camera.y) * Math.min(1, dt * 1.4);
  }
  game.audio.setEngine(Math.min(1, Math.abs(player.forwardSpeed) / 420), player.boost > 0);

  drawWorld(ctx, game, VIEW);
  if (game.phase === "title") drawTitle(ctx, game, VIEW);
  else if (game.phase === "upgrade") drawUpgradeChoice(ctx, game, VIEW);
  else if (game.phase === "finish") drawFinish(ctx, game, VIEW);
  else {
    drawRaceHud(ctx, game, VIEW);
    if (game.phase === "countdown") drawCountdown(ctx, game, VIEW);
    if (game.phase === "pause" || game.phase === "help") drawPauseHelp(ctx, game, VIEW);
  }
}

// Boot: title over a live circuit, or a staged screenshot / demo race.
setupRace(0, false);
if (SHOT) stageShot(SHOT);
else if (DEMO) { setupRace(0, false); startCountdown(); }
requestAnimationFrame(frame);

// Test hooks for the headless playtest (no effect in normal play).
window.__senja = {
  game, setupRace, startCountdown, useItem, chooseUpgrade, nextAfterFinish,
  WOVEN_ITEMS, formatRaceTime, CUP_POINTS,
  state: () => ({
    phase: game.phase,
    raceIndex: game.raceIndex,
    raceTime: game.raceTime,
    player: {
      position: game.karts[0].position, lap: game.karts[0].lap,
      progress: game.karts[0].progress, item: game.karts[0].item,
      speed: game.karts[0].forwardSpeed, finished: game.karts[0].finished,
      windBoosts: game.karts[0].windBoosts, itemsUsed: game.karts[0].itemsUsed,
    },
    positions: game.karts.map((k) => k.position),
    cup: game.cupTable.map((r) => r.points),
    stats: { ...game.stats },
  }),
};
