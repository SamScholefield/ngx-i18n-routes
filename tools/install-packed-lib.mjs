#!/usr/bin/env node
/**
 * install-packed-lib.mjs
 * ---------------------------------------------------------------------------
 * The "install check": puts the BUILT library into node_modules exactly the way
 * a consumer gets it — `npm pack` the build output, then `npm install` the
 * tarball — so the demo app exercises the published artefact (its `exports`
 * map, peer dependencies and FESM bundle), never the library's source.
 *
 * It installs with `--no-save`, so neither package.json nor package-lock.json
 * ever references a locally built tarball. That is what keeps a fresh clone
 * installable: `npm ci` needs nothing from the gitignored `dist/`.
 *
 * Run by the `test-app:install-lib` Nx target (after `ngx-i18n-routes:build`),
 * which `build`, `serve` and `test` of the demo app depend on. It is a no-op
 * when the installed copy already matches the build output, and it repairs
 * itself after a plain `npm install` prunes the unsaved package.
 * ---------------------------------------------------------------------------
 */

import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PACKAGE_NAME = 'ngx-i18n-routes';

const workspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const buildOutput = join(workspaceRoot, 'dist', 'packages', PACKAGE_NAME);
const installedPackage = join(workspaceRoot, 'node_modules', PACKAGE_NAME);
// Lives inside the installed package, so it disappears whenever npm removes or
// replaces that folder — which is exactly when a reinstall is needed.
const stampFile = join(installedPackage, '.install-check');
const packDestination = join(workspaceRoot, 'tmp', 'install-check');

if (!existsSync(join(buildOutput, 'package.json'))) {
  console.error(
    `No build output at ${relative(workspaceRoot, buildOutput)}. ` +
      `Run "nx build ${PACKAGE_NAME}" first (the install-lib target does this for you).`,
  );
  process.exit(1);
}

const buildHash = hashDirectory(buildOutput);

if (existsSync(stampFile) && readFileSync(stampFile, 'utf8') === buildHash) {
  console.log(`${PACKAGE_NAME}: installed copy already matches the build output.`);
  process.exit(0);
}

// Pack outside dist/ so the publishable folder never collects stray tarballs.
rmSync(packDestination, { recursive: true, force: true });
mkdirSync(packDestination, { recursive: true });
try {
  execSync(`npm pack --pack-destination "${packDestination}"`, { cwd: buildOutput, stdio: 'pipe' });
} catch (error) {
  // Quiet on success (npm lists every packed file); show everything on failure.
  process.stderr.write(error.stderr ?? '');
  process.exit(1);
}

// Read the name back instead of assuming it, so a version bump needs no edit here.
const tarballs = readdirSync(packDestination).filter((file) => file.endsWith('.tgz'));
if (tarballs.length !== 1) {
  console.error(`Expected exactly one tarball in ${packDestination}, found ${tarballs.length}.`);
  process.exit(1);
}
const tarball = join(packDestination, tarballs[0]);

// A real `npm install`, so npm resolves the package's peer dependencies against
// the workspace: a peer range the workspace cannot satisfy fails here.
execSync(`npm install --no-save --no-audit --no-fund "${tarball}"`, {
  cwd: workspaceRoot,
  stdio: 'inherit',
});

writeFileSync(stampFile, buildHash);
console.log(`${PACKAGE_NAME}: installed ${tarballs[0]} into node_modules.`);

/**
 * Content hash of a directory tree (relative paths + file bytes), ignoring
 * anything that is not part of the build output proper.
 */
function hashDirectory(directory) {
  const hash = createHash('sha256');
  for (const file of listFiles(directory)) {
    hash.update(relative(directory, file).split(sep).join('/'));
    hash.update('\0');
    hash.update(readFileSync(file));
    hash.update('\0');
  }
  return hash.digest('hex');
}

function listFiles(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.endsWith('.tgz')) {
      continue;
    }
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(path));
    } else if (entry.isFile()) {
      files.push(path);
    }
  }
  return files.sort();
}
