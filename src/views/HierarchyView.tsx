import React, { useMemo } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, DollarSign, Layers } from 'lucide-react';
import { GranularKpiGrid } from '../components/GranularKpiGrid';
import { MetricCard } from '../components/MetricCard';
import { computeMetricsForScope, getDirectChildren } from '../engine/rollupEngine';
import { ComputedMetrics, OrgLevel, SyntheticDataset } from '../types/sdlc';

interface HierarchyViewProps {
  dataset: SyntheticDataset;
  metrics: ComputedMetrics;
  sprintWindow: number[];
  highlightKey?: string;
  onSelectScope: (id: string) => void;
}

const LEVEL_LABEL: Record<OrgLevel, string> = {
  org: 'Level 1 · Organization',
  multi_unit: 'Level 2 · Multi-Unit Portfolio',
  unit: 'Level 3 · Functional Unit',
  project: 'Level 4 · Project',
  manager: 'Level 5 · Engineering Manager',
  lead: 'Level 6 · Tech Lead',
  engineer: 'Level 7 · Individual Engineer',
};

const CHILD_LEVEL_LABEL: Record<OrgLevel, string> = {
  org: 'Multi-Units in Organization',
  multi_unit: 'Functional Units in Portfolio',
  unit: 'Projects in Unit',
  project: 'Managers Leading Project',
  manager: 'Tech Leads Reporting to Manager',
  lead: 'Engineers in Squad',
  engineer: 'What This Engineer Is Working On (Jira · SNOW · PRs · AI Copilot)',
};

const formatUsd = (n: number) =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : `$${Math.round(n / 1000)}k`;

export const HierarchyView: React.FC<HierarchyViewProps> = ({
  dataset,
  metrics,
  sprintWindow,
  highlightKey,
  onSelectScope,
}) => {
  const currentNode = dataset.nodes.find((n) => n.id === metrics.scopeId) ?? dataset.nodes[0];
  const children = getDirectChildren(dataset.nodes, currentNode.id);
  const childMetrics = children.map((ch) => ({
    node: ch,
    m: computeMetricsForScope(dataset, ch.id, sprintWindow),
  }));

  const allEngineers = useMemo(
    () => dataset.nodes.filter((n) => n.level === 'engineer'),
    [dataset.nodes]
  );

  const allProjects = useMemo(
    () => dataset.nodes.filter((n) => n.level === 'project'),
    [dataset.nodes]
  );

  const orgBenchmark = computeMetricsForScope(dataset, 'org-1', sprintWindow);

  const isExecutiveTier =
    currentNode.level === 'org' ||
    currentNode.level === 'multi_unit' ||
    currentNode.level === 'unit' ||
    currentNode.level === 'project';

  const engIdx =
    currentNode.level === 'engineer'
      ? allEngineers.findIndex((e) => e.id === currentNode.id)
      : -1;

  const engineerRecentTickets = useMemo(() => {
    if (currentNode.level !== 'engineer') return [];
    const sSet = new Set(sprintWindow);
    return dataset.tickets
      .filter((t) => t.assigneeId === currentNode.id && sSet.has(t.sprint))
      .slice(-8)
      .reverse();
  }, [currentNode, dataset.tickets, sprintWindow]);

  const engineerCopilotLogs = useMemo(() => {
    if (currentNode.level !== 'engineer') return [];
    const sSet = new Set(sprintWindow);
    return dataset.copilotLogs
      .filter((c) => c.engineerId === currentNode.id && sSet.has(c.sprint))
      .slice(-8)
      .reverse();
  }, [currentNode, dataset.copilotLogs, sprintWindow]);

  const engineerSnow = useMemo(() => {
    if (currentNode.level !== 'engineer') return [];
    const sSet = new Set(sprintWindow);
    return dataset.snowRecords
      .filter((s) => s.assigneeId === currentNode.id && sSet.has(s.sprint))
      .slice(-6)
      .reverse();
  }, [currentNode, dataset.snowRecords, sprintWindow]);

  const engineerMonitoring = useMemo(() => {
    if (currentNode.level !== 'engineer') return [];
    const sSet = new Set(sprintWindow);
    return dataset.monitoringEvents
      .filter((m) => m.responderId === currentNode.id && sSet.has(m.sprint))
      .slice(-6)
      .reverse();
  }, [currentNode, dataset.monitoringEvents, sprintWindow]);

  const levelTiers: Array<{ level: OrgLevel; label: string; sampleId: string }> = [
    { level: 'org', label: '1. Org', sampleId: 'org-1' },
    { level: 'multi_unit', label: '2. Multi-Unit', sampleId: 'mu-1' },
    { level: 'unit', label: '3. Unit', sampleId: 'unit-delivery' },
    { level: 'project', label: '4. Project', sampleId: 'proj-checkout' },
    { level: 'manager', label: '5. Manager', sampleId: 'mgr-1' },
    { level: 'lead', label: '6. Lead', sampleId: 'lead-1' },
    { level: 'engineer', label: '7. Engineer', sampleId: 'eng-1' },
  ];

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">7-Level Hierarchical KPI Rollup</h1>
          <p className="page-subtitle">
            Currently inspecting <strong>{LEVEL_LABEL[currentNode.level]}</strong>:{' '}
            <strong>{currentNode.name}</strong> ({metrics.engineerCount} engineers,{' '}
            {metrics.ticketCount.toLocaleString()} Jira tickets, {metrics.snowCount.toLocaleString()}{' '}
            SNOW records).
          </p>
        </div>

        <div className="tab-bar" aria-label="Jump to hierarchy tier">
          {levelTiers.map((t) => (
            <button
              key={t.level}
              type="button"
              className={`tab-btn ${currentNode.level === t.level ? 'active' : ''}`}
              onClick={() => onSelectScope(t.sampleId)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Project Quick-Compare Switcher when at Project level */}
      {currentNode.level === 'project' && (
        <div
          className={`card ${highlightKey === 'project-lens' ? 'demo-spotlight' : ''}`}
          style={{
            background: '#f8fafc',
            borderColor: '#93c5fd',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            padding: '12px 16px',
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#2563eb', textTransform: 'uppercase' }}>
              Telco Project Lens · {currentNode.name}
            </div>
            <div style={{ fontSize: 13, color: '#425066', marginTop: 2 }}>{currentNode.title}</div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#425066' }}>Switch Project:</span>
            <select
              aria-label="Switch Telco Project"
              className="sprint-select"
              value={currentNode.id}
              onChange={(e) => onSelectScope(e.target.value)}
            >
              {allProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Engineer Switcher Strip when at Engineer level (or quick jump) */}
      {currentNode.level === 'engineer' && (
        <div
          className="card"
          style={{
            background: '#f0fdfa',
            borderColor: '#9ad8d6',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            padding: '12px 16px',
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#0e7c7b', textTransform: 'uppercase' }}>
              Individual Engineer Switcher ({engIdx + 1} of {allEngineers.length})
            </div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>
              {currentNode.name} · <span style={{ fontWeight: 500, color: '#425066' }}>{currentNode.title}</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="crumb-btn"
              onClick={() =>
                onSelectScope(
                  allEngineers[(engIdx - 1 + allEngineers.length) % allEngineers.length].id
                )
              }
            >
              <ChevronLeft size={14} /> Prev Engineer
            </button>
            <select
              aria-label="Choose Engineer"
              className="sprint-select"
              value={currentNode.id}
              onChange={(e) => onSelectScope(e.target.value)}
            >
              {allEngineers.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} — {e.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="crumb-btn"
              onClick={() =>
                onSelectScope(allEngineers[(engIdx + 1) % allEngineers.length].id)
              }
            >
              Next Engineer <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Executive Investment-to-Return Dollar Banner for Exec Layers */}
      {isExecutiveTier && (
        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, #f8fafc, #ecfdf5)',
            borderColor: '#86efac',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 14,
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#166534', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 4 }}>
              <DollarSign size={13} /> Executive Investment-to-Return
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, marginTop: 2 }}>{currentNode.name}</div>
            <div style={{ fontSize: 11.5, color: '#425066' }}>
              Annualized AI + CI/CD platform economics
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#6b788e', fontWeight: 700 }}>ANNUAL INVESTMENT</div>
            <div style={{ fontSize: 21, fontWeight: 700 }}>{formatUsd(metrics.annualInvestmentUsd)}</div>
            <div style={{ fontSize: 11, color: '#425066' }}>AI seats + telemetry</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#6b788e', fontWeight: 700 }}>ANNUAL RETURN</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#166534' }}>
              {formatUsd(metrics.annualReturnUsd)}
            </div>
            <div style={{ fontSize: 11, color: '#425066' }}>
              {metrics.fteCapacityUnlocked} FTE + quality avoidance
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#6b788e', fontWeight: 700 }}>NET DOLLAR BENEFIT</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#0e7c7b' }}>
              +{formatUsd(metrics.netDollarBenefitUsd)}
            </div>
            <div style={{ fontSize: 11, color: '#425066' }}>After tooling investment</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#6b788e', fontWeight: 700 }}>ROI &amp; PAYBACK</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#6d28d9' }}>
              {metrics.roiMultiple}x ROI
            </div>
            <div style={{ fontSize: 11, color: '#425066' }}>
              Payback in {metrics.paybackMonths} months
            </div>
          </div>
        </div>
      )}

      {/* Scope KPI Strip vs Org Benchmark */}
      <div className="kpi-grid-4">
        <MetricCard
          label="Scope DORA Band"
          value={metrics.doraBand}
          badgeText={`Org: ${orgBenchmark.doraBand}`}
          badgeTone={metrics.doraBand === 'Elite' ? 'green' : 'teal'}
          footLeft={`Deploy Freq: ${metrics.deploymentFreqPerWeek}/wk`}
          footRight={`Lead Time: ${metrics.leadTimeHours}h`}
        />
        <MetricCard
          label="Flow & Experience Index"
          value={`${metrics.experienceIndex}/100`}
          badgeText={`Org avg: ${orgBenchmark.experienceIndex}`}
          badgeTone={metrics.experienceIndex >= orgBenchmark.experienceIndex ? 'green' : 'amber'}
          footLeft={`Focus: ${metrics.focusHoursPerDay}h/day`}
          footRight={`PRs/Eng: ${metrics.prThroughputPerEng}`}
        />
        <MetricCard
          label="AI Code Share & Survival"
          value={`${metrics.aiCodeSharePct}%`}
          badgeText={`${metrics.aiCodeSurvivalPct}% survived`}
          badgeTone={metrics.aiCodeSurvivalPct >= 80 ? 'blue' : 'amber'}
          footLeft={`AI Bug Fix: ${metrics.aiBugFixPct}%`}
          footRight={`Rework: ${metrics.reworkPct}%`}
        />
        <MetricCard
          label="Pipeline Automation"
          value={`${metrics.pipelineAutomationPct}%`}
          badgeText={`${metrics.pipelineFailurePct}% fail`}
          badgeTone={metrics.pipelineFailurePct <= 10 ? 'teal' : 'red'}
          footLeft={`Auto-fix: ${metrics.autoRemediationPct}%`}
          footRight={`Saved: ${metrics.hoursSavedPerSprint.toLocaleString()}h`}
        />
      </div>

      {/* Children Drill-Down Table OR Engineer Activity Feed */}
      <div className={`card ${highlightKey === 'hierarchy-table' ? 'demo-spotlight' : ''}`}>
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <Layers size={16} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              {CHILD_LEVEL_LABEL[currentNode.level]}
            </h3>
            <p className="card-sub">
              {children.length > 0
                ? 'Click any row to drill down into the next organizational level.'
                : 'Live raw activity from Jira, ServiceNow (SNOW), and AI Copilot IDE for this engineer.'}
            </p>
          </div>
          {currentNode.parentId && (
            <button
              type="button"
              className="crumb-btn"
              onClick={() => onSelectScope(currentNode.parentId!)}
            >
              ↑ Step Up One Level
            </button>
          )}
        </div>

        {childMetrics.length > 0 ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name &amp; Role</th>
                  <th>Eng</th>
                  <th>Tickets</th>
                  <th>DORA</th>
                  <th>Lead Time</th>
                  <th>Flow Index</th>
                  <th>AI Code %</th>
                  <th>Pipe Auto %</th>
                  <th>Net $ Return</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {childMetrics.map(({ node, m }) => (
                  <tr
                    key={node.id}
                    className="clickable"
                    onClick={() => onSelectScope(node.id)}
                  >
                    <td>
                      <strong>{node.name}</strong>
                      <div style={{ fontSize: 11, color: '#6b788e' }}>{node.title}</div>
                    </td>
                    <td>{m.engineerCount}</td>
                    <td>{m.ticketCount.toLocaleString()}</td>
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
                    <td>{m.leadTimeHours}h</td>
                    <td>
                      <strong>{m.experienceIndex}</strong>
                    </td>
                    <td>{m.aiCodeSharePct}%</td>
                    <td>{m.pipelineAutomationPct}%</td>
                    <td>
                      <strong style={{ color: '#166534' }}>
                        {formatUsd(m.netDollarBenefitUsd)}
                      </strong>{' '}
                      <span style={{ fontSize: 11, color: '#6b788e' }}>({m.roiMultiple}x)</span>
                    </td>
                    <td>
                      <ArrowUpRight size={15} color="#0e7c7b" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                background: '#f6f8fb',
                border: '1px solid #dbe1ea',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 14,
              }}
            >
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#6b788e' }}>
                  COACHING &amp; FLOW SIGNAL
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>
                  {metrics.focusHoursPerDay} hrs/day deep focus
                </div>
                <div style={{ fontSize: 12, color: '#425066', marginTop: 4 }}>
                  PR review wait: {metrics.prReviewWaitHours}h · Feature allocation:{' '}
                  {metrics.featureAllocationPct}%.
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#6b788e' }}>
                  AI PAIR-CODING &amp; TESTING
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>
                  {metrics.aiCodeSharePct}% AI code · {metrics.aiCodeSurvivalPct}% 14d survival
                </div>
                <div style={{ fontSize: 12, color: '#425066', marginTop: 4 }}>
                  AI bug-fixes: {metrics.aiBugFixPct}% · AI test suites: {metrics.aiTestGenPct}%.
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#6b788e' }}>
                  CAPACITY &amp; VALUE CONTRIBUTED
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>
                  {metrics.hoursSavedPerSprint} hrs saved / sprint
                </div>
                <div style={{ fontSize: 12, color: '#425066', marginTop: 4 }}>
                  Equivalent to +{formatUsd(metrics.netDollarBenefitUsd)} net annual value.
                </div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card" style={{ padding: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                  {currentNode.unitType === 'operations'
                    ? 'Monitoring Alerts (Datadog/Prom) & ServiceNow Tickets'
                    : 'Recent Jira Tasks & ServiceNow (SNOW) Activity'}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {engineerMonitoring.map((mn) => (
                    <div
                      key={mn.id}
                      style={{
                        padding: '7px 10px',
                        borderRadius: 8,
                        background: '#fffbeb',
                        border: '1px solid #fde68a',
                        fontSize: 11.5,
                      }}
                    >
                      <strong className="mono">{mn.id}</strong> ({mn.sourceTool}) · {mn.signalName}{' '}
                      · {mn.autoHealed ? 'Auto-Healed' : `Ack ${mn.ackMinutes}m`}
                    </div>
                  ))}
                  {engineerRecentTickets.map((t) => (
                    <div
                      key={t.key}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 8,
                        background: '#f8fafc',
                        border: '1px solid #dbe1ea',
                        fontSize: 12,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <span>
                          <strong className="mono" style={{ color: '#0e7c7b' }}>
                            {t.key}
                          </strong>{' '}
                          · {t.title}
                        </span>
                        <span className="badge badge-blue">{t.type}</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#6b788e', marginTop: 3 }}>
                        Stage: {t.currentStage} · Dev {t.stageHours.deliveryEng.toFixed(1)}h · QA{' '}
                        {t.stageHours.testingQa}h · AI: {t.aiToolUsed}
                      </div>
                    </div>
                  ))}
                  {engineerSnow.map((sn) => (
                    <div
                      key={sn.number}
                      style={{
                        padding: '7px 10px',
                        borderRadius: 8,
                        background: '#f0fdfa',
                        border: '1px solid #b2e4e0',
                        fontSize: 11.5,
                      }}
                    >
                      <strong className="mono">{sn.number}</strong> ({sn.recordType}) ·{' '}
                      {sn.cmdbService} · {sn.state}
                    </div>
                  ))}
                </div>
              </div>

              <div className="card" style={{ padding: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                  What {currentNode.name} Is Doing with AI Copilot (IDE Telemetry)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {engineerCopilotLogs.map((cp) => (
                    <div
                      key={cp.id}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 8,
                        background: '#f5f3ff',
                        border: '1px solid #ddd6fe',
                        fontSize: 12,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <strong>{cp.activityType}</strong>
                        <span className="badge badge-purple">{cp.language}</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#425066', marginTop: 3 }}>
                        {cp.tool} · {cp.suggestionsAccepted}/{cp.suggestionsShown} suggestions
                        accepted ({cp.locAccepted} LOC) ·{' '}
                        <strong style={{ color: '#166534' }}>{cp.minutesSaved} min saved</strong> ·{' '}
                        <span className="mono">{cp.linkedJiraKey}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Granular Minute-Level Diagnostics for Selected Node */}
      <GranularKpiGrid metrics={metrics} />
    </>
  );
};
