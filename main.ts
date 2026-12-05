// Word Garden — a 90-second anagram game plus a CAT to DOG word ladder.
// Entry program (Node 22, standard library only): the game is this directory's
// game/ folder, plain static files a desktop browser loads offline
// (game/index.html and its JS, no library and no network request), and this
// program hands it in. It copies game/ and screenshots/ from beside this
// file to /output and writes /output/dossier.json, the summary the judge
// reads, with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const gameDir = join(here, 'game');
if (!existsSync(join(gameDir, 'index.html'))) {
  throw new Error('game/index.html is missing: the page a browser opens');
}

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
const shotNames = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.'))
  : [];
if (shotNames.length === 0) {
  throw new Error('screenshots/ holds no image: the first by name is the cover');
}
for (const name of shotNames) {
  if (!/\.(png|jpe?g)$/i.test(name)) {
    throw new Error(`screenshots/${name} is not a PNG or JPEG image`);
  }
}
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
console.log(`Copied ${readdirSync(gameDir).length} game entries and ${shotNames.length} screenshots.`);

// The scorer's own caps: at most 4 screenshots, each at most 256 KiB;
// game/ at most 993 files and 48 MiB in all, and no path over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Word Garden handed in: dossier.json written to ' + out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written: ' + err.message);
  process.exitCode = 1;
}
