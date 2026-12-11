export type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';

/**
 * Structured ISO-timestamped console logger for CI/CD pipeline observability.
 */
export class Logger {
  private readonly context: string;

  constructor(context: string) {
    this.context = context;
  }

  public info(message: string, meta?: Record<string, unknown>): void {
    this.write('INFO', message, meta);
  }

  public warn(message: string, meta?: Record<string, unknown>): void {
    this.write('WARN', message, meta);
  }

  public error(message: string, meta?: Record<string, unknown>): void {
    this.write('ERROR', message, meta);
  }

  public debug(message: string, meta?: Record<string, unknown>): void {
    if (process.env['DEBUG'] === 'true') {
      this.write('DEBUG', message, meta);
    }
  }

  private write(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
    const timestamp = new Date().toISOString();
    const serializedMeta = meta ? ` | ${JSON.stringify(meta)}` : '';
    const formatted = `[${timestamp}] [${level}] [${this.context}] ${message}${serializedMeta}`;

    if (level === 'ERROR') {
      console.error(formatted);
    } else if (level === 'WARN') {
      console.warn(formatted);
    } else {
      console.log(formatted);
    }
  }
}
