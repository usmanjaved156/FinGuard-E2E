import { APIResponse } from '@playwright/test';

export interface SecurityHeaderAuditResult {
  header: string;
  present: boolean;
  actualValue: string;
  compliant: boolean;
}

/**
 * Lightweight OWASP-aligned Security Sanity Auditor.
 * Validates defensive HTTP response headers, cookie security flags, and ensures
 * untrusted XSS/SQLi input probes never trigger 5xx server crashes or unescaped HTML execution.
 */
export class SecurityAuditor {
  public static auditDefensiveHeaders(response: APIResponse): SecurityHeaderAuditResult[] {
    const headers = response.headers();

    const rules: Array<{ name: string; validator: (val: string) => boolean }> = [
      {
        name: 'strict-transport-security',
        validator: (val) => val.toLowerCase().includes('max-age='),
      },
      {
        name: 'x-content-type-options',
        validator: (val) => val.toLowerCase() === 'nosniff',
      },
      {
        name: 'x-frame-options',
        validator: (val) => ['deny', 'sameorigin'].includes(val.toLowerCase()),
      },
      {
        name: 'content-type',
        validator: (val) => val.toLowerCase().includes('application/json'),
      },
    ];

    return rules.map((rule) => {
      const actualValue = headers[rule.name] ?? '';
      const present = actualValue.length > 0;
      return {
        header: rule.name,
        present,
        actualValue,
        compliant: present && rule.validator(actualValue),
      };
    });
  }

  public static verifyCookieFlags(setCookieHeader: string | undefined): {
    httpOnly: boolean;
    secure: boolean;
  } {
    const normalized = (setCookieHeader ?? '').toLowerCase();
    return {
      httpOnly: normalized.includes('httponly'),
      secure: normalized.includes('secure'),
    };
  }

  public static containsLeakageSignatures(rawBody: string): boolean {
    const leakagePatterns = [
      /sql syntax.*mysql/i,
      /warning.*pg_query/i,
      /unclosed quotation mark after the character string/i,
      /ora-\d{5}/i,
      /at\s+[\w.$]+\s+\([\w/\\.:-]+:\d+:\d+\)/i,
    ];
    return leakagePatterns.some((regex) => regex.test(rawBody));
  }
}
