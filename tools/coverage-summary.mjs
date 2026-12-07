// Prints the library's test coverage as a Markdown table, for the summary page
// of a CI run:
//
//   node tools/coverage-summary.mjs >> "$GITHUB_STEP_SUMMARY"
//
// It reads the report that `nx test ngx-i18n-routes -c coverage` writes and the
// thresholds from the library's project.json. Enforcing the thresholds is the
// test run's job; this only reports, and it never fails.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const project = 'ngx-i18n-routes';
const reportPath = join(workspaceRoot, 'coverage', project, 'coverage-summary.json');
const projectPath = join(workspaceRoot, 'packages', project, 'project.json');

const lines = [`### Test coverage: ${project}`, ''];

if (existsSync(reportPath)) {
  const { total } = JSON.parse(readFileSync(reportPath, 'utf8'));
  const thresholds =
    JSON.parse(readFileSync(projectPath, 'utf8')).targets.test.configurations.coverage
      .coverageThresholds ?? {};

  lines.push('| | Covered | Total | Coverage | Threshold |', '|---|--:|--:|--:|--:|');
  for (const metric of ['statements', 'branches', 'functions', 'lines']) {
    const { covered, total: count, pct } = total[metric];
    const threshold = thresholds[metric];
    const label = metric[0].toUpperCase() + metric.slice(1);
    lines.push(
      `| ${label} | ${covered} | ${count} | ${pct}% | ${threshold === undefined ? 'none' : `${threshold}%`} |`,
    );
  }
} else {
  lines.push('No coverage report was written: the tests did not get that far.');
}

console.log(lines.join('\n'));
