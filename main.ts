// SENJA GRAND PRIX — trim your sail to the shifting dusk wind: every lap
// the wind turns, and the racing line turns with it. 3 tracks, 8 rivals,
// 5 items, cup upgrades. This program (Node 22, standard library only)
// hands the game in: it copies game/ and screenshots/ from beside this
// file to /output and writes /output/dossier.json with the vendored
// make.fun library. Deterministic: two runs write identical bytes, and it
// never deletes its output folder.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync, openSync, readSync, closeSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Senja Grand Prix dossier written to', join(out, 'dossier.json'));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('dossier refused:', err.message);
  console.error(refusalHints(out));
  process.exitCode = 1;
}

// Plain-language hints for the common dossier refusals, measured locally so
// a failed hand-in can be fixed without guessing.
function refusalHints(root: string): string {
  const hints: string[] = [];
  const shotsDir = join(root, 'screenshots');
  const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')) : [];
  if (shots.length < 3 || shots.length > DOSSIER_MAX_IMAGES) {
    hints.push(`screenshots: ${shots.length} files, need 3 to ${DOSSIER_MAX_IMAGES}`);
  }
  for (const name of shots) {
    const path = join(shotsDir, name);
    const size = lstatSync(path).size;
    if (size > caps.screenshots.max_bytes) hints.push(`screenshots/${name}: ${size} bytes over the 256 KiB cap`);
    const fd = openSync(path, 'r');
    const head = Buffer.alloc(8);
    readSync(fd, head, 0, 8, 0);
    closeSync(fd);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8;
    const isPng = head[0] === 0x89 && head[1] === 0x50;
    if (!isJpeg && !isPng) hints.push(`screenshots/${name}: not a JPEG or PNG`);
  }
  const indexPath = join(root, 'game', 'index.html');
  if (!existsSync(indexPath)) hints.push('game/index.html is missing');
  else if (lstatSync(indexPath).size > INDEX_HTML_MAX_BYTES) hints.push('game/index.html over the 1 MiB cap');
  hints.push(`caps: dossier ${DOSSIER_MAX_BYTES} bytes, game path ${GAME_PATH_MAX_BYTES} bytes`);
  return hints.join('\n');
}
