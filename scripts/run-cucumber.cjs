#!/usr/bin/env node
/**
 * Cross-platform Cucumber BDD Launcher (Windows PowerShell, WSL, Linux, macOS, Jenkins, GitHub Actions).
 * Propagates `NODE_OPTIONS=--import tsx` automatically to both main and `--parallel` child worker processes.
 */
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const existingOptions = process.env.NODE_OPTIONS || '';
const tsxFlag = '--import tsx';
const mergedNodeOptions = existingOptions.includes(tsxFlag)
  ? existingOptions
  : `${existingOptions} ${tsxFlag}`.trim();

const cucumberBin = path.resolve(__dirname, '..', 'node_modules', '@cucumber', 'cucumber', 'bin', 'cucumber.js');
const args = [cucumberBin, '--config', 'cucumber.js', ...process.argv.slice(2)];

const result = spawnSync(process.execPath, args, {
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_OPTIONS: mergedNodeOptions,
  },
});

process.exit(result.status ?? 1);
