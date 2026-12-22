// Sunset rendering: a floating-island circuit over a sparkling sea, woven
// boost mats, bobbing item baskets, palms leaning with the wind, a checkered
// gantry, and eight sail-karts distinct by colour with readable name tags.

export function makeTrackPaths(line) {
  const path = new Path2D();
  line.forEach((p, i) => (i === 0 ? path.moveTo(p.x, p.y) : path.lineTo(p.x, p.y)));
  path.closePath();
  return path;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawWorld(ctx, game, view) {
  const { track, line, decor, time } = game;
  const cam = game.camera;
  // Sea and sunset sky wash.
  const sea = ctx.createLinearGradient(0, 0, 0, view.h);
  sea.addColorStop(0, track.sky[0]);
  sea.addColorStop(0.45, track.sea);
  sea.addColorStop(1, "#0b3550");
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, view.w, view.h);
  // Sun low over the water, top-left, with a glitter path.
  const sunX = 150 - (cam.x % 40), sunY = 92;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, "rgba(255,214,120,0.95)");
  glow.addColorStop(0.25, "rgba(255,150,80,0.45)");
  glow.addColorStop(1, "rgba(255,120,80,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.fillStyle = "#ffe3a3";
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 6.29); ctx.fill();

  ctx.save();
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(game.zoom || 1, game.zoom || 1);
  ctx.translate(-cam.x, -cam.y);

  // Sea sparkle + boats (world space, seeded positions).
  ctx.fillStyle = "rgba(255,220,160,0.5)";
  for (let i = 0; i < 130; i++) {
    const x = ((i * 173) % 1750) + Math.sin(time * 1.4 + i) * 4;
    const y = ((i * 291) % 1350);
    if (x > cam.x - 720 && x < cam.x + 720 && y > cam.y - 480 && y < cam.y + 480) {
      ctx.fillRect(x, y, 9 + (i % 4) * 4, 2);
    }
  }
  for (const boat of decor.boats) drawBoat(ctx, boat, time);

  const path = game.trackPath;
  // Floating island: shadow, sand rim, grass, road with clear pale edges.
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(4,20,36,0.45)";
  ctx.lineWidth = track.width + 168;
  ctx.save(); ctx.translate(0, 26); ctx.stroke(path); ctx.restore();
  ctx.strokeStyle = track.sand; ctx.lineWidth = track.width + 150; ctx.stroke(path);
  ctx.strokeStyle = track.grass; ctx.lineWidth = track.width + 88; ctx.stroke(path);
  // Grass mowing bands.
  ctx.strokeStyle = "rgba(255,255,255,0.06)"; ctx.lineWidth = track.width + 88;
  ctx.setLineDash([70, 70]); ctx.stroke(path); ctx.setLineDash([]);
  ctx.strokeStyle = track.roadEdge; ctx.lineWidth = track.width + 12; ctx.stroke(path);
  // Red-white kerb ticks on the edge.
  ctx.strokeStyle = "#d64545"; ctx.lineWidth = track.width + 12;
  ctx.setLineDash([26, 26]); ctx.stroke(path); ctx.setLineDash([]);
  ctx.strokeStyle = track.road; ctx.lineWidth = track.width; ctx.stroke(path);
  // Worn racing line + centre dashes.
  ctx.strokeStyle = "rgba(0,0,0,0.16)"; ctx.lineWidth = track.width * 0.52; ctx.stroke(path);
  ctx.strokeStyle = "rgba(255,240,200,0.55)"; ctx.lineWidth = 4;
  ctx.setLineDash([30, 34]); ctx.stroke(path); ctx.setLineDash([]);

  drawShortcut(ctx, game);
  drawBoostPads(ctx, game);
  drawStartGantry(ctx, game);
  drawFeature(ctx, game);
  for (const rock of decor.rocks) {
    ctx.fillStyle = "#8d8577";
    ctx.beginPath(); ctx.ellipse(rock.x, rock.y, rock.r, rock.r * 0.7, 0.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath(); ctx.ellipse(rock.x - rock.r * 0.3, rock.y - rock.r * 0.25, rock.r * 0.5, rock.r * 0.3, 0.4, 0, 6.29); ctx.fill();
  }
  for (const lamp of decor.lanterns) drawLantern(ctx, lamp, time);
  for (const palm of decor.palms) drawPalm(ctx, palm, game.wind, time);
  for (const husk of game.husks) drawHusk(ctx, husk);
  for (const anchor of game.anchors) drawAnchor(ctx, anchor);
  for (const trail of game.chiliTrails) {
    ctx.fillStyle = `rgba(255,70,40,${0.35 * Math.min(1, trail.life)})`;
    ctx.beginPath(); ctx.ellipse(trail.x, trail.y, 20, 13, trail.angle, 0, 6.29); ctx.fill();
    ctx.font = "16px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("🌶", trail.x, trail.y + 5);
  }
  // Skid marks.
  ctx.strokeStyle = "rgba(20,16,24,0.5)"; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (const skid of game.skids) {
    ctx.globalAlpha = Math.min(0.7, skid.life / 4);
    ctx.beginPath(); ctx.moveTo(skid.x1, skid.y1); ctx.lineTo(skid.x2, skid.y2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const crate of game.crates) if (crate.taken <= 0) drawItemCrate(ctx, crate, time);
  const sorted = [...game.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) drawSailKart(ctx, kart, game, time);
  drawParticles(ctx, game);
  ctx.restore();

  // Warm sunset vignette over everything.
  const vig = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
  vig.addColorStop(0, "rgba(255,140,60,0)");
  vig.addColorStop(1, "rgba(43,16,85,0.34)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, view.w, view.h);
}

function drawBoat(ctx, boat, time) {
  ctx.save();
  ctx.translate(boat.x, boat.y + Math.sin(time + boat.a) * 3);
  ctx.rotate(boat.a);
  ctx.fillStyle = "#7a4a2b";
  ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(26, 0); ctx.lineTo(16, 11); ctx.lineTo(-16, 11); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#5b3a1e"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
  ctx.fillStyle = boat.hue > 0.5 ? "#fff3d6" : "#ffd6a5";
  ctx.beginPath(); ctx.moveTo(2, -33); ctx.lineTo(2, -4); ctx.lineTo(20, -4); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawShortcut(ctx, game) {
  const { a, b } = game.shortcut;
  ctx.save();
  ctx.strokeStyle = "rgba(90,58,32,0.9)";
  ctx.lineWidth = 52; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.strokeStyle = "#a9743f"; ctx.lineWidth = 44;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  // Planks + rope rails.
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  const nx = -dy / len, ny = dx / len;
  ctx.strokeStyle = "rgba(70,44,22,0.65)"; ctx.lineWidth = 4;
  for (let d = 14; d < len; d += 26) {
    const x = a.x + (dx * d) / len, y = a.y + (dy * d) / len;
    ctx.beginPath(); ctx.moveTo(x + nx * 21, y + ny * 21); ctx.lineTo(x - nx * 21, y - ny * 21); ctx.stroke();
  }
  ctx.strokeStyle = "#e8d5a8"; ctx.lineWidth = 3;
  for (const side of [-24, 24]) {
    ctx.beginPath(); ctx.moveTo(a.x + nx * side, a.y + ny * side); ctx.lineTo(b.x + nx * side, b.y + ny * side); ctx.stroke();
  }
  ctx.restore();
}

function drawBoostPads(ctx, game) {
  for (const pad of game.boostPads) {
    ctx.save();
    ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
    const pulse = 0.75 + Math.sin(game.time * 6 + pad.f * 40) * 0.25;
    ctx.fillStyle = `rgba(255,180,40,${0.55 * pulse})`;
    roundRect(ctx, -30, -pad.width / 2, 60, pad.width, 8); ctx.fill();
    ctx.fillStyle = "#fff3c4";
    for (const off of [-16, 2]) {
      ctx.beginPath();
      ctx.moveTo(off, -pad.width * 0.32); ctx.lineTo(off + 16, 0); ctx.lineTo(off, pad.width * 0.32);
      ctx.lineTo(off + 7, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}

function drawStartGantry(ctx, game) {
  const p = game.line[0];
  const angle = Math.atan2(p.ty, p.tx);
  ctx.save();
  ctx.translate(p.x, p.y); ctx.rotate(angle);
  const w = game.track.width;
  // Checkered start line across the road.
  const cell = w / 8;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 ? "#14101c" : "#fff8ea";
    ctx.fillRect(-cell / 2 + r * cell - cell / 2, -w / 2 + c * cell, cell, cell);
  }
  // Gantry posts + banner with lanterns.
  ctx.fillStyle = "#6b4226";
  ctx.fillRect(-7, -w / 2 - 34, 14, 40);
  ctx.fillRect(-7, w / 2 - 6, 14, 40);
  ctx.fillStyle = "#2b1055";
  roundRect(ctx, -16, -w / 2 - 30, 32, w + 60, 8); ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3;
  roundRect(ctx, -16, -w / 2 - 30, 32, w + 60, 8); ctx.stroke();
  ctx.save();
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = "#ffe9b8";
  ctx.font = "bold 25px Georgia, serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("★ SENJA GRAND PRIX ★", 0, 0);
  ctx.restore();
  for (let i = -3; i <= 3; i++) {
    const y = i * (w / 6.4);
    ctx.fillStyle = i % 2 ? "#ff9e4f" : "#ffd166";
    ctx.beginPath(); ctx.arc(24, y, 7, 0, 6.29); ctx.fill();
    ctx.fillStyle = "rgba(255,190,90,0.35)";
    ctx.beginPath(); ctx.arc(24, y, 15, 0, 6.29); ctx.fill();
  }
  ctx.restore();
  // Painted grid slots behind the line.
  ctx.save();
  ctx.strokeStyle = "rgba(255,248,234,0.75)"; ctx.lineWidth = 3;
  for (const slot of game.gridSlots) {
    ctx.save(); ctx.translate(slot.x, slot.y); ctx.rotate(slot.angle);
    ctx.strokeRect(-24, -17, 48, 34);
    ctx.restore();
  }
  ctx.restore();
}

function drawFeature(ctx, game) {
  const { track, line } = game;
  if (track.feature === "lighthouse") {
    const p = line[Math.floor(line.length * 0.78)];
    const x = p.x + p.nx * 190, y = p.y + p.ny * 190;
    ctx.save(); ctx.translate(x, y);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "#e63946" : "#fff8ea";
      ctx.fillRect(-20 + i * 2, -i * 34 - 34, 40 - i * 4, 34);
    }
    ctx.fillStyle = "#2b1055"; ctx.fillRect(-16, -196, 32, 26);
    const beam = ctx.createRadialGradient(0, -183, 2, 0, -183, 150);
    beam.addColorStop(0, "rgba(255,240,180,0.9)"); beam.addColorStop(1, "rgba(255,240,180,0)");
    ctx.fillStyle = beam; ctx.beginPath(); ctx.arc(0, -183, 150, 0, 6.29); ctx.fill();
    ctx.restore();
  } else if (track.feature === "tunnel") {
    const p = line[Math.floor(line.length * 0.5)];
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.fillStyle = "#4a3220";
    ctx.beginPath(); ctx.ellipse(0, 0, 120, 92, Math.atan2(p.ty, p.tx), 0, 6.29); ctx.fill();
    ctx.fillStyle = "#2f6b3a";
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.28;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 105, Math.sin(a) * 78, 34, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = "#17110d";
    ctx.beginPath(); ctx.ellipse(0, 0, 66, 52, Math.atan2(p.ty, p.tx), 0, 6.29); ctx.fill();
    ctx.fillStyle = "#ffe9b8"; ctx.font = "bold 17px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText("BERINGIN TUNNEL", 0, -104);
    ctx.restore();
  } else {
    const p = line[Math.floor(line.length * 0.36)];
    ctx.save(); ctx.translate(p.x + p.nx * 170, p.y + p.ny * 170);
    ctx.fillStyle = "#6b4226"; ctx.fillRect(-8, -70, 16, 110);
    ctx.fillStyle = "#fff3d6";
    ctx.beginPath(); ctx.moveTo(0, -118); ctx.lineTo(0, -40); ctx.lineTo(52, -40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e63946"; ctx.font = "bold 15px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText("WIND", 14, -58);
    ctx.restore();
  }
}

function drawPalm(ctx, palm, wind, time) {
  const lean = Math.cos(wind.angle) * 14 * wind.strength + Math.sin(time * 1.3 + palm.x) * 2;
  ctx.save(); ctx.translate(palm.x, palm.y); ctx.scale(palm.s, palm.s);
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath(); ctx.ellipse(10, 8, 26, 9, 0.4, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(lean * 0.4, -26, lean, -48); ctx.stroke();
  ctx.strokeStyle = "#2e7d46"; ctx.lineWidth = 5;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28 + palm.lean;
    ctx.beginPath();
    ctx.moveTo(lean, -48);
    ctx.quadraticCurveTo(lean + Math.cos(a) * 26, -48 + Math.sin(a) * 14 - 10, lean + Math.cos(a) * 42, -48 + Math.sin(a) * 22 + 8);
    ctx.stroke();
  }
  ctx.fillStyle = "#8a5a2b";
  ctx.beginPath(); ctx.arc(lean - 5, -42, 6, 0, 6.29); ctx.arc(lean + 6, -40, 6, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawLantern(ctx, lamp, time) {
  ctx.save(); ctx.translate(lamp.x, lamp.y);
  ctx.strokeStyle = "#5b3a1e"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke();
  const flicker = 0.8 + Math.sin(time * 7 + lamp.x) * 0.2;
  ctx.fillStyle = `rgba(255,180,80,${0.32 * flicker})`;
  ctx.beginPath(); ctx.arc(0, -38, 20, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#ffb35c";
  roundRect(ctx, -8, -48, 16, 20, 6); ctx.fill();
  ctx.fillStyle = "#7a2e1d"; ctx.fillRect(-9, -51, 18, 5);
  ctx.restore();
}

function drawHusk(ctx, husk) {
  ctx.save(); ctx.translate(husk.x, husk.y); ctx.rotate(husk.spin);
  ctx.fillStyle = "#6f4e2e";
  ctx.beginPath(); ctx.ellipse(0, 0, 15, 11, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#4c3319"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-12, -5); ctx.quadraticCurveTo(0, 4, 12, -5); ctx.stroke();
  ctx.restore();
}

function drawAnchor(ctx, anchor) {
  ctx.save(); ctx.translate(anchor.x, anchor.y);
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath(); ctx.ellipse(3, 6, 18, 8, 0, 0, 6.29); ctx.fill();
  ctx.font = "34px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("⚓", 0, 0);
  ctx.restore();
}

export function drawItemCrate(ctx, crate, time) {
  const bob = Math.sin(time * 3 + crate.bob) * 5;
  ctx.save(); ctx.translate(crate.x, crate.y + bob);
  ctx.fillStyle = "rgba(255,209,102,0.4)";
  ctx.beginPath(); ctx.arc(0, 4, 27 + Math.sin(time * 4 + crate.bob) * 3, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#b07d3c";
  roundRect(ctx, -19, -17, 38, 34, 7); ctx.fill();
  ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 3;
  for (const off of [-10, 0, 10]) { ctx.beginPath(); ctx.moveTo(off, -17); ctx.lineTo(off, 17); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-19, -5); ctx.lineTo(19, -5); ctx.moveTo(-19, 7); ctx.lineTo(19, 7); ctx.stroke();
  ctx.fillStyle = "#ffe45e"; ctx.font = "bold 24px Georgia, serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("?", 0, 1);
  ctx.restore();
}

export function drawSailKart(ctx, kart, game, time) {
  const d = kart.driver;
  ctx.save();
  ctx.translate(kart.x, kart.y);
  // Shadow + boost flames / speed lines.
  ctx.fillStyle = "rgba(10,8,20,0.38)";
  ctx.beginPath(); ctx.ellipse(4, 12, 30, 13, kart.angle, 0, 6.29); ctx.fill();
  ctx.rotate(kart.angle);
  if (kart.boost > 0) {
    const flame = 26 + Math.sin(time * 40 + kart.index) * 9;
    const grad = ctx.createLinearGradient(-24, 0, -24 - flame * 1.7, 0);
    grad.addColorStop(0, kart.boostKind === "sambal" ? "#ff5d47" : "#ffd60a");
    grad.addColorStop(1, "rgba(255,120,40,0)");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(-22, -10); ctx.lineTo(-24 - flame * 1.7, 0); ctx.lineTo(-22, 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 2;
    for (const off of [-16, 0, 16]) {
      ctx.beginPath(); ctx.moveTo(-30, off); ctx.lineTo(-62 - Math.abs(off), off); ctx.stroke();
    }
  }
  // Wheels.
  ctx.fillStyle = "#1c1826";
  for (const [wx, wy] of [[16, -17], [16, 17], [-16, -18], [-16, 18]]) {
    ctx.save(); ctx.translate(wx, wy);
    if (wx > 0) ctx.rotate(kart.steerVis * 0.45);
    roundRect(ctx, -9, -6, 18, 12, 4); ctx.fill();
    ctx.fillStyle = "#cfc7b8"; ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#1c1826";
    ctx.restore();
  }
  // Wooden hull body with brass trim.
  const body = ctx.createLinearGradient(0, -18, 0, 18);
  body.addColorStop(0, d.color); body.addColorStop(1, shade(d.color, -38));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(30, 0); ctx.quadraticCurveTo(26, -17, 4, -18);
  ctx.lineTo(-22, -15); ctx.quadraticCurveTo(-30, 0, -22, 15);
  ctx.lineTo(4, 18); ctx.quadraticCurveTo(26, 17, 30, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#e9c46a"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "bold 15px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(String(kart.index + 1), 14, 0);
  // Driver helmet + scarf streaming with the wind.
  ctx.fillStyle = d.color;
  ctx.beginPath(); ctx.arc(-6, 0, 11, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#fff8ea";
  ctx.beginPath(); ctx.arc(-6, 0, 11, Math.PI * 0.95, Math.PI * 1.65); ctx.lineTo(-6, 0); ctx.fill();
  ctx.fillStyle = "#2b2b3a";
  ctx.beginPath(); ctx.ellipse(1, 0, 6, 8, 0, 0, 6.29); ctx.fill();
  if (kart.shield) {
    ctx.strokeStyle = "rgba(82,183,136,0.9)"; ctx.lineWidth = 3.5;
    ctx.fillStyle = "rgba(82,183,136,0.16)";
    ctx.beginPath(); ctx.arc(0, 0, 40 + Math.sin(time * 5) * 2, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.font = "20px sans-serif"; ctx.fillText("🍃", 26, -26);
  }
  if (kart.spin > 0) {
    ctx.font = "22px sans-serif";
    ctx.fillText("💫", 0, -42);
  }
  ctx.restore();
  drawUprightSail(ctx, kart, time);
  // Name tag + intent, readable in screenshots.
  if (!kart.isPlayer || game.phase === "countdown" || game.shot) {
    const label = kart.isPlayer ? "YOU" : d.name;
    ctx.font = "bold 15px Verdana, sans-serif";
    const w = ctx.measureText(label).width + 18;
    ctx.fillStyle = kart.isPlayer ? "rgba(255,183,3,0.92)" : "rgba(20,14,36,0.78)";
    roundRect(ctx, kart.x - w / 2, kart.y - 104, w, 22, 8); ctx.fill();
    ctx.fillStyle = kart.isPlayer ? "#2b1055" : "#fff8ea";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, kart.x, kart.y - 92);
    if (kart.intent && game.phase !== "countdown") {
      ctx.font = "bold 11px Verdana, sans-serif";
      ctx.fillStyle = "rgba(255,233,184,0.95)";
      ctx.fillText(kart.intent, kart.x, kart.y - 76);
    }
  }
  if (kart.isPlayer) {
    ctx.fillStyle = "#ffd60a";
    ctx.beginPath();
    const bobY = kart.y - 128 + Math.sin(time * 5) * 3;
    ctx.moveTo(kart.x - 10, bobY); ctx.lineTo(kart.x + 10, bobY); ctx.lineTo(kart.x, bobY + 13);
    ctx.closePath(); ctx.fill();
  }
}


// The woven sail stands upright over the kart and swings with trim, so the
// hook reads at a glance: belly full on a reach, flat and fluttering when
// luffing into a headwind.
function drawUprightSail(ctx, kart, time) {
  const d = kart.driver;
  const mastX = kart.x - 4;
  const baseY = kart.y - 8;
  const topY = kart.y - 76;
  const swing = kart.trim * 30;
  const belly = 10 + Math.max(0, kart.sailDrive) * 20;
  const flutter = kart.sailDrive < -0.12 ? Math.sin(time * 26 + kart.index) * 4 : 0;
  ctx.save();
  // Boom-side sail triangle.
  const grad = ctx.createLinearGradient(mastX, topY, mastX + 46, baseY);
  grad.addColorStop(0, d.sail);
  grad.addColorStop(1, shade(d.sail.startsWith("#") ? d.sail : "#ffffff", -42));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(mastX, topY);
  ctx.quadraticCurveTo(mastX + belly + swing * 0.4, (topY + baseY) / 2, mastX + 40 + swing + flutter, baseY - 4);
  ctx.lineTo(mastX, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = d.color;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Woven stripes + kart number on the sail.
  ctx.strokeStyle = "rgba(120,84,40,0.5)";
  ctx.lineWidth = 2;
  for (const t of [0.3, 0.55, 0.8]) {
    const y = topY + (baseY - topY) * t;
    ctx.beginPath();
    ctx.moveTo(mastX + 2, y);
    ctx.quadraticCurveTo(mastX + belly * t + 8, y + 3, mastX + (40 + swing) * t, y + 6);
    ctx.stroke();
  }
  ctx.fillStyle = d.color;
  ctx.font = "bold 19px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(kart.index + 1), mastX + 15 + swing * 0.35, kart.y - 34);
  // Mast + pennant streaming downwind.
  ctx.strokeStyle = "#6b4226";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(mastX, baseY + 4); ctx.lineTo(mastX, topY - 4); ctx.stroke();
  ctx.fillStyle = d.color;
  ctx.beginPath();
  ctx.moveTo(mastX, topY - 4);
  ctx.lineTo(mastX + 24 + flutter, topY + 2);
  ctx.lineTo(mastX, topY + 9);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function shade(hex, amt) {
  if (!hex.startsWith("#") || hex.length < 7) return hex;
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amt), g = clamp(((n >> 8) & 255) + amt), b = clamp((n & 255) + amt);
  return `rgb(${r},${g},${b})`;
}

export { roundRect };
