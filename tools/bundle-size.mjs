#!/usr/bin/env node
/**
 * bundle-size.mjs
 * ---------------------------------------------------------------------------
 * Measures what the package costs an application, and keeps the figures the
 * package README quotes honest.
 *
 *   node tools/bundle-size.mjs [--max-gzip <bytes>]
 *
 * It reads the published ES module from the build output and reports:
 *
 *   - the file as published, documentation comments included;
 *   - the whole package as an application ships it: bundled, minified
 *     (esbuild) and gzipped;
 *   - the same for an application that imports only part of the package, which
 *     shows what tree-shaking leaves out.
 *
 * Angular, RxJS and tslib are not counted: an Angular application has them
 * already. The minifier is the esbuild that Angular's application builder
 * depends on, so the figures are what an application built with it ships.
 *
 * With --max-gzip the run fails when the whole package, minified and gzipped,
 * is larger than that many bytes. The `package-check` target passes the
 * budget, so a change that outgrows the figure in the README fails CI.
 *
 * Needs the library's build output: run "nx build ngx-i18n-routes" first.
 * ---------------------------------------------------------------------------
 */

import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

// esbuild is not a dependency of this workspace. It is resolved from
// `@angular/build`, which depends on it, wherever npm has put it.
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('@angular/build/package.json'))('esbuild');

const PACKAGE_NAME = 'ngx-i18n-routes';

const workspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publishedModule = resolve(
  workspaceRoot,
  'dist',
  'packages',
  PACKAGE_NAME,
  'fesm2022',
  `${PACKAGE_NAME}.mjs`,
);

const budget = readBudget(process.argv.slice(2));

if (!existsSync(publishedModule)) {
  fail(
    `No build output at ${relative(workspaceRoot, publishedModule)}. Run "nx build ${PACKAGE_NAME}" first.`,
  );
}

const published = readFileSync(publishedModule);
const whole = await shippedBy(`export * from '${PACKAGE_NAME}';`);
const rows = [
  ['The file as published, with its comments', published.length, gzipped(published)],
  ['The whole package, minified', whole.length, gzipped(whole)],
  ...(await Promise.all(
    [
      ['Setup and link pipe only', 'createLocalizedRouting, LocalizedRoutePipe'],
      [
        '  with the route announcer',
        'createLocalizedRouting, LocalizedRoutePipe, provideLocalizedRouteAnnouncer',
      ],
      [
        '  with cookie persistence',
        'createLocalizedRouting, LocalizedRoutePipe, cookiePersistence',
      ],
    ].map(async ([label, names]) => {
      const code = await shippedBy(`export { ${names} } from '${PACKAGE_NAME}';`);
      return [label, code.length, gzipped(code)];
    }),
  )),
];

const width = Math.max(...rows.map(([label]) => label.length));
console.log(`${''.padEnd(width)}  ${'bytes'.padStart(8)}  ${'gzipped'.padStart(8)}`);
for (const [label, bytes, gzip] of rows) {
  console.log(`${label.padEnd(width)}  ${String(bytes).padStart(8)}  ${String(gzip).padStart(8)}`);
}

if (budget !== null) {
  const actual = gzipped(whole);
  if (actual > budget) {
    fail(
      `\nThe whole package is ${actual} bytes minified and gzipped, over the budget of ${budget}.\n` +
        'If the growth is intended, raise the budget in the package-check target and correct the\n' +
        "figures in the package README's size paragraph.",
    );
  }
  console.log(`\nWithin the budget of ${budget} bytes minified and gzipped.`);
}

// ---------------------------------------------------------------------------

/**
 * The code an application would ship for `entry`: bundled with the published
 * module, tree-shaken and minified, with what the application already has left
 * out.
 */
async function shippedBy(entry) {
  const result = await build({
    stdin: { contents: entry, resolveDir: workspaceRoot, loader: 'js' },
    alias: { [PACKAGE_NAME]: publishedModule },
    external: ['@angular/*', 'rxjs', 'rxjs/*', 'tslib'],
    bundle: true,
    format: 'esm',
    minify: true,
    treeShaking: true,
    legalComments: 'none',
    write: false,
    logLevel: 'silent',
  });
  return Buffer.from(result.outputFiles[0].contents);
}

function gzipped(buffer) {
  return gzipSync(buffer, { level: 9 }).length;
}

function readBudget(args) {
  if (args.length === 0) {
    return null;
  }
  const bytes = Number(args[1]);
  if (args.length !== 2 || args[0] !== '--max-gzip' || !Number.isInteger(bytes) || bytes <= 0) {
    fail('Usage: node tools/bundle-size.mjs [--max-gzip <bytes>]');
  }
  return bytes;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
