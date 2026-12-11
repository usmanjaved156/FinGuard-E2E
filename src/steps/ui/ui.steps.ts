import { DataTable, Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { envConfig } from '../../config/env.config';
import { SortOption } from '../../pages/InventoryPage';
import { FinGuardWorld } from '../../support/world';

Given(
  'the user opens the FinGuard portal login screen',
  async function (this: FinGuardWorld): Promise<void> {
    await this.loginPage.open();
  },
);

When(
  'the user authenticates with configured {string} credentials',
  async function (this: FinGuardWorld, accountProfile: string): Promise<void> {
    const username =
      accountProfile === 'locked' ? envConfig.UI_LOCKED_USER : envConfig.UI_STANDARD_USER;
    await this.loginPage.login(username, envConfig.UI_PASSWORD);
  },
);

When(
  'the user attempts login with username {string} and password {string}',
  async function (this: FinGuardWorld, username: string, password: string): Promise<void> {
    await this.loginPage.login(username, password);
  },
);

Then(
  'the product catalog dashboard should be displayed',
  async function (this: FinGuardWorld): Promise<void> {
    await this.inventoryPage.expectLoaded();
  },
);

When(
  'the user logs out from the navigation drawer',
  async function (this: FinGuardWorld): Promise<void> {
    await this.inventoryPage.logout();
  },
);

Then(
  'the user should be returned to the login screen',
  async function (this: FinGuardWorld): Promise<void> {
    await this.loginPage.expectOnLoginScreen();
  },
);

Then(
  'an authentication error banner containing {string} should appear',
  async function (this: FinGuardWorld, expectedText: string): Promise<void> {
    await this.loginPage.expectErrorMessageContains(expectedText);
  },
);

When(
  'the user adds the following items to the order basket:',
  async function (this: FinGuardWorld, dataTable: DataTable): Promise<void> {
    const rows = dataTable.hashes();
    for (const row of rows) {
      const productName = row['productName'];
      if (!productName) {
        throw new Error('Missing "productName" column in Gherkin DataTable.');
      }
      await this.inventoryPage.addProductByName(productName);
    }
  },
);

Then(
  'the cart badge should display {int} items',
  async function (this: FinGuardWorld, expectedCount: number): Promise<void> {
    await this.inventoryPage.expectCartCount(expectedCount);
  },
);

When(
  'the user proceeds to the checkout customer details form',
  async function (this: FinGuardWorld): Promise<void> {
    await this.inventoryPage.openCart();
    await this.cartCheckoutPage.proceedToCheckout();
  },
);

When(
  'the user submits billing details for {string} {string} with postal code {string}',
  async function (
    this: FinGuardWorld,
    firstName: string,
    lastName: string,
    postalCode: string,
  ): Promise<void> {
    await this.cartCheckoutPage.submitCustomerDetails({
      firstName,
      lastName,
      postalCode,
    });
  },
);

Then(
  'the checkout financial summary should equal item subtotal {float} and reconcile tax plus grand total',
  async function (this: FinGuardWorld, expectedSubtotal: number): Promise<void> {
    const summary = await this.cartCheckoutPage.readFinancialSummary();
    expect(summary.itemSubtotal).toBeCloseTo(expectedSubtotal, 2);
    expect(summary.tax).toBeGreaterThan(0);

    const computedTotal = Number((summary.itemSubtotal + summary.tax).toFixed(2));
    expect(summary.grandTotal).toBeCloseTo(computedTotal, 2);
  },
);

When(
  'the user confirms final order settlement',
  async function (this: FinGuardWorld): Promise<void> {
    await this.cartCheckoutPage.completeOrder();
  },
);

Then(
  'the order confirmation header should read {string}',
  async function (this: FinGuardWorld, expectedHeader: string): Promise<void> {
    await this.cartCheckoutPage.expectOrderConfirmation(expectedHeader);
  },
);

When(
  'the user sorts the product catalog by {string}',
  async function (this: FinGuardWorld, sortKey: string): Promise<void> {
    await this.inventoryPage.sortBy(sortKey as SortOption);
  },
);

Then(
  'all displayed product prices should be ordered ascending',
  async function (this: FinGuardWorld): Promise<void> {
    const prices = await this.inventoryPage.getDisplayedPrices();
    expect(prices.length).toBeGreaterThan(1);
    const sortedCopy = [...prices].sort((a, b) => a - b);
    expect(prices).toEqual(sortedCopy);
  },
);

Then(
  'a checkout validation error containing {string} should be displayed',
  async function (this: FinGuardWorld, expectedMessage: string): Promise<void> {
    await this.cartCheckoutPage.expectCheckoutValidationError(expectedMessage);
  },
);
