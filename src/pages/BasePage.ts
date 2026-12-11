import { expect, Locator, Page } from '@playwright/test';
import { envConfig } from '../config/env.config';
import { Logger } from '../utils/logger';

/**
 * Abstract BasePage encapsulating deterministic Playwright auto-waiting actions.
 * Hardcoded `waitForTimeout()` is prohibited across all Page Objects.
 */
export abstract class BasePage {
  protected readonly page: Page;
  protected readonly logger: Logger;

  constructor(page: Page, pageName: string) {
    this.page = page;
    this.logger = new Logger(pageName);
  }

  public async navigateTo(relativePath = '/'): Promise<void> {
    const targetUrl = new URL(relativePath, envConfig.UI_BASE_URL).toString();
    this.logger.info(`Navigating to ${targetUrl}`);
    await this.page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
  }

  public async expectUrlMatches(pattern: RegExp): Promise<void> {
    await expect(this.page).toHaveURL(pattern);
  }

  public getCurrentUrl(): string {
    return this.page.url();
  }

  protected async fillField(locator: Locator, value: string): Promise<void> {
    await expect(locator).toBeVisible();
    await locator.fill(value);
  }

  protected async clickElement(locator: Locator): Promise<void> {
    await expect(locator).toBeVisible();
    await expect(locator).toBeEnabled();
    await locator.click();
  }

  protected async readText(locator: Locator): Promise<string> {
    await expect(locator).toBeVisible();
    const text = await locator.textContent();
    return (text ?? '').trim();
  }
}
