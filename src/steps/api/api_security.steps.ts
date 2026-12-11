import { Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { FinGuardApiClient } from '../../api/FinGuardApiClient';
import {
  AuthLoginResponseSchema,
  AuthMeResponseSchema,
  DeletedProductSchema,
  ProductItemSchema,
} from '../../api/schemas';
import { envConfig } from '../../config/env.config';
import { SecurityAuditor } from '../../security/SecurityAuditor';
import { FinGuardWorld } from '../../support/world';

When(
  'the API client authenticates with configured API service credentials',
  async function (this: FinGuardWorld): Promise<void> {
    const response = await this.apiClient.post('/auth/login', {
      data: {
        username: envConfig.API_AUTH_USER,
        password: envConfig.API_AUTH_PASS,
        expiresInMins: 30,
      },
    });
    this.apiState.lastResponse = response;
    const body = await FinGuardApiClient.safeParseJson(response);
    this.apiState.lastResponseBody = body;

    const parsed = AuthLoginResponseSchema.safeParse(body);
    if (parsed.success) {
      this.apiState.authToken = parsed.data.accessToken;
    }
  },
);

When(
  'the API client sends an authenticated GET request to {string}',
  async function (this: FinGuardWorld, endpoint: string): Promise<void> {
    if (!this.apiState.authToken) {
      throw new Error('No authToken present in apiState. Authenticate first.');
    }
    const response = await this.apiClient.get(endpoint, {
      headers: this.apiClient.withBearerToken(this.apiState.authToken),
    });
    this.apiState.lastResponse = response;
    this.apiState.lastResponseBody = await FinGuardApiClient.safeParseJson(response);
  },
);

When(
  'the API client sends an unauthenticated GET request to {string}',
  async function (this: FinGuardWorld, endpoint: string): Promise<void> {
    const response = await this.apiClient.get(endpoint);
    this.apiState.lastResponse = response;
    this.apiState.lastResponseBody = await FinGuardApiClient.safeParseJson(response);
  },
);

When(
  'the API client attempts token refresh without a valid refresh token',
  async function (this: FinGuardWorld): Promise<void> {
    const response = await this.apiClient.post('/auth/refresh', {
      data: { refreshToken: '' },
    });
    this.apiState.lastResponse = response;
    this.apiState.lastResponseBody = await FinGuardApiClient.safeParseJson(response);
  },
);

When(
  'the API client creates a catalog asset titled {string} priced at {int}',
  async function (this: FinGuardWorld, title: string, price: number): Promise<void> {
    const response = await this.apiClient.post('/products/add', {
      data: {
        title,
        price,
        category: 'fintech-software',
        stock: 25,
      },
    });
    this.apiState.lastResponse = response;
    this.apiState.lastResponseBody = await FinGuardApiClient.safeParseJson(response);
  },
);

When(
  'the API client fetches catalog asset ID {int}',
  async function (this: FinGuardWorld, assetId: number): Promise<void> {
    const response = await this.apiClient.get(`/products/${String(assetId)}`);
    this.apiState.lastResponse = response;
    this.apiState.lastResponseBody = await FinGuardApiClient.safeParseJson(response);
  },
);

When(
  'the API client updates catalog asset ID {int} with price {int}',
  async function (this: FinGuardWorld, assetId: number, updatedPrice: number): Promise<void> {
    const response = await this.apiClient.put(`/products/${String(assetId)}`, {
      data: { price: updatedPrice },
    });
    this.apiState.lastResponse = response;
    this.apiState.lastResponseBody = await FinGuardApiClient.safeParseJson(response);
  },
);

When(
  'the API client deletes catalog asset ID {int}',
  async function (this: FinGuardWorld, assetId: number): Promise<void> {
    const response = await this.apiClient.delete(`/products/${String(assetId)}`);
    this.apiState.lastResponse = response;
    this.apiState.lastResponseBody = await FinGuardApiClient.safeParseJson(response);
  },
);

When(
  'the API client submits raw login payload with username {string} and password {string}',
  async function (
    this: FinGuardWorld,
    maliciousUsername: string,
    maliciousPassword: string,
  ): Promise<void> {
    const response = await this.apiClient.post('/auth/login', {
      data: {
        username: maliciousUsername,
        password: maliciousPassword,
      },
    });
    this.apiState.lastResponse = response;
    this.apiState.lastResponseBody = await FinGuardApiClient.safeParseJson(response);
  },
);

Then(
  'the API response status code should be {int}',
  function (this: FinGuardWorld, expectedStatus: number): void {
    if (!this.apiState.lastResponse) {
      throw new Error('No APIResponse recorded in FinGuardWorld.');
    }
    expect(this.apiState.lastResponse.status()).toBe(expectedStatus);
  },
);

Then(
  'the response payload should conform to the {string} contract schema',
  function (this: FinGuardWorld, schemaName: string): void {
    const payload = this.apiState.lastResponseBody;

    switch (schemaName) {
      case 'AuthLogin': {
        const res = AuthLoginResponseSchema.safeParse(payload);
        expect(res.success, JSON.stringify(res.error?.issues)).toBe(true);
        break;
      }
      case 'AuthMe': {
        const res = AuthMeResponseSchema.safeParse(payload);
        expect(res.success, JSON.stringify(res.error?.issues)).toBe(true);
        break;
      }
      case 'ProductItem': {
        const res = ProductItemSchema.safeParse(payload);
        expect(res.success, JSON.stringify(res.error?.issues)).toBe(true);
        break;
      }
      case 'DeletedProduct': {
        const res = DeletedProductSchema.safeParse(payload);
        expect(res.success, JSON.stringify(res.error?.issues)).toBe(true);
        break;
      }
      default:
        throw new Error(`Unknown contract schema key: "${schemaName}"`);
    }
  },
);

Then(
  'the response JSON field {string} should equal {int}',
  function (this: FinGuardWorld, fieldName: string, expectedValue: number): void {
    const body = this.apiState.lastResponseBody as Record<string, unknown> | undefined;
    expect(body).toBeDefined();
    expect(body?.[fieldName]).toBe(expectedValue);
  },
);

Then(
  'the HTTP response must enforce all mandatory defensive security headers',
  function (this: FinGuardWorld): void {
    if (!this.apiState.lastResponse) {
      throw new Error('No APIResponse recorded in FinGuardWorld.');
    }
    const auditResults = SecurityAuditor.auditDefensiveHeaders(this.apiState.lastResponse);
    for (const check of auditResults) {
      expect(
        check.compliant,
        `Security header "${check.header}" failed compliance (actual="${check.actualValue}")`,
      ).toBe(true);
    }
  },
);

Then(
  'the Set-Cookie header must enforce HttpOnly and Secure attributes',
  function (this: FinGuardWorld): void {
    if (!this.apiState.lastResponse) {
      throw new Error('No APIResponse recorded in FinGuardWorld.');
    }
    const setCookie = this.apiState.lastResponse.headers()['set-cookie'];
    const flags = SecurityAuditor.verifyCookieFlags(setCookie);
    expect(flags.httpOnly, 'Expected Set-Cookie to include HttpOnly flag').toBe(true);
    expect(flags.secure, 'Expected Set-Cookie to include Secure flag').toBe(true);
  },
);

Then(
  'the raw response body must not leak SQL syntax errors or server stack traces',
  async function (this: FinGuardWorld): Promise<void> {
    if (!this.apiState.lastResponse) {
      throw new Error('No APIResponse recorded in FinGuardWorld.');
    }
    expect(this.apiState.lastResponse.status()).toBeLessThan(500);
    const rawText = await this.apiState.lastResponse.text();
    expect(SecurityAuditor.containsLeakageSignatures(rawText)).toBe(false);
  },
);

Then(
  'the response Content-Type must remain strict JSON rather than executable HTML',
  function (this: FinGuardWorld): void {
    if (!this.apiState.lastResponse) {
      throw new Error('No APIResponse recorded in FinGuardWorld.');
    }
    const contentType = this.apiState.lastResponse.headers()['content-type'] ?? '';
    expect(contentType.toLowerCase()).toContain('application/json');
    expect(contentType.toLowerCase()).not.toContain('text/html');
  },
);
