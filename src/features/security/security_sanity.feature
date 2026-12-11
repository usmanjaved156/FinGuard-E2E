@security @api @regression
Feature: OWASP Security Response Headers, Cookie Hardening & Injection Sanity
  As an application security and compliance QA engineer
  I want automated verification of HSTS, anti-MIME-sniffing, clickjacking headers, cookie flags, and XSS/SQLi input rejection
  So that baseline security regressions are caught on every CI pipeline run

  @smoke
  Scenario: API gateway enforces mandatory defensive HTTP security response headers
    When the API client fetches catalog asset ID 1
    Then the API response status code should be 200
    And the HTTP response must enforce all mandatory defensive security headers

  @smoke
  Scenario: Authentication session cookies enforce HttpOnly and Secure transport flags
    When the API client authenticates with configured API service credentials
    Then the API response status code should be 200
    And the Set-Cookie header must enforce HttpOnly and Secure attributes

  @negative
  Scenario Outline: Authentication endpoint safely rejects SQLi and XSS payloads without 5xx crash or stack leakage
    When the API client submits raw login payload with username "<maliciousUsername>" and password "<maliciousPassword>"
    Then the API response status code should be 400
    And the raw response body must not leak SQL syntax errors or server stack traces
    And the response Content-Type must remain strict JSON rather than executable HTML

    Examples:
      | maliciousUsername                     | maliciousPassword            |
      | ' OR '1'='1' --                       | anything                     |
      | admin'; DROP TABLE users; --          | secret                       |
      | <script>alert('xss')</script>         | <img src=x onerror=alert(1)> |
