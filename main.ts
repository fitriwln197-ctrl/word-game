// FuseWords entry point (Node 22, standard library only).
//
// Stages this entry for the make.fun judge: the game in game/ and the
// screenshots in screenshots/ are copied into the output directory, then
// dossier.json is written there — the summary buildDossier derives from the
// staged files. The output directory is MAKEFUN_OUTPUT_DIR, or /output.
// Try it locally with:
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// The scorer's limits (see the kit's reference/gate.json): four screenshots
// at most, each no bigger than 256 KiB; game/ holds at most 993 files
// totalling 48 MiB, with no path longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stage(root: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  cpSync(join(root, 'game'), join(dest, 'game'), { recursive: true });
  mkdirSync(join(dest, 'screenshots'), { recursive: true });
  const shots = join(root, 'screenshots');
  if (existsSync(shots)) cpSync(shots, join(dest, 'screenshots'), { recursive: true });
}

function main(): void {
  const root = fileURLToPath(new URL('.', import.meta.url));
  const dest = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  stage(root, dest);
  try {
    writeFileSync(join(dest, 'dossier.json'), buildDossier(dest, caps));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
