# SENJA GRAND PRIX — trim your sail to the shifting dusk wind

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/ALENSALIM/senja-grand-prix-sail-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/ALENSALIM/senja-grand-prix-sail-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

**Kart di Atas Awan** — a sunset archipelago sail-kart racer. Every kart
carries a woven sail, and **every lap the wind turns, so the racing line
turns with it**: trim your sail (Q/E) into the moving sweet spot for a
broad-reach boost, feather it into a headwind, and gamble on the
plank-bridge shortcut only when the wind favours it.

## The cup

- **3 tracks** — Pulau Senja (floating island, rope-bridge hairpin),
  Beringin Tunnel (hollow banyan), Mercusuar Seaside (lighthouse straight)
- **8 karts** — you plus 7 rivals with names and readable intent: Kala the
  aggressor, Sari the item hoarder, Jaka the shortcut gambler, Dewi the
  drift artist, and more
- **3 laps each**, cup points (15-12-10-8-6-4-2-1), live standings tower
- **1-of-3 upgrades** between races — bigger sail, brass keel, light hull,
  storm-trim rigging, chili rudder, lantern guard — each with a real cost
- **5 woven-basket items** — Angin Buritan (tailwind boost), Sambal Sprint
  (chili trail), Perisai Daun (leaf shield), Petir Botol (bottled
  lightning), Jangkar Mini (dropped anchor). The further back you are, the
  stronger the comeback item you draw
- Drift with SHIFT: sparks go blue, gold, then Senja flame; release for
  the mini-boost. Boost mats, coconut husks, off-track sand, wrong-way
  warning, minimap, WebAudio synth (no files, no network)

## Controls

| Key | Action |
|---|---|
| ↑ / W | Accelerate |
| ↓ / S | Brake & reverse |
| ← → / A D | Steer (or hold a mouse side) |
| Q / E | Trim your sail |
| SHIFT | Drift (release = boost) |
| SPACE | Use item |
| R | Reset to the racing line |
| P / Esc | Pause |
| H | Help |
| M | Mute |

## Run it

Open `game/index.html` in a desktop browser — plain static files, no
network. `?demo=1` runs an autopilot race, `?seed=N` reseeds the details,
`?shot=cover|grid|upgrade|finish` stages the four screenshots.

Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies
`game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

Original idea, art, sounds and names. MIT licensed.
