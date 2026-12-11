# Contributing to FinGuard E2E

Thanks for helping improve FinGuard E2E! This guide explains how to set up, make changes, and get them merged.

## Ground rules

- Be respectful; see the [Code of Conduct](./CODE_OF_CONDUCT.md).
- Only automate **public demo systems** or systems you are authorised to test. Never commit secrets, real credentials, or proprietary/employer code.
- Security tests must be **non-destructive sanity checks**. Do not add attack payloads aimed at systems you do not own.

## Development setup

```bash
git clone https://github.com/<your-username>/FinGuard-E2E.git
cd FinGuard-E2E
npm ci
npx playwright install chromium
cp .env.example .env   # Windows: Copy-Item .env.example .env
```

## Project conventions

| Area                   | Location                         | Rule                                                             |
| :--------------------- | :------------------------------- | :--------------------------------------------------------------- |
| Scenarios              | `src/features/{ui,api,security}` | Business language, one behaviour per scenario, always tagged     |
| Step definitions       | `src/steps/`                     | Thin; delegate to page objects or the API client                 |
| Page objects           | `src/pages/`                     | Extend `BasePage`; locators private; expose intent-based methods |
| API client and schemas | `src/api/`                       | New endpoints need a Zod schema                                  |
| Security checks        | `src/security/`                  | Passive, non-destructive only                                    |
| Config                 | `src/config/env.config.ts`       | New env vars must be added to the Zod schema and `.env.example`  |

Mandatory tags: a layer tag (`@ui`, `@api` or `@security`) plus `@smoke` and/or `@regression`. Use `@negative` for failure-path scenarios.

Hard rules (enforced by CI):

- No `waitForTimeout()` or fixed sleeps. Use auto-waiting locators and web-first assertions.
- No `any`. The TypeScript config is strict.
- Code must pass Prettier.

## Workflow

1. Create a branch: `git checkout -b feat/<short-description>` (or `fix/`, `docs/`, `chore/`).
2. Make your change and add or update scenarios.
3. Run all checks locally:

```bash
npm run typecheck
npm run lint
npm run format
npm run format:check
npm run test:parallel
```

4. Commit with [Conventional Commits](https://www.conventionalcommits.org/): `feat(ui): ...`, `fix(api): ...`, `docs: ...`, `test(security): ...`, `ci: ...`.
5. Push and open a Pull Request. Fill in the PR template and link any related issue.
6. CI (GitHub Actions) must be green before review.

## Adding a new scenario: quick example

1. Add to a `.feature` file:

```gherkin
@api @regression @negative
Scenario: Unknown product returns 404
  When the API client fetches catalog asset ID 999999
  Then the API response status code should be 404
```

2. Reuse an existing step, or add a new one in `src/steps/api/`.
3. Run only your tag: `npm run test:api`.

## Reporting bugs and requesting features

Use the GitHub issue templates. For bugs include: steps to run, expected vs actual result, Node version, OS, and the relevant trace (`reports/traces/*.zip`) or screenshot. Note that public demo sites can change or be rate-limited, so mention if a failure is environmental.

## Where to start

- Pick an item from the **Future Roadmap** in the README (OWASP ZAP stage, axe-core accessibility, visual regression, Pact contracts, k6 performance).
- Improve stability on Firefox and WebKit.
- Add more negative and boundary scenarios.
- Improve documentation and screenshots.

## Release process (maintainers)

Update the README and screenshots (`npx tsx scripts/capture-portfolio-screenshots.ts`), tag with semver (`git tag -a vX.Y.Z`), push tags, and publish a GitHub Release.
