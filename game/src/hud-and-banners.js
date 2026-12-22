// HUD and banners built for a 5-second glance: position and lap huge, the
// wind arrow and sail-trim gauge always on, a live standings tower, an item
// slot that names what you hold, and a minimap with every kart as a dot.

import { WOVEN_ITEMS, DRIFT_TIERS } from "./items-and-drift.js";
import { compassName, idealTrim, tackName } from "./wind-and-sail.js";
import { sortedCupTable } from "./cup-standings.js";
import { roundRect } from "./sunset-render.js";

export function formatRaceTime(seconds) {
  if (!isFinite(seconds)) return "--:--.-";
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(24,14,44,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,0.55)"; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}

export function drawRaceHud(ctx, game, view) {
  const player = game.karts[0];
  // Position + lap, huge, top-left.
  panel(ctx, 18, 16, 252, 118);
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffd60a";
  ctx.font = "bold 64px Georgia, serif";
  ctx.fillText(`${player.position}`, 34, 84);
  ctx.fillStyle = "#fff8ea";
  ctx.font = "bold 34px Georgia, serif";
  ctx.fillText(`/8`, 92, 84);
  ctx.font = "bold 27px Verdana, sans-serif";
  ctx.fillText(`LAP ${Math.min(player.lap, game.track.laps)}/${game.track.laps}`, 150, 58);
  ctx.font = "bold 20px Verdana, sans-serif";
  ctx.fillStyle = "#ffe9b8";
  ctx.fillText(formatRaceTime(game.raceTime), 152, 90);
  ctx.font = "bold 14px Verdana, sans-serif";
  ctx.fillStyle = "rgba(255,248,234,0.85)";
  ctx.fillText(`Race ${game.raceIndex + 1}/3 · ${game.track.name}`, 34, 120);

  drawWindPanel(ctx, game, view);
  drawStandingsTower(ctx, game, view);
  drawItemSlot(ctx, game, view);
  drawSailGauge(ctx, game, view);
  drawMinimap(ctx, game, view);
  drawEventFeed(ctx, game, view);

  if (game.banner && game.bannerTime > 0) {
    const alpha = Math.min(1, game.bannerTime / 0.5);
    ctx.globalAlpha = alpha;
    ctx.font = "bold 34px Georgia, serif";
    const w = ctx.measureText(game.banner).width + 56;
    ctx.fillStyle = "rgba(43,16,85,0.88)";
    roundRect(ctx, view.w / 2 - w / 2, 128, w, 58, 16); ctx.fill();
    ctx.strokeStyle = "#ffd60a"; ctx.lineWidth = 3;
    roundRect(ctx, view.w / 2 - w / 2, 128, w, 58, 16); ctx.stroke();
    ctx.fillStyle = "#ffe9b8"; ctx.textAlign = "center";
    ctx.fillText(game.banner, view.w / 2, 168);
    ctx.globalAlpha = 1;
  }
  if (player.wrongWay) {
    ctx.fillStyle = "rgba(214,40,40,0.9)";
    roundRect(ctx, view.w / 2 - 150, 210, 300, 52, 14); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "bold 30px Verdana, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("⚠ WRONG WAY!", view.w / 2, 246);
  }
  if (player.offTrack && game.phase === "race") {
    ctx.fillStyle = "rgba(255,248,234,0.92)";
    ctx.font = "bold 19px Verdana, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("OFF-TRACK — SAND SLOWS YOU · R TO RESET", view.w / 2, view.h - 148);
  }
}

function drawWindPanel(ctx, game, view) {
  const x = view.w / 2 - 215, y = 16;
  panel(ctx, x, y, 430, 96, 0.78);
  // Wind arrow in a compass rose.
  const cx = x + 52, cy = y + 48;
  ctx.strokeStyle = "rgba(255,233,184,0.7)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 34, 0, 6.29); ctx.stroke();
  ctx.fillStyle = "#ffe9b8"; ctx.font = "bold 13px Verdana, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("N", cx, cy - 38);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(game.wind.angle);
  ctx.fillStyle = "#7bf1a8";
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(-14, -11); ctx.lineTo(-6, 0); ctx.lineTo(-14, 11); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.textAlign = "left";
  ctx.fillStyle = "#7bf1a8"; ctx.font = "bold 23px Verdana, sans-serif";
  ctx.fillText(`WIND ${compassName(game.wind.angle)} ×${game.wind.strength.toFixed(1)}`, x + 100, y + 38);
  ctx.fillStyle = "#fff8ea"; ctx.font = "bold 18px Verdana, sans-serif";
  ctx.fillText(tackName(game.karts[0].angle, game.wind), x + 100, y + 66);
  ctx.fillStyle = "rgba(255,233,184,0.9)"; ctx.font = "14px Verdana, sans-serif";
  ctx.fillText("Every lap the wind turns — the fast line turns with it", x + 100, y + 88);
}

function drawStandingsTower(ctx, game, view) {
  const x = view.w - 238, y = 16;
  panel(ctx, x, y, 220, 252, 0.68);
  ctx.fillStyle = "#ffd60a"; ctx.font = "bold 17px Verdana, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("LIVE STANDINGS", x + 16, y + 28);
  const order = [...game.karts].sort((a, b) => a.position - b.position);
  order.forEach((kart, i) => {
    const ry = y + 56 + i * 24;
    if (kart.isPlayer) {
      ctx.fillStyle = "rgba(255,183,3,0.28)";
      roundRect(ctx, x + 8, ry - 17, 204, 22, 6); ctx.fill();
    }
    ctx.fillStyle = kart.driver.color;
    ctx.beginPath(); ctx.arc(x + 24, ry - 6, 8, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#fff8ea"; ctx.font = "bold 16px Verdana, sans-serif";
    ctx.fillText(`${kart.position}. ${kart.driver.name}`, x + 40, ry);
    ctx.font = "14px Verdana, sans-serif"; ctx.textAlign = "right";
    const note = kart.finished ? "FINISH" : kart.item ? WOVEN_ITEMS[kart.item].icon : kart.shield ? "🍃" : "";
    ctx.fillText(note, x + 204, ry);
    ctx.textAlign = "left";
  });
}

function drawItemSlot(ctx, game, view) {
  const player = game.karts[0];
  const x = 18, y = view.h - 138;
  panel(ctx, x, y, 292, 120, 0.78);
  ctx.fillStyle = "#ffd60a"; ctx.font = "bold 15px Verdana, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("ITEM — SPACE TO USE", x + 16, y + 26);
  if (player.item) {
    const item = WOVEN_ITEMS[player.item];
    ctx.font = "52px sans-serif";
    ctx.fillText(item.icon, x + 18, y + 88);
    ctx.fillStyle = item.color; ctx.font = "bold 24px Georgia, serif";
    ctx.fillText(item.name, x + 84, y + 62);
    ctx.fillStyle = "#fff8ea"; ctx.font = "bold 17px Verdana, sans-serif";
    ctx.fillText(item.gloss, x + 84, y + 88);
  } else {
    ctx.fillStyle = "rgba(255,248,234,0.75)"; ctx.font = "bold 20px Verdana, sans-serif";
    ctx.fillText("Drive through a", x + 16, y + 62);
    ctx.fillText("woven basket 🧺", x + 16, y + 90);
  }
}

function drawSailGauge(ctx, game, view) {
  const player = game.karts[0];
  const w = 430, x = view.w / 2 - w / 2, y = view.h - 118;
  panel(ctx, x, y, w, 100, 0.78);
  ctx.fillStyle = "#ffd60a"; ctx.font = "bold 16px Verdana, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("SAIL TRIM — Q / E", x + 18, y + 26);
  ctx.textAlign = "right";
  const drive = player.sailDrive;
  ctx.fillStyle = drive > 0.45 ? "#7bf1a8" : drive < -0.15 ? "#ff8fa3" : "#ffe9b8";
  ctx.font = "bold 19px Verdana, sans-serif";
  ctx.fillText(drive > 0.45 ? "⛵ WIND BOOST!" : drive < -0.15 ? "LUFFING — SLOW" : "SAIL DRAWING", x + w - 18, y + 26);
  // Gauge track with the moving sweet spot and your trim needle.
  const gx = x + 34, gw = w - 68, gy = y + 52;
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  roundRect(ctx, gx, gy, gw, 18, 9); ctx.fill();
  const ideal = idealTrim(player.angle, game.wind);
  const toX = (trim) => gx + ((trim / 1.15) * 0.5 + 0.5) * gw;
  ctx.fillStyle = "#7bf1a8";
  roundRect(ctx, Math.max(gx, Math.min(gx + gw - 100, toX(ideal) - 50)), gy, 100, 18, 9); ctx.fill();
  ctx.fillStyle = "#2b1055"; ctx.font = "bold 12px Verdana, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("SWEET SPOT", Math.max(gx + 50, Math.min(gx + gw - 50, toX(ideal))), gy + 14);
  ctx.fillStyle = "#ffd60a";
  ctx.beginPath();
  ctx.moveTo(toX(player.trim) - 9, gy - 8); ctx.lineTo(toX(player.trim) + 9, gy - 8); ctx.lineTo(toX(player.trim), gy + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(toX(player.trim) - 2.5, gy, 5, 18);
  ctx.fillStyle = "rgba(255,248,234,0.9)"; ctx.font = "bold 15px Verdana, sans-serif"; ctx.textAlign = "left";
  const speed = Math.round(Math.abs(player.forwardSpeed) * 0.42);
  ctx.fillText(`${speed} km/h`, x + 18, y + 92);
  ctx.textAlign = "right";
  ctx.fillText(player.drifting ? `DRIFT ${player.driftTierName || "charging…"}` : "SHIFT = drift boost", x + w - 18, y + 92);
  if (player.driftCharge > 0.05) {
    const tier = DRIFT_TIERS[DRIFT_TIERS.length - 1];
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    roundRect(ctx, gx, y + 76, gw, 7, 4); ctx.fill();
    ctx.fillStyle = player.driftColor || "#4cc9f0";
    roundRect(ctx, gx, y + 76, gw * Math.min(1, player.driftCharge / tier.charge), 7, 4); ctx.fill();
  }
}

function drawMinimap(ctx, game, view) {
  const w = 236, h = 176, x = view.w - w - 18, y = view.h - h - 18;
  panel(ctx, x, y, w, h, 0.66);
  ctx.fillStyle = "#ffd60a"; ctx.font = "bold 14px Verdana, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(game.track.name.toUpperCase(), x + 14, y + 24);
  const sx = (wx) => x + 16 + (wx / 1700) * (w - 32);
  const sy = (wy) => y + 34 + (wy / 1300) * (h - 48);
  ctx.strokeStyle = "rgba(255,233,184,0.9)"; ctx.lineWidth = 5; ctx.lineJoin = "round";
  ctx.beginPath();
  game.line.forEach((p, i) => (i % 6 === 0 ? (i === 0 ? ctx.moveTo(sx(p.x), sy(p.y)) : ctx.lineTo(sx(p.x), sy(p.y))) : null));
  ctx.closePath(); ctx.stroke();
  // Shortcut on the minimap, dashed gold.
  ctx.strokeStyle = "#ffd60a"; ctx.lineWidth = 3; ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(sx(game.shortcut.a.x), sy(game.shortcut.a.y));
  ctx.lineTo(sx(game.shortcut.b.x), sy(game.shortcut.b.y));
  ctx.stroke(); ctx.setLineDash([]);
  for (const kart of game.karts) {
    ctx.fillStyle = kart.driver.color;
    ctx.strokeStyle = kart.isPlayer ? "#fff" : "rgba(0,0,0,0.5)";
    ctx.lineWidth = kart.isPlayer ? 2.5 : 1;
    ctx.beginPath(); ctx.arc(sx(kart.x), sy(kart.y), kart.isPlayer ? 7 : 5, 0, 6.29); ctx.fill(); ctx.stroke();
  }
}

function drawEventFeed(ctx, game, view) {
  ctx.textAlign = "left";
  game.feed.slice(-4).forEach((event, i) => {
    const y = 292 + i * 27;
    ctx.globalAlpha = Math.min(1, event.life);
    ctx.font = "bold 16px Verdana, sans-serif";
    const w = ctx.measureText(event.text).width + 24;
    ctx.fillStyle = "rgba(24,14,44,0.66)";
    roundRect(ctx, 18, y - 19, w, 25, 8); ctx.fill();
    ctx.fillStyle = event.color || "#ffe9b8";
    ctx.fillText(event.text, 30, y);
    ctx.globalAlpha = 1;
  });
}

export function drawCountdown(ctx, game, view) {
  const n = Math.ceil(game.countdown);
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(24,14,44,0.55)";
  roundRect(ctx, view.w / 2 - 330, 150, 660, 138, 22); ctx.fill();
  ctx.strokeStyle = "#ffd60a"; ctx.lineWidth = 3;
  roundRect(ctx, view.w / 2 - 330, 150, 660, 138, 22); ctx.stroke();
  ctx.fillStyle = "#ffe9b8"; ctx.font = "bold 30px Georgia, serif";
  ctx.fillText(`${game.track.name} — 8 karts on the grid`, view.w / 2, 192);
  ctx.fillStyle = "#ffd60a"; ctx.font = "bold 92px Georgia, serif";
  ctx.fillText(game.countdown > 0.35 ? String(Math.max(1, n)) : "GO!", view.w / 2, 278);
  // Cup strip under the countdown.
  const table = sortedCupTable(game.cupTable);
  ctx.font = "bold 18px Verdana, sans-serif"; ctx.fillStyle = "#fff8ea";
  const strip = game.raceIndex === 0
    ? "SENJA CUP · 3 TRACKS · 8 RIVALS · 5 ITEMS · UPGRADES BETWEEN RACES"
    : `CUP: ${table.slice(0, 4).map((r) => `${r.name} ${r.points}`).join(" · ")}`;
  ctx.fillText(strip, view.w / 2, 322);
}

export function drawTitle(ctx, game, view) {
  ctx.fillStyle = "rgba(24,10,48,0.52)";
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd60a"; ctx.font = "bold 84px Georgia, serif";
  ctx.fillText("SENJA GRAND PRIX", view.w / 2, 168);
  ctx.fillStyle = "#ffe9b8"; ctx.font = "italic bold 30px Georgia, serif";
  ctx.fillText("Kart di Atas Awan — karts above the clouds", view.w / 2, 214);
  ctx.font = "bold 25px Verdana, sans-serif"; ctx.fillStyle = "#7bf1a8";
  ctx.fillText("Trim your sail to the shifting dusk wind:", view.w / 2, 268);
  ctx.fillText("every lap the wind turns, and the racing line turns with it.", view.w / 2, 302);
  ctx.fillStyle = "#fff8ea"; ctx.font = "bold 21px Verdana, sans-serif";
  ctx.fillText("3 tracks · 8 rivals · 5 items · cup upgrades · shortcuts", view.w / 2, 348);
  panel(ctx, view.w / 2 - 360, 378, 720, 178, 0.78);
  ctx.fillStyle = "#fff8ea"; ctx.font = "20px Verdana, sans-serif"; ctx.textAlign = "left";
  const lines = [
    "W / ↑ accelerate       S / ↓ brake & reverse",
    "A D / ← → steer        SHIFT drift (release = boost)",
    "Q / E trim your sail  SPACE use item · R reset",
    "P pause · H help · M mute · mouse: hold a side to steer",
  ];
  lines.forEach((line, i) => ctx.fillText(line, view.w / 2 - 322, 420 + i * 36));
  // Start button (also Enter / click).
  const bx = view.w / 2 - 170, by = 592;
  ctx.fillStyle = "#ffb703";
  roundRect(ctx, bx, by, 340, 74, 18); ctx.fill();
  ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 3;
  roundRect(ctx, bx, by, 340, 74, 18); ctx.stroke();
  ctx.fillStyle = "#2b1055"; ctx.font = "bold 34px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("▶ START THE CUP", view.w / 2, by + 49);
  game.buttons = [{ id: "start", x: bx, y: by, w: 340, h: 74 }];
}

export function drawUpgradeChoice(ctx, game, view) {
  ctx.fillStyle = "rgba(24,10,48,0.62)";
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd60a"; ctx.font = "bold 52px Georgia, serif";
  ctx.fillText("CHOOSE 1 OF 3 UPGRADES", view.w / 2, 104);
  ctx.fillStyle = "#ffe9b8"; ctx.font = "bold 23px Verdana, sans-serif";
  const next = game.tracks[game.raceIndex + 1];
  ctx.fillText(`Next: ${next ? next.name : ""} — the wind will turn again. Your kart keeps what you pick.`, view.w / 2, 142);
  game.buttons = [];
  game.upgradeOffer.forEach((upgrade, i) => {
    const x = 92 + i * 386, y = 196, w = 348, h = 330;
    const selected = game.upgradeHover === i;
    ctx.fillStyle = selected ? "rgba(74,44,110,0.96)" : "rgba(34,20,62,0.94)";
    roundRect(ctx, x, y, w, h, 20); ctx.fill();
    ctx.strokeStyle = upgrade.color; ctx.lineWidth = selected ? 6 : 3;
    roundRect(ctx, x, y, w, h, 20); ctx.stroke();
    ctx.font = "76px sans-serif";
    ctx.fillText(upgrade.icon, x + w / 2, y + 104);
    ctx.fillStyle = upgrade.color; ctx.font = "bold 30px Georgia, serif";
    wrapText(ctx, upgrade.name, x + w / 2, y + 158, w - 36, 34);
    ctx.fillStyle = "#7bf1a8"; ctx.font = "bold 22px Verdana, sans-serif";
    wrapText(ctx, "▲ " + upgrade.effect, x + w / 2, y + 232, w - 40, 28);
    ctx.fillStyle = "#ff8fa3"; ctx.font = "bold 20px Verdana, sans-serif";
    wrapText(ctx, "▼ " + upgrade.cost, x + w / 2, y + 282, w - 40, 26);
    ctx.fillStyle = "#fff8ea"; ctx.font = "bold 19px Verdana, sans-serif";
    ctx.fillText(`Press ${i + 1} or click`, x + w / 2, y + h - 18);
    game.buttons.push({ id: `upgrade-${i}`, x, y, w, h });
  });
  drawCupStrip(ctx, game, view, 544);
}

export function drawCupStrip(ctx, game, view, y) {
  const table = sortedCupTable(game.cupTable);
  panel(ctx, 92, y, view.w - 184, 178, 0.82);
  ctx.fillStyle = "#ffd60a"; ctx.font = "bold 24px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillText("🏆 SENJA CUP STANDINGS", 122, y + 40);
  table.forEach((row, i) => {
    const col = i < 4 ? 0 : 1;
    const rx = 122 + col * 540;
    const ry = y + 78 + (i % 4) * 28;
    ctx.fillStyle = row.color;
    ctx.beginPath(); ctx.arc(rx + 9, ry - 6, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = row.index === 0 ? "#ffd60a" : "#fff8ea";
    ctx.font = "bold 20px Verdana, sans-serif";
    ctx.fillText(`${i + 1}. ${row.name} — ${row.points} pts`, rx + 28, ry);
  });
}

export function drawFinish(ctx, game, view) {
  ctx.fillStyle = "rgba(24,10,48,0.58)";
  ctx.fillRect(0, 0, view.w, view.h);
  const player = game.karts[0];
  const finalRace = game.raceIndex >= 2;
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd60a"; ctx.font = "bold 62px Georgia, serif";
  ctx.fillText(finalRace ? "🏆 SENJA CUP FINAL" : `FINISH — ${ordinal(player.position)} OF 8`, view.w / 2, 102);
  ctx.fillStyle = "#ffe9b8"; ctx.font = "bold 24px Verdana, sans-serif";
  ctx.fillText(
    `Your time ${formatRaceTime(player.finishTime || game.raceTime)} · best lap ${formatRaceTime(player.bestLap)} · wind boosts ${player.windBoosts} · items used ${player.itemsUsed}`,
    view.w / 2, 142,
  );
  // Podium of woven steps with the top 3 karts' colours.
  const order = [...game.karts].sort((a, b) => a.position - b.position);
  const heights = [150, 104, 76];
  const places = [1, 0, 2];
  places.forEach((place, slot) => {
    const kart = order[place];
    if (!kart) return;
    const x = view.w / 2 - 330 + slot * 230;
    const top = 470 - heights[place];
    ctx.fillStyle = ["#c98f2e", "#9aa5b1", "#b07d3c"][place];
    roundRect(ctx, x, top, 200, heights[place], 10); ctx.fill();
    ctx.fillStyle = kart.driver.color;
    roundRect(ctx, x + 34, top - 78, 132, 52, 26); ctx.fill();
    ctx.strokeStyle = "#fff8ea"; ctx.lineWidth = 3;
    roundRect(ctx, x + 34, top - 78, 132, 52, 26); ctx.stroke();
    ctx.fillStyle = "#fff8ea"; ctx.font = "bold 27px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(kart.driver.name, x + 100, top - 42);
    ctx.font = "44px sans-serif";
    ctx.fillText(["🥇", "🥈", "🥉"][place], x + 100, top + 50);
    ctx.fillStyle = "#2b1055"; ctx.font = "bold 21px Verdana, sans-serif";
    ctx.fillText(`${ordinal(place + 1)} · +${[15, 12, 10][place]} pts`, x + 100, top + Math.min(92, heights[place] - 12));
  });
  drawCupStrip(ctx, game, view, 496);
  const bx = view.w / 2 - 250, by = 692;
  ctx.fillStyle = "#ffb703";
  roundRect(ctx, bx, by, 500, 68, 18); ctx.fill();
  ctx.fillStyle = "#2b1055"; ctx.font = "bold 30px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText(finalRace ? "↻ RACE THE CUP AGAIN" : "▶ CHOOSE YOUR UPGRADE", view.w / 2, by + 45);
  game.buttons = [{ id: finalRace ? "restart-cup" : "to-upgrade", x: bx, y: by, w: 500, h: 68 }];
}

export function drawPauseHelp(ctx, game, view) {
  ctx.fillStyle = "rgba(18,8,38,0.72)";
  ctx.fillRect(0, 0, view.w, view.h);
  panel(ctx, view.w / 2 - 400, 130, 800, 540, 0.92);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd60a"; ctx.font = "bold 48px Georgia, serif";
  ctx.fillText(game.phase === "pause" ? "PAUSED" : "HOW TO SAIL-RACE", view.w / 2, 198);
  ctx.fillStyle = "#fff8ea"; ctx.font = "21px Verdana, sans-serif"; ctx.textAlign = "left";
  const lines = [
    "⛵ THE WIND: it turns every lap. Trim with Q/E so the needle",
    "    sits in the green sweet spot — a broad reach boosts you,",
    "    a headwind luffs your sail and slows you down.",
    "🌀 DRIFT: hold SHIFT steering into a corner; sparks go blue,",
    "    gold, then Senja flame. Release for the mini-boost.",
    "🧺 ITEMS: baskets give 5 items. The further back you are,",
    "    the stronger the comeback item you draw.",
    "🌉 SHORTCUT: the plank bridge (gold dashes on the minimap)",
    "    is fast only when the wind favours it — gamble wisely.",
    "🏆 CUP: 3 tracks, points each race, choose 1 of 3 upgrades",
    "    between races. R reset · P pause · M mute · SPACE item.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, view.w / 2 - 356, 252 + i * 36));
  ctx.textAlign = "center"; ctx.fillStyle = "#ffe9b8"; ctx.font = "bold 21px Verdana, sans-serif";
  ctx.fillText("Press P / Esc / H to return", view.w / 2, 640);
}

function wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "", yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, cx, yy);
      line = word; yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, cx, yy);
  return yy;
}

export function ordinal(n) {
  return n + (["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : Math.min(n % 10, 4)] || "th");
}
