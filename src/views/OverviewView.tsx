import React from 'react';
import { DollarSign, Lightbulb } from 'lucide-react';
import { HorizontalBarGroup, MultiLineTrendChart } from '../components/Charts';
import { GranularKpiGrid } from '../components/GranularKpiGrid';
import { MetricCard } from '../components/MetricCard';
import { PRE_AI_BASELINE } from '../data/baselines';
import { generateImprovementActions } from '../engine/improvementAdvisor';
import { computeMetricsForScope, computeSprintTrends } from '../engine/rollupEngine';
import { ComputedMetrics, SyntheticDataset } from '../types/sdlc';

interface OverviewViewProps {
  dataset: SyntheticDataset;
  metrics: ComputedMetrics;
  sprintWindow: number[];
  highlightKey?: string;
  onDrillToNode: (id: string) => void;
  onGoToView: (view: 'units' | 'roi' | 'hierarchy' | 'flow' | 'advisor') => void;
}

const formatUsd = (n: number) =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : `$${Math.round(n / 1000)}k`;

export const OverviewView: React.FC<OverviewViewProps> = ({
  dataset,
  metrics,
  sprintWindow,
  highlightKey,
  onDrillToNode,
  onGoToView,
}) => {
  const trends = computeSprintTrends(dataset, metrics.scopeId);
  const unitNodes = dataset.nodes.filter((n) => n.level === 'unit');
  const unitMetrics = unitNodes.map((u) => ({
    node: u,
    m: computeMetricsForScope(dataset, u.id, sprintWindow),
  }));

  const doraTone =
    metrics.doraBand === 'Elite'
      ? 'green'
      : metrics.doraBand === 'High'
        ? 'teal'
        : metrics.doraBand === 'Medium'
          ? 'amber'
          : 'red';

  const returnRatioPct = Math.min(
    100,
    Math.round((metrics.annualInvestmentUsd / Math.max(1, metrics.annualReturnUsd)) * 100)
  );

  return (
    <>
      <div className="page-header demo-dimmable">
        <div>
          <h1 className="page-title">Executive SDLC &amp; AI Intelligence Overview</h1>
          <p className="page-subtitle">
            Unified telemetry combining <strong>DORA Delivery Benchmarks</strong>,{' '}
            <strong>Engineering Flow &amp; Experience</strong>,{' '}
            <strong>AI Utilization + Quality Guardrails</strong>, and{' '}
            <strong>Jira / ServiceNow / CI/CD</strong> data for {metrics.scopeName}.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="crumb-btn" onClick={() => onGoToView('flow')}>
            Inspect Jira / SNOW / Raw Data →
          </button>
          <button type="button" className="crumb-btn" onClick={() => onGoToView('hierarchy')}>
            Drill 7-Level Hierarchy →
          </button>
          <button type="button" className="crumb-btn" onClick={() => onGoToView('advisor')}>
            <Lightbulb size={13} /> KPI Coach &amp; Actions →
          </button>
          <button type="button" className="crumb-btn current" onClick={() => onGoToView('roi')}>
            Efficiency ROI Simulator →
          </button>
        </div>
      </div>

      {/* Telco Demo Context Banner */}
      <div
        className="card demo-dimmable"
        style={{
          padding: '10px 16px',
          background: '#f8fafc',
          borderColor: '#cbd5e1',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          fontSize: 12.5,
        }}
      >
        <div>
          <strong style={{ color: '#0e7c7b' }}>TelcoNova Communications · 5G BSS &amp; OSS:</strong>{' '}
          Modernizing <strong>5G eSIM &amp; Onboarding</strong>,{' '}
          <strong>Converged Billing</strong>, and <strong>Enterprise Fiber</strong> across Jira,
          GitHub, SonarQube, Snyk, Zephyr, ServiceNow, Datadog, PagerDuty &amp; Kubecost.
        </div>
        <span className="badge badge-neutral">
          Top Action: {generateImprovementActions(metrics)[0]?.title.slice(0, 42) ?? 'Healthy'}...
        </span>
      </div>

      {/* Executive Dollar Value: Investment vs. Return */}
      <div
        className={`card demo-dimmable ${highlightKey === 'exec-roi' ? 'demo-spotlight' : ''}`}
        style={{
          background: 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)',
          borderColor: '#86efac',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
            gap: 14,
            alignItems: 'center',
          }}
        >
          <div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#166534',
                textTransform: 'uppercase',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <DollarSign size={13} /> Executive Investment vs. Return
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, marginTop: 2 }}>{metrics.scopeName}</div>
            <div style={{ fontSize: 11.5, color: '#425066' }}>
              {metrics.engineerCount} engineers · {metrics.fteCapacityUnlocked} FTE unlocked
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: '#6b788e', fontWeight: 700 }}>ANNUAL INVESTMENT</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#131d2e' }}>
              {formatUsd(metrics.annualInvestmentUsd)}
            </div>
            <div style={{ fontSize: 11, color: '#425066' }}>AI tools + CI/CD &amp; telemetry</div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: '#6b788e', fontWeight: 700 }}>GROSS DOLLAR RETURN</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#166534' }}>
              {formatUsd(metrics.annualReturnUsd)}
            </div>
            <div style={{ fontSize: 11, color: '#425066' }}>Capacity + defect avoidance</div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: '#6b788e', fontWeight: 700 }}>NET DOLLAR BENEFIT</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#0e7c7b' }}>
              +{formatUsd(metrics.netDollarBenefitUsd)}
            </div>
            <div style={{ fontSize: 11, color: '#425066' }}>Annual net value created</div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: '#6b788e', fontWeight: 700 }}>ROI &amp; PAYBACK</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#6d28d9' }}>
              {metrics.roiMultiple}x ROI
            </div>
            <div style={{ fontSize: 11, color: '#425066' }}>
              Payback in {metrics.paybackMonths} months
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#425066', whiteSpace: 'nowrap' }}>
            Investment ({returnRatioPct}%) vs. Return (100%)
          </span>
          <div
            style={{
              flex: 1,
              height: 10,
              borderRadius: 999,
              background: 'linear-gradient(90deg, #16a34a, #0e7c7b)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${returnRatioPct}%`,
                height: '100%',
                background: '#1e293b',
                borderRight: '2px solid #fff',
              }}
              title={`Annual Investment: ${formatUsd(metrics.annualInvestmentUsd)}`}
            />
          </div>
        </div>
      </div>

      {/* Top 5 Headline KPIs */}
      <div className={`kpi-grid-5 demo-dimmable ${highlightKey === 'kpis' ? 'demo-spotlight' : ''}`}>
        <MetricCard
          label="DORA Delivery Band"
          value={metrics.doraBand}
          badgeText={`${metrics.deploymentFreqPerWeek}/wk deploys`}
          badgeTone={doraTone}
          footLeft={`Lead time: ${metrics.leadTimeHours}h`}
          footRight={`CFR: ${metrics.changeFailureRatePct}%`}
        />
        <MetricCard
          label="Flow & Experience Index"
          value={`${metrics.experienceIndex}/100`}
          badgeText={`+${metrics.experienceIndex - PRE_AI_BASELINE.experienceIndex} vs baseline`}
          badgeTone="blue"
          footLeft={`Focus: ${metrics.focusHoursPerDay}h/day`}
          footRight={`PR wait: ${metrics.prReviewWaitHours}h`}
        />
        <MetricCard
          label="AI Code Contribution"
          value={`${metrics.aiCodeSharePct}%`}
          badgeText={`${metrics.aiCodeSurvivalPct}% 14d survival`}
          badgeTone={metrics.aiCodeSurvivalPct >= 80 ? 'green' : 'amber'}
          footLeft={`AI bug-fix: ${metrics.aiBugFixPct}%`}
          footRight={`AI tests: ${metrics.aiTestGenPct}%`}
        />
        <MetricCard
          label="Pipeline & SNOW Auto"
          value={`${metrics.pipelineAutomationPct}%`}
          badgeText={`${metrics.snowAutoApprovalPct}% auto-CAB`}
          badgeTone={metrics.pipelineFailurePct <= 10 ? 'teal' : 'amber'}
          footLeft={`CI Fail: ${metrics.pipelineFailurePct}%`}
          footRight={`Auto-fix: ${metrics.autoRemediationPct}%`}
        />
        <MetricCard
          label="Efficiency Unlocked"
          value={`${metrics.hoursSavedPerSprint.toLocaleString()} hrs`}
          badgeText={`${metrics.fteCapacityUnlocked} FTE eq.`}
          badgeTone="purple"
          footLeft={`-${metrics.leadTimeCompressionPct}% cycle time`}
          footRight={`+${formatUsd(metrics.netDollarBenefitUsd)} net`}
        />
      </div>

      {/* Scorecard + AI Quality Trend */}
      <div className={`grid-2 demo-dimmable ${highlightKey === 'trends' ? 'demo-spotlight' : ''}`}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Delivery &amp; Flow Scorecard vs. Pre-AI Baseline</h3>
              <p className="card-sub">
                Market-standard delivery &amp; engineering quality benchmarks
              </p>
            </div>
            <span className={`badge badge-${doraTone}`}>{metrics.doraBand} Band</span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Benchmark Metric</th>
                  <th>Baseline</th>
                  <th>Current</th>
                  <th>Delta</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>Deployment Frequency</strong> (DORA)
                  </td>
                  <td>{PRE_AI_BASELINE.deploymentFreqPerWeek}/wk</td>
                  <td>
                    <strong>{metrics.deploymentFreqPerWeek}/wk</strong>
                  </td>
                  <td>
                    <span className="badge badge-green">
                      +
                      {Math.round(
                        ((metrics.deploymentFreqPerWeek - PRE_AI_BASELINE.deploymentFreqPerWeek) /
                          PRE_AI_BASELINE.deploymentFreqPerWeek) *
                          100
                      )}
                      %
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Lead Time for Changes</strong> (DORA)
                  </td>
                  <td>{PRE_AI_BASELINE.leadTimeHours}h</td>
                  <td>
                    <strong>{metrics.leadTimeHours}h</strong>
                  </td>
                  <td>
                    <span className="badge badge-green">-{metrics.leadTimeCompressionPct}%</span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Change Failure Rate</strong> (DORA)
                  </td>
                  <td>{PRE_AI_BASELINE.changeFailureRatePct}%</td>
                  <td>
                    <strong>{metrics.changeFailureRatePct}%</strong>
                  </td>
                  <td>
                    <span className="badge badge-teal">
                      -
                      {(PRE_AI_BASELINE.changeFailureRatePct - metrics.changeFailureRatePct).toFixed(
                        1
                      )}{' '}
                      pts
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>MTTR / Recovery Time</strong> (DORA)
                  </td>
                  <td>{PRE_AI_BASELINE.mttrHours}h</td>
                  <td>
                    <strong>{metrics.mttrHours}h</strong>
                  </td>
                  <td>
                    <span className="badge badge-green">
                      -{(PRE_AI_BASELINE.mttrHours - metrics.mttrHours).toFixed(1)}h
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>PR Throughput / Eng / Sprint</strong> (Flow Speed)
                  </td>
                  <td>{PRE_AI_BASELINE.prThroughputPerEng}</td>
                  <td>
                    <strong>{metrics.prThroughputPerEng}</strong>
                  </td>
                  <td>
                    <span className="badge badge-blue">
                      +{(metrics.prThroughputPerEng - PRE_AI_BASELINE.prThroughputPerEng).toFixed(1)}{' '}
                      PRs
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Escaped Defect Rate</strong> (Delivery Quality)
                  </td>
                  <td>{PRE_AI_BASELINE.escapedDefectPct}%</td>
                  <td>
                    <strong>{metrics.escapedDefectPct}%</strong>
                  </td>
                  <td>
                    <span className="badge badge-green">
                      -{(PRE_AI_BASELINE.escapedDefectPct - metrics.escapedDefectPct).toFixed(1)} pts
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">AI Adoption vs. Quality &amp; Automation Trend</h3>
              <p className="card-sub">
                Tracks AI code share alongside 14-day survival and pipeline automation across sprints
              </p>
            </div>
          </div>
          <MultiLineTrendChart
            labels={trends.map((t) => t.label)}
            series={[
              {
                name: 'AI Code Share',
                color: '#2563eb',
                values: trends.map((t) => t.aiCodeSharePct),
                unit: '%',
              },
              {
                name: '14d AI Survival (Quality)',
                color: '#1f7a4c',
                values: trends.map((t) => t.aiCodeSurvivalPct),
                unit: '%',
              },
              {
                name: 'Pipeline Automation',
                color: '#0e7c7b',
                values: trends.map((t) => t.pipelineAutomationPct),
                unit: '%',
              },
              {
                name: 'Pipeline Failure Rate',
                color: '#b4362e',
                values: trends.map((t) => t.pipelineFailurePct),
                unit: '%',
              },
            ]}
          />
        </div>
      </div>

      {/* Unit Comparison Matrix & AI Utilization Bars */}
      <div className="grid-1-2 demo-dimmable">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">AI &amp; Automation Utilization Profile</h3>
              <p className="card-sub">End-to-end SDLC intelligence beyond standard metrics</p>
            </div>
          </div>
          <HorizontalBarGroup
            items={[
              {
                label: 'AI-Generated Code Share',
                sublabel: 'Git PR LOC',
                value: metrics.aiCodeSharePct,
                max: 100,
                color: '#2563eb',
                suffix: '%',
              },
              {
                label: '14-Day AI Code Survival',
                sublabel: 'Anti-churn guardrail',
                value: metrics.aiCodeSurvivalPct,
                max: 100,
                color: '#1f7a4c',
                suffix: '%',
              },
              {
                label: 'AI-Assisted Bug Fixing',
                sublabel: 'Jira & SNOW Incidents',
                value: metrics.aiBugFixPct,
                max: 100,
                color: '#6d28d9',
                suffix: '%',
              },
              {
                label: 'AI Test Generation Share',
                sublabel: 'Unit & E2E coverage',
                value: metrics.aiTestGenPct,
                max: 100,
                color: '#a8640b',
                suffix: '%',
              },
              {
                label: 'Zero-Touch Pipeline Stages',
                sublabel: 'CI/CD automation',
                value: metrics.pipelineAutomationPct,
                max: 100,
                color: '#0e7c7b',
                suffix: '%',
              },
              {
                label: 'ServiceNow Auto-CAB Approval',
                sublabel: 'Low-risk release automation',
                value: metrics.snowAutoApprovalPct,
                max: 100,
                color: '#0284c7',
                suffix: '%',
              },
            ]}
          />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Cross-Unit Performance &amp; Dollar Value</h3>
              <p className="card-sub">
                Click any functional unit to re-scope all KPIs &amp; inspect unit bottlenecks
              </p>
            </div>
            <button type="button" className="crumb-btn" onClick={() => onGoToView('units')}>
              Open Unit Workbenches →
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Functional Unit</th>
                  <th>Eng</th>
                  <th>DORA</th>
                  <th>Flow Index</th>
                  <th>AI Code %</th>
                  <th>Pipe Auto %</th>
                  <th>Net $ Return</th>
                </tr>
              </thead>
              <tbody>
                {unitMetrics.map(({ node, m }) => (
                  <tr
                    key={node.id}
                    className="clickable"
                    onClick={() => {
                      onDrillToNode(node.id);
                      onGoToView('units');
                    }}
                  >
                    <td>
                      <strong>{node.name}</strong>
                      <div style={{ fontSize: 11, color: '#6b788e' }}>{node.title}</div>
                    </td>
                    <td>{m.engineerCount}</td>
                    <td>
                      <span
                        className={`badge badge-${
                          m.doraBand === 'Elite'
                            ? 'green'
                            : m.doraBand === 'High'
                              ? 'teal'
                              : 'amber'
                        }`}
                      >
                        {m.doraBand}
                      </span>
                    </td>
                    <td>
                      <strong>{m.experienceIndex}</strong>/100
                    </td>
                    <td>{m.aiCodeSharePct}%</td>
                    <td>{m.pipelineAutomationPct}%</td>
                    <td>
                      <strong style={{ color: '#166534' }}>
                        +{formatUsd(m.netDollarBenefitUsd)}
                      </strong>{' '}
                      <span style={{ fontSize: 11, color: '#6b788e' }}>({m.roiMultiple}x)</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 21 Minute-Level Engineering & SDLC KPIs */}
      <GranularKpiGrid metrics={metrics} highlight={highlightKey === 'granular'} />
    </>
  );
};
