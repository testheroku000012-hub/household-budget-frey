// HomeLedger — entrypoint (Node 22, standard library only).
//
// What this file does, in plain terms: it takes the finished site in app/
// (plain HTML/CSS/JS, no build step, no network requests) plus the
// screenshots/ renders, copies them into the grader's output directory,
// and writes /output/dossier.json — the summary the judge reads — using
// the vendored make.fun library. vendor/makefun-frontend.ts is left
// untouched: the scorer requires dossier.json to be byte-for-byte what
// its own copy of that library writes.
//
// Run it outside the grader's container with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Run it locally for a quick look with `node serve.ts` instead
// (that serves app/ on http://localhost:8080; it is dev-only).

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// Bumped whenever this entrypoint changes shape; printed on every run so
// a stale build is easy to spot in logs.
const ENTRYPOINT_VERSION = 'homeledger-entrypoint/2.0.0';

// The scorer's own caps (reference/gate.json). Only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse: more than
// 4 screenshots or one over 256 KiB; more than 993 files and directories
// in app/ or 16 MiB of app files (app/ counts beside /output's own
// 1000-entry cap, its screenshots/ and dossier.json).
const DOSSIER_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
} as const;

interface EntryPaths {
  /** Directory this file lives in (the repo root). */
  repoRoot: string;
  /** Where the graded output goes; /output inside the grader. */
  outputDir: string;
}

function resolvePaths(): EntryPaths {
  return {
    repoRoot: fileURLToPath(new URL('.', import.meta.url)),
    outputDir: process.env.MAKEFUN_OUTPUT_DIR ?? '/output',
  };
}

function prepareOutputDir(outputDir: string): void {
  mkdirSync(outputDir, { recursive: true });
  // The dossier builder expects screenshots/ to exist even when the
  // source folder is missing, so create it up front.
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
}

function copySiteFiles({ repoRoot, outputDir }: EntryPaths): void {
  cpSync(join(repoRoot, 'app'), join(outputDir, 'app'), { recursive: true });

  const shotsSource = join(repoRoot, 'screenshots');
  if (existsSync(shotsSource)) {
    cpSync(shotsSource, join(outputDir, 'screenshots'), { recursive: true });
  }
}

function writeDossier(outputDir: string): void {
  const dossier = buildDossier(outputDir, DOSSIER_LIMITS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
}

function validateOutputDir({ repoRoot, outputDir }: EntryPaths): void {
  if (!outputDir.startsWith('/')) {
    throw new Error(`MAKEFUN_OUTPUT_DIR must be an absolute path, got: ${outputDir}`);
  }
  if (outputDir === repoRoot.replace(/\/$/, '') || outputDir === '/') {
    throw new Error(`refusing to use ${outputDir} as the output directory`);
  }
}

// The site is useless without its shell page; check before copying so a
// half-built repo fails here with a clear message instead of producing a
// dossier for an empty app/.
function assertSitePresent(repoRoot: string): void {
  const shell = join(repoRoot, 'app', 'index.html');
  if (!existsSync(shell)) {
    throw new Error(`site shell missing, expected: ${shell}`);
  }
}

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return total;
}

function main(): void {
  const paths = resolvePaths();
  console.log(`[homeledger] entrypoint ${ENTRYPOINT_VERSION}`);
  console.log(`[homeledger] repo: ${paths.repoRoot}`);
  console.log(`[homeledger] output: ${paths.outputDir}`);

  try {
    validateOutputDir(paths);
    assertSitePresent(paths.repoRoot);

    prepareOutputDir(paths.outputDir);
    copySiteFiles(paths);
    writeDossier(paths.outputDir);

    const appFiles = countFiles(join(paths.outputDir, 'app'));
    console.log(`[homeledger] wrote app/ (${appFiles} files), screenshots/ and dossier.json`);
  } catch (error) {
    console.error(`[homeledger] FAILED: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}

// A short-lived build script has nothing to shut down gracefully, but it
// should still die cleanly if the operator stops it mid-copy rather than
// leaving a half-written output behind without a word.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    console.error(`[homeledger] interrupted (${signal}) — output may be incomplete`);
    process.exit(130);
  });
}

main();
