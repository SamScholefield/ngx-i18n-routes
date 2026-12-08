#!/usr/bin/env node
/**
 * compat/check.mjs
 * ---------------------------------------------------------------------------
 * The compatibility check: proves the package works on one Angular version.
 *
 *   node tools/compat/check.mjs <angular-version> [--dir <path>]
 *
 * <angular-version> is an exact version ("21.1.0") or an npm range ("22", the
 * newest 22.x). CI runs it for both ends of the range the package declares in
 * its peer dependencies.
 *
 * It sets up a throwaway Angular CLI workspace OUTSIDE this repository, so that
 * nothing can be resolved from the repository's own node_modules by accident,
 * and installs that Angular version there together with the tools that go with
 * it (CLI, ng-packagr, and the TypeScript version they ask for). Then:
 *
 *   1. installs the built library from its packed tarball, as a consumer does.
 *      npm checks the peer dependencies here: a range that excludes this
 *      Angular version fails the install.
 *   2. builds a small consumer app against the installed package, for
 *      production: the Angular compiler of that version has to accept the
 *      published code and its type definitions.
 *   3. runs the consumer app's tests: first without zone.js, then with zone.js
 *      loaded and in charge of change detection.
 *   4. runs the library's own unit tests, compiled from source by that Angular
 *      version, with the library's own configuration files, and without
 *      zone.js, as in this repository.
 *   5. builds the library from source with that version's library builder:
 *      ng-packagr, or `@angular/build:library` where the version has it (Angular
 *      22 does, and reports the ng-packagr builder as deprecated).
 *
 * Needs the library's build output: run "nx build ngx-i18n-routes" first.
 * ---------------------------------------------------------------------------
 */

import { execFileSync, spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PACKAGE_NAME = 'ngx-i18n-routes';
// Marks a directory as one this script made, so that it only ever empties its own.
const MARKER = '.compat-check';

const here = dirname(fileURLToPath(import.meta.url));
const workspaceRoot = resolve(here, '..', '..');
const libraryRoot = join(workspaceRoot, 'packages', PACKAGE_NAME);
const buildOutput = join(workspaceRoot, 'dist', 'packages', PACKAGE_NAME);

const { angular, directory } = readArguments(process.argv.slice(2));

if (!existsSync(join(buildOutput, 'package.json'))) {
  fail(
    `No build output at ${relative(workspaceRoot, buildOutput)}. Run "nx build ${PACKAGE_NAME}" first.`,
  );
}

const workDirectory = prepareDirectory(directory);
console.log(`Compatibility check for Angular ${angular} in ${workDirectory}\n`);

// The fixture workspace, then the library's sources in the same place relative to
// it as in this repository, so its configuration files work unchanged.
cpSync(join(here, 'fixture'), workDirectory, { recursive: true });
cpSync(join(workspaceRoot, 'tsconfig.base.json'), join(workDirectory, 'tsconfig.base.json'));
cpSync(libraryRoot, join(workDirectory, 'packages', PACKAGE_NAME), {
  recursive: true,
  filter: (source) => !source.includes('node_modules'),
});

const tarball = pack(buildOutput, workDirectory);
writeFileSync(
  join(workDirectory, 'package.json'),
  JSON.stringify(manifestFor(angular, tarball), null, 2) + '\n',
);

step('Install (npm checks the peer dependencies)', 'npm', ['install', '--no-audit', '--no-fund']);
printInstalledVersions();

const ng = join(workDirectory, 'node_modules', '.bin', 'ng');
step('Build the consumer app against the installed package', ng, ['build', 'consumer']);
step('Test the consumer app', ng, ['test', 'consumer']);
keepZoneJsOutOfTheLibraryTests();
step("Run the library's unit tests", ng, ['test', PACKAGE_NAME]);
step(`Build the library from source (${chooseLibraryBuilder()})`, ng, ['build', PACKAGE_NAME]);

console.log(`\nAngular ${installedVersion('@angular/core')}: all checks passed.`);

// ---------------------------------------------------------------------------

function readArguments(args) {
  let angular;
  let directory;
  for (let index = 0; index < args.length; index++) {
    if (args[index] === '--dir') {
      directory = args[++index];
    } else if (angular === undefined) {
      angular = args[index];
    } else {
      fail(`Unexpected argument "${args[index]}".`);
    }
  }
  if (!angular || !/^\d+(\.\d+){0,2}$/.test(angular)) {
    fail(
      'Usage: node tools/compat/check.mjs <angular-version> [--dir <path>]\n' +
        '  <angular-version>  an exact version such as 21.1.0, or a major such as 22',
    );
  }
  return { angular, directory };
}

/** A new temporary directory, or the one asked for, emptied if this script made it. */
function prepareDirectory(requested) {
  if (!requested) {
    const created = mkdtempSync(join(tmpdir(), `${PACKAGE_NAME}-compat-`));
    writeFileSync(join(created, MARKER), '');
    return created;
  }

  const target = resolve(requested);
  if (target === workspaceRoot || target.startsWith(workspaceRoot + '/')) {
    fail('--dir has to be outside this repository, or the check could resolve its node_modules.');
  }
  if (existsSync(target) && readdirSync(target).length > 0) {
    if (!existsSync(join(target, MARKER))) {
      fail(`${target} is not empty and was not made by this script. Not touching it.`);
    }
    rmSync(target, { recursive: true, force: true });
  }
  mkdirSync(target, { recursive: true });
  writeFileSync(join(target, MARKER), '');
  return target;
}

/** Packs the build output the way `npm publish` would and returns the tarball's file name. */
function pack(from, to) {
  execFileSync('npm', ['pack', '--pack-destination', to], { cwd: from, stdio: 'pipe' });
  const tarballs = readdirSync(to).filter((file) => file.endsWith('.tgz'));
  if (tarballs.length !== 1) {
    fail(`Expected exactly one tarball in ${to}, found ${tarballs.length}.`);
  }
  return tarballs[0];
}

/**
 * The fixture's package.json for one Angular version.
 *
 * The framework packages get the version asked for. The tools get the same
 * release line: for an exact version, any patch of its minor, because the CLI
 * and ng-packagr do not publish the same patch numbers as the framework.
 * TypeScript is not listed: npm installs the version those tools ask for as a
 * peer dependency, which is the version an app on that Angular would use.
 */
function manifestFor(version, tarballName) {
  const [major, minor, patch] = version.split('.');
  const tools = patch === undefined ? version : `~${major}.${minor}.0`;

  return {
    name: 'compat-fixture',
    version: '0.0.0',
    private: true,
    dependencies: {
      '@angular/common': version,
      '@angular/compiler': version,
      '@angular/core': version,
      '@angular/platform-browser': version,
      '@angular/router': version,
      [PACKAGE_NAME]: `file:./${tarballName}`,
      rxjs: '~7.8.0',
      tslib: '^2.3.0',
    },
    devDependencies: {
      '@angular/build': tools,
      '@angular/cli': tools,
      '@angular/compiler-cli': version,
      // The library's server-rendering tests need it; the consumer app does not.
      '@angular/platform-server': version,
      jsdom: '^27.1.0',
      'ng-packagr': tools,
      vitest: '^4.0.8',
      // The consumer app's tests also run with zone.js. This line of it is in
      // the range every Angular version the package supports asks for.
      'zone.js': '~0.15.0',
    },
  };
}

/**
 * Keeps zone.js out of the library's unit tests, which run without it in this
 * repository.
 *
 * zone.js is installed in the throwaway workspace for the consumer app's
 * tests. Angular 22's test builder loads it into the tests of every project
 * that does not say which polyfills it wants, a library for one, and runs them
 * with zone.js change detection. Its `polyfills` option says "none". Angular
 * 21's test builder has no such option, and loads nothing that was not asked
 * for.
 */
function keepZoneJsOutOfTheLibraryTests() {
  const angularBuild = join('node_modules', '@angular', 'build');
  const { builders } = readJson(join(angularBuild, 'builders.json'));
  const schema = readJson(join(angularBuild, builders['unit-test'].schema));
  if (!('polyfills' in schema.properties)) {
    return;
  }

  const workspace = readJson('angular.json');
  workspace.projects[PACKAGE_NAME].architect.test.options.polyfills = [];
  writeJson('angular.json', workspace);
}

/**
 * Picks the builder the library is built with, and returns its name.
 *
 * The fixture builds with `@angular/build:ng-packagr`, as this repository does
 * today. Angular 22 has a library builder of its own, `@angular/build:library`,
 * and reports the ng-packagr one as deprecated. Where the installed version has
 * the new builder, the library is built with it: that is the builder a
 * workspace on that version is asked to use.
 *
 * The new builder does not read ng-package.json. It takes the entry point from
 * an `exports` field in the library's source package.json, so the copy in the
 * throwaway workspace gets one. The manifest in this repository is not touched.
 */
function chooseLibraryBuilder() {
  const { builders } = readJson(join('node_modules', '@angular', 'build', 'builders.json'));
  if (!('library' in builders)) {
    return '@angular/build:ng-packagr';
  }

  const libraryPath = `packages/${PACKAGE_NAME}`;
  const workspace = readJson('angular.json');
  workspace.projects[PACKAGE_NAME].architect.build = {
    builder: '@angular/build:library',
    options: {
      tsConfig: `${libraryPath}/tsconfig.lib.json`,
      outputPath: `dist/${libraryPath}`,
    },
    configurations: {
      production: { tsConfig: `${libraryPath}/tsconfig.lib.prod.json` },
      development: {},
    },
    defaultConfiguration: 'production',
  };
  writeJson('angular.json', workspace);

  const manifest = readJson(join(libraryPath, 'package.json'));
  manifest.exports = { '.': './src/index.ts' };
  writeJson(join(libraryPath, 'package.json'), manifest);

  return '@angular/build:library';
}

/** Reads a JSON file of the throwaway workspace. */
function readJson(path) {
  return JSON.parse(readFileSync(join(workDirectory, path), 'utf8'));
}

function writeJson(path, value) {
  writeFileSync(join(workDirectory, path), JSON.stringify(value, null, 2) + '\n');
}

function step(title, command, args) {
  console.log(`\n=== ${title}\n`);
  const result = spawnSync(command, args, {
    cwd: workDirectory,
    stdio: 'inherit',
    env: { ...process.env, CI: 'true', NG_CLI_ANALYTICS: 'false' },
  });
  if (result.status !== 0) {
    if (command === 'npm') {
      hintAtOldNpm();
    }
    fail(`\nAngular ${angular}: "${title}" failed.`);
  }
}

/**
 * npm before 11.6, which includes every npm 10 (the one Node 22 ships), crashes
 * while resolving a new install of vitest 4.1 ("Cannot read properties of null
 * (reading 'edgesOut')"), with or without this package. npm 11.6 and newer
 * resolve it.
 */
function hintAtOldNpm() {
  const version = execFileSync('npm', ['--version'], { encoding: 'utf8' }).trim();
  const [major, minor] = version.split('.').map(Number);
  if (major < 11 || (major === 11 && minor < 6)) {
    console.error(
      `\nThis ran with npm ${version}. If the error above is npm's own crash and not a ` +
        'dependency conflict, run the check with npm 11.6 or newer (Node 24.8 and later ship it).',
    );
  }
}

function installedVersion(name) {
  const manifest = join(workDirectory, 'node_modules', name, 'package.json');
  return existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')).version : null;
}

function printInstalledVersions() {
  console.log('\nInstalled:');
  for (const name of [
    '@angular/core',
    '@angular/build',
    'ng-packagr',
    'typescript',
    'vitest',
    PACKAGE_NAME,
  ]) {
    const version = installedVersion(name);
    if (!version) {
      fail(`${name} is not installed in ${workDirectory}.`);
    }
    console.log(`  ${name} ${version}`);
  }
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
