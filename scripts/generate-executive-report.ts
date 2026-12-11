import * as fs from 'node:fs';
import * as path from 'node:path';

interface CucumberStep {
  keyword: string;
  name: string;
  result: {
    status: string;
    duration?: number;
  };
}

interface CucumberScenario {
  name: string;
  tags?: Array<{ name: string }>;
  steps: CucumberStep[];
}

interface CucumberFeature {
  name: string;
  uri: string;
  tags?: Array<{ name: string }>;
  elements?: CucumberScenario[];
}

function generateDashboard(): void {
  const jsonPath = path.resolve(process.cwd(), 'reports/json/cucumber-report.json');
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`Cucumber JSON report not found at ${jsonPath}. Run "npm test" first.`);
  }

  const features = JSON.parse(fs.readFileSync(jsonPath, 'utf-8')) as CucumberFeature[];

  let totalScenarios = 0;
  let passedScenarios = 0;
  let failedScenarios = 0;
  let totalSteps = 0;
  let totalDurationNs = 0;

  const scenarioRows: string[] = [];

  for (const feature of features) {
    for (const scenario of feature.elements ?? []) {
      totalScenarios += 1;
      const steps = scenario.steps.filter(
        (s) => s.keyword.trim() !== 'Before' && s.keyword.trim() !== 'After',
      );
      totalSteps += steps.length;

      let scenarioDurationNs = 0;
      let scenarioFailed = false;

      for (const step of scenario.steps) {
        scenarioDurationNs += step.result.duration ?? 0;
        if (step.result.status !== 'passed') {
          scenarioFailed = true;
        }
      }

      totalDurationNs += scenarioDurationNs;
      if (scenarioFailed) {
        failedScenarios += 1;
      } else {
        passedScenarios += 1;
      }

      const tags = (scenario.tags ?? []).map((t) => t.name);
      const layer = tags.includes('@security')
        ? 'SECURITY'
        : tags.includes('@api')
          ? 'REST API'
          : 'UI E2E';

      const layerClass =
        layer === 'SECURITY' ? 'badge-sec' : layer === 'REST API' ? 'badge-api' : 'badge-ui';
      const statusBadge = scenarioFailed
        ? '<span class="status-fail">FAILED</span>'
        : '<span class="status-pass">PASSED</span>';
      const durationMs = Math.round(scenarioDurationNs / 1_000_000);

      scenarioRows.push(`
        <tr>
          <td><span class="badge ${layerClass}">${layer}</span></td>
          <td class="feature-col">${escapeHtml(feature.name)}</td>
          <td class="scenario-col">${escapeHtml(scenario.name)}</td>
          <td class="tags-col">${tags.map((t) => `<code>${escapeHtml(t)}</code>`).join(' ')}</td>
          <td class="num-col">${String(steps.length)}</td>
          <td class="num-col">${String(durationMs)} ms</td>
          <td>${statusBadge}</td>
        </tr>
      `);
    }
  }

  const passRate =
    totalScenarios > 0 ? ((passedScenarios / totalScenarios) * 100).toFixed(1) : '0.0';
  const totalSec = (totalDurationNs / 1_000_000_000).toFixed(2);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>FinGuard E2E — Executive Quality & Security Telemetry</title>
  <style>
    :root {
      --bg: #0b1120;
      --panel: #111827;
      --border: #1f2937;
      --text: #f3f4f6;
      --muted: #9ca3af;
      --emerald: #10b981;
      --cyan: #06b6d4;
      --violet: #8b5cf6;
      --amber: #f59e0b;
      --rose: #ef4444;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      padding: 32px 40px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid var(--border);
      padding-bottom: 20px;
      margin-bottom: 24px;
    }
    .brand h1 { font-size: 24px; font-weight: 700; letter-spacing: -0.02em; }
    .brand p { color: var(--muted); font-size: 13px; margin-top: 4px; }
    .gate-pill {
      background: rgba(16, 185, 129, 0.14);
      border: 1px solid rgba(16, 185, 129, 0.4);
      color: #34d399;
      padding: 8px 16px;
      border-radius: 999px;
      font-weight: 600;
      font-size: 13px;
    }
    .kpis {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 16px;
      margin-bottom: 24px;
    }
    .kpi {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px 20px;
    }
    .kpi .label { color: var(--muted); font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; }
    .kpi .value { font-size: 28px; font-weight: 700; margin-top: 6px; }
    .val-green { color: var(--emerald); }
    .val-cyan { color: var(--cyan); }
    .val-violet { color: var(--violet); }
    .table-card {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
    }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th {
      background: #0f172a;
      color: var(--muted);
      text-align: left;
      padding: 12px 16px;
      font-weight: 600;
      text-transform: uppercase;
      font-size: 11px;
      letter-spacing: 0.05em;
      border-bottom: 1px solid var(--border);
    }
    td { padding: 11px 16px; border-bottom: 1px solid var(--border); }
    tr:last-child td { border-bottom: none; }
    .badge {
      display: inline-block;
      padding: 3px 9px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.03em;
    }
    .badge-ui { background: rgba(6, 182, 212, 0.16); color: #22d3ee; }
    .badge-api { background: rgba(139, 92, 246, 0.18); color: #a78bfa; }
    .badge-sec { background: rgba(245, 158, 11, 0.18); color: #fbbf24; }
    .feature-col { color: var(--muted); max-width: 220px; }
    .scenario-col { font-weight: 500; }
    .tags-col code {
      background: #1e293b;
      color: #cbd5e1;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 11px;
    }
    .num-col { text-align: right; font-variant-numeric: tabular-nums; color: #cbd5e1; }
    .status-pass {
      background: rgba(16, 185, 129, 0.16);
      color: #34d399;
      padding: 3px 10px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 11px;
    }
    .status-fail {
      background: rgba(239, 68, 68, 0.16);
      color: #f87171;
      padding: 3px 10px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 11px;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <h1>FinGuard E2E — Unified BDD, REST API &amp; OWASP Security Report</h1>
      <p>Playwright (TypeScript) • Cucumber BDD • Zod Schema Contracts • Parallel CI Telemetry</p>
    </div>
    <div class="gate-pill">QUALITY GATE: ${failedScenarios === 0 ? 'PASSED (100%)' : 'FAILED'}</div>
  </div>
  <div class="kpis">
    <div class="kpi">
      <div class="label">Pass Rate</div>
      <div class="value val-green">${passRate}%</div>
    </div>
    <div class="kpi">
      <div class="label">BDD Scenarios</div>
      <div class="value">${String(passedScenarios)} / ${String(totalScenarios)}</div>
    </div>
    <div class="kpi">
      <div class="label">Verified Steps</div>
      <div class="value val-cyan">${String(totalSteps)}</div>
    </div>
    <div class="kpi">
      <div class="label">Test Layers</div>
      <div class="value val-violet">UI • API • SEC</div>
    </div>
    <div class="kpi">
      <div class="label">Cumulative Step Time</div>
      <div class="value">${totalSec}s</div>
    </div>
  </div>
  <div class="table-card">
    <table>
      <thead>
        <tr>
          <th>Layer</th>
          <th>Feature</th>
          <th>Scenario</th>
          <th>Tags</th>
          <th style="text-align:right">Steps</th>
          <th style="text-align:right">Duration</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${scenarioRows.join('')}
      </tbody>
    </table>
  </div>
</body>
</html>`;

  const outDir = path.resolve(process.cwd(), 'reports/html');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'executive-dashboard.html');
  fs.writeFileSync(outPath, html, 'utf-8');
  console.log(`Executive HTML report generated at: ${outPath}`);
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

generateDashboard();
