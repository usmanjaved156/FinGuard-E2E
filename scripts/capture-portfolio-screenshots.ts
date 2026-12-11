import * as fs from 'node:fs';
import * as http from 'node:http';
import * as path from 'node:path';
import { chromium } from '@playwright/test';
import { envConfig } from '../src/config/env.config';

function startStaticServer(rootDir: string): Promise<{ server: http.Server; port: number }> {
  return new Promise((resolve) => {
    const mimeTypes: Record<string, string> = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.png': 'image/png',
      '.svg': 'image/svg+xml',
      '.ico': 'image/x-icon',
      '.woff': 'font/woff',
      '.woff2': 'font/woff2',
    };

    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url ?? '/').split('?')[0] ?? '/';
      const relPath = cleanUrl === '/' ? '/index.html' : cleanUrl;
      const fullPath = path.join(rootDir, decodeURIComponent(relPath));

      if (
        !fullPath.startsWith(rootDir) ||
        !fs.existsSync(fullPath) ||
        fs.statSync(fullPath).isDirectory()
      ) {
        const indexFallback = path.join(fullPath, 'index.html');
        if (fs.existsSync(indexFallback)) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(fs.readFileSync(indexFallback));
          return;
        }
        res.writeHead(404);
        res.end('Not Found');
        return;
      }

      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': mimeTypes[ext] ?? 'application/octet-stream' });
      res.end(fs.readFileSync(fullPath));
    });

    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      resolve({ server, port });
    });
  });
}

async function capturePortfolioScreenshots(): Promise<void> {
  const outDir = path.resolve(process.cwd(), 'docs/screenshots');
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 920 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    // 1. Executive Telemetry HTML Report
    const execPath = path.resolve(process.cwd(), 'reports/html/executive-dashboard.html');
    await page.goto(`file:///${execPath.replace(/\\/g, '/')}`, { waitUntil: 'networkidle' });
    await page.screenshot({
      path: path.join(outDir, '01-executive-telemetry-dashboard.png'),
      fullPage: true,
    });

    // 2. Allure Report Overview (served over local HTTP so SPA XHR loads cleanly)
    const allureRoot = path.resolve(process.cwd(), 'allure-report');
    const { server: allureServer, port: allurePort } = await startStaticServer(allureRoot);
    try {
      await page.goto(`http://127.0.0.1:${String(allurePort)}/index.html`, {
        waitUntil: 'networkidle',
      });
      await page.locator('.app').waitFor({ state: 'visible' });
      await page.screenshot({
        path: path.join(outDir, '02-allure-test-report.png'),
        fullPage: false,
      });
    } finally {
      allureServer.close();
    }

    // 3. Playwright HTML Report
    const pwRoot = path.resolve(process.cwd(), 'playwright-report');
    const { server: pwServer, port: pwPort } = await startStaticServer(pwRoot);
    try {
      await page.goto(`http://127.0.0.1:${String(pwPort)}/index.html`, {
        waitUntil: 'networkidle',
      });
      await page.screenshot({
        path: path.join(outDir, '03-playwright-html-report.png'),
        fullPage: false,
      });
    } finally {
      pwServer.close();
    }

    // 4. Official Cucumber BDD HTML Report
    const cucumberPath = path.resolve(process.cwd(), 'reports/html/cucumber-report.html');
    await page.goto(`file:///${cucumberPath.replace(/\\/g, '/')}`, { waitUntil: 'networkidle' });
    await page.screenshot({
      path: path.join(outDir, '04-cucumber-bdd-report.png'),
      fullPage: false,
    });

    // 5. Live E2E Financial Checkout Reconciliation Screen
    await page.goto(envConfig.UI_BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-test="username"]').fill(envConfig.UI_STANDARD_USER);
    await page.locator('[data-test="password"]').fill(envConfig.UI_PASSWORD);
    await page.locator('[data-test="login-button"]').click();
    await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    await page.locator('[data-test="add-to-cart-sauce-labs-fleece-jacket"]').click();
    await page.locator('[data-test="shopping-cart-link"]').click();
    await page.locator('[data-test="checkout"]').click();
    await page.locator('[data-test="firstName"]').fill('Elena');
    await page.locator('[data-test="lastName"]').fill('Richter');
    await page.locator('[data-test="postalCode"]').fill('60311');
    await page.locator('[data-test="continue"]').click();
    await page.locator('[data-test="total-label"]').waitFor({ state: 'visible' });
    await page.screenshot({
      path: path.join(outDir, '05-e2e-checkout-reconciliation.png'),
      fullPage: true,
    });

    await context.close();
    console.log('Captured 5 high-DPI portfolio screenshots in docs/screenshots/');
  } finally {
    await browser.close();
  }
}

void capturePortfolioScreenshots();
