<div align="center">

# FinGuard E2E — Unified BDD, REST API & Security Regression Engine

**Enterprise-grade test automation framework combining Playwright (TypeScript), Cucumber BDD, Page Object Model, Zod API Schema Contracts, OWASP Security Sanity Checks, Allure & HTML Trace Reporting, Jenkins, and GitHub Actions CI/CD.**

[![FinGuard E2E CI](https://github.com/usmanjaved156/FinGuard-E2E/actions/workflows/ci.yml/badge.svg)](https://github.com/usmanjaved156/FinGuard-E2E/actions/workflows/ci.yml)
[![Playwright](https://img.shields.io/badge/Playwright-1.51%2B-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8_Strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Cucumber BDD](https://img.shields.io/badge/Cucumber-BDD_Gherkin-23D96C?logo=cucumber&logoColor=white)](https://cucumber.io/)
[![Allure Report](https://img.shields.io/badge/Allure-Observability-FF6C37)](https://allurereport.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

</div>

---

## Agenda (Table of Contents)

1. [Abstract](#abstract)
2. [Problem Statement](#problem-statement)
3. [Solution](#solution)
4. [Summary](#summary)
5. [Executive Overview & Target Systems](#1-executive-overview--target-system-selection)
6. [System Architecture](#2-system-architecture)
7. [Live Visual Reports](#3-live-visual-reports--screenshots)
8. [Quickstart & Usage](#4-quickstart--usage-instructions-windows-wsl-macos--linux)
9. [Coverage Matrix](#5-testing-coverage-matrix-17-bdd-scenarios--81-steps--3-companion-trace-specs)
10. [CI/CD Orchestration](#6-cicd-orchestration-github-actions--jenkins)
11. [Release Tags](#7-git-release-tags-phased-engineering-progression)
12. [Future Roadmap](#8-future-roadmap-what-can-be-added-next)
13. [Contributing](#9-contributing)
14. [License](#10-license)

---

## Abstract

FinGuard E2E is an open-source reference framework for automated quality assurance of fintech and wealth-management style workflows. It unifies three testing layers (browser UI, REST API, and baseline security validation) behind a single Cucumber BDD (Gherkin) interface, built on Playwright with strict TypeScript. It is designed around deterministic execution (no hardcoded waits), typed contracts (Zod), multi-tier reporting (Allure, Playwright HTML and traces, executive dashboard), and dual CI/CD delivery (GitHub Actions and Jenkins). It targets public demo systems only, so it can be run by anyone without credentials or any proprietary code.

## Problem Statement

Teams in regulated domains such as banking, payments and wealth management commonly struggle with:

- **Fragmented test suites:** UI, API and security checks live in separate tools and repositories, so no single report answers "is this release safe?".
- **Flaky UI automation:** hardcoded `sleep`/`waitForTimeout` calls cause intermittent failures and slow pipelines.
- **Silent API drift:** status-code-only checks miss breaking payload changes between services.
- **Security as an afterthought:** missing security headers, weak cookie flags or unsafe input handling are discovered late, if at all.
- **Hard-to-diagnose failures:** CI failures without screenshots or traces cost hours of reproduction.
- **Business-unreadable tests:** product owners and auditors cannot read or validate what is actually being tested.

## Solution

FinGuard E2E addresses each problem directly:

| Problem                | Solution in this repository                                                                                           |
| :--------------------- | :-------------------------------------------------------------------------------------------------------------------- |
| Fragmented suites      | One Cucumber runner with `@ui`, `@api`, `@security`, `@smoke`, `@regression` tags selecting any slice                 |
| Flaky UI tests         | Page Object Model on Playwright auto-waiting; ESLint rule fails the build on `waitForTimeout()`                       |
| Silent API drift       | Zod runtime schemas validate every payload, plus CRUD, JWT and negative-auth scenarios                                |
| Late security feedback | `SecurityAuditor` checks HSTS, `nosniff`, `X-Frame-Options`, cookie flags, and SQLi/XSS payload handling on every run |
| Hard-to-debug failures | Failure screenshots and Playwright `.zip` traces attached automatically                                               |
| Unreadable tests       | Gherkin feature files written in business language                                                                    |
| Slow feedback          | Parallel workers, multi-browser support, GitHub Actions and Jenkins pipelines                                         |

## Summary

- **Stack:** Playwright, TypeScript (strict), Cucumber BDD, Zod, Allure, Jenkins, GitHub Actions.
- **Scope:** 17 BDD scenarios (81 steps) across UI, REST API and security, plus 3 companion Playwright specs producing the HTML and trace report.
- **Targets:** SauceDemo (UI) and DummyJSON (API and security), both public.
- **Quality gates:** strict `tsc`, ESLint (no `any`, no `waitForTimeout`), Prettier.
- **Outputs:** Cucumber HTML, Allure, Playwright HTML with traces, executive HTML dashboard, JUnit XML.
- **Delivery:** phased tags `v0.1.0-phase1` to `v1.0.0`, with CI green on every push.

---

## 1. Executive Overview & Target System Selection

**FinGuard E2E** is architected to mirror production quality-engineering standards used across German and European fintech/wealth-management engineering teams:

- **Zero Flakiness & Zero Hardcoded Sleeps:** An ESLint AST rule (`no-restricted-syntax`) fails the build if `waitForTimeout()` is ever introduced; every interaction relies on Playwright's deterministic auto-waiting locators and web-first assertions.
- **Strict Compile-Time & Runtime Contracts:** TypeScript is configured with `strict: true`, `noUncheckedIndexedAccess: true`, and `exactOptionalPropertyTypes: true`, paired with **Zod** runtime schemas for environment configuration and REST API payloads.
- **Dual-Target Public Sandbox Strategy (99.9% CI Uptime, Zero Cloudflare Captchas):**
  - **UI E2E Target (`https://www.saucedemo.com`):** Chosen over ParaBank (frequent nightly DB resets) and AutomationExercise (third-party ad-iframe timeouts) for deterministic authentication boundaries, dynamic catalog sorting, and multi-item financial subtotal/tax/grand-total checkout reconciliation.
  - **REST API & Security Target (`https://dummyjson.com`):** Provides real JWT Bearer authentication (`/auth/login`, `/auth/me`, `/auth/refresh`), `HttpOnly; Secure` session cookies, full REST CRUD endpoints, and production Cloudflare/HSTS security headers.

---

## 2. System Architecture

### Mermaid Architecture Diagram

```mermaid
flowchart TB
  subgraph Triggers["CI/CD & Developer Triggers"]
    GHA["GitHub Actions Matrix CI\n(.github/workflows/ci.yml)"]
    JEN["Jenkins Declarative Pipeline\n(Jenkinsfile • Docker Playwright)"]
    CLI["Local CLI / Tag Filter\n(@smoke • @regression • @ui • @api • @security)"]
  end

  subgraph BDD["BDD & Runner Orchestration"]
    CUC["Cucumber-JS Parallel Engine\n(Gherkin .feature + Step Definitions)"]
    PWR["Playwright Native Spec Runner\n(HTML Trace Companion Suite)"]
    WLD["FinGuardWorld + Lifecycle Hooks\n(Isolated BrowserContext & APIRequestContext)"]
  end

  subgraph Core["Typed Domain & Validation Layers"]
    POM["Page Object Model (POM)\nBasePage • LoginPage • InventoryPage • CartCheckoutPage"]
    API["FinGuardApiClient + Zod Schemas\nJWT Bearer Auth • CRUD • Negative 401/404"]
    SEC["SecurityAuditor (OWASP Sanity)\nHSTS • X-Frame-Options • nosniff • Cookie Flags • XSS/SQLi Rejection"]
  end

  subgraph Observability["Multi-Tier Reporting & Forensics"]
    EXE["FinGuard Executive HTML Telemetry"]
    ALL["Allure 3 HTML Report"]
    PWH["Playwright HTML Report + .zip Traces + Failure PNGs"]
  end

  Triggers --> BDD
  CUC --> WLD
  PWR --> Core
  WLD --> POM
  WLD --> API
  WLD --> SEC
  BDD --> Observability
```

### Repository Directory Tree

```text
FinGuard-E2E/
├── .github/workflows/
│   └── ci.yml                              # Live GitHub Actions CI pipeline (Static -> API/Sec + UI/Reports)
├── docs/screenshots/                       # High-DPI verified report & UI workflow screenshots
├── scripts/
│   ├── capture-portfolio-screenshots.ts    # Automated screenshot generator for docs
│   ├── generate-executive-report.ts        # Executive dark-mode HTML telemetry builder
│   ├── run-allure.cjs                      # Cross-platform Allure CLI launcher (auto-detects JAVA_HOME)
│   └── run-cucumber.cjs                    # Cross-platform parallel Cucumber TypeScript launcher
├── src/
│   ├── api/
│   │   ├── FinGuardApiClient.ts            # Reusable Playwright APIRequestContext client
│   │   └── schemas.ts                      # Zod runtime contract schemas (Auth, Profile, CRUD)
│   ├── config/
│   │   └── env.config.ts                   # Strict Zod-validated .env configuration loader
│   ├── features/
│   │   ├── api/rest_crud_auth.feature      # @api CRUD, JWT Bearer & negative auth scenarios
│   │   ├── security/security_sanity.feature# @security HSTS/CSP/headers, cookies & SQLi/XSS probes
│   │   └── ui/
│   │       ├── authentication.feature      # @ui login, logout, locked user & credential matrix
│   │       └── checkout_reconciliation.feature # @ui multi-item tax/total financial reconciliation
│   ├── pages/
│   │   ├── BasePage.ts                     # Deterministic auto-waiting base abstraction
│   │   ├── CartCheckoutPage.ts             # Billing details & currency/tax reconciliation POM
│   │   ├── InventoryPage.ts                # Catalog basket & price sorting POM
│   │   └── LoginPage.ts                    # Portal authentication boundary POM
│   ├── security/
│   │   └── SecurityAuditor.ts              # OWASP defensive headers, cookies & stack-leakage auditor
│   ├── specs/
│   │   └── finguard.pw.spec.ts             # Companion Playwright spec for HTML + Trace Viewer output
│   ├── steps/
│   │   ├── api/api_security.steps.ts       # Typed REST API & OWASP security step definitions
│   │   └── ui/ui.steps.ts                  # Typed UI E2E step definitions
│   ├── support/
│   │   ├── hooks.ts                        # Lazy browser lifecycle, failure PNGs & trace.zip capture
│   │   └── world.ts                        # Strongly typed FinGuardWorld isolated per scenario
│   └── utils/
│       └── logger.ts                       # Structured ISO-8601 CI logger
├── .env.example                            # Documented environment variable template
├── cucumber.js                             # Default & parallel CI Cucumber profiles
├── eslint.config.mjs                       # ESLint 9 flat config banning `any` and `waitForTimeout`
├── Jenkinsfile                             # Enterprise declarative Jenkins pipeline with parallel stages
├── package.json                            # Scripts & locked devDependencies
├── playwright.config.ts                    # Multi-browser (Chromium, Firefox, WebKit) configuration
└── tsconfig.json                           # Strict TypeScript compiler configuration
```

---

## 3. Live Visual Reports & Screenshots

### FinGuard Executive Quality & Security Telemetry (`reports/html/executive-dashboard.html`)

![FinGuard Executive Telemetry Dashboard](docs/screenshots/01-executive-telemetry-dashboard.png)

### Allure 3 Multi-Suite Overview (`allure-report/index.html`)

![Allure Report Overview](docs/screenshots/02-allure-test-report.png)

### Official Cucumber BDD Feature Report (`reports/html/cucumber-report.html`)

![Cucumber BDD HTML Report](docs/screenshots/04-cucumber-bdd-report.png)

### Playwright HTML & Trace Report (`playwright-report/index.html`)

![Playwright HTML Report](docs/screenshots/03-playwright-html-report.png)

### E2E Financial Checkout Reconciliation Under Test

![E2E Financial Checkout Reconciliation](docs/screenshots/05-e2e-checkout-reconciliation.png)

---

## 4. Quickstart & Usage Instructions (Windows, WSL, macOS & Linux)

### Prerequisites

- **Node.js** `>= 20.0.0` (tested on Node 20, 22 LTS & 26)
- **Java JDK** `>= 17` _(optional locally — only required when generating static Allure HTML reports)_

### Step 1 — Clone & Install Dependencies

```bash
git clone https://github.com/usmanjaved156/FinGuard-E2E.git
cd FinGuard-E2E
npm ci
npx playwright install chromium
```

### Step 2 — Configure Environment (Optional)

Out of the box, `src/config/env.config.ts` falls back to safe public demo defaults so CI and fresh clones work immediately with zero secret setup. To customize locally:

```bash
# Linux / macOS / WSL
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Key environment toggles in `.env`:

| Variable           | Default             | Description                                                    |
| :----------------- | :------------------ | :------------------------------------------------------------- |
| `BROWSER`          | `chromium`          | `chromium`, `firefox`, or `webkit`                             |
| `HEADLESS`         | `true`              | Set `false` to watch live headed browser execution             |
| `PARALLEL_WORKERS` | `2`                 | Parallel Cucumber worker processes                             |
| `RECORD_TRACE`     | `retain-on-failure` | `off`, `on`, or `retain-on-failure` (`.zip` Playwright traces) |

### Step 3 — Run Targeted Suites via Tags

```bash
# Run full BDD regression suite (UI + REST API + Security)
npm test

# Run full BDD suite across 2 parallel workers
npm run test:parallel

# Run targeted tag slices
npm run test:smoke        # Critical path (@smoke) across UI, API & Security
npm run test:ui           # End-to-End UI POM scenarios (@ui)
npm run test:api          # REST API CRUD, JWT auth & Zod schemas (@api)
npm run test:security     # OWASP headers, HttpOnly/Secure cookies & XSS/SQLi probes (@security)

# Cross-browser execution examples
# Linux / macOS / WSL:
BROWSER=firefox HEADLESS=false npm run test:smoke
# Windows PowerShell:
$env:BROWSER="webkit"; $env:HEADLESS="false"; npm run test:smoke
```

### Step 4 — Generate & View HTML / Allure / Playwright Trace Reports

```bash
# 1. Generate FinGuard Executive HTML Telemetry Dashboard
npm run report:summary
# Output: reports/html/executive-dashboard.html (and reports/html/cucumber-report.html)

# 2. Run Playwright HTML & Trace Companion Suite
npm run test:pw-report
npx playwright show-report playwright-report

# 3. Generate & open interactive Allure HTML Report (requires Java 17+)
npm run report:allure:generate
npm run report:allure:open

# 4. Inspect a captured failure trace (.zip)
npx playwright show-trace reports/traces/<scenario-name>-trace.zip
```

### Step 5 — Static Code Quality Checks

```bash
npm run typecheck         # Strict TypeScript compiler verification
npm run lint              # ESLint 9 check (enforces zero `any` & zero `waitForTimeout`)
npm run format:check      # Prettier formatting check
```

---

## 5. Testing Coverage Matrix (17 BDD Scenarios / 81 Steps + 3 Companion Trace Specs)

| Layer                                 | Tag(s)                    | Key Verifications                                                                                                                                                                                          |
| :------------------------------------ | :------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **UI Authentication Gateways**        | `@ui @smoke @negative`    | Standard login + clean drawer logout, suspended (`locked_out_user`) block, missing/invalid credential boundary matrix                                                                                      |
| **UI Order Financial Reconciliation** | `@ui @smoke @regression`  | Multi-item basket aggregation, mathematical reconciliation (`subtotal + tax == grandTotal`), monotonic low-to-high price sorting, mandatory postal-code validation                                         |
| **REST API CRUD & JWT Contracts**     | `@api @smoke @regression` | `POST /auth/login` JWT issuance, authenticated `GET /auth/me`, `401` on missing/invalid refresh tokens, full `POST`/`GET`/`PUT`/`DELETE` lifecycle validated via **Zod** schemas, deterministic `404`      |
| **OWASP Security Sanity**             | `@security @api @smoke`   | `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options`, `HttpOnly; Secure` session cookies, SQLi & XSS login payload rejection without `5xx` crashes or SQL/stack-trace leakage |

---

## 6. CI/CD Orchestration (GitHub Actions & Jenkins)

1. **GitHub Actions (`.github/workflows/ci.yml`):**
   - Runs automatically on every `push` and `pull_request` to `main`, plus manual `workflow_dispatch` with custom `tags` and `browser` dropdowns.
   - Executes **Stage 1** (`tsc --noEmit` + `eslint`) followed in parallel by **Stage 2** (`@api` + `@security`) and **Stage 3** (Parallel Cucumber BDD + Executive HTML + Playwright HTML + Allure Report artifact upload).
2. **Enterprise Jenkins (`Jenkinsfile`):**
   - Runs inside the official `mcr.microsoft.com/playwright:v1.51.1-noble` Docker agent with parameterized `BROWSER`, `SUITE_TAG`, and `PARALLEL_WORKERS`.
   - Executes parallel `BDD: UI E2E Flows`, `BDD: REST API Contracts`, and `BDD: OWASP Security Sanity` stages and publishes JUnit XML, Executive HTML, and Playwright HTML reports.

---

## 7. Git Release Tags (Phased Engineering Progression)

- `v0.1.0-phase1` — Architecture, strict TypeScript, Zod `.env` loader, Cucumber & ESLint guardrails
- `v0.2.0-phase2` — Core Page Object Model, `FinGuardWorld`/Hooks with failure screenshots & traces, parallel UI BDD suite
- `v0.3.0-phase3` — Playwright `APIRequestContext` client, Zod schema contracts, and OWASP security sanity suite
- `v0.4.0-phase4` — Allure 3, Playwright HTML & Executive telemetry dashboards, `Jenkinsfile`, and GitHub Actions CI
- `v1.0.0` — Portfolio release with live screenshots, architectural documentation, and roadmap

---

## 8. Future Roadmap (What Can Be Added Next)

- **OWASP ZAP Headless DAST Proxy Stage:** Route Playwright browser and `APIRequestContext` traffic through a containerized OWASP ZAP daemon in CI for automated passive/active vulnerability scanning and SARIF upload to GitHub Security.
- **Visual Regression & Accessibility Gates (`@axe-core/playwright`):** Add WCAG 2.1 AA automated accessibility audits (critical for European Accessibility Act / BFSG compliance in German fintech) and deterministic pixel-diff snapshot assertions on payment summary screens.
- **Consumer-Driven Contract Testing (Pact.io) & WireMock Fault Injection:** Add Pact broker contract verification for microservices and simulate `429 Too Many Requests`, `503 Service Unavailable`, and high-latency settlement responses via Playwright `page.route()` / WireMock.
- **Performance & Core Web Vitals Budgets (k6 + CDP):** Integrate Chrome DevTools Protocol (CDP) frontend performance budgets (LCP/CLS/TTFB) alongside k6 load-testing thresholds on authentication and order settlement endpoints.
- **Ephemeral Test Data Seeding & Cloud Sharding:** Add isolated per-worker PostgreSQL/API state seeding, Slack/MS Teams failure webhook alerts with direct trace links, and multi-shard execution across Playwright Grid / AWS CodeBuild.

---

## 9. Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](./CONTRIBUTING.md) for the full guide. The short version:

1. Fork the repository and create a branch: `git checkout -b feat/my-change`.
2. `npm ci && npx playwright install chromium`.
3. Add or change a feature file in `src/features/`, step definitions in `src/steps/`, and page objects in `src/pages/`.
4. Verify locally: `npm run typecheck && npm run lint && npm run format:check && npm run test:parallel`.
5. Commit using [Conventional Commits](https://www.conventionalcommits.org/) (for example `feat(api): add refresh token scenario`) and open a Pull Request.

Good first issues: items from the Future Roadmap above, extra negative scenarios, Firefox/WebKit stability checks, and documentation improvements. Please follow the [Code of Conduct](./CODE_OF_CONDUCT.md).

---

## 10. License

Released under the [MIT License](./LICENSE).
