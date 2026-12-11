import { IWorldOptions, setWorldConstructor, World } from '@cucumber/cucumber';
import { APIRequestContext, APIResponse, BrowserContext, Page } from '@playwright/test';
import { FinGuardApiClient } from '../api/FinGuardApiClient';
import { LoginPage } from '../pages/LoginPage';
import { InventoryPage } from '../pages/InventoryPage';
import { CartCheckoutPage } from '../pages/CartCheckoutPage';
import { Logger } from '../utils/logger';

export interface ApiState {
  lastResponse?: APIResponse;
  lastResponseBody?: unknown;
  authToken?: string;
  createdEntityId?: number;
}

/**
 * Strongly typed Cucumber World holding isolated per-scenario Playwright
 * BrowserContext, Page Objects, and REST APIRequestContext state.
 */
export class FinGuardWorld extends World {
  public readonly logger: Logger;
  public context?: BrowserContext;
  public page?: Page;
  public apiContext?: APIRequestContext;
  public apiState: ApiState = {};

  private _loginPage?: LoginPage;
  private _inventoryPage?: InventoryPage;
  private _cartCheckoutPage?: CartCheckoutPage;
  private _apiClient?: FinGuardApiClient;

  constructor(options: IWorldOptions) {
    super(options);
    this.logger = new Logger('FinGuardWorld');
  }

  public get apiClient(): FinGuardApiClient {
    if (!this.apiContext) {
      throw new Error('Playwright APIRequestContext is not initialized.');
    }
    if (!this._apiClient) {
      this._apiClient = new FinGuardApiClient(this.apiContext);
    }
    return this._apiClient;
  }

  public get loginPage(): LoginPage {
    if (!this.page) {
      throw new Error(
        'Browser Page is not initialized. Did you tag the UI scenario or omit @api-only?',
      );
    }
    if (!this._loginPage) {
      this._loginPage = new LoginPage(this.page);
    }
    return this._loginPage;
  }

  public get inventoryPage(): InventoryPage {
    if (!this.page) {
      throw new Error('Browser Page is not initialized.');
    }
    if (!this._inventoryPage) {
      this._inventoryPage = new InventoryPage(this.page);
    }
    return this._inventoryPage;
  }

  public get cartCheckoutPage(): CartCheckoutPage {
    if (!this.page) {
      throw new Error('Browser Page is not initialized.');
    }
    if (!this._cartCheckoutPage) {
      this._cartCheckoutPage = new CartCheckoutPage(this.page);
    }
    return this._cartCheckoutPage;
  }
}

setWorldConstructor(FinGuardWorld);
