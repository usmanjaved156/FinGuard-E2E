import { APIRequestContext, APIResponse } from '@playwright/test';
import { Logger } from '../utils/logger';

export interface RequestOptions {
  headers?: Record<string, string>;
  data?: unknown;
  params?: Record<string, string | number>;
}

/**
 * Reusable REST API Client wrapping Playwright's native `APIRequestContext`.
 * Supports Bearer JWT injection, CRUD verbs, and safe JSON parsing.
 */
export class FinGuardApiClient {
  private readonly request: APIRequestContext;
  private readonly logger: Logger;

  constructor(request: APIRequestContext) {
    this.request = request;
    this.logger = new Logger('FinGuardApiClient');
  }

  public async get(endpoint: string, options: RequestOptions = {}): Promise<APIResponse> {
    this.logger.info(`GET ${endpoint}`);
    return this.request.get(endpoint, this.buildPlaywrightOptions(options));
  }

  public async post(endpoint: string, options: RequestOptions = {}): Promise<APIResponse> {
    this.logger.info(`POST ${endpoint}`);
    return this.request.post(endpoint, this.buildPlaywrightOptions(options));
  }

  public async put(endpoint: string, options: RequestOptions = {}): Promise<APIResponse> {
    this.logger.info(`PUT ${endpoint}`);
    return this.request.put(endpoint, this.buildPlaywrightOptions(options));
  }

  public async delete(endpoint: string, options: RequestOptions = {}): Promise<APIResponse> {
    this.logger.info(`DELETE ${endpoint}`);
    return this.request.delete(endpoint, this.buildPlaywrightOptions(options));
  }

  public withBearerToken(token: string): Record<string, string> {
    return {
      Authorization: `Bearer ${token}`,
    };
  }

  public static async safeParseJson(response: APIResponse): Promise<unknown> {
    const rawText = await response.text();
    try {
      return JSON.parse(rawText) as unknown;
    } catch {
      return { rawText };
    }
  }

  private buildPlaywrightOptions(options: RequestOptions): {
    headers?: Record<string, string>;
    data?: unknown;
    params?: Record<string, string | number>;
  } {
    const built: {
      headers?: Record<string, string>;
      data?: unknown;
      params?: Record<string, string | number>;
    } = {};

    if (options.headers !== undefined) {
      built.headers = options.headers;
    }
    if (options.data !== undefined) {
      built.data = options.data;
    }
    if (options.params !== undefined) {
      built.params = options.params;
    }
    return built;
  }
}
