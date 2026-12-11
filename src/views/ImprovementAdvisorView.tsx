import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lightbulb, Sparkles } from 'lucide-react';
import { MetricCard } from '../components/MetricCard';
import { generateImprovementActions } from '../engine/improvementAdvisor';
import { ComputedMetrics, OrgNode } from '../types/sdlc';

interface ImprovementAdvisorViewProps {
  metrics: ComputedMetrics;
  nodes: OrgNode[];
  onSelectScope: (id: string) => void;
  highlightKey?: string;
}

const formatUsd = (n: number) =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : `$${Math.round(n / 1000)}k`;

export const ImprovementAdvisorView: React.FC<ImprovementAdvisorViewProps> = ({
  metrics,
  nodes,
  onSelectScope,
  highlightKey,
}) => {
  const actions = useMemo(() => generateImprovementActions(metrics), [metrics]);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    actions.slice(0, 3).map((a) => a.id)
  );

  const projects = useMemo(() => nodes.filter((n) => n.level === 'project'), [nodes]);

  const toggleAction = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const activeActions = actions.filter((a) => selectedIds.includes(a.id));
  const projectedAddedUsd = activeActions.reduce((s, a) => s + a.estimatedSavingsUsd, 0);
  const projectedTotalReturn = metrics.annualReturnUsd + projectedAddedUsd;
  const projectedRoi = Number(
    (projectedTotalReturn / Math.max(1, metrics.annualInvestmentUsd)).toFixed(1)
  );

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">KPI Improvement Advisor &amp; Action Plan</h1>
          <p className="page-subtitle">
            Data-driven recommendations triggered by minute-level bottlenecks in{' '}
            <strong>{metrics.scopeName}</strong> ({metrics.engineerCount} engineers). Select actions
            below to model their combined uplift.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#425066' }}>
            Compare Project Lens:
          </span>
          <select
            className="sprint-select"
            aria-label="Switch Project for Improvement Plan"
            value={metrics.scopeId}
            onChange={(e) => onSelectScope(e.target.value)}
          >
            <option value="org-1">Enterprise · TelcoNova Communications</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                Project · {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Action Plan Impact Summary */}
      <div className="kpi-grid-4">
        <MetricCard
          label="Bottlenecks Detected"
          value={`${actions.length} Actions`}
          badgeText={`${actions.filter((a) => a.priority.startsWith('P1')).length} P1 High Impact`}
          badgeTone="amber"
          footLeft={`Scope: ${metrics.scopeName}`}
          footRight={`DORA: ${metrics.doraBand}`}
        />
        <MetricCard
          label="Selected Plan Uplift"
          value={`+${formatUsd(projectedAddedUsd)}`}
          badgeText={`${activeActions.length} selected`}
          badgeTone="green"
          footLeft={`Current return: ${formatUsd(metrics.annualReturnUsd)}`}
          footRight={`Projected: ${formatUsd(projectedTotalReturn)}`}
        />
        <MetricCard
          label="Projected ROI Multiple"
          value={`${projectedRoi}x`}
          badgeText={`From ${metrics.roiMultiple}x current`}
          badgeTone="purple"
          footLeft={`Investment: ${formatUsd(metrics.annualInvestmentUsd)}`}
          footRight={`Payback: ${Math.max(0.8, (metrics.annualInvestmentUsd / Math.max(1, projectedTotalReturn)) * 12).toFixed(1)} mo`}
        />
        <MetricCard
          label="Target Lead Time Gain"
          value={
            activeActions.length >= 2
              ? `${Math.max(22, Math.round(metrics.leadTimeHours * 0.68))}h`
              : `${metrics.leadTimeHours}h`
          }
          badgeText="Estimated after fixes"
          badgeTone="teal"
          footLeft={`Current: ${metrics.leadTimeHours}h`}
          footRight={`QA bounce: ${metrics.qaBounceRatePct}%`}
        />
      </div>

      {/* Action Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {actions.map((act, idx) => {
          const checked = selectedIds.includes(act.id);
          return (
            <div
              key={act.id}
              className={`card ${highlightKey === 'advisor-cards' && idx === 0 ? 'demo-spotlight' : ''}`}
              style={{
                borderColor: checked ? '#0e7c7b' : '#dbe1ea',
                background: checked ? '#f7fdfc' : '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleAction(act.id)}
                    style={{ marginTop: 4, width: 16, height: 16, accentColor: '#0e7c7b', cursor: 'pointer' }}
                    aria-label={`Include ${act.title}`}
                  />
                  <div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                      <span
                        className={`badge badge-${
                          act.priority.startsWith('P1')
                            ? 'red'
                            : act.priority.startsWith('P2')
                              ? 'amber'
                              : 'blue'
                        }`}
                      >
                        {act.priority}
                      </span>
                      <span className="badge badge-neutral">{act.category}</span>
                      <span style={{ fontSize: 11.5, color: '#6b788e' }}>
                        Owner: <strong>{act.ownerUnit}</strong>
                      </span>
                    </div>
                    <h3 style={{ margin: '5px 0 2px', fontSize: 16 }}>
                      <Lightbulb size={15} color="#a8640b" style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
                      {act.title}
                    </h3>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#166534' }}>
                    +{formatUsd(act.estimatedSavingsUsd)}/yr
                  </div>
                  <div style={{ fontSize: 11.5, fontWeight: 600, color: '#0e7c7b' }}>
                    {act.estimatedImpact}
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: 12,
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: '#f8fafc',
                  border: '1px solid #dbe1ea',
                  fontSize: 12.5,
                }}
              >
                <div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: '#6b788e' }}>
                    TRIGGERED SIGNAL ({act.triggerMetricLabel.toUpperCase()})
                  </div>
                  <div style={{ marginTop: 3 }}>
                    Current: <strong style={{ color: '#b4362e' }}>{act.currentValue}</strong>
                  </div>
                  <div>
                    Target: <strong style={{ color: '#166534' }}>{act.targetValue}</strong>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: '#6b788e' }}>
                    DIAGNOSED ROOT CAUSE
                  </div>
                  <div style={{ marginTop: 3, color: '#425066' }}>{act.rootCause}</div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#6b788e' }}>
                  RECOMMENDED EXECUTION PLAYBOOK
                </div>
                {act.actionSteps.map((step) => (
                  <div
                    key={step}
                    style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 12.5, color: '#131d2e' }}
                  >
                    <CheckCircle2 size={14} color="#0e7c7b" style={{ flex: 'none', marginTop: 2 }} />
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {actions.length === 0 && (
          <div className="card" style={{ textAlign: 'center', padding: 28 }}>
            <Sparkles size={24} color="#0e7c7b" />
            <h3 style={{ margin: '8px 0 4px' }}>All Key Thresholds Healthy</h3>
            <p style={{ margin: 0, color: '#425066', fontSize: 13 }}>
              {metrics.scopeName} meets target thresholds across PR flow, QA stability, AI
              guardrails, and SNOW governance.
            </p>
          </div>
        )}
      </div>
    </>
  );
};
