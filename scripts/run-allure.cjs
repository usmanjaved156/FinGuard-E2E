#!/usr/bin/env node
/**
 * Cross-platform Allure CLI wrapper.
 * Automatically repairs stale JAVA_HOME on Windows/macOS/Linux before invoking allure-commandline.
 */
const fs = require('node:fs');
const path = require('node:path');
const allure = require('allure-commandline');

const javaBinName = process.platform === 'win32' ? 'java.exe' : 'java';

function isValidJavaHome(candidate) {
  return Boolean(candidate && fs.existsSync(path.join(candidate, 'bin', javaBinName)));
}

if (!isValidJavaHome(process.env.JAVA_HOME)) {
  if (process.platform === 'win32') {
    const javaRoot = 'C:\\Program Files\\Java';
    if (fs.existsSync(javaRoot)) {
      const entries = fs
        .readdirSync(javaRoot)
        .map((name) => path.join(javaRoot, name))
        .filter((dir) => isValidJavaHome(dir))
        .sort()
        .reverse();
      if (entries[0]) {
        process.env.JAVA_HOME = entries[0];
      } else {
        delete process.env.JAVA_HOME;
      }
    } else {
      delete process.env.JAVA_HOME;
    }
  } else {
    delete process.env.JAVA_HOME;
  }
}

const generation = allure(process.argv.slice(2));
generation.on('exit', (exitCode) => {
  process.exit(exitCode ?? 0);
});
