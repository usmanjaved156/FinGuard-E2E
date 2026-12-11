import * as path from 'node:path';
import * as dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const BrowserSchema = z.enum(['chromium', 'firefox', 'webkit']);
export type SupportedBrowser = z.infer<typeof BrowserSchema>;

const TraceModeSchema = z.enum(['off', 'on', 'retain-on-failure']);
export type TraceMode = z.infer<typeof TraceModeSchema>;

const booleanFromEnv = (
  defaultValue: boolean,
): z.ZodEffects<z.ZodOptional<z.ZodString>, boolean, string | undefined> =>
  z
    .string()
    .optional()
    .transform((val) => {
      if (val === undefined || val.trim() === '') return defaultValue;
      return val.toLowerCase() === 'true' || val === '1';
    });

const numberFromEnv = (
  defaultValue: number,
): z.ZodEffects<z.ZodOptional<z.ZodString>, number, string | undefined> =>
  z
    .string()
    .optional()
    .transform((val) => {
      if (val === undefined || val.trim() === '') return defaultValue;
      const parsed = Number(val);
      if (Number.isNaN(parsed)) {
        throw new Error(`Invalid numeric environment variable value: "${val}"`);
      }
      return parsed;
    });

const EnvSchema = z.object({
  UI_BASE_URL: z.string().url().default('https://www.saucedemo.com'),
  UI_STANDARD_USER: z.string().min(1).default('standard_user'),
  UI_LOCKED_USER: z.string().min(1).default('locked_out_user'),
  UI_PASSWORD: z.string().min(1).default('secret_sauce'),

  API_BASE_URL: z.string().url().default('https://dummyjson.com'),
  API_AUTH_USER: z.string().min(1).default('emilys'),
  API_AUTH_PASS: z.string().min(1).default('emilyspass'),

  BROWSER: BrowserSchema.default('chromium'),
  HEADLESS: booleanFromEnv(true),
  SLOW_MO: numberFromEnv(0),
  DEFAULT_TIMEOUT_MS: numberFromEnv(30_000),
  VIEWPORT_WIDTH: numberFromEnv(1440),
  VIEWPORT_HEIGHT: numberFromEnv(900),
  PARALLEL_WORKERS: numberFromEnv(2),
  RETRIES: numberFromEnv(1),
  RECORD_TRACE: TraceModeSchema.default('retain-on-failure'),
});

export type EnvConfig = z.infer<typeof EnvSchema>;

export const envConfig: EnvConfig = EnvSchema.parse(process.env);
