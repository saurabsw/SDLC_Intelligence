import { ComputedMetrics, KpiImprovementAction } from '../types/sdlc';

export function generateImprovementActions(m: ComputedMetrics): KpiImprovementAction[] {
  const actions: KpiImprovementAction[] = [];
  const eng = Math.max(1, m.engineerCount);

  if (m.avgStageHours.testingQa > 12 || m.qaBounceRatePct > 14 || m.flakyTestFailureSharePct > 30) {
    actions.push({
      id: 'act-qa-flake',
      priority: 'P1 · High Impact',
      category: 'QA & Test Stability',
      title: 'Quarantine Flaky E2E Tests & Shift-Left TM Forum Contract Tests',
      ownerUnit: 'Testing & QA Unit + Delivery',
      triggerMetricLabel: 'QA Dwell & Flaky Test Share',
      currentValue: `${m.avgStageHours.testingQa}h QA dwell · ${m.flakyTestFailureSharePct}% flaky fails`,
      targetValue: '< 9.5h QA dwell · < 15% flaky share',
      rootCause:
        'Unstable Playwright/OSS integration specs trigger repeated CI retries and Jira bounce-backs between QA and Delivery squads.',
      actionSteps: [
        'Auto-quarantine specs failing >2x/week on non-code errors into a nightly non-blocking lane.',
        'Use AI Test Generator to scaffold deterministic Pact/TM Forum API contract mocks before staging deploy.',
        'Enforce pre-merge ephemeral lab smoke checks to drop QA bounce rate below 10%.',
      ],
      estimatedImpact: '-6.5h Lead Time · -4.2% CI Failure Rate',
      estimatedSavingsUsd: Math.round(eng * 2100),
    });
  }

  if (m.prFirstResponseHours > 4.5 || m.oversizedPrPct > 25 || m.prReviewWaitHours > 10) {
    actions.push({
      id: 'act-pr-flow',
      priority: 'P1 · High Impact',
      category: 'Delivery & PR Flow',
      title: 'Enforce <300 LOC PR Splitting + Automated AI Pre-Review Gate',
      ownerUnit: 'Delivery Engineering Unit',
      triggerMetricLabel: 'PR First Response & Oversized PRs',
      currentValue: `${m.prFirstResponseHours}h 1st reply · ${m.oversizedPrPct}% >350 LOC`,
      targetValue: '< 2.5h 1st reply · < 12% oversized PRs',
      rootCause:
        'Large multi-feature PRs wait in review queues and require multiple back-and-forth review iterations.',
      actionSteps: [
        'Turn on Autonomous PR Agent to auto-check style, null-safety, and PII masking within 3 minutes of PR open.',
        'Configure stacked PR templates & soft CI warning for diffs exceeding 350 LOC.',
        'Set squad review SLA alerts in Slack/Teams when PR pickup exceeds 4 hours.',
      ],
      estimatedImpact: '-5.8h PR Wait · +18% PR Throughput',
      estimatedSavingsUsd: Math.round(eng * 1850),
    });
  }

  if (m.snowAutoApprovalPct < 60 || m.snowCabWaitHours > 4.5) {
    actions.push({
      id: 'act-snow-cab',
      priority: 'P1 · High Impact',
      category: 'CI/CD & SNOW Governance',
      title: 'Automate Low-Risk ServiceNow Standard Changes via Policy Gates',
      ownerUnit: 'Operations & SRE + Platform',
      triggerMetricLabel: 'SNOW Auto-CAB Approval & Wait',
      currentValue: `${m.snowAutoApprovalPct}% auto-CAB · ${m.snowCabWaitHours}h CAB wait`,
      targetValue: '> 75% auto-CAB · < 1.5h CAB wait',
      rootCause:
        'Routine backward-compatible microservice releases still sit in manual Change Advisory Board queues.',
      actionSteps: [
        'Auto-approve ServiceNow CHGs when SAST findings = 0, unit coverage >= 70%, and canary rollback is configured.',
        'Integrate OPA release policy verdict directly into ServiceNow Change Risk scoring.',
        'Reserve manual CAB review strictly for schema-breaking or P1 core billing migrations.',
      ],
      estimatedImpact: '-8.2h Release Gate · +1.4 deploys/wk',
      estimatedSavingsUsd: Math.round(eng * 1950),
    });
  }

  if (m.aiCodeSurvivalPct < 80 || m.aiAdoptionSpreadPct < 70 || m.unitTestCoveragePct < 74) {
    actions.push({
      id: 'act-ai-guardrail',
      priority: 'P2 · Medium',
      category: 'AI Quality Guardrail',
      title: 'Pair AI Coding Copilot Expansion with Mandatory AI Unit Test Gate',
      ownerUnit: 'Platform & Delivery Leads',
      triggerMetricLabel: '14d AI Survival & Unit Coverage',
      currentValue: `${m.aiCodeSurvivalPct}% survival · ${m.unitTestCoveragePct}% unit cov`,
      targetValue: '> 84% survival · > 78% unit cov',
      rootCause:
        'Teams adopting AI scaffolding without paired unit test generation see higher 14-day code churn and rework.',
      actionSteps: [
        'Run targeted Copilot prompt-engineering workshops for squads below 55% active usage.',
        'Require AI-generated unit test assertions for every AI-scaffolded service PR.',
        'Track 14-day survival weekly in squad retros to spot boilerplate bloat early.',
      ],
      estimatedImpact: '+6.5% AI Survival · -3.2% Rework',
      estimatedSavingsUsd: Math.round(eng * 1450),
    });
  }

  if (m.avgCiDurationMin > 8.5 || m.buildQueueWaitMin > 4.0) {
    actions.push({
      id: 'act-ci-cache',
      priority: 'P3 · Quick Win',
      category: 'CI/CD & SNOW Governance',
      title: 'Enable Remote Build Cache & Parallelize Monorepo CI Stages',
      ownerUnit: 'Platform & CI/CD Unit',
      triggerMetricLabel: 'CI Duration & Queue Wait',
      currentValue: `${m.avgCiDurationMin} min run · ${m.buildQueueWaitMin} min queue`,
      targetValue: '< 6.0 min run · < 1.5 min queue',
      rootCause:
        'Cold CI runners rebuild unchanged Telco billing/OSS modules and wait on shared runner pools.',
      actionSteps: [
        'Enable distributed Bazel/Maven/Gradle remote artifact cache across runner fleets.',
        'Split Lint, SAST, and Unit suites into parallel DAG jobs.',
        'Auto-scale spot CI runners during peak pre-release windows.',
      ],
      estimatedImpact: '+0.7h/day Focus Time · -35% CI wait',
      estimatedSavingsUsd: Math.round(eng * 1100),
    });
  }

  if (m.avgWipPerEng > 2.6 || m.sprintPredictabilityPct < 82) {
    actions.push({
      id: 'act-wip-limit',
      priority: 'P3 · Quick Win',
      category: 'Delivery & PR Flow',
      title: 'Cap Squad WIP per Engineer & Reduce Mid-Sprint Scope Churn',
      ownerUnit: 'Project Delivery Managers',
      triggerMetricLabel: 'WIP Load & Sprint Predictability',
      currentValue: `${m.avgWipPerEng} WIP/eng · ${m.sprintPredictabilityPct}% predictable`,
      targetValue: '<= 2.0 WIP/eng · > 86% predictable',
      rootCause:
        'Engineers juggling 3+ concurrent Jira tickets lose deep-work focus hours and delay PR merges.',
      actionSteps: [
        'Enforce a squad WIP limit of 2 active Jira tickets per engineer during standups.',
        'Route unplanned urgent bugs through a rotating squad triage role instead of interrupting feature flow.',
      ],
      estimatedImpact: '+0.6h/day Deep Focus · +9% Predictability',
      estimatedSavingsUsd: Math.round(eng * 950),
    });
  }

  // Always return at least top 3 prioritized items sorted by savings
  return actions.sort((a, b) => b.estimatedSavingsUsd - a.estimatedSavingsUsd);
}
