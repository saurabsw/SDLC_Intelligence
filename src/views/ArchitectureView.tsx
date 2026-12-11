import React, { useState } from 'react';
import { SyntheticDataset } from '../types/sdlc';

interface ArchitectureViewProps {
  dataset: SyntheticDataset;
  highlightKey?: string;
}

interface ArchBlock {
  id: string;
  layer: string;
  title: string;
  summary: string;
  details: string[];
  schemaSnippet: string;
}

const ARCH_BLOCKS: ArchBlock[] = [
  {
    id: 'ingest-jira',
    layer: '1. Ingestion Adapters',
    title: 'Jira Workflow & Ticket Collector',
    summary: 'Captures issue transitions across Backlog, Dev, Review, QA, Release Gate, and Ops.',
    details: [
      'Attributes dwell time per functional unit (Delivery Eng, Testing/QA, Operations)',
      'Tracks Bug vs. Story vs. Incident vs. Automation vs. Security allocation',
      'Records AI-assisted triage/fix, AI tool used, and escaped defect flags',
    ],
    schemaSnippet:
      'JiraTicket { key, epic, unitType, currentStage, stageHours: { deliveryEng, codeReview, testingQa, releaseGate, opsDeploy }, aiToolUsed }',
  },
  {
    id: 'ingest-git-ai',
    layer: '1. Ingestion Adapters',
    title: 'Git PR & AI Coding Telemetry',
    summary: 'Measures AI code acceptance alongside 14-day survival/churn quality guardrails.',
    details: [
      'Links Pull Requests back to Jira keys for end-to-end lineage',
      'Computes AI-generated LOC % vs. 14-day survival % (prevents AI churn)',
      'Tracks PR review pickup wait time, files changed, and self-rework rate',
    ],
    schemaSnippet:
      'PullRequest { id, ticketKey, filesChanged, totalLoc, aiGeneratedLoc, aiSurvived14dLoc, reviewWaitHours, reworkPct }',
  },
  {
    id: 'ingest-cicd',
    layer: '1. Ingestion Adapters',
    title: 'CI/CD & DevSecOps Collector',
    summary: 'Tracks Jenkins, GitHub Actions, Playwright Grids, ArgoCD, and SAST findings.',
    details: [
      'Segments CI failures into Code Defect, Flaky Test, and Infra/Runner causes',
      'Measures zero-touch automated pipeline stages % and auto-remediation %',
      'Feeds DORA Deployment Frequency, Change Failure Rate, and Recovery Time',
    ],
    schemaSnippet:
      'PipelineRun { id, toolPlatform, pipelineName, prId, automatedStagesPct, status, failureReason, deployedToProd }',
  },
  {
    id: 'ingest-quality-finops',
    layer: '1. Ingestion Adapters',
    title: 'SonarQube, Snyk, Zephyr QA & Kubecost FinOps',
    summary: 'Ingests code quality gates, CVEs, test execution traceability, and cloud runner spend.',
    details: [
      'Maps SonarQube quality gate %, duplication %, cognitive complexity & tech debt hours',
      'Tracks Snyk/Veracode critical/high CVEs & mean time to patch',
      'Captures Zephyr/Xray test pass %, traceability %, regression hours & Kubecost FinOps spend',
    ],
    schemaSnippet:
      'QualitySecurityScan + TestExecutionBatch + CloudFinOpsRecord -> 34 tool-mapped KPIs',
  },
  {
    id: 'ontology',
    layer: '2. Unified Metric Ontology',
    title: 'DORA + Flow Experience + AI Engine',
    summary: 'Normalizes raw SDLC events into weighted KPIs with market-standard benchmarks.',
    details: [
      'Delivery & Stability: Deployment Frequency, Median Lead Time, CFR %, Incident MTTR',
      'Flow & Experience: Composite Experience Index, Focus hours, PR throughput, Escaped defects',
      'AI & Efficiency: Survival-adjusted AI contribution, FTE capacity unlocked, ROI multiple',
    ],
    schemaSnippet:
      'computeMetricsForScope(dataset, scopeId, sprintWindow) -> ComputedMetrics',
  },
  {
    id: 'hierarchy',
    layer: '3. 7-Level Aggregation Graph',
    title: 'Engineer → Lead → Manager → Project → Unit → Multi-Unit → Org',
    summary: 'Bottom-up tree traversal computing exact weighted rollups at any selected node.',
    details: [
      'Prevents misleading "average of averages" by aggregating underlying event populations',
      'Supports role-scoped lenses (CTO, Unit Head, Manager, Lead, Engineer)',
      'Enables fair peer benchmarking against Unit and Org targets',
    ],
    schemaSnippet:
      'getDescendantEngineerIds(nodes, scopeId) -> Set<engineerId> -> exact weighted aggregation',
  },
  {
    id: 'presentation',
    layer: '4. Executive Presentation Layer',
    title: 'Unified Intelligence & Guided Tour UI',
    summary: 'Single-file React/TypeScript build with voice-over walkthrough, simulation, and What-If ROI.',
    details: [
      'Compiles via vite-plugin-singlefile into one fast enterprise web bundle',
      'Includes live Sprint Simulation, KPI Improvement Advisor, and Voice-Over Guided Tour',
      'Clean DataProvider boundary connects seamlessly to Jira, ServiceNow, GitHub, SonarQube & Datadog',
    ],
    schemaSnippet:
      'Ingestion Adapters -> Unified Metric Ontology -> 7-Level Graph -> Executive UI',
  },
];

export const ArchitectureView: React.FC<ArchitectureViewProps> = ({ dataset, highlightKey }) => {
  const [selectedId, setSelectedId] = useState<string>('ontology');
  const selected = ARCH_BLOCKS.find((b) => b.id === selectedId) ?? ARCH_BLOCKS[0];

  const layers = [
    '1. Ingestion Adapters',
    '2. Unified Metric Ontology',
    '3. 7-Level Aggregation Graph',
    '4. Executive Presentation Layer',
  ];

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">System Architecture &amp; Data Lineage</h1>
          <p className="page-subtitle">
            How ingested Jira ({dataset.tickets.length.toLocaleString()}), ServiceNow (
            {dataset.snowRecords.length.toLocaleString()}), Monitoring (
            {dataset.monitoringEvents.length.toLocaleString()}), Git PR (
            {dataset.prs.length.toLocaleString()}), and CI/CD (
            {dataset.pipelines.length.toLocaleString()}) flow into the 7-tier KPI engine.
          </p>
        </div>
        <span className="badge badge-teal">Click any component to inspect contract</span>
      </div>

      <div className={`grid-1-2 ${highlightKey === 'arch-diagram' ? 'demo-spotlight' : ''}`}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {layers.map((layer) => (
            <div key={layer} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: 0.7,
                  color: '#6b788e',
                }}
              >
                {layer}
              </div>
              {ARCH_BLOCKS.filter((b) => b.layer === layer).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedId(b.id)}
                  className={`arch-node ${selected.id === b.id ? 'selected' : ''}`}
                  style={{ textAlign: 'left', width: '100%' }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#131d2e' }}>{b.title}</div>
                  <div style={{ fontSize: 12, color: '#425066', marginTop: 2 }}>{b.summary}</div>
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <span className="badge badge-blue">{selected.layer}</span>
            <h2 style={{ margin: '8px 0 4px', fontSize: 20 }}>{selected.title}</h2>
            <p style={{ margin: 0, fontSize: 13.5, color: '#425066' }}>{selected.summary}</p>
          </div>

          <div
            style={{
              background: '#f6f8fb',
              border: '1px solid #dbe1ea',
              borderRadius: 10,
              padding: 14,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, color: '#6b788e', marginBottom: 8 }}>
              RESPONSIBILITIES &amp; DESIGN DECISIONS
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
              {selected.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>

          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#6b788e', marginBottom: 6 }}>
              DATA CONTRACT / ENGINE SIGNATURE
            </div>
            <pre
              className="mono"
              style={{
                margin: 0,
                padding: 12,
                borderRadius: 8,
                background: '#111b2b',
                color: '#5eead4',
                overflowX: 'auto',
                whiteSpace: 'pre-wrap',
                lineHeight: 1.5,
              }}
            >
              {selected.schemaSnippet}
            </pre>
          </div>

          <div
            style={{
              marginTop: 'auto',
              padding: 14,
              borderRadius: 10,
              background: '#e1f3f2',
              border: '1px solid #9ad8d6',
              fontSize: 12.5,
              color: '#0d4f4e',
            }}
          >
            <strong>Adapter Architecture:</strong> All UI views consume normalized{' '}
            <code className="mono">ComputedMetrics</code> from{' '}
            <code className="mono">rollupEngine.ts</code>, allowing webhook and REST collectors for
            Jira, ServiceNow, GitHub, SonarQube, Zephyr, and Datadog to stream directly into the
            unified 7-tier graph.
          </div>
        </div>
      </div>
    </>
  );
};
