import React, { useState } from 'react';
import { ComputedMetrics } from '../types/sdlc';

interface GranularKpiGridProps {
  metrics: ComputedMetrics;
  highlight?: boolean;
}

type CategoryTab = 'all' | 'pr' | 'quality' | 'qa' | 'ops' | 'ai';

interface MinuteRow {
  category: Exclude<CategoryTab, 'all'>;
  name: string;
  sourceTool: string;
  value: string;
  target: string;
  status: 'good' | 'watch' | 'risk';
  meaning: string;
}

export const GranularKpiGrid: React.FC<GranularKpiGridProps> = ({ metrics, highlight }) => {
  const [cat, setCat] = useState<CategoryTab>('all');

  const rows: MinuteRow[] = [
    // Agile & PR Flow (Jira + GitHub)
    {
      category: 'pr',
      name: 'Flow Efficiency',
      sourceTool: 'Jira',
      value: `${metrics.flowEfficiencyPct}%`,
      target: '>= 45%',
      status: metrics.flowEfficiencyPct >= 44 ? 'good' : metrics.flowEfficiencyPct >= 34 ? 'watch' : 'risk',
      meaning: 'Active dev/ops work time vs. total elapsed wait + active time.',
    },
    {
      category: 'pr',
      name: 'Sprint Predictability',
      sourceTool: 'Jira Agile',
      value: `${metrics.sprintPredictabilityPct}%`,
      target: '>= 85%',
      status: metrics.sprintPredictabilityPct >= 84 ? 'good' : metrics.sprintPredictabilityPct >= 75 ? 'watch' : 'risk',
      meaning: 'Committed sprint stories completed within the sprint.',
    },
    {
      category: 'pr',
      name: 'Mid-Sprint Scope Creep',
      sourceTool: 'Jira Agile',
      value: `${metrics.scopeCreepPct}%`,
      target: '< 10%',
      status: metrics.scopeCreepPct <= 11 ? 'good' : metrics.scopeCreepPct <= 18 ? 'watch' : 'risk',
      meaning: 'Unplanned tickets injected after sprint commitment.',
    },
    {
      category: 'pr',
      name: 'Avg PR Size',
      sourceTool: 'GitHub',
      value: `${metrics.avgPrSizeLoc} LOC`,
      target: '< 250 LOC',
      status: metrics.avgPrSizeLoc <= 250 ? 'good' : metrics.avgPrSizeLoc <= 330 ? 'watch' : 'risk',
      meaning: 'Smaller pull requests get reviewed faster with fewer bugs.',
    },
    {
      category: 'pr',
      name: 'Oversized PRs (>350 LOC)',
      sourceTool: 'GitHub',
      value: `${metrics.oversizedPrPct}%`,
      target: '< 15%',
      status: metrics.oversizedPrPct <= 15 ? 'good' : metrics.oversizedPrPct <= 30 ? 'watch' : 'risk',
      meaning: 'Share of large diffs slowing review velocity.',
    },
    {
      category: 'pr',
      name: 'Time to 1st Review Reply',
      sourceTool: 'GitHub',
      value: `${metrics.prFirstResponseHours}h`,
      target: '< 3.0h',
      status: metrics.prFirstResponseHours <= 3.5 ? 'good' : metrics.prFirstResponseHours <= 6 ? 'watch' : 'risk',
      meaning: 'Wait time before receiving first human or bot feedback.',
    },
    {
      category: 'pr',
      name: 'Merge After Approval',
      sourceTool: 'GitHub',
      value: `${metrics.prMergeAfterApprovalHours}h`,
      target: '< 2.0h',
      status: metrics.prMergeAfterApprovalHours <= 2.2 ? 'good' : 'watch',
      meaning: 'Idle queue wait after PR approval before merge.',
    },
    {
      category: 'pr',
      name: 'Active WIP / Engineer',
      sourceTool: 'Jira',
      value: `${metrics.avgWipPerEng}`,
      target: '<= 2.0',
      status: metrics.avgWipPerEng <= 2.2 ? 'good' : metrics.avgWipPerEng <= 2.8 ? 'watch' : 'risk',
      meaning: 'Concurrent tickets in progress per engineer.',
    },

    // Code Quality & AppSec (SonarQube + Snyk + Veracode)
    {
      category: 'quality',
      name: 'Sonar Quality Gate Pass',
      sourceTool: 'SonarQube',
      value: `${metrics.sonarQualityGatePassPct}%`,
      target: '>= 90%',
      status: metrics.sonarQualityGatePassPct >= 88 ? 'good' : metrics.sonarQualityGatePassPct >= 78 ? 'watch' : 'risk',
      meaning: 'PRs passing static code reliability & maintainability gates.',
    },
    {
      category: 'quality',
      name: 'Code Duplication',
      sourceTool: 'SonarQube',
      value: `${metrics.codeDuplicationPct}%`,
      target: '< 3.0%',
      status: metrics.codeDuplicationPct <= 3.2 ? 'good' : metrics.codeDuplicationPct <= 5.0 ? 'watch' : 'risk',
      meaning: 'Duplicated code blocks increasing maintenance burden.',
    },
    {
      category: 'quality',
      name: 'Cognitive Complexity',
      sourceTool: 'SonarQube',
      value: `${metrics.avgCognitiveComplexity}`,
      target: '< 12.0',
      status: metrics.avgCognitiveComplexity <= 13 ? 'good' : metrics.avgCognitiveComplexity <= 17 ? 'watch' : 'risk',
      meaning: 'Control-flow nesting complexity per analyzed module.',
    },
    {
      category: 'quality',
      name: 'Technical Debt Accrued',
      sourceTool: 'SonarQube',
      value: `${metrics.techDebtHours}h`,
      target: 'Trend ↓',
      status: 'watch',
      meaning: 'Estimated remediation effort for open code smells.',
    },
    {
      category: 'quality',
      name: 'Critical / High CVEs',
      sourceTool: 'Snyk / Veracode',
      value: `${metrics.criticalHighCvesCount}`,
      target: '0',
      status: metrics.criticalHighCvesCount <= 5 ? 'good' : metrics.criticalHighCvesCount <= 25 ? 'watch' : 'risk',
      meaning: 'Open high-severity dependency & container vulnerabilities.',
    },
    {
      category: 'quality',
      name: 'Mean Time to Patch CVE',
      sourceTool: 'Snyk',
      value: `${metrics.avgCvePatchDays}d`,
      target: '< 3.0d',
      status: metrics.avgCvePatchDays <= 3.2 ? 'good' : metrics.avgCvePatchDays <= 5.5 ? 'watch' : 'risk',
      meaning: 'Average days to remediate flagged security CVEs.',
    },

    // Testing & QA (Zephyr + Xray + Playwright + k6)
    {
      category: 'qa',
      name: 'Defect Detection Efficiency',
      sourceTool: 'Jira + Zephyr',
      value: `${metrics.defectDetectionEfficiencyPct}%`,
      target: '>= 85%',
      status: metrics.defectDetectionEfficiencyPct >= 83 ? 'good' : metrics.defectDetectionEfficiencyPct >= 75 ? 'watch' : 'risk',
      meaning: 'Share of total defects caught in QA before production.',
    },
    {
      category: 'qa',
      name: 'Test Suite Pass Rate',
      sourceTool: 'Zephyr / Xray',
      value: `${metrics.testPassRatePct}%`,
      target: '>= 94%',
      status: metrics.testPassRatePct >= 93 ? 'good' : metrics.testPassRatePct >= 88 ? 'watch' : 'risk',
      meaning: 'Executed test cases passing across regression runs.',
    },
    {
      category: 'qa',
      name: 'Req. Traceability',
      sourceTool: 'Zephyr / Xray',
      value: `${metrics.requirementTraceabilityPct}%`,
      target: '>= 95%',
      status: metrics.requirementTraceabilityPct >= 92 ? 'good' : 'watch',
      meaning: 'Jira stories linked to executed test cases & evidence.',
    },
    {
      category: 'qa',
      name: 'Regression Cycle Time',
      sourceTool: 'Playwright Grid',
      value: `${metrics.avgRegressionHours}h`,
      target: '< 2.5h',
      status: metrics.avgRegressionHours <= 2.8 ? 'good' : metrics.avgRegressionHours <= 4.2 ? 'watch' : 'risk',
      meaning: 'Elapsed time to complete full E2E regression suite.',
    },
    {
      category: 'qa',
      name: 'API Contract Pass Rate',
      sourceTool: 'TMF / Pact',
      value: `${metrics.apiContractPassPct}%`,
      target: '>= 96%',
      status: metrics.apiContractPassPct >= 95 ? 'good' : 'watch',
      meaning: 'BSS/OSS OpenAPI schema compatibility pass rate.',
    },
    {
      category: 'qa',
      name: 'p95 Load Test Latency',
      sourceTool: 'k6 Load',
      value: `${metrics.p95LoadLatencyMs} ms`,
      target: '< 220 ms',
      status: metrics.p95LoadLatencyMs <= 220 ? 'good' : metrics.p95LoadLatencyMs <= 300 ? 'watch' : 'risk',
      meaning: '95th-percentile API response time under peak load test.',
    },
    {
      category: 'qa',
      name: 'QA Bounce-Back Rate',
      sourceTool: 'Jira QA',
      value: `${metrics.qaBounceRatePct}%`,
      target: '< 10%',
      status: metrics.qaBounceRatePct <= 11 ? 'good' : metrics.qaBounceRatePct <= 18 ? 'watch' : 'risk',
      meaning: 'Tickets rejected back from QA to Delivery Engineering.',
    },
    {
      category: 'qa',
      name: 'Flaky CI Test Share',
      sourceTool: 'Playwright Grid',
      value: `${metrics.flakyTestFailureSharePct}%`,
      target: '< 18%',
      status: metrics.flakyTestFailureSharePct <= 20 ? 'good' : metrics.flakyTestFailureSharePct <= 35 ? 'watch' : 'risk',
      meaning: 'CI failures caused by flaky tests rather than real bugs.',
    },

    // Operations, ITSM, Observability & FinOps
    {
      category: 'ops',
      name: 'First-Contact Resolution',
      sourceTool: 'ServiceNow',
      value: `${metrics.firstContactResolutionPct}%`,
      target: '>= 78%',
      status: metrics.firstContactResolutionPct >= 75 ? 'good' : metrics.firstContactResolutionPct >= 65 ? 'watch' : 'risk',
      meaning: 'Ops tickets resolved without L2/L3 escalation.',
    },
    {
      category: 'ops',
      name: 'Mean Time to Acknowledge',
      sourceTool: 'PagerDuty',
      value: `${metrics.mttaMinutes}m`,
      target: '< 5.0m',
      status: metrics.mttaMinutes <= 5.5 ? 'good' : metrics.mttaMinutes <= 9 ? 'watch' : 'risk',
      meaning: 'Average minutes for on-call SRE to acknowledge alert.',
    },
    {
      category: 'ops',
      name: 'MTBF (Reliability)',
      sourceTool: 'Datadog APM',
      value: `${metrics.mtbfHours}h`,
      target: '>= 24h',
      status: metrics.mtbfHours >= 20 ? 'good' : 'watch',
      meaning: 'Mean time between customer-impacting prod incidents.',
    },
    {
      category: 'ops',
      name: 'Alert Noise Deduplication',
      sourceTool: 'Dynatrace / Prom',
      value: `${metrics.alertNoiseDeduplicationPct}%`,
      target: '>= 70%',
      status: metrics.alertNoiseDeduplicationPct >= 68 ? 'good' : 'watch',
      meaning: 'Duplicate alert storms suppressed before human paging.',
    },
    {
      category: 'ops',
      name: 'SNOW Auto-CAB Approval',
      sourceTool: 'ServiceNow',
      value: `${metrics.snowAutoApprovalPct}%`,
      target: '>= 75%',
      status: metrics.snowAutoApprovalPct >= 70 ? 'good' : metrics.snowAutoApprovalPct >= 45 ? 'watch' : 'risk',
      meaning: 'Low-risk CHGs auto-approved via automated policy gates.',
    },
    {
      category: 'ops',
      name: 'Deploy Rollback Rate',
      sourceTool: 'ArgoCD',
      value: `${metrics.rollbackRatePct}%`,
      target: '< 4.0%',
      status: metrics.rollbackRatePct <= 4.5 ? 'good' : metrics.rollbackRatePct <= 8 ? 'watch' : 'risk',
      meaning: 'Production releases requiring automated or manual rollback.',
    },
    {
      category: 'ops',
      name: 'CI Compute Cost / Sprint',
      sourceTool: 'Kubecost',
      value: `$${metrics.ciComputeCostPerSprintUsd.toLocaleString()}`,
      target: 'Optimized',
      status: 'good',
      meaning: 'Cloud runner & ephemeral cluster spend per sprint.',
    },
    {
      category: 'ops',
      name: 'IaC Drift Compliance',
      sourceTool: 'Terraform Cloud',
      value: `${metrics.iacDriftCompliancePct}%`,
      target: '>= 92%',
      status: metrics.iacDriftCompliancePct >= 90 ? 'good' : 'watch',
      meaning: 'Environments matching GitOps Terraform state without drift.',
    },

    // AI Precision & Guardrails
    {
      category: 'ai',
      name: 'IDE Suggestion Accept Rate',
      sourceTool: 'AI Copilot',
      value: `${metrics.aiSuggestionAcceptRatePct}%`,
      target: '30–45%',
      status: metrics.aiSuggestionAcceptRatePct >= 28 ? 'good' : 'watch',
      meaning: 'Copilot completions accepted by engineers in IDE.',
    },
    {
      category: 'ai',
      name: 'AI PR Review Catch Rate',
      sourceTool: 'PR Agent',
      value: `${metrics.aiPrReviewCatchPct}%`,
      target: '>= 45%',
      status: metrics.aiPrReviewCatchPct >= 45 ? 'good' : 'watch',
      meaning: 'PRs where AI reviewer flagged bugs before human review.',
    },
    {
      category: 'ai',
      name: 'AI Active Engineer Spread',
      sourceTool: 'AI Copilot',
      value: `${metrics.aiAdoptionSpreadPct}%`,
      target: '>= 75%',
      status: metrics.aiAdoptionSpreadPct >= 70 ? 'good' : metrics.aiAdoptionSpreadPct >= 50 ? 'watch' : 'risk',
      meaning: 'Share of engineers actively using AI >55% of workdays.',
    },
    {
      category: 'ai',
      name: '14-Day AI Code Survival',
      sourceTool: 'GitHub + AI',
      value: `${metrics.aiCodeSurvivalPct}%`,
      target: '>= 80%',
      status: metrics.aiCodeSurvivalPct >= 80 ? 'good' : metrics.aiCodeSurvivalPct >= 72 ? 'watch' : 'risk',
      meaning: 'Guardrail confirming AI code stays in prod without churn.',
    },
  ];

  const visible = cat === 'all' ? rows : rows.filter((r) => r.category === cat);

  return (
    <div className={`card ${highlight ? 'demo-spotlight' : ''}`}>
      <div className="card-header">
        <div>
          <h3 className="card-title">
            Industry-Standard Tool-Mapped Metrics ({rows.length} Granular KPIs)
          </h3>
          <p className="card-sub">
            Mapped directly to Jira, GitHub, SonarQube, Snyk, Zephyr, Datadog, PagerDuty,
            ServiceNow, ArgoCD &amp; Kubecost for <strong>{metrics.scopeName}</strong>
          </p>
        </div>

        <div className="tab-bar">
          {(
            [
              ['all', `All ${rows.length}`],
              ['pr', 'Agile & PR'],
              ['quality', 'Sonar & Sec'],
              ['qa', 'Zephyr & QA'],
              ['ops', 'Ops, SRE & FinOps'],
              ['ai', 'AI Precision'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              className={`tab-btn ${cat === id ? 'active' : ''}`}
              onClick={() => setCat(id)}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))',
          gap: 10,
          maxHeight: highlight ? 330 : 480,
          overflowY: 'auto',
          paddingRight: 4,
        }}
      >
        {visible.map((r) => (
          <div
            key={r.name}
            style={{
              padding: '10px 12px',
              borderRadius: 9,
              border: '1px solid #dbe1ea',
              background: '#f8fafc',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#425066' }}>{r.name}</span>
              <span
                className={`badge badge-${
                  r.status === 'good' ? 'green' : r.status === 'watch' ? 'amber' : 'red'
                }`}
              >
                {r.status === 'good' ? 'Healthy' : r.status === 'watch' ? 'Watch' : 'Bottleneck'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <strong style={{ fontSize: 18, color: '#131d2e' }}>{r.value}</strong>
              <span className="badge badge-neutral" style={{ fontSize: 10 }}>
                {r.sourceTool}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: '#6b788e' }}>
              <span>{r.meaning}</span>
            </div>
            <div style={{ fontSize: 10.5, fontWeight: 600, color: '#0e7c7b' }}>
              Target: {r.target}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
