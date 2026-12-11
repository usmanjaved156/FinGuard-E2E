import { expect, test } from '@playwright/test';
import { FinGuardApiClient } from '../api/FinGuardApiClient';
import { AuthLoginResponseSchema, ProductItemSchema } from '../api/schemas';
import { envConfig } from '../config/env.config';
import { CartCheckoutPage } from '../pages/CartCheckoutPage';
import { InventoryPage } from '../pages/InventoryPage';
import { LoginPage } from '../pages/LoginPage';
import { SecurityAuditor } from '../security/SecurityAuditor';

test.describe('FinGuard E2E — Unified Playwright HTML & Trace Verification Suite', () => {
  test('UI E2E: Authenticated multi-item order checkout reconciles tax and grand total @smoke @ui', async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);
    const inventoryPage = new InventoryPage(page);
    const checkoutPage = new CartCheckoutPage(page);

    await loginPage.open();
    await loginPage.login(envConfig.UI_STANDARD_USER, envConfig.UI_PASSWORD);
    await inventoryPage.expectLoaded();

    await inventoryPage.addProductByName('Sauce Labs Backpack');
    await inventoryPage.addProductByName('Sauce Labs Fleece Jacket');
    await inventoryPage.expectCartCount(2);

    await inventoryPage.openCart();
    await checkoutPage.proceedToCheckout();
    await checkoutPage.submitCustomerDetails({
      firstName: 'Elena',
      lastName: 'Richter',
      postalCode: '60311',
    });

    const summary = await checkoutPage.readFinancialSummary();
    expect(summary.itemSubtotal).toBeCloseTo(79.98, 2);
    expect(summary.grandTotal).toBeCloseTo(
      Number((summary.itemSubtotal + summary.tax).toFixed(2)),
      2,
    );

    await checkoutPage.completeOrder();
    await checkoutPage.expectOrderConfirmation('Thank you for your order!');
  });

  test('REST API: JWT login & catalog asset contract validation @smoke @api', async ({
    playwright,
  }) => {
    const apiContext = await playwright.request.newContext({
      baseURL: envConfig.API_BASE_URL,
      extraHTTPHeaders: { 'Content-Type': 'application/json' },
    });

    try {
      const client = new FinGuardApiClient(apiContext);
      const loginResp = await client.post('/auth/login', {
        data: {
          username: envConfig.API_AUTH_USER,
          password: envConfig.API_AUTH_PASS,
        },
      });
      expect(loginResp.status()).toBe(200);
      const loginData = AuthLoginResponseSchema.parse(
        await FinGuardApiClient.safeParseJson(loginResp),
      );

      const meResp = await client.get('/auth/me', {
        headers: client.withBearerToken(loginData.accessToken),
      });
      expect(meResp.status()).toBe(200);

      const productResp = await client.get('/products/1');
      expect(productResp.status()).toBe(200);
      ProductItemSchema.parse(await FinGuardApiClient.safeParseJson(productResp));
    } finally {
      await apiContext.dispose();
    }
  });

  test('Security Sanity: OWASP defensive headers & SQLi/XSS rejection @smoke @security', async ({
    playwright,
  }) => {
    const apiContext = await playwright.request.newContext({
      baseURL: envConfig.API_BASE_URL,
      extraHTTPHeaders: { 'Content-Type': 'application/json' },
    });

    try {
      const client = new FinGuardApiClient(apiContext);
      const resp = await client.get('/products/1');
      const headerResults = SecurityAuditor.auditDefensiveHeaders(resp);
      for (const result of headerResults) {
        expect(result.compliant, `Header ${result.header} non-compliant`).toBe(true);
      }

      const injectionResp = await client.post('/auth/login', {
        data: {
          username: "admin'; DROP TABLE users; --",
          password: '<script>alert(1)</script>',
        },
      });
      expect(injectionResp.status()).toBe(400);
      expect(SecurityAuditor.containsLeakageSignatures(await injectionResp.text())).toBe(false);
    } finally {
      await apiContext.dispose();
    }
  });
});
