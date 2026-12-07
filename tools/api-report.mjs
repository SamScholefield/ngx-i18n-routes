#!/usr/bin/env node
/**
 * api-report.mjs
 * ---------------------------------------------------------------------------
 * The public-API guard. Everything the package exports is a semver commitment,
 * so the surface must not change by accident.
 *
 * This reads the type definitions the library build produced (what a consumer's
 * compiler actually sees) and writes them down as a report: the exported names,
 * and every declaration without its comments, private members and Angular's
 * generated statics. The report is committed. A build whose report differs from
 * the committed one fails this check, so a change to the surface always shows
 * up as a diff of the report in review.
 *
 *   node tools/api-report.mjs            compare; exit 1 when the surface changed
 *   node tools/api-report.mjs --update   accept the current surface
 *
 * Run by the `ngx-i18n-routes:api-report` Nx target, after the build.
 * ---------------------------------------------------------------------------
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

const PACKAGE_NAME = 'ngx-i18n-routes';

const workspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const typesFile = join(
  workspaceRoot,
  'dist',
  'packages',
  PACKAGE_NAME,
  'types',
  `${PACKAGE_NAME}.d.ts`,
);
const reportFile = join(
  workspaceRoot,
  'packages',
  PACKAGE_NAME,
  'api-report',
  `${PACKAGE_NAME}.api.md`,
);
const update = process.argv.includes('--update');

if (!existsSync(typesFile)) {
  console.error(
    `No type definitions at ${relative(workspaceRoot, typesFile)}. ` +
      `Run "nx build ${PACKAGE_NAME}" first (the api-report target does this for you).`,
  );
  process.exit(1);
}

const report = buildReport(readFileSync(typesFile, 'utf8'));

if (update) {
  mkdirSync(dirname(reportFile), { recursive: true });
  writeFileSync(reportFile, report);
  console.log(`${PACKAGE_NAME}: API report written to ${relative(workspaceRoot, reportFile)}.`);
  process.exit(0);
}

const committed = existsSync(reportFile) ? readFileSync(reportFile, 'utf8') : '';
if (committed === report) {
  console.log(`${PACKAGE_NAME}: the public API matches the committed report.`);
  process.exit(0);
}

console.error(
  `${PACKAGE_NAME}: the public API differs from ${relative(workspaceRoot, reportFile)}.\n` +
    `Lines marked "-" are in the committed report only, lines marked "+" in this build only:\n`,
);
console.error(describeDifference(committed, report));
console.error(
  `\nIf the change is intended, accept it and commit the report:\n` +
    `  npx nx run ${PACKAGE_NAME}:api-report:update\n`,
);
process.exit(1);

/**
 * Turns the bundled type definitions into the report text.
 *
 * @param {string} definitions - Contents of the package's `.d.ts`.
 * @returns {string} The report, as Markdown.
 */
function buildReport(definitions) {
  const source = ts.createSourceFile('api.d.ts', definitions, ts.ScriptTarget.Latest, true);
  const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed });

  const values = new Set();
  const types = new Set();
  const declarations = [];

  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement)) {
      continue;
    }
    if (ts.isExportDeclaration(statement)) {
      if (statement.exportClause === undefined || !ts.isNamedExports(statement.exportClause)) {
        throw new Error(`Unexpected export form: ${statement.getText(source)}`);
      }
      for (const element of statement.exportClause.elements) {
        (statement.isTypeOnly || element.isTypeOnly ? types : values).add(element.name.text);
      }
      continue;
    }
    declarations.push(statement);
  }

  const exported = new Set([...values, ...types]);
  const printed = declarations.map((declaration) => {
    const names = declaredNames(declaration);
    const text = printer.printNode(ts.EmitHint.Unspecified, withoutInternals(declaration), source);
    // A declaration that is not exported is still in the definitions because an
    // exported one refers to it, which makes its shape part of the surface.
    return names.some((name) => exported.has(name))
      ? text
      : `// Not exported; referred to by an exported declaration.\n${text}`;
  });

  return [
    `# Public API of ${PACKAGE_NAME}`,
    '',
    'Generated from the built type definitions by `tools/api-report.mjs`. Do not edit it by hand.',
    'A change to this file is a change to the public API: review it as one. After an intended',
    `change, run \`npx nx run ${PACKAGE_NAME}:api-report:update\` and commit the result.`,
    '',
    '## Exported names',
    '',
    '### Values',
    '',
    ...[...values].sort().map((name) => `- \`${name}\``),
    '',
    '### Types',
    '',
    ...[...types].sort().map((name) => `- \`${name}\``),
    '',
    '## Declarations',
    '',
    'Without comments, private members and the statics the Angular compiler generates.',
    '',
    '```ts',
    printed.join('\n\n'),
    '```',
    '',
  ].join('\n');
}

/**
 * The names a top-level statement declares.
 *
 * @param {ts.Statement} statement
 * @returns {string[]}
 */
function declaredNames(statement) {
  if (ts.isVariableStatement(statement)) {
    return statement.declarationList.declarations.map((declaration) => declaration.name.getText());
  }
  return statement.name ? [statement.name.text] : [];
}

/**
 * A copy of a declaration without what consumers cannot use: private class
 * members and the `ɵ` statics the Angular compiler adds.
 *
 * @param {ts.Statement} statement
 * @returns {ts.Statement}
 */
function withoutInternals(statement) {
  if (!ts.isClassDeclaration(statement)) {
    return statement;
  }
  const members = statement.members.filter((member) => {
    const name = member.name?.getText() ?? '';
    const isPrivate =
      ts.canHaveModifiers(member) &&
      (ts.getModifiers(member) ?? []).some(
        (modifier) => modifier.kind === ts.SyntaxKind.PrivateKeyword,
      );
    return !isPrivate && !name.startsWith('#') && !name.startsWith('ɵ');
  });
  return ts.factory.updateClassDeclaration(
    statement,
    statement.modifiers,
    statement.name,
    statement.typeParameters,
    statement.heritageClauses,
    members,
  );
}

/**
 * A plain listing of the lines two texts do not share.
 *
 * @param {string} before
 * @param {string} after
 * @returns {string}
 */
function describeDifference(before, after) {
  const beforeLines = before.split('\n');
  const afterLines = after.split('\n');
  const inBefore = new Set(beforeLines);
  const inAfter = new Set(afterLines);
  return [
    ...beforeLines.filter((line) => !inAfter.has(line)).map((line) => `- ${line}`),
    ...afterLines.filter((line) => !inBefore.has(line)).map((line) => `+ ${line}`),
  ].join('\n');
}
