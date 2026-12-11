import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

export class InventoryPage extends BasePage {
  private readonly pageTitle: Locator;
  private readonly sortDropdown: Locator;
  private readonly cartBadge: Locator;
  private readonly cartLink: Locator;
  private readonly itemNames: Locator;
  private readonly itemPrices: Locator;
  private readonly menuButton: Locator;
  private readonly logoutLink: Locator;

  constructor(page: Page) {
    super(page, 'InventoryPage');
    this.pageTitle = page.locator('[data-test="title"]');
    this.sortDropdown = page.locator('[data-test="product-sort-container"]');
    this.cartBadge = page.locator('[data-test="shopping-cart-badge"]');
    this.cartLink = page.locator('[data-test="shopping-cart-link"]');
    this.itemNames = page.locator('[data-test="inventory-item-name"]');
    this.itemPrices = page.locator('[data-test="inventory-item-price"]');
    this.menuButton = page.locator('#react-burger-menu-btn');
    this.logoutLink = page.locator('[data-test="logout-sidebar-link"]');
  }

  public async expectLoaded(): Promise<void> {
    await this.expectUrlMatches(/\/inventory\.html$/);
    await expect(this.pageTitle).toHaveText('Products');
  }

  public async addProductByName(productName: string): Promise<void> {
    const slug = this.toSlug(productName);
    const addButton = this.page.locator(`[data-test="add-to-cart-${slug}"]`);
    this.logger.info(`Adding item to order basket: ${productName}`);
    await this.clickElement(addButton);
  }

  public async removeProductByName(productName: string): Promise<void> {
    const slug = this.toSlug(productName);
    const removeButton = this.page.locator(`[data-test="remove-${slug}"]`);
    await this.clickElement(removeButton);
  }

  public async expectCartCount(expectedCount: number): Promise<void> {
    if (expectedCount === 0) {
      await expect(this.cartBadge).toHaveCount(0);
      return;
    }
    await expect(this.cartBadge).toHaveText(String(expectedCount));
  }

  public async sortBy(option: SortOption): Promise<void> {
    this.logger.info(`Sorting catalog by "${option}"`);
    await expect(this.sortDropdown).toBeVisible();
    await this.sortDropdown.selectOption(option);
  }

  public async getDisplayedPrices(): Promise<number[]> {
    await expect(this.itemPrices.first()).toBeVisible();
    const rawPrices = await this.itemPrices.allTextContents();
    return rawPrices.map((priceText) => Number(priceText.replace('$', '').trim()));
  }

  public async getDisplayedNames(): Promise<string[]> {
    await expect(this.itemNames.first()).toBeVisible();
    const names = await this.itemNames.allTextContents();
    return names.map((n) => n.trim());
  }

  public async openCart(): Promise<void> {
    await this.clickElement(this.cartLink);
  }

  public async logout(): Promise<void> {
    await this.clickElement(this.menuButton);
    await this.clickElement(this.logoutLink);
  }

  private toSlug(productName: string): string {
    return productName.trim().toLowerCase().replace(/\s+/g, '-');
  }
}
