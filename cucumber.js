/**
 * Cucumber BDD Runner Configuration — FinGuard E2E
 * Supports TypeScript execution via `tsx/cjs`, multi-format HTML/JSON/JUnit
 * reporting, Allure integration, parallel workers, and tag filtering.
 */
const fs = require('node:fs');
const path = require('node:path');

for (const dir of ['reports/html', 'reports/json', 'reports/junit', 'reports/traces', 'reports/screenshots', 'allure-results']) {
  fs.mkdirSync(path.resolve(__dirname, dir), { recursive: true });
}

const commonConfig = {
  paths: ['src/features/**/*.feature'],
  require: ['tsx/cjs', 'src/support/**/*.ts', 'src/steps/**/*.ts'],
  format: [
    'progress-bar',
    'summary',
    'html:reports/html/cucumber-report.html',
    'json:reports/json/cucumber-report.json',
    'junit:reports/junit/cucumber-junit.xml',
    'allure-cucumberjs/reporter',
  ],
  formatOptions: {
    snippetInterface: 'async-await',
    resultsDir: 'allure-results',
  },
  publishQuiet: true,
  retry: Number(process.env.RETRIES ?? 0),
};

module.exports = {
  default: commonConfig,
  ci: {
    ...commonConfig,
    format: [
      'summary',
      'html:reports/html/cucumber-report.html',
      'json:reports/json/cucumber-report.json',
      'junit:reports/junit/cucumber-junit.xml',
      'allure-cucumberjs/reporter',
    ],
    parallel: Number(process.env.PARALLEL_WORKERS ?? 2),
    retry: Number(process.env.RETRIES ?? 1),
  },
};
