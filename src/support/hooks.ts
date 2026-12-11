import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  After,
  AfterAll,
  Before,
  BeforeAll,
  ITestCaseHookParameter,
  setDefaultTimeout,
  Status,
} from '@cucumber/cucumber';
import { Browser, chromium, firefox, request, webkit } from '@playwright/test';
import { envConfig, SupportedBrowser } from '../config/env.config';
import { Logger } from '../utils/logger';
import { FinGuardWorld } from './world';

setDefaultTimeout(envConfig.DEFAULT_TIMEOUT_MS);

const hookLogger = new Logger('LifecycleHooks');
let sharedBrowser: Browser | undefined;

function resolveBrowserLauncher(browserName: SupportedBrowser): typeof chromium {
  switch (browserName) {
    case 'firefox':
      return firefox;
    case 'webkit':
      return webkit;
    case 'chromium':
    default:
      return chromium;
  }
}

function sanitizeFileName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

BeforeAll(async function (): Promise<void> {
  // Lazy browser launch handled in Before hook only when @ui scenarios execute
});

Before(async function (this: FinGuardWorld, scenario: ITestCaseHookParameter): Promise<void> {
  const tagNames = scenario.pickle.tags.map((t) => t.name);
  const needsApiOnly =
    (tagNames.includes('@api') || tagNames.includes('@security')) && !tagNames.includes('@ui');

  this.apiContext = await request.newContext({
    baseURL: envConfig.API_BASE_URL,
    extraHTTPHeaders: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  });

  if (!needsApiOnly) {
    if (!sharedBrowser) {
      const launcher = resolveBrowserLauncher(envConfig.BROWSER);
      hookLogger.info(
        `Launching shared ${envConfig.BROWSER} browser (headless=${String(envConfig.HEADLESS)})`,
      );
      sharedBrowser = await launcher.launch({
        headless: envConfig.HEADLESS,
        slowMo: envConfig.SLOW_MO,
      });
    }

    this.context = await sharedBrowser.newContext({
      baseURL: envConfig.UI_BASE_URL,
      viewport: {
        width: envConfig.VIEWPORT_WIDTH,
        height: envConfig.VIEWPORT_HEIGHT,
      },
    });

    if (envConfig.RECORD_TRACE !== 'off') {
      await this.context.tracing.start({
        screenshots: true,
        snapshots: true,
        sources: true,
      });
    }

    this.page = await this.context.newPage();
    this.page.setDefaultTimeout(envConfig.DEFAULT_TIMEOUT_MS);
  }
});

After(async function (this: FinGuardWorld, scenario: ITestCaseHookParameter): Promise<void> {
  const failed = scenario.result?.status === Status.FAILED;
  const slug = `${sanitizeFileName(scenario.pickle.name)}-${Date.now()}`;

  try {
    if (this.page && failed) {
      const screenshotDir = path.resolve(process.cwd(), 'reports/screenshots');
      fs.mkdirSync(screenshotDir, { recursive: true });
      const screenshotPath = path.join(screenshotDir, `${slug}.png`);
      const pngBuffer = await this.page.screenshot({ path: screenshotPath, fullPage: true });
      this.attach(pngBuffer, 'image/png');
      hookLogger.warn(`Attached failure screenshot: ${screenshotPath}`);
    }

    if (this.context && envConfig.RECORD_TRACE !== 'off') {
      const shouldSaveTrace = envConfig.RECORD_TRACE === 'on' || failed;
      if (shouldSaveTrace) {
        const traceDir = path.resolve(process.cwd(), 'reports/traces');
        fs.mkdirSync(traceDir, { recursive: true });
        const tracePath = path.join(traceDir, `${slug}-trace.zip`);
        await this.context.tracing.stop({ path: tracePath });
        this.attach(`Playwright Trace saved at: ${tracePath}`, 'text/plain');
      } else {
        await this.context.tracing.stop();
      }
    }
  } finally {
    await this.page?.close();
    await this.context?.close();
    await this.apiContext?.dispose();
  }
});

AfterAll(async function (): Promise<void> {
  if (sharedBrowser) {
    hookLogger.info('Closing shared Playwright browser instance');
    await sharedBrowser.close();
  }
});
