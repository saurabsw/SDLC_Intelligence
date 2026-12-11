import React, { useEffect, useMemo, useState } from 'react';
import { BellRing, Code2, Download, Search, ShieldCheck, X } from 'lucide-react';
import { HandoffWaterfallChart } from '../components/Charts';
import { MetricCard } from '../components/MetricCard';
import { UNIT_TOOL_MAP } from '../data/seedGenerator';
import { getDescendantEngineerIds } from '../engine/rollupEngine';
import { ComputedMetrics, SyntheticDataset, UnitType } from '../types/sdlc';

interface FlowPipelineViewProps {
  dataset: SyntheticDataset;
  metrics: ComputedMetrics;
  sprintWindow: number[];
  highlightKey?: string;
  autoOpenSampleTicket?: boolean;
}

type DataTab =
  | 'jira'
  | 'snow'
  | 'monitoring'
  | 'quality'
  | 'zephyr'
  | 'finops'
  | 'prs'
  | 'pipelines'
  | 'copilot'
  | 'raw_json';

const PAGE_SIZE = 18;

export const FlowPipelineView: React.FC<FlowPipelineViewProps> = ({
  dataset,
  metrics,
  sprintWindow,
  highlightKey,
  autoOpenSampleTicket,
}) => {
  const [dataTab, setDataTab] = useState<DataTab>('jira');
  const [unitFilter, setUnitFilter] = useState<'all' | UnitType>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [aiOnly, setAiOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selectedTicketKey, setSelectedTicketKey] = useState<string | null>(null);
  const [rawSystemSource, setRawSystemSource] = useState<
    'jira' | 'snow' | 'monitoring' | 'quality' | 'zephyr' | 'finops' | 'github' | 'cicd' | 'copilot'
  >('jira');

  const engIds = useMemo(
    () => getDescendantEngineerIds(dataset.nodes, metrics.scopeId),
    [dataset.nodes, metrics.scopeId]
  );

  const nodeMap = useMemo(
    () => new Map(dataset.nodes.map((n) => [n.id, n.name])),
    [dataset.nodes]
  );

  const sSet = useMemo(() => new Set(sprintWindow), [sprintWindow]);
  const q = searchQuery.trim().toLowerCase();

  const filteredTickets = useMemo(() => {
    return dataset.tickets
      .filter((t) => engIds.has(t.assigneeId) && sSet.has(t.sprint))
      .filter((t) => (unitFilter === 'all' ? true : t.unitType === unitFilter))
      .filter((t) => (typeFilter === 'all' ? true : t.type === typeFilter))
      .filter((t) => (aiOnly ? t.aiAssistedFix || t.aiGeneratedTests : true))
      .filter((t) => {
        if (!q) return true;
        const engName = (nodeMap.get(t.assigneeId) ?? '').toLowerCase();
        return (
          t.key.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.epic.toLowerCase().includes(q) ||
          engName.includes(q)
        );
      })
      .slice()
      .reverse();
  }, [dataset.tickets, engIds, sSet, unitFilter, typeFilter, aiOnly, q, nodeMap]);

  const filteredSnow = useMemo(() => {
    return dataset.snowRecords
      .filter((sn) => engIds.has(sn.assigneeId) && sSet.has(sn.sprint))
      .filter((sn) => (unitFilter === 'all' ? true : sn.unitType === unitFilter))
      .filter((sn) => (aiOnly ? sn.aiTriageUsed || sn.cabAutoApproved : true))
      .filter((sn) => {
        if (!q) return true;
        return (
          sn.number.toLowerCase().includes(q) ||
          sn.shortDescription.toLowerCase().includes(q) ||
          sn.cmdbService.toLowerCase().includes(q)
        );
      })
      .slice()
      .reverse();
  }, [dataset.snowRecords, engIds, sSet, unitFilter, aiOnly, q]);

  const filteredMonitoring = useMemo(() => {
    return dataset.monitoringEvents
      .filter((mn) => engIds.has(mn.responderId) && sSet.has(mn.sprint))
      .filter((mn) => (unitFilter === 'all' ? true : mn.unitType === unitFilter))
      .filter((mn) => (aiOnly ? mn.autoHealed : true))
      .filter((mn) => {
        if (!q) return true;
        return (
          mn.id.toLowerCase().includes(q) ||
          mn.signalName.toLowerCase().includes(q) ||
          mn.serviceName.toLowerCase().includes(q) ||
          mn.sourceTool.toLowerCase().includes(q)
        );
      })
      .slice()
      .reverse();
  }, [dataset.monitoringEvents, engIds, sSet, unitFilter, aiOnly, q]);

  const filteredQuality = useMemo(() => {
    return dataset.qualityScans
      .filter((qs) => engIds.has(qs.authorId) && sSet.has(qs.sprint))
      .filter((qs) => (unitFilter === 'all' ? true : qs.unitType === unitFilter))
      .filter((qs) => {
        if (!q) return true;
        return (
          qs.id.toLowerCase().includes(q) ||
          qs.repoName.toLowerCase().includes(q) ||
          qs.tool.toLowerCase().includes(q) ||
          qs.linkedPrId.toLowerCase().includes(q)
        );
      })
      .slice()
      .reverse();
  }, [dataset.qualityScans, engIds, sSet, unitFilter, q]);

  const filteredZephyr = useMemo(() => {
    return dataset.testBatches
      .filter((tb) => engIds.has(tb.executorId) && sSet.has(tb.sprint))
      .filter((tb) => (unitFilter === 'all' ? true : tb.unitType === unitFilter))
      .filter((tb) => {
        if (!q) return true;
        return (
          tb.id.toLowerCase().includes(q) ||
          tb.suiteName.toLowerCase().includes(q) ||
          tb.tool.toLowerCase().includes(q) ||
          tb.linkedTicketKey.toLowerCase().includes(q)
        );
      })
      .slice()
      .reverse();
  }, [dataset.testBatches, engIds, sSet, unitFilter, q]);

  const filteredFinOps = useMemo(() => {
    return dataset.finOpsRecords
      .filter((fn) => engIds.has(fn.ownerId) && sSet.has(fn.sprint))
      .filter((fn) => (unitFilter === 'all' ? true : fn.unitType === unitFilter))
      .filter((fn) => {
        if (!q) return true;
        return (
          fn.id.toLowerCase().includes(q) ||
          fn.clusterOrEnv.toLowerCase().includes(q) ||
          fn.tool.toLowerCase().includes(q)
        );
      })
      .slice()
      .reverse();
  }, [dataset.finOpsRecords, engIds, sSet, unitFilter, q]);

  const filteredPrs = useMemo(() => {
    return dataset.prs
      .filter((p) => engIds.has(p.authorId) && sSet.has(p.sprint))
      .filter((p) => (unitFilter === 'all' ? true : p.unitType === unitFilter))
      .filter((p) => (aiOnly ? p.aiGeneratedLoc > 0 : true))
      .filter((p) => {
        if (!q) return true;
        return (
          p.id.toLowerCase().includes(q) ||
          p.ticketKey.toLowerCase().includes(q) ||
          p.title.toLowerCase().includes(q)
        );
      })
      .slice()
      .reverse();
  }, [dataset.prs, engIds, sSet, unitFilter, aiOnly, q]);

  const filteredPipelines = useMemo(() => {
    return dataset.pipelines
      .filter((ci) => engIds.has(ci.authorId) && sSet.has(ci.sprint))
      .filter((ci) => (unitFilter === 'all' ? true : ci.unitType === unitFilter))
      .filter((ci) => {
        if (!q) return true;
        return (
          ci.id.toLowerCase().includes(q) ||
          ci.prId.toLowerCase().includes(q) ||
          ci.ticketKey.toLowerCase().includes(q) ||
          ci.pipelineName.toLowerCase().includes(q)
        );
      })
      .slice()
      .reverse();
  }, [dataset.pipelines, engIds, sSet, unitFilter, q]);

  const filteredCopilot = useMemo(() => {
    return dataset.copilotLogs
      .filter((cp) => engIds.has(cp.engineerId) && sSet.has(cp.sprint))
      .filter((cp) => (unitFilter === 'all' ? true : cp.unitType === unitFilter))
      .filter((cp) => {
        if (!q) return true;
        return (
          cp.id.toLowerCase().includes(q) ||
          cp.linkedJiraKey.toLowerCase().includes(q) ||
          cp.activityType.toLowerCase().includes(q)
        );
      })
      .slice()
      .reverse();
  }, [dataset.copilotLogs, engIds, sSet, unitFilter, q]);

  useEffect(() => {
    setPage(1);
  }, [dataTab, unitFilter, typeFilter, aiOnly, searchQuery, metrics.scopeId, sprintWindow]);

  useEffect(() => {
    if (autoOpenSampleTicket && filteredTickets.length > 0) {
      setDataTab('jira');
      setSelectedTicketKey(filteredTickets[0].key);
    }
  }, [autoOpenSampleTicket, filteredTickets]);

  const prsByTicket = useMemo(() => {
    const m = new Map<string, { aiPct: number; count: number }>();
    for (const pr of dataset.prs) {
      const cur = m.get(pr.ticketKey);
      const aiPct = pr.totalLoc > 0 ? (pr.aiGeneratedLoc / pr.totalLoc) * 100 : 0;
      if (!cur) {
        m.set(pr.ticketKey, { aiPct, count: 1 });
      } else {
        m.set(pr.ticketKey, {
          aiPct: (cur.aiPct * cur.count + aiPct) / (cur.count + 1),
          count: cur.count + 1,
        });
      }
    }
    return m;
  }, [dataset.prs]);

  const activeTotal =
    dataTab === 'jira'
      ? filteredTickets.length
      : dataTab === 'snow'
        ? filteredSnow.length
        : dataTab === 'monitoring'
          ? filteredMonitoring.length
          : dataTab === 'quality'
            ? filteredQuality.length
            : dataTab === 'zephyr'
              ? filteredZephyr.length
              : dataTab === 'finops'
                ? filteredFinOps.length
                : dataTab === 'prs'
                  ? filteredPrs.length
                  : dataTab === 'pipelines'
                    ? filteredPipelines.length
                    : dataTab === 'copilot'
                      ? filteredCopilot.length
                      : 9;

  const totalPages = Math.max(1, Math.ceil(activeTotal / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;

  const inspectedTicket = useMemo(
    () =>
      selectedTicketKey
        ? dataset.tickets.find((t) => t.key === selectedTicketKey) ?? null
        : null,
    [dataset.tickets, selectedTicketKey]
  );

  const inspectedPrs = useMemo(
    () => (inspectedTicket ? dataset.prs.filter((p) => p.ticketKey === inspectedTicket.key) : []),
    [dataset.prs, inspectedTicket]
  );

  const inspectedPipes = useMemo(
    () =>
      inspectedTicket
        ? dataset.pipelines.filter((ci) => ci.ticketKey === inspectedTicket.key)
        : [],
    [dataset.pipelines, inspectedTicket]
  );

  const inspectedSnow = useMemo(
    () =>
      inspectedTicket
        ? dataset.snowRecords.filter((sn) => sn.linkedJiraKey === inspectedTicket.key)
        : [],
    [dataset.snowRecords, inspectedTicket]
  );

  const rawJsonSample = useMemo(() => {
    const map = {
      jira: {
        sourceSystem: 'Atlassian Jira REST API v3',
        totalMatchingRecords: filteredTickets.length,
        samplePayloads: filteredTickets.slice(0, 3),
      },
      snow: {
        sourceSystem: 'ServiceNow Table API',
        totalMatchingRecords: filteredSnow.length,
        samplePayloads: filteredSnow.slice(0, 3),
      },
      monitoring: {
        sourceSystem: 'Datadog / Prometheus / Dynatrace / PagerDuty Webhook',
        totalMatchingRecords: filteredMonitoring.length,
        samplePayloads: filteredMonitoring.slice(0, 3),
      },
      quality: {
        sourceSystem: 'SonarQube / Snyk / Veracode Quality & CVE API',
        totalMatchingRecords: filteredQuality.length,
        samplePayloads: filteredQuality.slice(0, 3),
      },
      zephyr: {
        sourceSystem: 'Zephyr Scale / Xray / TestRail Execution API',
        totalMatchingRecords: filteredZephyr.length,
        samplePayloads: filteredZephyr.slice(0, 3),
      },
      finops: {
        sourceSystem: 'Kubecost FinOps / Terraform Cloud / ArgoCD State',
        totalMatchingRecords: filteredFinOps.length,
        samplePayloads: filteredFinOps.slice(0, 3),
      },
      github: {
        sourceSystem: 'GitHub GraphQL / PR Webhook',
        totalMatchingRecords: filteredPrs.length,
        samplePayloads: filteredPrs.slice(0, 3),
      },
      cicd: {
        sourceSystem: 'GitHub Actions / Playwright Grid / ArgoCD / Jenkins',
        totalMatchingRecords: filteredPipelines.length,
        samplePayloads: filteredPipelines.slice(0, 3),
      },
      copilot: {
        sourceSystem: 'IDE AI Copilot Telemetry Stream',
        totalMatchingRecords: filteredCopilot.length,
        samplePayloads: filteredCopilot.slice(0, 3),
      },
    };
    return map[rawSystemSource];
  }, [
    rawSystemSource,
    filteredTickets,
    filteredSnow,
    filteredMonitoring,
    filteredQuality,
    filteredZephyr,
    filteredFinOps,
    filteredPrs,
    filteredPipelines,
    filteredCopilot,
  ]);

  const handleExportCsv = () => {
    const header =
      'Key,Epic,Title,Type,Unit,Sprint,Stage,AI_Tool,DevHrs,ReviewHrs,QAHrs,ReleaseHrs,OpsHrs\n';
    const rows = filteredTickets
      .slice(0, 500)
      .map(
        (t) =>
          `"${t.key}","${t.epic}","${t.title.replace(/"/g, '""')}","${t.type}","${t.unitType}",${t.sprint},"${t.currentStage}","${t.aiToolUsed}",${t.stageHours.deliveryEng},${t.stageHours.codeReview},${t.stageHours.testingQa},${t.stageHours.releaseGate},${t.stageHours.opsDeploy}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sdlc_jira_export_${metrics.scopeId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Raw Base Systems &amp; Industry Tool Telemetry</h1>
          <p className="page-subtitle">
            Unified telemetry ingested from Jira, ServiceNow, SonarQube, Snyk, Zephyr/Xray,
            Datadog/PagerDuty, GitHub, CI/CD &amp; Kubecost for{' '}
            <strong>{metrics.scopeName}</strong>.
          </p>
        </div>

        <button type="button" className="crumb-btn current" onClick={handleExportCsv}>
          <Download size={14} />
          Export Filtered CSV
        </button>
      </div>

      {/* Unit-to-System Ownership Matrix */}
      <div
        className="card"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 10,
          padding: '12px 14px',
          background: '#f8fafc',
        }}
      >
        {(
          [
            ['delivery', 'Delivery Engineering'],
            ['testing', 'Testing & QA'],
            ['operations', 'Operations & SRE'],
            ['platform', 'Platform & DevOps'],
          ] as const
        ).map(([uType, title]) => (
          <div
            key={uType}
            style={{
              padding: '8px 10px',
              borderRadius: 8,
              border: unitFilter === uType ? '1.5px solid #0e7c7b' : '1px solid #dbe1ea',
              background: '#fff',
              cursor: 'pointer',
            }}
            onClick={() => setUnitFilter(unitFilter === uType ? 'all' : uType)}
          >
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#0e7c7b' }}>{title}</div>
            <div style={{ fontSize: 11, color: '#131d2e', marginTop: 3, fontWeight: 600 }}>
              {UNIT_TOOL_MAP[uType].primaryTools.join(' · ')}
            </div>
          </div>
        ))}
      </div>

      {/* Base Systems Count Strip */}
      <div className="kpi-grid-5">
        <MetricCard
          label="Jira & Zephyr QA"
          value={`${metrics.ticketCount.toLocaleString()} / ${metrics.testBatchCount.toLocaleString()}`}
          badgeText={`${metrics.testPassRatePct}% pass`}
          badgeTone="blue"
          footLeft={`Flow eff: ${metrics.flowEfficiencyPct}%`}
          footRight={`DDE: ${metrics.defectDetectionEfficiencyPct}%`}
        />
        <MetricCard
          label="SonarQube & Snyk"
          value={`${metrics.qualityScanCount.toLocaleString()}`}
          badgeText={`${metrics.sonarQualityGatePassPct}% gate pass`}
          badgeTone="teal"
          footLeft={`CVEs: ${metrics.criticalHighCvesCount}`}
          footRight={`Debt: ${metrics.techDebtHours}h`}
        />
        <MetricCard
          label="ServiceNow (SNOW)"
          value={metrics.snowCount.toLocaleString()}
          badgeText={`${metrics.firstContactResolutionPct}% FTR`}
          badgeTone="green"
          footLeft={`Auto-CAB: ${metrics.snowAutoApprovalPct}%`}
          footRight={`MTTR: ${metrics.mttrHours}h`}
        />
        <MetricCard
          label="Monitoring & Alerts"
          value={metrics.monitoringCount.toLocaleString()}
          badgeText={`${metrics.monitoringAutoHealPct}% auto-heal`}
          badgeTone="amber"
          footLeft={`MTTA: ${metrics.mttaMinutes}m`}
          footRight={`SLO: ${metrics.sloCompliancePct}%`}
        />
        <MetricCard
          label="FinOps & CI/CD"
          value={`$${metrics.ciComputeCostPerSprintUsd.toLocaleString()}`}
          badgeText={`${metrics.iacDriftCompliancePct}% IaC OK`}
          badgeTone="purple"
          footLeft={`Waste: ${metrics.idleEnvWastePct}%`}
          footRight={`CI runs: ${metrics.pipelineCount.toLocaleString()}`}
        />
      </div>

      {/* Multi-System Explorer Card */}
      <div
        className={`card ${highlightKey === 'flow-explorer' ? 'demo-spotlight' : ''}`}
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 10,
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div className="tab-bar" role="tablist" aria-label="Base system datasets">
            <button type="button" className={`tab-btn ${dataTab === 'jira' ? 'active' : ''}`} onClick={() => setDataTab('jira')}>
              Jira ({filteredTickets.length.toLocaleString()})
            </button>
            <button type="button" className={`tab-btn ${dataTab === 'quality' ? 'active' : ''}`} onClick={() => setDataTab('quality')}>
              <ShieldCheck size={12} style={{ verticalAlign: 'text-bottom', marginRight: 3 }} />
              Sonar/Snyk ({filteredQuality.length.toLocaleString()})
            </button>
            <button type="button" className={`tab-btn ${dataTab === 'zephyr' ? 'active' : ''}`} onClick={() => setDataTab('zephyr')}>
              Zephyr QA ({filteredZephyr.length.toLocaleString()})
            </button>
            <button type="button" className={`tab-btn ${dataTab === 'snow' ? 'active' : ''}`} onClick={() => setDataTab('snow')}>
              SNOW ({filteredSnow.length.toLocaleString()})
            </button>
            <button type="button" className={`tab-btn ${dataTab === 'monitoring' ? 'active' : ''}`} onClick={() => setDataTab('monitoring')}>
              <BellRing size={12} style={{ verticalAlign: 'text-bottom', marginRight: 3 }} />
              Monitoring ({filteredMonitoring.length.toLocaleString()})
            </button>
            <button type="button" className={`tab-btn ${dataTab === 'finops' ? 'active' : ''}`} onClick={() => setDataTab('finops')}>
              FinOps/IaC ({filteredFinOps.length.toLocaleString()})
            </button>
            <button type="button" className={`tab-btn ${dataTab === 'prs' ? 'active' : ''}`} onClick={() => setDataTab('prs')}>
              Git PRs ({filteredPrs.length.toLocaleString()})
            </button>
            <button type="button" className={`tab-btn ${dataTab === 'pipelines' ? 'active' : ''}`} onClick={() => setDataTab('pipelines')}>
              CI/CD ({filteredPipelines.length.toLocaleString()})
            </button>
            <button type="button" className={`tab-btn ${dataTab === 'copilot' ? 'active' : ''}`} onClick={() => setDataTab('copilot')}>
              Copilot ({filteredCopilot.length.toLocaleString()})
            </button>
            <button type="button" className={`tab-btn ${dataTab === 'raw_json' ? 'active' : ''}`} onClick={() => setDataTab('raw_json')}>
              <Code2 size={12} style={{ verticalAlign: 'text-bottom', marginRight: 3 }} />
              Raw JSON
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
              <Search size={14} color="#6b788e" style={{ position: 'absolute', left: 9 }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search key, SQ, ZEP, FIN, CHG..."
                style={{
                  padding: '6px 10px 6px 28px',
                  borderRadius: 6,
                  border: '1px solid #dbe1ea',
                  fontSize: 12,
                  width: 210,
                }}
              />
            </div>

            <select
              className="sprint-select"
              aria-label="Filter by Unit"
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value as 'all' | UnitType)}
            >
              <option value="all">All Units</option>
              <option value="delivery">Delivery Engineering</option>
              <option value="testing">Testing &amp; QA</option>
              <option value="operations">Operations &amp; SRE</option>
              <option value="platform">Platform &amp; DevOps</option>
            </select>

            {dataTab === 'jira' && (
              <select
                className="sprint-select"
                aria-label="Filter by Issue Type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All Types</option>
                <option value="Story">Story</option>
                <option value="QA Test Plan">QA Test Plan</option>
                <option value="Automation">Automation</option>
                <option value="Bug">Bug</option>
                <option value="Ops Task">Ops Task</option>
                <option value="Incident">Incident</option>
              </select>
            )}

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
              <input type="checkbox" checked={aiOnly} onChange={(e) => setAiOnly(e.target.checked)} />
              AI / Auto-Heal Only
            </label>
          </div>
        </div>

        {/* Ticket Lineage Drawer */}
        {inspectedTicket && dataTab !== 'raw_json' && (
          <div className="detail-drawer" aria-label="Selected Jira Ticket Trace">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#0e7c7b', textTransform: 'uppercase' }}>
                  Cross-System Lineage · {inspectedTicket.epic}
                </div>
                <h3 style={{ margin: '2px 0 0', fontSize: 15.5 }}>
                  <span className="mono">{inspectedTicket.key}</span> — {inspectedTicket.title}
                </h3>
                <div style={{ fontSize: 12, color: '#425066', marginTop: 2 }}>
                  Project: <strong>{nodeMap.get(inspectedTicket.projectId)}</strong> · Assignee:{' '}
                  <strong>{nodeMap.get(inspectedTicket.assigneeId)}</strong> · AI Tool:{' '}
                  <strong>{inspectedTicket.aiToolUsed}</strong>
                </div>
              </div>
              <button type="button" className="crumb-btn" onClick={() => setSelectedTicketKey(null)}>
                <X size={14} /> Close
              </button>
            </div>

            <div className="grid-2">
              <div className="card" style={{ padding: 10 }}>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Jira Stage Dwell Breakdown</div>
                <HandoffWaterfallChart stageHours={inspectedTicket.stageHours} />
              </div>

              <div className="card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div style={{ fontSize: 12, fontWeight: 700 }}>
                  Linked SNOW ({inspectedSnow.length}) · PRs ({inspectedPrs.length}) · CI ({inspectedPipes.length})
                </div>
                {inspectedSnow.map((sn) => (
                  <div key={sn.number} style={{ padding: '5px 8px', background: '#f0fdfa', borderRadius: 6, border: '1px solid #b2e4e0', fontSize: 11.5 }}>
                    <strong className="mono">{sn.number}</strong> ({sn.recordType}) · {sn.cmdbService} ·{' '}
                    {sn.cabAutoApproved ? 'Auto-CAB Approved' : `CAB wait ${sn.approvalWaitHours}h`}
                  </div>
                ))}
                {inspectedPrs.slice(0, 2).map((pr) => (
                  <div key={pr.id} style={{ padding: '5px 8px', background: '#f6f8fb', borderRadius: 6, border: '1px solid #dbe1ea', fontSize: 11.5 }}>
                    <strong className="mono">{pr.id}</strong> · {pr.totalLoc} LOC ({Math.round((pr.aiGeneratedLoc / Math.max(1, pr.totalLoc)) * 100)}% AI)
                  </div>
                ))}
                {inspectedPipes.slice(0, 3).map((ci) => (
                  <div key={ci.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 8px', background: '#f6f8fb', borderRadius: 6, border: '1px solid #dbe1ea', fontSize: 11.5 }}>
                    <span>
                      <strong className="mono">{ci.id}</strong> · {ci.toolPlatform}
                    </span>
                    <span className={`badge badge-${ci.status === 'pass' ? 'green' : 'red'}`}>
                      {ci.status === 'pass' ? (ci.deployedToProd ? 'Prod' : 'Pass') : `Fail (${ci.failureReason})`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Active Table or Raw JSON */}
        {dataTab === 'raw_json' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              {(
                [
                  ['jira', 'Jira REST'],
                  ['quality', 'SonarQube / Snyk'],
                  ['zephyr', 'Zephyr / Xray QA'],
                  ['snow', 'ServiceNow'],
                  ['monitoring', 'Datadog / Prom'],
                  ['finops', 'Kubecost / Terraform'],
                  ['github', 'GitHub PR'],
                  ['cicd', 'CI/CD Runner'],
                  ['copilot', 'AI Copilot'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  className={`crumb-btn ${rawSystemSource === k ? 'current' : ''}`}
                  onClick={() => setRawSystemSource(k)}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <pre
              className="mono"
              style={{
                margin: 0,
                padding: 14,
                borderRadius: 10,
                background: '#0f172a',
                color: '#5eead4',
                fontSize: 12,
                maxHeight: 340,
                overflow: 'auto',
                lineHeight: 1.5,
              }}
            >
              {JSON.stringify(rawJsonSample, null, 2)}
            </pre>
          </div>
        ) : (
          <div className="table-wrap" style={{ maxHeight: 370, overflowY: 'auto' }}>
            {dataTab === 'jira' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Jira Key</th>
                    <th>Epic, Summary &amp; Assignee</th>
                    <th>Unit</th>
                    <th>Type</th>
                    <th>Stage</th>
                    <th>Dev + Rev</th>
                    <th>QA Dwell</th>
                    <th>AI %</th>
                    <th>AI Tooling</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.slice(startIdx, startIdx + PAGE_SIZE).map((t) => {
                    const prStat = prsByTicket.get(t.key);
                    return (
                      <tr key={t.key} className="clickable" style={{ background: selectedTicketKey === t.key ? '#e1f3f2' : undefined }} onClick={() => setSelectedTicketKey(t.key)}>
                        <td className="mono" style={{ fontWeight: 700, color: '#0e7c7b' }}>{t.key}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{t.title}</div>
                          <div style={{ fontSize: 11, color: '#6b788e' }}>{t.epic} · S{t.sprint} · {nodeMap.get(t.assigneeId)}</div>
                        </td>
                        <td><span className="badge badge-neutral">{t.unitType}</span></td>
                        <td><span className="badge badge-blue">{t.type}</span></td>
                        <td><span className={`badge badge-${t.currentStage === 'Deployed' ? 'green' : 'teal'}`}>{t.currentStage}</span></td>
                        <td>{(t.stageHours.deliveryEng + t.stageHours.codeReview).toFixed(1)}h</td>
                        <td>{t.stageHours.testingQa.toFixed(1)}h</td>
                        <td>{prStat ? `${Math.round(prStat.aiPct)}%` : '—'}</td>
                        <td><span className={`badge badge-${t.aiToolUsed === 'None' ? 'neutral' : 'blue'}`}>{t.aiToolUsed}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {dataTab === 'quality' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Scan ID</th>
                    <th>Tool &amp; Repository</th>
                    <th>PR Link</th>
                    <th>Quality Gate</th>
                    <th>Rating</th>
                    <th>Duplication</th>
                    <th>Complexity</th>
                    <th>Tech Debt</th>
                    <th>CVEs (Patch SLA)</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQuality.slice(startIdx, startIdx + PAGE_SIZE).map((qs) => (
                    <tr key={qs.id}>
                      <td className="mono" style={{ fontWeight: 700, color: '#0e7c7b' }}>{qs.id}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{qs.tool}</div>
                        <div style={{ fontSize: 11, color: '#6b788e' }}>{qs.repoName} · S{qs.sprint}</div>
                      </td>
                      <td className="mono">{qs.linkedPrId}</td>
                      <td>
                        <span className={`badge badge-${qs.qualityGatePassed ? 'green' : 'red'}`}>
                          {qs.qualityGatePassed ? 'PASSED' : 'FAILED'}
                        </span>
                      </td>
                      <td><span className="badge badge-blue">{qs.reliabilityRating}</span></td>
                      <td>{qs.codeDuplicationPct}%</td>
                      <td>{qs.cognitiveComplexity}</td>
                      <td>{qs.techDebtHours}h</td>
                      <td>
                        {qs.criticalHighCves > 0 ? (
                          <span className="badge badge-red">{qs.criticalHighCves} CVE ({qs.cvePatchDays}d)</span>
                        ) : (
                          <span className="badge badge-green">0 CVEs</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {dataTab === 'zephyr' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Batch ID</th>
                    <th>Test Tool &amp; Suite</th>
                    <th>Jira Link</th>
                    <th>Pass Rate</th>
                    <th>Automated %</th>
                    <th>Traceability</th>
                    <th>Regression</th>
                    <th>Contract / p95</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredZephyr.slice(startIdx, startIdx + PAGE_SIZE).map((tb) => {
                    const passPct = Math.round((tb.passedCases / Math.max(1, tb.totalCases)) * 100);
                    const autoPct = Math.round((tb.automatedCases / Math.max(1, tb.totalCases)) * 100);
                    return (
                      <tr key={tb.id}>
                        <td className="mono" style={{ fontWeight: 700, color: '#6d28d9' }}>{tb.id}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{tb.tool}</div>
                          <div style={{ fontSize: 11, color: '#6b788e' }}>{tb.suiteName} · S{tb.sprint}</div>
                        </td>
                        <td className="mono">{tb.linkedTicketKey}</td>
                        <td><span className={`badge badge-${passPct >= 90 ? 'green' : 'amber'}`}>{passPct}% ({tb.passedCases}/{tb.totalCases})</span></td>
                        <td>{autoPct}%</td>
                        <td>{tb.requirementTraceabilityPct}%</td>
                        <td>{tb.regressionDurationHours}h</td>
                        <td>{tb.apiContractPassPct}% · {tb.p95LoadLatencyMs}ms</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {dataTab === 'finops' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>FinOps ID</th>
                    <th>Tool &amp; Cluster</th>
                    <th>Unit</th>
                    <th>Owner</th>
                    <th>CI Compute Cost</th>
                    <th>Idle Env Waste</th>
                    <th>IaC Drift</th>
                    <th>Rollbacks</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFinOps.slice(startIdx, startIdx + PAGE_SIZE).map((fn) => (
                    <tr key={fn.id}>
                      <td className="mono" style={{ fontWeight: 700, color: '#6d28d9' }}>{fn.id}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{fn.tool}</div>
                        <div style={{ fontSize: 11, color: '#6b788e' }}>{fn.clusterOrEnv} · S{fn.sprint}</div>
                      </td>
                      <td><span className="badge badge-neutral">{fn.unitType}</span></td>
                      <td>{nodeMap.get(fn.ownerId)}</td>
                      <td><strong>${fn.ciComputeCostUsd}</strong></td>
                      <td>{fn.idleEnvWastePct}%</td>
                      <td>
                        <span className={`badge badge-${fn.iacDriftCompliant ? 'green' : 'amber'}`}>
                          {fn.iacDriftCompliant ? 'Compliant' : 'Drift Detected'}
                        </span>
                      </td>
                      <td>{fn.deployRollbackCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {dataTab === 'snow' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>SNOW Number</th>
                    <th>Description &amp; CMDB Service</th>
                    <th>Type</th>
                    <th>Priority</th>
                    <th>Escalation</th>
                    <th>CAB / MTTR</th>
                    <th>State</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSnow.slice(startIdx, startIdx + PAGE_SIZE).map((sn) => (
                    <tr key={sn.number}>
                      <td className="mono" style={{ fontWeight: 700, color: '#0e7c7b' }}>{sn.number}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{sn.shortDescription}</div>
                        <div style={{ fontSize: 11, color: '#6b788e' }}>{sn.cmdbService} · {sn.assignmentGroup} · S{sn.sprint}</div>
                      </td>
                      <td><span className={`badge badge-${sn.recordType === 'Incident' ? 'red' : sn.recordType === 'Problem' ? 'amber' : 'teal'}`}>{sn.recordType}</span></td>
                      <td><span className={`badge badge-${sn.priority === 'P1' ? 'red' : 'neutral'}`}>{sn.priority}</span></td>
                      <td>{sn.escalated ? <span className="badge badge-purple">{sn.escalationTier ?? 'Escalated'}</span> : 'FTR (L1)'}</td>
                      <td>{sn.recordType === 'Change Request' ? (sn.cabAutoApproved ? `Auto-CAB (${sn.approvalWaitHours}h)` : `Manual (${sn.approvalWaitHours}h)`) : `MTTR ${sn.mttrHours}h`}</td>
                      <td><span className="badge badge-blue">{sn.state}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {dataTab === 'monitoring' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Event ID</th>
                    <th>Signal &amp; Affected Service</th>
                    <th>Source Tool</th>
                    <th>Severity</th>
                    <th>Noise Dedup</th>
                    <th>Resolution</th>
                    <th>SNOW Link</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMonitoring.slice(startIdx, startIdx + PAGE_SIZE).map((mn) => (
                    <tr key={mn.id}>
                      <td className="mono" style={{ fontWeight: 700, color: '#a8640b' }}>{mn.id}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{mn.signalName}</div>
                        <div style={{ fontSize: 11, color: '#6b788e' }}>{mn.serviceName} · S{mn.sprint} · {nodeMap.get(mn.responderId)}</div>
                      </td>
                      <td>{mn.sourceTool}</td>
                      <td><span className={`badge badge-${mn.severity === 'Critical' ? 'red' : mn.severity === 'Warning' ? 'amber' : 'blue'}`}>{mn.severity}</span></td>
                      <td>{mn.deduplicatedNoisePct}%</td>
                      <td>{mn.autoHealed ? <span className="badge badge-green">Auto-Healed ({mn.resolvedMinutes}m)</span> : `Ack ${mn.ackMinutes}m · Fix ${mn.resolvedMinutes}m`}</td>
                      <td className="mono">{mn.linkedSnowNumber ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {dataTab === 'prs' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>PR ID</th>
                    <th>Title &amp; Author</th>
                    <th>Jira Key</th>
                    <th>Total LOC</th>
                    <th>AI LOC %</th>
                    <th>14d Survival</th>
                    <th>1st Reply</th>
                    <th>Rework %</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPrs.slice(startIdx, startIdx + PAGE_SIZE).map((pr) => {
                    const aiPct = pr.totalLoc > 0 ? Math.round((pr.aiGeneratedLoc / pr.totalLoc) * 100) : 0;
                    const surv = pr.aiGeneratedLoc > 0 ? Math.round((pr.aiSurvived14dLoc / pr.aiGeneratedLoc) * 100) : 100;
                    return (
                      <tr key={pr.id}>
                        <td className="mono" style={{ fontWeight: 700, color: '#2563eb' }}>{pr.id}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{pr.title}</div>
                          <div style={{ fontSize: 11, color: '#6b788e' }}>S{pr.sprint} · {nodeMap.get(pr.authorId)}</div>
                        </td>
                        <td className="mono">{pr.ticketKey}</td>
                        <td>{pr.totalLoc}</td>
                        <td><strong>{aiPct}%</strong></td>
                        <td><span className={`badge badge-${surv >= 78 ? 'green' : 'amber'}`}>{surv}%</span></td>
                        <td>{pr.firstResponseHours}h</td>
                        <td>{pr.reworkPct}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {dataTab === 'pipelines' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Run ID</th>
                    <th>Pipeline &amp; Platform</th>
                    <th>Unit</th>
                    <th>Auto %</th>
                    <th>Queue / Run</th>
                    <th>Status / Cause</th>
                    <th>Release</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPipelines.slice(startIdx, startIdx + PAGE_SIZE).map((ci) => (
                    <tr key={ci.id}>
                      <td className="mono" style={{ fontWeight: 700, color: '#6d28d9' }}>{ci.id}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{ci.pipelineName} <span style={{ fontWeight: 400, color: '#6b788e' }}>({ci.toolPlatform})</span></div>
                        <div style={{ fontSize: 11, color: '#6b788e' }}>S{ci.sprint} · {ci.ticketKey}</div>
                      </td>
                      <td><span className="badge badge-neutral">{ci.unitType}</span></td>
                      <td>{ci.automatedStagesPct}%</td>
                      <td>{ci.queueWaitMin}m / {(ci.durationSec / 60).toFixed(1)}m</td>
                      <td><span className={`badge badge-${ci.status === 'pass' ? 'green' : 'red'}`}>{ci.status === 'pass' ? 'PASS' : `FAIL: ${ci.failureReason}`}</span></td>
                      <td>{ci.rolledBack ? <span className="badge badge-red">Rollback</span> : ci.deployedToProd ? <span className="badge badge-teal">Prod</span> : 'CI'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {dataTab === 'copilot' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Session ID</th>
                    <th>Engineer &amp; Activity</th>
                    <th>AI Assistant</th>
                    <th>Language</th>
                    <th>Accepted / Shown</th>
                    <th>Time Saved</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCopilot.slice(startIdx, startIdx + PAGE_SIZE).map((cp) => (
                    <tr key={cp.id}>
                      <td className="mono" style={{ fontWeight: 700, color: '#6d28d9' }}>{cp.id}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{cp.activityType}</div>
                        <div style={{ fontSize: 11, color: '#6b788e' }}>{nodeMap.get(cp.engineerId)} · S{cp.sprint} · {cp.linkedJiraKey}</div>
                      </td>
                      <td><span className="badge badge-blue">{cp.tool}</span></td>
                      <td>{cp.language}</td>
                      <td>{cp.suggestionsAccepted} / {cp.suggestionsShown}</td>
                      <td><span className="badge badge-green">{cp.minutesSaved} min</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {dataTab !== 'raw_json' && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, fontSize: 12, color: '#6b788e' }}>
            <span>
              Showing {activeTotal === 0 ? 0 : startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, activeTotal)} of{' '}
              {activeTotal.toLocaleString()} records
            </span>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <button type="button" className="crumb-btn" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                Previous
              </button>
              <span style={{ fontWeight: 700, color: '#131d2e' }}>Page {safePage} / {totalPages}</span>
              <button type="button" className="crumb-btn" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
