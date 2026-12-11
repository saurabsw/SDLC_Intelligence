import React, { useEffect, useState } from 'react';
import { HandoffWaterfallChart, HorizontalBarGroup } from '../components/Charts';
import { MetricCard } from '../components/MetricCard';
import { UNIT_TOOL_MAP } from '../data/seedGenerator';
import { computeMetricsForScope } from '../engine/rollupEngine';
import { SyntheticDataset, UnitType } from '../types/sdlc';

interface UnitsViewProps {
  dataset: SyntheticDataset;
  sprintWindow: number[];
  initialUnitType?: UnitType;
  highlightKey?: string;
  onDrillToUnit: (unitId: string) => void;
}

const UNIT_TABS: Array<{ type: UnitType; id: string; label: string }> = [
  { type: 'delivery', id: 'unit-delivery', label: 'Delivery Engineering Unit' },
  { type: 'testing', id: 'unit-testing', label: 'Testing & QA Unit' },
  { type: 'operations', id: 'unit-ops', label: 'Operations & SRE Unit' },
  { type: 'platform', id: 'unit-platform', label: 'Platform & DevOps Unit' },
];

export const UnitsView: React.FC<UnitsViewProps> = ({
  dataset,
  sprintWindow,
  initialUnitType = 'delivery',
  highlightKey,
  onDrillToUnit,
}) => {
  const [selectedType, setSelectedType] = useState<UnitType>(initialUnitType);

  useEffect(() => {
    setSelectedType(initialUnitType);
  }, [initialUnitType]);

  const activeTab = UNIT_TABS.find((t) => t.type === selectedType) ?? UNIT_TABS[0];
  const toolProfile = UNIT_TOOL_MAP[selectedType];

  const unitMetrics = computeMetricsForScope(dataset, activeTab.id, sprintWindow);
  const orgMetrics = computeMetricsForScope(dataset, 'org-1', sprintWindow);

  const unitPipes = dataset.pipelines.filter(
    (p) => p.unitType === selectedType && sprintWindow.includes(p.sprint)
  );
  const failedPipes = unitPipes.filter((p) => p.status === 'fail');
  const codeFails = failedPipes.filter((p) => p.failureReason === 'code').length;
  const flakyFails = failedPipes.filter((p) => p.failureReason === 'flaky_test').length;
  const infraFails = failedPipes.filter((p) => p.failureReason === 'infra').length;

  const unitMons = dataset.monitoringEvents.filter(
    (m) => m.unitType === selectedType && sprintWindow.includes(m.sprint)
  );
  const monByTool = {
    datadog: unitMons.filter((m) => m.sourceTool === 'Datadog APM').length,
    prometheus: unitMons.filter((m) => m.sourceTool === 'Prometheus Alertmanager').length,
    dynatrace: unitMons.filter((m) => m.sourceTool === 'Dynatrace AI').length,
    pagerduty: unitMons.filter((m) => m.sourceTool === 'PagerDuty').length,
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Unit-Segregated Workbenches &amp; Tool Lenses</h1>
          <p className="page-subtitle">
            Dedicated metrics per Telco unit: <strong>Delivery (Agile &amp; DORA)</strong>,{' '}
            <strong>Testing (Defects Raised vs. Prod Opened)</strong>,{' '}
            <strong>Operations (Tickets, P1s, Escalations &amp; Monitoring)</strong>, and{' '}
            <strong>Platform (CI/CD &amp; DevSecOps)</strong>.
          </p>
        </div>

        <div className="tab-bar" role="tablist" aria-label="Select functional unit">
          {UNIT_TABS.map((t) => (
            <button
              key={t.type}
              type="button"
              role="tab"
              aria-selected={selectedType === t.type}
              className={`tab-btn ${selectedType === t.type ? 'active' : ''}`}
              onClick={() => {
                setSelectedType(t.type);
                onDrillToUnit(t.id);
              }}
            >
              {t.label.replace(' Unit', '')}
            </button>
          ))}
        </div>
      </div>

      {/* Authentic Tool Ownership Banner */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(90deg, #f0fdfa, #f8fafc)',
          borderColor: '#b2e4e0',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#0e7c7b', textTransform: 'uppercase' }}>
            {activeTab.label} · {unitMetrics.engineerCount} Engineers
          </div>
          <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 2 }}>
            Primary Systems: {toolProfile.primaryTools.join(' · ')}
          </div>
          <div style={{ fontSize: 12, color: '#425066', marginTop: 2 }}>{toolProfile.workFocus}</div>
        </div>
        <span className="badge badge-teal">DORA {unitMetrics.doraBand}</span>
      </div>

      {/* =====================================================================
          1. DELIVERY ENGINEERING WORKBENCH (Agile + DORA + PR & AI Coding)
         ===================================================================== */}
      {selectedType === 'delivery' && (
        <>
          <div className="kpi-grid-4">
            <MetricCard
              label="DORA Delivery & Speed"
              value={`${unitMetrics.leadTimeHours}h`}
              badgeText={`DORA ${unitMetrics.doraBand}`}
              badgeTone="green"
              footLeft={`Deploys: ${unitMetrics.deploymentFreqPerWeek}/wk`}
              footRight={`CFR: ${unitMetrics.changeFailureRatePct}%`}
            />
            <MetricCard
              label="Agile Sprint Predictability"
              value={`${unitMetrics.sprintPredictabilityPct}%`}
              badgeText={`${unitMetrics.completedStoryPoints}/${unitMetrics.committedStoryPoints} pts`}
              badgeTone={unitMetrics.sprintPredictabilityPct >= 82 ? 'teal' : 'amber'}
              footLeft={`Avg WIP: ${unitMetrics.avgWipPerEng}/eng`}
              footRight={`Feature mix: ${unitMetrics.featureAllocationPct}%`}
            />
            <MetricCard
              label="PR Flow & Review Wait"
              value={`${unitMetrics.prReviewWaitHours}h`}
              badgeText={`Avg ${unitMetrics.avgPrSizeLoc} LOC`}
              badgeTone="blue"
              footLeft={`1st reply: ${unitMetrics.prFirstResponseHours}h`}
              footRight={`Oversized: ${unitMetrics.oversizedPrPct}%`}
            />
            <MetricCard
              label="AI Coding & 14d Survival"
              value={`${unitMetrics.aiCodeSharePct}%`}
              badgeText={`${unitMetrics.aiCodeSurvivalPct}% survival`}
              badgeTone="purple"
              footLeft={`Rework: ${unitMetrics.reworkPct}%`}
              footRight={`Saved: ${unitMetrics.hoursSavedPerSprint}h`}
            />
          </div>

          <div className={`grid-2 ${highlightKey === 'waterfall' ? 'demo-spotlight' : ''}`}>
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Agile &amp; DORA Jira-to-Prod Stage Flow</h3>
                  <p className="card-sub">
                    How Delivery Engineering stories move from Backlog through Code Review &amp; QA
                  </p>
                </div>
                <span className="badge badge-blue">{unitMetrics.ticketCount} Jira items</span>
              </div>
              <HandoffWaterfallChart stageHours={unitMetrics.avgStageHours} />
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Agile Velocity &amp; PR Hygiene Breakdown</h3>
                  <p className="card-sub">
                    Measures sprint execution discipline and code review efficiency
                  </p>
                </div>
              </div>
              <HorizontalBarGroup
                items={[
                  {
                    label: 'Agile Sprint Predictability',
                    sublabel: `${unitMetrics.completedStoryPoints} of ${unitMetrics.committedStoryPoints} story pts delivered`,
                    value: unitMetrics.sprintPredictabilityPct,
                    max: 100,
                    color: '#0e7c7b',
                    suffix: '%',
                  },
                  {
                    label: 'Unit Test Coverage (Pre-Merge)',
                    sublabel: 'Delivery repo test coverage',
                    value: unitMetrics.unitTestCoveragePct,
                    max: 100,
                    color: '#1f7a4c',
                    suffix: '%',
                  },
                  {
                    label: 'SonarQube Quality Gate Pass Rate',
                    sublabel: `Dup: ${unitMetrics.codeDuplicationPct}% · Debt: ${unitMetrics.techDebtHours}h`,
                    value: unitMetrics.sonarQualityGatePassPct,
                    max: 100,
                    color: '#2563eb',
                    suffix: '%',
                  },
                  {
                    label: 'Flow Efficiency (Active vs Wait)',
                    sublabel: `Scope creep: ${unitMetrics.scopeCreepPct}%`,
                    value: unitMetrics.flowEfficiencyPct,
                    max: 100,
                    color: '#6d28d9',
                    suffix: '%',
                  },
                  {
                    label: 'Oversized PR Share (>350 LOC)',
                    sublabel: `Avg ${unitMetrics.avgReviewIterations} review rounds`,
                    value: unitMetrics.oversizedPrPct,
                    max: 100,
                    color: '#a8640b',
                    suffix: '%',
                  },
                ]}
              />
            </div>
          </div>
        </>
      )}

      {/* =====================================================================
          2. TESTING & QA WORKBENCH (Defects Raised vs Prod Opened + Test Grid)
         ===================================================================== */}
      {selectedType === 'testing' && (
        <>
          <div className="kpi-grid-4">
            <MetricCard
              label="Defects Raised in QA"
              value={`${unitMetrics.qaDefectsRaisedCount}`}
              badgeText="Caught Pre-Prod"
              badgeTone="teal"
              footLeft={`Defect density: ${unitMetrics.defectDensityPerKloc}/KLOC`}
              footRight={`QA items: ${unitMetrics.ticketCount}`}
            />
            <MetricCard
              label="Production Defects Opened"
              value={`${unitMetrics.prodDefectsOpenedCount}`}
              badgeText={`${unitMetrics.escapedDefectPct}% escaped`}
              badgeTone={unitMetrics.prodDefectsOpenedCount <= 25 ? 'green' : 'red'}
              footLeft={`In-QA dwell: ${unitMetrics.avgStageHours.testingQa}h`}
              footRight={`Org QA avg: ${orgMetrics.avgStageHours.testingQa}h`}
            />
            <MetricCard
              label="Defect Detection Efficiency"
              value={`${unitMetrics.defectDetectionEfficiencyPct}%`}
              badgeText="QA vs Prod Ratio"
              badgeTone={unitMetrics.defectDetectionEfficiencyPct >= 82 ? 'green' : 'amber'}
              footLeft={`QA bounce rate: ${unitMetrics.qaBounceRatePct}%`}
              footRight={`Unit cov: ${unitMetrics.unitTestCoveragePct}%`}
            />
            <MetricCard
              label="AI Test Gen & Grid Auto"
              value={`${unitMetrics.aiTestGenPct}%`}
              badgeText={`${unitMetrics.pipelineAutomationPct}% grid auto`}
              badgeTone="purple"
              footLeft={`Flaky share: ${unitMetrics.flakyTestFailureSharePct}%`}
              footRight={`Saved: ${unitMetrics.hoursSavedPerSprint}h`}
            />
          </div>

          <div className={`grid-2 ${highlightKey === 'waterfall' ? 'demo-spotlight' : ''}`}>
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">QA Defects Raised vs. Production Defects Opened</h3>
                  <p className="card-sub">
                    Tracks how effectively Testing &amp; QA intercepts defects before customer release
                  </p>
                </div>
                <span className="badge badge-teal">
                  DDE {unitMetrics.defectDetectionEfficiencyPct}%
                </span>
              </div>
              <HorizontalBarGroup
                items={[
                  {
                    label: 'Defects Raised & Caught in QA (Pre-Prod)',
                    sublabel: 'Intercepted in Playwright / TM Forum QA grid',
                    value: unitMetrics.qaDefectsRaisedCount,
                    max: Math.max(1, unitMetrics.qaDefectsRaisedCount + unitMetrics.prodDefectsOpenedCount),
                    color: '#0e7c7b',
                    suffix: ' defects',
                  },
                  {
                    label: 'Production Defects Opened (Escaped)',
                    sublabel: 'Customer-impacting bugs / prod incidents',
                    value: unitMetrics.prodDefectsOpenedCount,
                    max: Math.max(1, unitMetrics.qaDefectsRaisedCount + unitMetrics.prodDefectsOpenedCount),
                    color: '#b4362e',
                    suffix: ' defects',
                  },
                  {
                    label: 'QA Rejection / Bounce-Back Rate',
                    sublabel: 'Stories returned to Delivery for missing acceptance',
                    value: unitMetrics.qaBounceRatePct,
                    max: 100,
                    color: '#a8640b',
                    suffix: '%',
                  },
                ]}
              />
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Test Grid Stability &amp; Failure Diagnostics</h3>
                  <p className="card-sub">
                    {failedPipes.length} failed test grid runs out of {unitPipes.length.toLocaleString()} executions
                  </p>
                </div>
                <span className="badge badge-amber">
                  {unitMetrics.flakyTestFailureSharePct}% flaky share
                </span>
              </div>
              <HorizontalBarGroup
                items={[
                  {
                    label: 'Flaky E2E / Staging Test Failures',
                    sublabel: 'Non-deterministic Playwright / HSS simulator failures',
                    value: flakyFails,
                    max: Math.max(failedPipes.length, 1),
                    color: '#a8640b',
                    suffix: ' runs',
                  },
                  {
                    label: 'Genuine Regression / Contract Defects',
                    sublabel: 'Real assertion failures caught before deploy',
                    value: codeFails,
                    max: Math.max(failedPipes.length, 1),
                    color: '#b4362e',
                    suffix: ' runs',
                  },
                  {
                    label: 'Zephyr / Xray Test Pass Rate',
                    sublabel: `Req traceability: ${unitMetrics.requirementTraceabilityPct}% · Regression: ${unitMetrics.avgRegressionHours}h`,
                    value: unitMetrics.testPassRatePct,
                    max: 100,
                    color: '#2563eb',
                    suffix: '%',
                  },
                  {
                    label: 'TM Forum API Contract Pass Rate',
                    sublabel: `k6 p95 load latency: ${unitMetrics.p95LoadLatencyMs} ms`,
                    value: unitMetrics.apiContractPassPct,
                    max: 100,
                    color: '#0e7c7b',
                    suffix: '%',
                  },
                ]}
              />
            </div>
          </div>
        </>
      )}

      {/* =====================================================================
          3. OPERATIONS & SRE WORKBENCH (Tickets, P1s, Escalations, SLA & Monitoring)
         ===================================================================== */}
      {selectedType === 'operations' && (
        <>
          <div className="kpi-grid-4">
            <MetricCard
              label="Total Ops Tickets Handled"
              value={`${unitMetrics.opsTotalTicketsCount}`}
              badgeText={`${unitMetrics.opsSlaCompliancePct}% SLA met`}
              badgeTone="teal"
              footLeft={`SNOW INC/CHG/PRB: ${unitMetrics.snowCount}`}
              footRight={`Ops tasks: ${unitMetrics.ticketCount}`}
            />
            <MetricCard
              label="P1 Critical Incidents"
              value={`${unitMetrics.opsP1Count}`}
              badgeText={`MTTR ${unitMetrics.mttrHours}h`}
              badgeTone={unitMetrics.opsP1Count <= 22 ? 'amber' : 'red'}
              footLeft={`P2: ${unitMetrics.opsP2Count} · P3: ${unitMetrics.opsP3Count}`}
              footRight={`SLO: ${unitMetrics.sloCompliancePct}%`}
            />
            <MetricCard
              label="Ticket Escalations (L2 / L3)"
              value={`${unitMetrics.opsEscalatedCount}`}
              badgeText={`${unitMetrics.opsEscalationRatePct}% esc. rate`}
              badgeTone={unitMetrics.opsEscalationRatePct <= 25 ? 'green' : 'amber'}
              footLeft={`AI triage: ${unitMetrics.aiBugFixPct}%`}
              footRight={`Auto-CAB: ${unitMetrics.snowAutoApprovalPct}%`}
            />
            <MetricCard
              label="Monitoring Alerts & Auto-Heal"
              value={`${unitMetrics.monitoringCount}`}
              badgeText={`${unitMetrics.monitoringAutoHealPct}% auto-healed`}
              badgeTone="purple"
              footLeft={`Datadog / Prom / Dynatrace`}
              footRight={`Saved: ${unitMetrics.hoursSavedPerSprint}h`}
            />
          </div>

          <div className={`grid-2 ${highlightKey === 'waterfall' ? 'demo-spotlight' : ''}`}>
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">ServiceNow Ticket Volume, P1s &amp; Escalations</h3>
                  <p className="card-sub">
                    Incident priority mix, L2/L3 escalations, and SLA adherence in Operations &amp; SRE
                  </p>
                </div>
                <span className="badge badge-green">
                  SLA {unitMetrics.opsSlaCompliancePct}%
                </span>
              </div>
              <HorizontalBarGroup
                items={[
                  {
                    label: 'P1 Critical Incidents & Alerts',
                    sublabel: 'Customer-facing 5G / Billing severity 1',
                    value: unitMetrics.opsP1Count,
                    max: Math.max(1, unitMetrics.opsTotalTicketsCount),
                    color: '#b4362e',
                    suffix: ' P1s',
                  },
                  {
                    label: 'P2 Moderate Incidents & Changes',
                    sublabel: 'Degraded performance / manual CHG',
                    value: unitMetrics.opsP2Count,
                    max: Math.max(1, unitMetrics.opsTotalTicketsCount),
                    color: '#a8640b',
                    suffix: ' P2s',
                  },
                  {
                    label: 'Escalated Tickets (L2 App Ops / L3 SRE / Vendor)',
                    sublabel: `${unitMetrics.opsEscalationRatePct}% escalation rate`,
                    value: unitMetrics.opsEscalatedCount,
                    max: Math.max(1, unitMetrics.opsTotalTicketsCount),
                    color: '#6d28d9',
                    suffix: ' escalated',
                  },
                  {
                    label: 'First-Contact Resolution (FTR)',
                    sublabel: `MTTA: ${unitMetrics.mttaMinutes}m · MTBF: ${unitMetrics.mtbfHours}h`,
                    value: unitMetrics.firstContactResolutionPct,
                    max: 100,
                    color: '#2563eb',
                    suffix: '%',
                  },
                  {
                    label: 'SNOW Auto-CAB Standard Changes',
                    sublabel: `Avg CAB wait: ${unitMetrics.snowCabWaitHours}h · Noise dedup: ${unitMetrics.alertNoiseDeduplicationPct}%`,
                    value: unitMetrics.snowAutoApprovalPct,
                    max: 100,
                    color: '#0e7c7b',
                    suffix: '%',
                  },
                ]}
              />
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Observability &amp; Alerting Telemetry by Tool</h3>
                  <p className="card-sub">
                    {unitMons.length} monitoring alerts across Datadog, Prometheus, Dynatrace &amp; PagerDuty
                  </p>
                </div>
                <span className="badge badge-purple">
                  {unitMetrics.monitoringAutoHealPct}% auto-healed
                </span>
              </div>
              <HorizontalBarGroup
                items={[
                  {
                    label: 'Datadog APM Alerts',
                    sublabel: 'Latency, error budget & pod health',
                    value: monByTool.datadog,
                    max: Math.max(1, unitMons.length),
                    color: '#6d28d9',
                    suffix: ' alerts',
                  },
                  {
                    label: 'Prometheus Alertmanager',
                    sublabel: 'Kubernetes, Kafka lag & BGP signals',
                    value: monByTool.prometheus,
                    max: Math.max(1, unitMons.length),
                    color: '#0e7c7b',
                    suffix: ' alerts',
                  },
                  {
                    label: 'Dynatrace AI Anomaly Events',
                    sublabel: 'Root-cause service dependency events',
                    value: monByTool.dynatrace,
                    max: Math.max(1, unitMons.length),
                    color: '#2563eb',
                    suffix: ' alerts',
                  },
                  {
                    label: 'PagerDuty Escalation Pages',
                    sublabel: 'On-call human paging volume',
                    value: monByTool.pagerduty,
                    max: Math.max(1, unitMons.length),
                    color: '#b4362e',
                    suffix: ' pages',
                  },
                ]}
              />
            </div>
          </div>
        </>
      )}

      {/* =====================================================================
          4. PLATFORM & DEVOPS WORKBENCH (CI/CD Fleet, DevSecOps & OPA Auto-CAB)
         ===================================================================== */}
      {selectedType === 'platform' && (
        <>
          <div className="kpi-grid-4">
            <MetricCard
              label="CI/CD Pipeline Automation"
              value={`${unitMetrics.pipelineAutomationPct}%`}
              badgeText="Jenkins / ArgoCD / Actions"
              badgeTone="teal"
              footLeft={`Fail rate: ${unitMetrics.pipelineFailurePct}%`}
              footRight={`${unitMetrics.pipelineCount.toLocaleString()} runs`}
            />
            <MetricCard
              label="Runner Queue & Build Speed"
              value={`${unitMetrics.avgCiDurationMin}m`}
              badgeText={`Queue: ${unitMetrics.buildQueueWaitMin}m`}
              badgeTone="green"
              footLeft={`SAST/100: ${unitMetrics.sastFindingsPer100Runs}`}
              footRight={`Flow: ${unitMetrics.experienceIndex}/100`}
            />
            <MetricCard
              label="SNOW OPA Auto-CAB Gate"
              value={`${unitMetrics.snowAutoApprovalPct}%`}
              badgeText={`Wait: ${unitMetrics.snowCabWaitHours}h`}
              badgeTone="blue"
              footLeft={`Infra alerts: ${unitMetrics.monitoringCount}`}
              footRight={`Auto-heal: ${unitMetrics.monitoringAutoHealPct}%`}
            />
            <MetricCard
              label="Platform Efficiency & ROI"
              value={`${unitMetrics.hoursSavedPerSprint.toLocaleString()}h`}
              badgeText={`${unitMetrics.fteCapacityUnlocked} FTE`}
              badgeTone="purple"
              footLeft={`Lead time: ${unitMetrics.leadTimeHours}h`}
              footRight={`ROI: ${unitMetrics.roiMultiple}x`}
            />
          </div>

          <div className={`grid-2 ${highlightKey === 'waterfall' ? 'demo-spotlight' : ''}`}>
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Platform Toolchain &amp; DevSecOps Health</h3>
                  <p className="card-sub">
                    Measures CI runner efficiency, ephemeral labs, and automated release gates
                  </p>
                </div>
              </div>
              <HorizontalBarGroup
                items={[
                  {
                    label: 'Zero-Touch Automated Pipeline Stages',
                    value: unitMetrics.pipelineAutomationPct,
                    max: 100,
                    color: '#0e7c7b',
                    suffix: '%',
                  },
                  {
                    label: 'OPA Policy Auto-CAB Approval',
                    value: unitMetrics.snowAutoApprovalPct,
                    max: 100,
                    color: '#2563eb',
                    suffix: '%',
                  },
                  {
                    label: 'CI/Infra Auto-Remediation Rate',
                    value: unitMetrics.autoRemediationPct,
                    max: 100,
                    color: '#6d28d9',
                    suffix: '%',
                  },
                  {
                    label: 'IaC Drift Compliance (Terraform / ArgoCD)',
                    sublabel: `CI Compute: $${unitMetrics.ciComputeCostPerSprintUsd}/sprint · Idle waste: ${unitMetrics.idleEnvWastePct}%`,
                    value: unitMetrics.iacDriftCompliancePct,
                    max: 100,
                    color: '#1f7a4c',
                    suffix: '%',
                  },
                ]}
              />
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Platform CI Failure Root Causes</h3>
                  <p className="card-sub">
                    {failedPipes.length} failed runs out of {unitPipes.length.toLocaleString()} total runs
                  </p>
                </div>
              </div>
              <HorizontalBarGroup
                items={[
                  {
                    label: 'IaC / Helm / Code Lint Failures',
                    value: codeFails,
                    max: Math.max(failedPipes.length, 1),
                    color: '#b4362e',
                    suffix: ' runs',
                  },
                  {
                    label: 'Flaky Integration Verification',
                    value: flakyFails,
                    max: Math.max(failedPipes.length, 1),
                    color: '#a8640b',
                    suffix: ' runs',
                  },
                  {
                    label: 'Runner / Registry / Infra Timeout',
                    value: infraFails,
                    max: Math.max(failedPipes.length, 1),
                    color: '#6d28d9',
                    suffix: ' runs',
                  },
                ]}
              />
            </div>
          </div>
        </>
      )}
    </>
  );
};
