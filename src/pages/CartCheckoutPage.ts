import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export interface CustomerDetails {
  firstName: string;
  lastName: string;
  postalCode: string;
}

export interface OrderFinancialSummary {
  itemSubtotal: number;
  tax: number;
  grandTotal: number;
}

export class CartCheckoutPage extends BasePage {
  private readonly cartItems: Locator;
  private readonly checkoutButton: Locator;
  private readonly firstNameInput: Locator;
  private readonly lastNameInput: Locator;
  private readonly postalCodeInput: Locator;
  private readonly continueButton: Locator;
  private readonly finishButton: Locator;
  private readonly subtotalLabel: Locator;
  private readonly taxLabel: Locator;
  private readonly totalLabel: Locator;
  private readonly completeHeader: Locator;
  private readonly checkoutError: Locator;

  constructor(page: Page) {
    super(page, 'CartCheckoutPage');
    this.cartItems = page.locator('[data-test="inventory-item"]');
    this.checkoutButton = page.locator('[data-test="checkout"]');
    this.firstNameInput = page.locator('[data-test="firstName"]');
    this.lastNameInput = page.locator('[data-test="lastName"]');
    this.postalCodeInput = page.locator('[data-test="postalCode"]');
    this.continueButton = page.locator('[data-test="continue"]');
    this.finishButton = page.locator('[data-test="finish"]');
    this.subtotalLabel = page.locator('[data-test="subtotal-label"]');
    this.taxLabel = page.locator('[data-test="tax-label"]');
    this.totalLabel = page.locator('[data-test="total-label"]');
    this.completeHeader = page.locator('[data-test="complete-header"]');
    this.checkoutError = page.locator('[data-test="error"]');
  }

  public async expectCartItemCount(expectedCount: number): Promise<void> {
    await this.expectUrlMatches(/\/cart\.html$/);
    await expect(this.cartItems).toHaveCount(expectedCount);
  }

  public async proceedToCheckout(): Promise<void> {
    await this.clickElement(this.checkoutButton);
    await this.expectUrlMatches(/\/checkout-step-one\.html$/);
  }

  public async submitCustomerDetails(details: CustomerDetails): Promise<void> {
    this.logger.info(
      `Submitting customer billing details for ${details.firstName} ${details.lastName}`,
    );
    await this.fillField(this.firstNameInput, details.firstName);
    await this.fillField(this.lastNameInput, details.lastName);
    await this.fillField(this.postalCodeInput, details.postalCode);
    await this.clickElement(this.continueButton);
  }

  public async expectCheckoutValidationError(expectedMessage: string): Promise<void> {
    await expect(this.checkoutError).toBeVisible();
    await expect(this.checkoutError).toContainText(expectedMessage);
  }

  public async readFinancialSummary(): Promise<OrderFinancialSummary> {
    await this.expectUrlMatches(/\/checkout-step-two\.html$/);
    const subtotalText = await this.readText(this.subtotalLabel);
    const taxText = await this.readText(this.taxLabel);
    const totalText = await this.readText(this.totalLabel);

    return {
      itemSubtotal: this.parseCurrency(subtotalText),
      tax: this.parseCurrency(taxText),
      grandTotal: this.parseCurrency(totalText),
    };
  }

  public async completeOrder(): Promise<void> {
    await this.clickElement(this.finishButton);
    await this.expectUrlMatches(/\/checkout-complete\.html$/);
  }

  public async expectOrderConfirmation(expectedHeader: string): Promise<void> {
    await expect(this.completeHeader).toHaveText(expectedHeader);
  }

  private parseCurrency(label: string): number {
    const match = /\$(\d+(?:\.\d{1,2})?)/.exec(label);
    if (!match || !match[1]) {
      throw new Error(`Unable to parse dollar amount from summary label: "${label}"`);
    }
    return Number(match[1]);
  }
}
