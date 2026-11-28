// Gobble Run — The Great Turkey Escape (turkey-run-game-01).
// Submission builder, Node 22+, standard library only. It assembles the
// entry the grader reads: copies this folder's game/ and screenshots/ into
// the output directory and writes dossier.json there using the vendored
// make.fun library. The game itself is plain static files (index.html plus
// its ES modules) that a desktop browser loads offline — no library, no
// network request at play time.
//
// The output directory is /output inside the grader's container. Outside
// it, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Deliberately no cleanup step here: in the grader the output directory is
// a mounted volume, and deleting a mount point — even a recursive forced
// delete — fails synchronously with EBUSY ("Device or resource busy"), which
// aborts the whole program before anything is copied. Creating the
// directory when missing is all that is needed; the grader hands it over
// empty, so there is nothing stale to clear.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
// The screenshots folder is created even when the repo has none, so the
// dossier builder always sees a screenshots directory; when screenshots
// exist they are copied in as-is (the first by name becomes the cover).
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's caps (reference/gate.json). Only text_max_bytes shapes the
// dossier bytes; the rest reject an entry the scorer would reject anyway:
// more than 4 screenshots, or one over 256 KiB; more than 993 files in
// game/, or 48 MiB of game files in total; or a path under game/ longer
// than 1000 bytes. (game/ counts alongside /output's own 1000-entry cap,
// its screenshots/ folder and dossier.json.)
writeFileSync(
  join(outDir, 'dossier.json'),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
