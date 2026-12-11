import {
  AiToolKind,
  CloudFinOpsRecord,
  CopilotActivity,
  EngineerDailyPulse,
  JiraStage,
  JiraTicket,
  MonitoringEvent,
  OrgNode,
  PipelineRun,
  PullRequest,
  QualitySecurityScan,
  SnowRecord,
  SyntheticDataset,
  TestExecutionBatch,
  UnitType,
} from '../types/sdlc';

function createRng(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST_NAMES = [
  'Aarav', 'Maya', 'Liam', 'Sophia', 'Rohan', 'Elena', 'Noah', 'Priya',
  'Marcus', 'Ananya', 'Lucas', 'Chloe', 'Vikram', 'Hannah', 'Ethan', 'Neha',
  'Daniel', 'Kavya', 'Owen', 'Zara', 'Siddharth', 'Clara', 'Julian', 'Meera',
  'Arjun', 'Olivia', 'Mateo', 'Isha', 'Ryan', 'Nadia', 'Karan', 'Grace',
  'Dev', 'Sana', 'Leo', 'Tanya', 'Nikhil', 'Aria', 'Caleb', 'Diya',
];

const LAST_NAMES = [
  'Sharma', 'Patel', 'Chen', 'Kim', 'Rivera', 'Bennett', 'Nair', 'Singh',
  'Foster', 'Mehta', 'Brooks', 'Iyer', 'Morales', 'Kulkarni', 'Reed', 'Das',
  'Verma', 'Kapoor', 'Hayes', 'Malik',
];

export const UNIT_TOOL_MAP: Record<
  UnitType,
  { primaryTools: string[]; secondaryTools: string[]; workFocus: string }
> = {
  delivery: {
    primaryTools: [
      'Jira (Agile Sprints & Epics)',
      'GitHub PRs',
      'SonarQube & Snyk',
      'GitHub Actions',
      'AI Coding Copilot',
    ],
    secondaryTools: ['ServiceNow Release CHG'],
    workFocus:
      'Delivers product stories & fixes tracked via Agile velocity, DORA flow, SonarQube gates, and PR hygiene.',
  },
  testing: {
    primaryTools: [
      'Jira (QA Plans & Defects)',
      'Zephyr Scale / Xray',
      'Playwright & k6 Load',
      'AI Test Generator',
    ],
    secondaryTools: ['Git Automation PRs', 'Staging APM Probes'],
    workFocus:
      'Tracks pre-prod defects raised vs. prod escaped defects, test pass rate, requirement traceability & regression duration.',
  },
  operations: {
    primaryTools: [
      'ServiceNow (INC, CHG, PRB)',
      'Datadog APM / Prometheus',
      'Dynatrace AI & PagerDuty',
      'AI Incident Triage',
    ],
    secondaryTools: ['ArgoCD Canary & Runbooks'],
    workFocus:
      'Manages ticket queues, P1s, L2/L3 escalations, First-Contact Resolution, MTTA/MTBF, SLOs & auto-healing alerts.',
  },
  platform: {
    primaryTools: [
      'Jenkins / GitHub Actions Fleet',
      'ArgoCD & Terraform Cloud',
      'SonarQube / Snyk / OPA',
      'Kubecost FinOps',
    ],
    secondaryTools: ['ServiceNow Auto-CAB', 'Prometheus Infra'],
    workFocus:
      'Operates CI runner fleets, IaC drift compliance, container CVEs, FinOps cloud compute cost & automated release gates.',
  },
};

const TICKET_TEMPLATES: Record<UnitType, Array<{ title: string; epic: string }>> = {
  delivery: [
    { title: 'Implement 5G eSIM QR provisioning & carrier profile activation', epic: 'EP-101 · 5G Digital eSIM' },
    { title: 'Optimize real-time Diameter/5G charging CDR mediation batch', epic: 'EP-102 · Converged Billing' },
    { title: 'Build B2B Enterprise Fiber order-to-activate orchestration API', epic: 'EP-103 · Fiber Provisioning' },
    { title: 'Fix roaming data bundle rating edge case for EU/APAC zones', epic: 'EP-102 · Converged Billing' },
    { title: 'Add SIM-swap velocity fraud check to customer self-care portal', epic: 'EP-101 · 5G Digital eSIM' },
    { title: 'Migrate postpaid invoice PDF generator to event-driven workers', epic: 'EP-102 · Converged Billing' },
    { title: 'Implement TM Forum TMF622 Product Order webhook retry', epic: 'EP-103 · Fiber Provisioning' },
    { title: 'Reduce prepaid balance top-up latency under peak recharge load', epic: 'EP-101 · 5G Digital eSIM' },
  ],
  testing: [
    { title: 'Execute AI contract test plan for TMF620 & TMF622 BSS APIs', epic: 'QA-201 · TM Forum Assurance' },
    { title: 'Quarantine flaky Playwright spec in multi-SIM family checkout', epic: 'QA-202 · Zero-Flake BSS Grid' },
    { title: 'Automate synthetic roaming & interconnect tax billing regression', epic: 'QA-203 · Billing Regression' },
    { title: 'Run 50k TPS synthetic recharge load suite for festival surge', epic: 'QA-204 · Peak Surge Readiness' },
    { title: 'Fix test subscriber teardown leak in staging HSS simulator', epic: 'QA-202 · Zero-Flake BSS Grid' },
    { title: 'Expand AI mutation test coverage on number-portability flow', epic: 'QA-201 · TM Forum Assurance' },
  ],
  operations: [
    { title: 'Post-incident review: 5G SMF/UPF gateway p99 latency spike', epic: 'OPS-301 · NOC Reliability' },
    { title: 'Update auto-heal HPA runbook for billing mediation pods', epic: 'OPS-302 · Elastic Telco SRE' },
    { title: 'Tune alert deduplication for BGP flap during tower maintenance', epic: 'OPS-303 · Alert Hygiene' },
    { title: 'Rotate regional carrier API gateway mTLS certificates', epic: 'OPS-304 · Telco Edge Ops' },
  ],
  platform: [
    { title: 'Upgrade Telco CI runners with distributed Maven & Bazel cache', epic: 'PLT-401 · Fast CI Fabric' },
    { title: 'Enable Snyk & SonarQube PII checks on delivery GitHub repos', epic: 'PLT-402 · Secure DevSecOps' },
    { title: 'Provision ephemeral sandboxed BSS/OSS environments per PR', epic: 'PLT-403 · Ephemeral Telco Labs' },
    { title: 'Configure OPA policy gate for ServiceNow low-risk auto-CAB', epic: 'PLT-402 · Secure DevSecOps' },
    { title: 'Instrument Kubecost FinOps chargeback across CI & staging clusters', epic: 'PLT-404 · Cloud FinOps' },
  ],
};

const MONITORING_SIGNALS: Record<UnitType, Array<{ signal: string; service: string }>> = {
  delivery: [],
  testing: [
    { signal: 'QA Staging Simulator Pool Saturation > 85%', service: 'qa-bss-simulator' },
    { signal: 'Synthetic API Contract Probe Timeout', service: 'qa-tmf-contract-hub' },
  ],
  operations: [
    { signal: '5G Core UPF API p99 Latency > 420ms', service: 'noc-5g-edge-gateway' },
    { signal: 'Converged Billing Pod OOMKilled / CrashLoop', service: 'prod-billing-cluster' },
    { signal: 'Diameter Charging Error Rate > 1.8%', service: 'bss-converged-billing' },
    { signal: 'BGP Edge Peer Flap Alert Burst', service: 'oss-telemetry-bus' },
    { signal: 'Redis Session Store Replication Lag > 900ms', service: 'bss-esim-provisioning' },
    { signal: 'Kafka Consumer Group Lag > 25k msgs', service: 'oss-fiber-activation' },
  ],
  platform: [
    { signal: 'CI Runner Pool Queue Depth > 40 Jobs', service: 'telco-ci-runner-fleet' },
    { signal: 'Harbor Container Registry Pull Latency Spike', service: 'harbor-artifact-core' },
    { signal: 'ArgoCD OutOfSync Drift Detected on Prod', service: 'idp-vault-kms' },
  ],
};

const PIPELINE_NAMES: Record<UnitType, string[]> = {
  delivery: ['esim-activation-ci', 'converged-billing-ci', 'fiber-orchestrator-ci'],
  testing: ['bss-playwright-grid', 'tmf-contract-verify', 'k6-recharge-load'],
  operations: ['5g-canary-rollout', 'edge-pop-terraform', 'noc-auto-remediate'],
  platform: ['telco-monorepo-dag', 'ephemeral-lab-spinup', 'opa-snow-gate'],
};

const CMDB_SERVICES: Record<UnitType, string[]> = {
  delivery: ['bss-esim-provisioning', 'bss-converged-billing', 'oss-fiber-activation'],
  testing: ['qa-bss-simulator', 'qa-tmf-contract-hub', 'qa-load-grid'],
  operations: ['noc-5g-edge-gateway', 'oss-telemetry-bus', 'prod-billing-cluster'],
  platform: ['telco-ci-runner-fleet', 'harbor-artifact-core', 'idp-vault-kms'],
};

const ASSIGNMENT_GROUPS: Record<UnitType, string> = {
  delivery: 'TELCO-BSS-DELIVERY',
  testing: 'TELCO-QA-ASSURANCE',
  operations: 'TELCO-NOC-SRE-L3',
  platform: 'TELCO-CLOUD-PLATFORM',
};

export function buildOrgHierarchy(): OrgNode[] {
  const nodes: OrgNode[] = [
    {
      id: 'org-1',
      name: 'TelcoNova Communications',
      title: 'Enterprise Telco Engineering & Digital Ops',
      level: 'org',
      parentId: null,
      regionOrDomain: 'Global Telecom Operator (5G, Fiber & BSS/OSS)',
    },
    {
      id: 'mu-1',
      name: '5G BSS & Digital Channels',
      title: 'Multi-Unit Portfolio · Customer & Billing Systems',
      level: 'multi_unit',
      parentId: 'org-1',
      regionOrDomain: 'eSIM, Self-Care, Converged Billing',
    },
    {
      id: 'mu-2',
      name: 'OSS Network Core & Cloud Reliability',
      title: 'Multi-Unit Portfolio · Network & Platform Ops',
      level: 'multi_unit',
      parentId: 'org-1',
      regionOrDomain: '5G Core, Fiber Provisioning & Cloud IDP',
    },
    {
      id: 'unit-delivery',
      name: 'Delivery Engineering Unit',
      title: 'Jira Agile, GitHub, SonarQube, Snyk & Copilot',
      level: 'unit',
      parentId: 'mu-1',
      unitType: 'delivery',
    },
    {
      id: 'unit-testing',
      name: 'Testing & QA Unit',
      title: 'Zephyr/Xray, Playwright, k6 Load & AI TestGen',
      level: 'unit',
      parentId: 'mu-1',
      unitType: 'testing',
    },
    {
      id: 'unit-ops',
      name: 'Operations & SRE Unit',
      title: 'ServiceNow INC/CHG, Datadog/Prometheus, PagerDuty & Dynatrace',
      level: 'unit',
      parentId: 'mu-2',
      unitType: 'operations',
    },
    {
      id: 'unit-platform',
      name: 'Platform & DevOps Unit',
      title: 'Jenkins/Actions, ArgoCD, Terraform, Kubecost FinOps & OPA',
      level: 'unit',
      parentId: 'mu-2',
      unitType: 'platform',
    },
  ];

  const projects: Array<{
    id: string;
    name: string;
    title: string;
    unitId: string;
    unitType: UnitType;
    managers: number;
  }> = [
    {
      id: 'proj-checkout',
      name: '5G eSIM & Onboarding App',
      title: 'Cloud-native digital SIM activation & KYC (High-maturity squad)',
      unitId: 'unit-delivery',
      unitType: 'delivery',
      managers: 2,
    },
    {
      id: 'proj-portal',
      name: 'Converged Billing & Charging',
      title: 'Legacy rating/charging core undergoing modernization (Bottleneck focus)',
      unitId: 'unit-delivery',
      unitType: 'delivery',
      managers: 1,
    },
    {
      id: 'proj-fulfillment',
      name: 'Enterprise Fiber Provisioning',
      title: 'B2B order-to-activate SLA workflow engine',
      unitId: 'unit-delivery',
      unitType: 'delivery',
      managers: 1,
    },
    {
      id: 'proj-qa-grid',
      name: 'BSS End-to-End Test Grid',
      title: 'Synthetic roaming, tax & multi-SIM regression suite',
      unitId: 'unit-testing',
      unitType: 'testing',
      managers: 2,
    },
    {
      id: 'proj-qa-api',
      name: 'TM Forum API Assurance',
      title: 'Shift-left TMF620/622 contract & surge load testing',
      unitId: 'unit-testing',
      unitType: 'testing',
      managers: 1,
    },
    {
      id: 'proj-sre-mesh',
      name: '5G Core Canary & Auto-Heal',
      title: 'Zero-downtime NOC monitoring, SNOW ops & alert suppression',
      unitId: 'unit-ops',
      unitType: 'operations',
      managers: 2,
    },
    {
      id: 'proj-idp',
      name: 'Telco Cloud CI/CD Fabric',
      title: 'Distributed CI runners, FinOps & OPA policy gates',
      unitId: 'unit-platform',
      unitType: 'platform',
      managers: 1,
    },
  ];

  let mgrIdx = 1;
  let leadIdx = 1;
  let engIdx = 1;
  const rng = createRng(20261211);

  for (const p of projects) {
    nodes.push({
      id: p.id,
      name: p.name,
      title: p.title,
      level: 'project',
      parentId: p.unitId,
      unitType: p.unitType,
    });

    for (let m = 0; m < p.managers; m++) {
      const mgrName = `${FIRST_NAMES[(mgrIdx * 3 + m) % FIRST_NAMES.length]} ${LAST_NAMES[(mgrIdx * 5 + m) % LAST_NAMES.length]}`;
      const mgrId = `mgr-${mgrIdx++}`;
      nodes.push({
        id: mgrId,
        name: mgrName,
        title: `Project Manager · ${p.name}`,
        level: 'manager',
        parentId: p.id,
        unitType: p.unitType,
      });

      for (let l = 0; l < 2; l++) {
        const leadName = `${FIRST_NAMES[(leadIdx * 7 + 1) % FIRST_NAMES.length]} ${LAST_NAMES[(leadIdx * 3 + 2) % LAST_NAMES.length]}`;
        const leadId = `lead-${leadIdx++}`;
        nodes.push({
          id: leadId,
          name: leadName,
          title: `Tech Lead · Squad ${['Alpha', 'Beta', 'Gamma', 'Delta'][(m * 2 + l) % 4]}`,
          level: 'lead',
          parentId: mgrId,
          unitType: p.unitType,
        });

        const engCount = 3 + (rng() > 0.45 ? 1 : 0);
        for (let e = 0; e < engCount; e++) {
          const engName = `${FIRST_NAMES[(engIdx * 5 + e) % FIRST_NAMES.length]} ${LAST_NAMES[(engIdx * 7 + l) % LAST_NAMES.length]}`;
          const engId = `eng-${engIdx++}`;
          const roleTitle =
            p.unitType === 'testing'
              ? 'Telco SDET / QA Automation Eng'
              : p.unitType === 'operations'
                ? '5G Site Reliability / NOC Eng'
                : p.unitType === 'platform'
                  ? 'Telco DevOps / FinOps Eng'
                  : 'Senior BSS/OSS Software Eng';
          nodes.push({
            id: engId,
            name: engName,
            title: roleTitle,
            level: 'engineer',
            parentId: leadId,
            unitType: p.unitType,
          });
        }
      }
    }
  }

  return nodes;
}

interface EngineerContext {
  engineer: OrgNode;
  leadId: string;
  managerId: string;
  projectId: string;
  unitId: string;
  unitType: UnitType;
}

function getEngineerContexts(nodes: OrgNode[]): EngineerContext[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return nodes
    .filter((n) => n.level === 'engineer')
    .map((eng) => {
      const lead = byId.get(eng.parentId!)!;
      const mgr = byId.get(lead.parentId!)!;
      const proj = byId.get(mgr.parentId!)!;
      const unit = byId.get(proj.parentId!)!;
      return {
        engineer: eng,
        leadId: lead.id,
        managerId: mgr.id,
        projectId: proj.id,
        unitId: unit.id,
        unitType: unit.unitType ?? 'delivery',
      };
    });
}

const PROJECT_PROFILE: Record<
  string,
  { speedMul: number; aiMul: number; pipeMul: number; failMul: number; cabAutoMul: number }
> = {
  'proj-checkout': { speedMul: 0.78, aiMul: 1.24, pipeMul: 1.15, failMul: 0.75, cabAutoMul: 1.25 },
  'proj-portal': { speedMul: 1.48, aiMul: 0.68, pipeMul: 0.78, failMul: 1.45, cabAutoMul: 0.55 },
  'proj-fulfillment': { speedMul: 1.12, aiMul: 0.92, pipeMul: 0.95, failMul: 1.10, cabAutoMul: 0.85 },
  'proj-qa-grid': { speedMul: 1.15, aiMul: 1.05, pipeMul: 0.96, failMul: 1.32, cabAutoMul: 0.92 },
  'proj-qa-api': { speedMul: 0.88, aiMul: 1.12, pipeMul: 1.08, failMul: 0.92, cabAutoMul: 1.05 },
  'proj-sre-mesh': { speedMul: 0.94, aiMul: 0.85, pipeMul: 1.14, failMul: 0.78, cabAutoMul: 1.15 },
  'proj-idp': { speedMul: 0.76, aiMul: 1.25, pipeMul: 1.20, failMul: 0.68, cabAutoMul: 1.35 },
};

export function generateSprintBatch(
  nodes: OrgNode[],
  sprint: number,
  ticketOffset: number,
  prOffset: number,
  pipeOffset: number,
  snowOffset: number,
  monOffset: number,
  scanOffset: number,
  testOffset: number,
  finOffset: number,
  copilotOffset: number
): {
  tickets: JiraTicket[];
  prs: PullRequest[];
  pipelines: PipelineRun[];
  qualityScans: QualitySecurityScan[];
  testBatches: TestExecutionBatch[];
  finOpsRecords: CloudFinOpsRecord[];
  snowRecords: SnowRecord[];
  monitoringEvents: MonitoringEvent[];
  copilotLogs: CopilotActivity[];
  pulses: EngineerDailyPulse[];
} {
  const rng = createRng(9001 + sprint * 7919);
  const contexts = getEngineerContexts(nodes);
  const maturity = Math.min(0.88, 0.12 + ((sprint - 1) / 11) * 0.72);

  const tickets: JiraTicket[] = [];
  const prs: PullRequest[] = [];
  const pipelines: PipelineRun[] = [];
  const qualityScans: QualitySecurityScan[] = [];
  const testBatches: TestExecutionBatch[] = [];
  const finOpsRecords: CloudFinOpsRecord[] = [];
  const snowRecords: SnowRecord[] = [];
  const monitoringEvents: MonitoringEvent[] = [];
  const copilotLogs: CopilotActivity[] = [];
  const pulses: EngineerDailyPulse[] = [];

  let tNum = ticketOffset;
  let pNum = prOffset;
  let ciNum = pipeOffset;
  let snNum = snowOffset;
  let mnNum = monOffset;
  let sqNum = scanOffset;
  let zbNum = testOffset;
  let fnNum = finOffset;
  let cpNum = copilotOffset;

  for (const ctx of contexts) {
    const unitBias = {
      delivery: { aiCode: 0.34, aiTest: 0.28, pipeAuto: 0.66, failBias: 0.14, qaWait: 18.5 },
      testing: { aiCode: 0.29, aiTest: 0.48, pipeAuto: 0.71, failBias: 0.18, qaWait: 14.0 },
      operations: { aiCode: 0.18, aiTest: 0.24, pipeAuto: 0.76, failBias: 0.10, qaWait: 7.5 },
      platform: { aiCode: 0.36, aiTest: 0.40, pipeAuto: 0.85, failBias: 0.08, qaWait: 6.5 },
    }[ctx.unitType];

    const pProf = PROJECT_PROFILE[ctx.projectId] ?? {
      speedMul: 1,
      aiMul: 1,
      pipeMul: 1,
      failMul: 1,
      cabAutoMul: 1,
    };

    const engSkill = 0.84 + rng() * 0.32;

    pulses.push({
      engineerId: ctx.engineer.id,
      sprint,
      focusHoursPerDay: Number(
        Math.min(6.2, Math.max(2.3, 2.7 + maturity * 1.45 * engSkill / pProf.speedMul + (rng() - 0.5) * 0.6)).toFixed(1)
      ),
      experienceScore: Math.min(
        89,
        Math.max(46, Math.round(50 + maturity * 22 * engSkill / Math.sqrt(pProf.speedMul) + (rng() - 0.5) * 8))
      ),
      aiToolActiveDaysPct: Math.min(95, Math.max(20, Math.round((28 + maturity * 48 * pProf.aiMul) * engSkill))),
      wipCount: Math.max(1, Math.round(1.6 + pProf.speedMul * 1.3 + rng() * 1.4)),
    });

    const speedFactor = Math.max(0.55, (1.22 - maturity * 0.38) * pProf.speedMul);
    const aiAdoption = Math.min(0.68, unitBias.aiCode * pProf.aiMul * (0.45 + 0.62 * maturity) * engSkill);

    // FinOps & Cloud IaC Telemetry per engineer/squad sprint (heaviest in Platform & Operations)
    if (ctx.unitType === 'platform' || ctx.unitType === 'operations' || rng() > 0.55) {
      fnNum++;
      const finTools: CloudFinOpsRecord['tool'][] =
        ctx.unitType === 'platform'
          ? ['Kubecost', 'Terraform Cloud', 'ArgoCD']
          : ['Kubecost', 'ArgoCD'];
      finOpsRecords.push({
        id: `FIN-${90000 + fnNum}`,
        tool: finTools[fnNum % finTools.length],
        clusterOrEnv: `${ctx.unitType}-eks-${(fnNum % 3) + 1}`,
        projectId: ctx.projectId,
        unitId: ctx.unitId,
        unitType: ctx.unitType,
        ownerId: ctx.engineer.id,
        sprint,
        ciComputeCostUsd: Math.round((85 + rng() * 140) * pProf.speedMul),
        idleEnvWastePct: Number(Math.max(4.5, (24 - maturity * 11) * pProf.speedMul).toFixed(1)),
        iacDriftCompliant: rng() < Math.min(0.96, 0.72 + maturity * 0.22),
        deployRollbackCount: rng() < 0.09 * pProf.failMul ? 1 : 0,
      });
    }

    // ------------------------------------------------------------------
    // 1. OPERATIONS & SRE UNIT
    // ------------------------------------------------------------------
    if (ctx.unitType === 'operations') {
      const alertCount = rng() > 0.35 ? 4 : 3;
      const monSigs = MONITORING_SIGNALS.operations;
      for (let a = 0; a < alertCount; a++) {
        mnNum++;
        const sig = monSigs[(mnNum + sprint) % monSigs.length];
        const autoHealed = rng() < 0.25 + maturity * 0.45;
        const severity: MonitoringEvent['severity'] =
          rng() < 0.24 ? 'Critical' : rng() < 0.72 ? 'Warning' : 'Info';
        const sources: MonitoringEvent['sourceTool'][] = [
          'Datadog APM',
          'Prometheus Alertmanager',
          'Dynatrace AI',
          'PagerDuty',
        ];

        let linkedSnowNumber: string | undefined;
        if (!autoHealed || severity === 'Critical') {
          snNum++;
          const recType: SnowRecord['recordType'] =
            severity === 'Critical' ? 'Incident' : rng() > 0.45 ? 'Change Request' : 'Problem';
          const numPrefix = recType === 'Incident' ? 'INC' : recType === 'Problem' ? 'PRB' : 'CHG';
          linkedSnowNumber = `${numPrefix}00${41000 + snNum}`;
          const cabAutoApproved = recType === 'Change Request' && rng() < 0.48 + maturity * 0.26;
          const priority: SnowRecord['priority'] =
            severity === 'Critical' ? 'P1' : severity === 'Warning' ? 'P2' : 'P3';
          const escalated =
            priority === 'P1' ? rng() < 0.62 - maturity * 0.18 : rng() < 0.18 - maturity * 0.05;
          const escTiers: NonNullable<SnowRecord['escalationTier']>[] = [
            'L2 App Ops',
            'L3 Core SRE',
            'Vendor NOC',
          ];
          snowRecords.push({
            number: linkedSnowNumber,
            recordType: recType,
            priority,
            escalated,
            escalationTier: escalated ? escTiers[snNum % escTiers.length] : undefined,
            slaBreached: priority === 'P1' ? rng() < 0.14 - maturity * 0.06 : rng() < 0.04,
            shortDescription: `${sig.signal} — ${sig.service}`,
            linkedJiraKey: 'OPS-MONITOR',
            cmdbService: sig.service,
            assignmentGroup: ASSIGNMENT_GROUPS.operations,
            unitId: ctx.unitId,
            unitType: 'operations',
            projectId: ctx.projectId,
            assigneeId: ctx.engineer.id,
            sprint,
            state: recType === 'Change Request' ? 'Closed Complete' : 'Resolved',
            riskScore: severity === 'Critical' ? 'High' : cabAutoApproved ? 'Low' : 'Moderate',
            cabAutoApproved,
            approvalWaitHours: cabAutoApproved ? 0.3 : Number((4.2 + rng() * 9).toFixed(1)),
            mttrHours: Number((1.1 + (1 - maturity * 0.55) * 3.8 + rng() * 1.4).toFixed(1)),
            aiTriageUsed: rng() < 0.38 + maturity * 0.35,
          });
        }

        monitoringEvents.push({
          id: `MON-${70000 + mnNum}`,
          sourceTool: sources[mnNum % sources.length],
          severity,
          signalName: sig.signal,
          serviceName: sig.service,
          unitId: ctx.unitId,
          unitType: 'operations',
          projectId: ctx.projectId,
          responderId: ctx.engineer.id,
          sprint,
          linkedSnowNumber,
          deduplicatedNoisePct: Number((42 + maturity * 32 + (rng() - 0.5) * 10).toFixed(1)),
          autoHealed,
          sloImpactPct: severity === 'Critical' ? Number((0.1 + rng() * 0.5).toFixed(2)) : 0,
          ackMinutes: autoHealed ? 1 : Math.round(3 + rng() * 14),
          resolvedMinutes: autoHealed ? Math.round(1 + rng() * 4) : Math.round(25 + rng() * 140),
        });
      }

      const opsTaskCount = rng() > 0.5 ? 2 : 1;
      for (let i = 0; i < opsTaskCount; i++) {
        tNum++;
        const tpl = TICKET_TEMPLATES.operations[(tNum + sprint) % TICKET_TEMPLATES.operations.length];
        const key = `NOC-${1000 + tNum}`;
        const aiFix = rng() < 0.32 + maturity * 0.3;
        tickets.push({
          key,
          title: tpl.title,
          epic: tpl.epic,
          type: i === 0 && rng() > 0.5 ? 'Incident' : 'Ops Task',
          priority: rng() < 0.35 ? 'P1' : 'P2',
          projectId: ctx.projectId,
          unitId: ctx.unitId,
          unitType: 'operations',
          assigneeId: ctx.engineer.id,
          leadId: ctx.leadId,
          managerId: ctx.managerId,
          sprint,
          currentStage: 'Deployed',
          stageHours: {
            backlog: Number((4 + rng() * 10).toFixed(1)),
            deliveryEng: Number((8 + rng() * 14 * speedFactor).toFixed(1)),
            codeReview: Number((3.5 + rng() * 8 * speedFactor).toFixed(1)),
            testingQa: Number((4.5 + rng() * 6 * speedFactor).toFixed(1)),
            releaseGate: Number((3.0 + rng() * 8 * speedFactor).toFixed(1)),
            opsDeploy: Number((1.2 + rng() * 3.0).toFixed(1)),
          },
          storyPoints: 3,
          committedInSprint: true,
          addedMidSprint: rng() < 0.14,
          completedInSprint: rng() > 0.12,
          qaBounceCount: rng() < 0.08 ? 1 : 0,
          aiToolUsed: aiFix ? 'AI Incident Triage' : 'None',
          aiAssistedFix: aiFix,
          aiGeneratedTests: false,
          escapedDefect: false,
        });

        pNum++;
        const prId = `PR-${4000 + pNum}`;
        const totalLoc = Math.round(70 + rng() * 180);
        const aiLoc = Math.round(totalLoc * (aiFix ? 0.22 : 0.05));
        prs.push({
          id: prId,
          title: `ops/runbook: ${tpl.title.toLowerCase()}`,
          ticketKey: key,
          projectId: ctx.projectId,
          unitId: ctx.unitId,
          unitType: 'operations',
          authorId: ctx.engineer.id,
          sprint,
          filesChanged: Math.max(1, Math.round(2 + rng() * 5)),
          totalLoc,
          aiGeneratedLoc: aiLoc,
          aiSurvived14dLoc: Math.round(aiLoc * 0.80),
          firstResponseHours: Number((1.8 + rng() * 5).toFixed(1)),
          reviewWaitHours: Number((3.0 + rng() * 7).toFixed(1)),
          mergeAfterApprovalHours: Number((0.7 + rng() * 2.5).toFixed(1)),
          reviewIterations: 1,
          cycleHours: Number((6.5 + rng() * 12).toFixed(1)),
          reworkPct: Number((6 + rng() * 5).toFixed(1)),
          aiReviewCaughtIssue: rng() < 0.38,
          unitCoveragePct: Math.round(72 + rng() * 16),
          merged: true,
        });

        ciNum++;
        const failed = rng() < 0.09;
        const rolledBack = !failed && rng() < 0.04;
        pipelines.push({
          id: `CI-${8000 + ciNum}`,
          pipelineName: PIPELINE_NAMES.operations[ciNum % PIPELINE_NAMES.operations.length],
          toolPlatform: 'ArgoCD Rollout',
          prId,
          ticketKey: key,
          projectId: ctx.projectId,
          unitId: ctx.unitId,
          unitType: 'operations',
          authorId: ctx.engineer.id,
          sprint,
          automatedStagesPct: Math.round(72 + maturity * 18),
          stagesPassed: failed ? ['Lint', 'Dry-Run'] : ['Lint', 'Dry-Run', 'Canary 10%', 'Prod Mesh'],
          queueWaitMin: Number((1.2 + rng() * 3).toFixed(1)),
          durationSec: Math.round(180 + rng() * 220),
          status: failed ? 'fail' : 'pass',
          failureReason: failed ? 'infra' : undefined,
          sastFindingsCount: 0,
          autoRemediated: failed && rng() < 0.45,
          deployedToProd: !failed,
          isHotfix: false,
          rolledBack,
          causedIncident: !failed && rng() < 0.06,
          recoveryHours: 2.2,
        });

        if (aiFix) {
          cpNum++;
          copilotLogs.push({
            id: `AI-${60000 + cpNum}`,
            engineerId: ctx.engineer.id,
            projectId: ctx.projectId,
            unitType: 'operations',
            sprint,
            activityType: 'Runbook & Alert Triage',
            tool: 'AI Incident Triage',
            language: rng() > 0.5 ? 'Terraform' : 'Go',
            suggestionsShown: 26,
            suggestionsAccepted: 10,
            locAccepted: 42,
            minutesSaved: 32,
            linkedJiraKey: key,
          });
        }
      }
      continue;
    }

    // ------------------------------------------------------------------
    // 2. DELIVERY, TESTING & PLATFORM UNITS
    // ------------------------------------------------------------------
    const ticketCount = rng() > 0.45 ? 4 : 3;
    for (let i = 0; i < ticketCount; i++) {
      tNum++;
      const templates = TICKET_TEMPLATES[ctx.unitType];
      const tpl = templates[(tNum + sprint + i) % templates.length];

      const typeRoll = rng();
      const type: JiraTicket['type'] =
        ctx.unitType === 'testing'
          ? typeRoll < 0.38
            ? 'QA Test Plan'
            : typeRoll < 0.66
              ? 'Automation'
              : 'Bug'
          : ctx.unitType === 'platform'
            ? typeRoll < 0.65
              ? 'Automation'
              : typeRoll < 0.85
                ? 'Security'
                : 'Story'
            : typeRoll < 0.24
              ? 'Bug'
              : typeRoll < 0.31
                ? 'Security'
                : 'Story';

      const aiAssistedFix = rng() < aiAdoption + (type === 'Bug' ? 0.08 : 0);
      const aiGeneratedTests = rng() < Math.min(0.75, unitBias.aiTest * pProf.aiMul * (0.42 + 0.68 * maturity));

      const aiToolUsed: AiToolKind = !aiAssistedFix && !aiGeneratedTests
        ? 'None'
        : aiGeneratedTests && ctx.unitType === 'testing'
          ? 'AI Test Generator'
          : aiAssistedFix && rng() > 0.68
            ? 'Autonomous PR Agent'
            : 'AI Coding Copilot';

      const stageHours = {
        backlog: Number((14 + rng() * 26 * speedFactor).toFixed(1)),
        deliveryEng: Number((14 + rng() * 24 * speedFactor * (aiAssistedFix ? 0.78 : 1)).toFixed(1)),
        codeReview: Number((6.5 + rng() * 18 * speedFactor).toFixed(1)),
        testingQa: Number((unitBias.qaWait * (0.7 + rng() * 0.75) * speedFactor).toFixed(1)),
        releaseGate: Number((5.2 + rng() * 14 * speedFactor / pProf.cabAutoMul).toFixed(1)),
        opsDeploy: Number((1.4 + rng() * 3.8 * speedFactor).toFixed(1)),
      };

      const escapedDefect =
        (type === 'Bug' || type === 'QA Test Plan') &&
        rng() < Math.max(0.03, 0.14 * pProf.failMul - maturity * 0.06);
      const qaBounceCount = rng() < 0.18 * pProf.failMul ? (rng() < 0.25 ? 2 : 1) : 0;
      const addedMidSprint = rng() < Math.min(0.24, 0.11 * pProf.speedMul);
      const committedInSprint = !addedMidSprint && rng() > 0.08;
      const completedInSprint = !committedInSprint ? false : rng() > Math.min(0.32, 0.16 * pProf.speedMul);

      const stages: JiraStage[] = ['Deployed', 'Deployed', 'Deployed', 'In QA', 'Release Gate', 'Code Review'];
      const currentStage: JiraStage = sprint < 12 ? 'Deployed' : stages[Math.floor(rng() * stages.length)];

      const prefix =
        ctx.unitType === 'delivery' ? 'BSS' : ctx.unitType === 'testing' ? 'QAE' : 'PLT';
      const key = `${prefix}-${1000 + tNum}`;

      tickets.push({
        key,
        title: tpl.title,
        epic: tpl.epic,
        type,
        priority: rng() < 0.22 ? 'P1' : rng() < 0.68 ? 'P2' : 'P3',
        projectId: ctx.projectId,
        unitId: ctx.unitId,
        unitType: ctx.unitType,
        assigneeId: ctx.engineer.id,
        leadId: ctx.leadId,
        managerId: ctx.managerId,
        sprint,
        currentStage,
        stageHours,
        storyPoints: [2, 3, 5, 8][Math.floor(rng() * 4)],
        committedInSprint,
        addedMidSprint,
        completedInSprint,
        qaBounceCount,
        aiToolUsed,
        aiAssistedFix,
        aiGeneratedTests,
        escapedDefect,
      });

      // Zephyr / Xray / TestRail execution batch for Testing & QA (and pre-release Delivery)
      if (ctx.unitType === 'testing' || (ctx.unitType === 'delivery' && i === 0)) {
        zbNum++;
        const totalCases = Math.round(45 + rng() * 140);
        const passRate = Math.min(0.98, Math.max(0.76, 0.84 + maturity * 0.11 / Math.sqrt(pProf.failMul)));
        const passedCases = Math.round(totalCases * passRate);
        const autoShare = ctx.unitType === 'testing' ? 0.58 + maturity * 0.24 : 0.48 + maturity * 0.2;
        testBatches.push({
          id: `ZEP-${30000 + zbNum}`,
          tool: ctx.unitType === 'testing' ? (zbNum % 2 === 0 ? 'Zephyr Scale' : 'Xray Jira') : 'TestRail',
          suiteName: `${ctx.projectId.replace('proj-', '')}-regression-${(zbNum % 4) + 1}`,
          linkedTicketKey: key,
          projectId: ctx.projectId,
          unitId: ctx.unitId,
          unitType: ctx.unitType,
          executorId: ctx.engineer.id,
          sprint,
          totalCases,
          passedCases,
          automatedCases: Math.round(totalCases * Math.min(0.94, autoShare)),
          requirementTraceabilityPct: Math.min(99, Math.round(76 + maturity * 19)),
          regressionDurationHours: Number((1.4 + (1 - maturity * 0.4) * 5.5 * pProf.speedMul).toFixed(1)),
          apiContractPassPct: Number(Math.min(99.5, 89 + maturity * 8.5 / pProf.failMul).toFixed(1)),
          p95LoadLatencyMs: Math.round((145 + rng() * 180) * pProf.speedMul),
        });
      }

      if (aiToolUsed !== 'None') {
        cpNum++;
        const langByUnit: Record<UnitType, CopilotActivity['language']> = {
          delivery: rng() > 0.45 ? 'Java' : 'TypeScript',
          testing: rng() > 0.5 ? 'TypeScript' : 'Python',
          operations: 'Terraform',
          platform: rng() > 0.5 ? 'Go' : 'Terraform',
        };
        const actByType: CopilotActivity['activityType'] =
          type === 'Bug'
            ? 'Bug Root-Cause & Fix'
            : ctx.unitType === 'testing'
              ? 'Unit / E2E Test Gen'
              : ctx.unitType === 'platform'
                ? 'CI/CD YAML & IaC'
                : rng() > 0.35
                  ? 'Feature Scaffolding'
                  : 'PR Review & Refactor';
        const shown = Math.round(22 + rng() * 48);
        const acceptRate = Math.min(0.46, Math.max(0.18, 0.22 + maturity * 0.18 * pProf.aiMul + (rng() - 0.5) * 0.08));
        const accepted = Math.round(shown * acceptRate);
        copilotLogs.push({
          id: `AI-${60000 + cpNum}`,
          engineerId: ctx.engineer.id,
          projectId: ctx.projectId,
          unitType: ctx.unitType,
          sprint,
          activityType: actByType,
          tool: aiToolUsed,
          language: langByUnit[ctx.unitType],
          suggestionsShown: shown,
          suggestionsAccepted: accepted,
          locAccepted: Math.round(accepted * (3.2 + rng() * 2.0)),
          minutesSaved: Math.round(16 + accepted * 1.5),
          linkedJiraKey: key,
        });
      }

      if ((ctx.unitType === 'platform' || ctx.unitType === 'testing') && rng() < 0.28) {
        mnNum++;
        const monList = MONITORING_SIGNALS[ctx.unitType];
        const sig = monList[mnNum % monList.length];
        monitoringEvents.push({
          id: `MON-${70000 + mnNum}`,
          sourceTool: ctx.unitType === 'platform' ? 'Prometheus Alertmanager' : 'Datadog APM',
          severity: rng() < 0.2 ? 'Warning' : 'Info',
          signalName: sig.signal,
          serviceName: sig.service,
          unitId: ctx.unitId,
          unitType: ctx.unitType,
          projectId: ctx.projectId,
          responderId: ctx.engineer.id,
          sprint,
          deduplicatedNoisePct: Number((48 + maturity * 28).toFixed(1)),
          autoHealed: rng() < 0.45 + maturity * 0.3,
          sloImpactPct: 0,
          ackMinutes: Math.round(2 + rng() * 9),
          resolvedMinutes: Math.round(10 + rng() * 35),
        });
      }

      if ((ctx.unitType === 'delivery' || ctx.unitType === 'platform') && currentStage === 'Deployed' && rng() > 0.35) {
        snNum++;
        const cabAutoApproved = rng() < Math.min(0.78, (0.22 + maturity * 0.38) * pProf.cabAutoMul);
        const services = CMDB_SERVICES[ctx.unitType];
        snowRecords.push({
          number: `CHG00${41000 + snNum}`,
          recordType: 'Change Request',
          priority: cabAutoApproved ? 'P3' : 'P2',
          escalated: !cabAutoApproved && rng() < 0.12,
          slaBreached: false,
          shortDescription: `Release ${key}: ${tpl.title}`,
          linkedJiraKey: key,
          cmdbService: services[snNum % services.length],
          assignmentGroup: ASSIGNMENT_GROUPS[ctx.unitType],
          unitId: ctx.unitId,
          unitType: ctx.unitType,
          projectId: ctx.projectId,
          assigneeId: ctx.engineer.id,
          sprint,
          state: 'Closed Complete',
          riskScore: cabAutoApproved ? 'Low' : rng() > 0.65 ? 'High' : 'Moderate',
          cabAutoApproved,
          approvalWaitHours: cabAutoApproved
            ? Number((0.2 + rng() * 0.5).toFixed(1))
            : Number((6.5 + rng() * 18 * speedFactor).toFixed(1)),
          mttrHours: 0,
          aiTriageUsed: aiAssistedFix,
        });
      }

      const prCount = rng() > 0.55 ? 2 : 1;
      for (let p = 0; p < prCount; p++) {
        pNum++;
        const prId = `PR-${4000 + pNum}`;
        const totalLoc = Math.round((130 + rng() * 340) * (pProf.speedMul > 1.1 ? 1.25 : 0.92));
        const aiPct = Math.min(0.65, Math.max(0.04, aiAdoption + (rng() - 0.5) * 0.16));
        const aiGeneratedLoc = Math.round(totalLoc * aiPct);
        const survivalRate = Math.min(0.90, Math.max(0.58, 0.68 + maturity * 0.13 * pProf.pipeMul + (rng() - 0.5) * 0.1));
        const aiSurvived14dLoc = Math.round(aiGeneratedLoc * survivalRate);

        const firstResponseHours = Number((2.5 + rng() * 10 * speedFactor).toFixed(1));
        const reviewWaitHours = Number((firstResponseHours + 2.0 + rng() * 12 * speedFactor).toFixed(1));
        const mergeAfterApprovalHours = Number((0.8 + rng() * 4.5 * speedFactor).toFixed(1));
        const reviewIterations = Math.max(1, Math.round(1.3 + pProf.speedMul * 1.1 + (totalLoc > 350 ? 1 : 0)));
        const cycleHours = Number((reviewWaitHours + mergeAfterApprovalHours + 4.0 + rng() * 16 * speedFactor).toFixed(1));
        const reworkPct = Number(Math.max(4.0, (15.5 - maturity * 5.2) * pProf.failMul + (rng() - 0.5) * 4).toFixed(1));

        prs.push({
          id: prId,
          title: `${ctx.unitType === 'testing' ? 'test/e2e' : ctx.unitType === 'platform' ? 'iac/ci' : p === 0 ? 'feat/fix' : 'chore'}: ${tpl.title.toLowerCase()}`,
          ticketKey: key,
          projectId: ctx.projectId,
          unitId: ctx.unitId,
          unitType: ctx.unitType,
          authorId: ctx.engineer.id,
          sprint,
          filesChanged: Math.max(1, Math.round(3 + rng() * 13)),
          totalLoc,
          aiGeneratedLoc,
          aiSurvived14dLoc,
          firstResponseHours,
          reviewWaitHours,
          mergeAfterApprovalHours,
          reviewIterations,
          cycleHours,
          reworkPct,
          aiReviewCaughtIssue: rng() < 0.25 + maturity * 0.35,
          unitCoveragePct: Math.min(92, Math.max(46, Math.round(58 + maturity * 19 * pProf.pipeMul + (rng() - 0.5) * 10))),
          merged: currentStage === 'Deployed' || currentStage === 'Release Gate' || rng() > 0.2,
        });

        // SonarQube / Snyk / Veracode Quality & Security Scan per PR
        if (p === 0) {
          sqNum++;
          const qPassed = rng() < Math.min(0.95, 0.72 + maturity * 0.18 / Math.sqrt(pProf.failMul));
          const cves = rng() < 0.18 * pProf.failMul ? (rng() < 0.3 ? 2 : 1) : 0;
          qualityScans.push({
            id: `SQ-${50000 + sqNum}`,
            tool: sqNum % 3 === 0 ? 'Snyk Container' : sqNum % 5 === 0 ? 'Veracode SAST' : 'SonarQube',
            repoName: `telconova/${ctx.projectId.replace('proj-', '')}`,
            linkedPrId: prId,
            projectId: ctx.projectId,
            unitId: ctx.unitId,
            unitType: ctx.unitType,
            authorId: ctx.engineer.id,
            sprint,
            qualityGatePassed: qPassed,
            reliabilityRating: qPassed ? (rng() > 0.3 ? 'A' : 'B') : 'C',
            codeDuplicationPct: Number(Math.max(1.2, (6.5 - maturity * 2.5) * pProf.failMul + rng() * 2).toFixed(1)),
            cognitiveComplexity: Math.round((9 + rng() * 14) * (pProf.speedMul > 1.1 ? 1.25 : 0.9)),
            techDebtHours: Number(((1.5 + rng() * 6.5) * pProf.failMul).toFixed(1)),
            criticalHighCves: cves,
            cvePatchDays: cves > 0 ? Number((1.2 + (1 - maturity * 0.5) * 6.5).toFixed(1)) : 0,
          });
        }

        const runCount = 2;
        const pNames = PIPELINE_NAMES[ctx.unitType];
        const toolPlatform: PipelineRun['toolPlatform'] =
          ctx.unitType === 'testing'
            ? 'Playwright Grid'
            : ctx.unitType === 'platform'
              ? rng() > 0.5
                ? 'ArgoCD Rollout'
                : 'Jenkins CI'
              : 'GitHub Actions';

        for (let r = 0; r < runCount; r++) {
          ciNum++;
          const pipeAuto = Math.min(93, Math.max(38, Math.round(unitBias.pipeAuto * pProf.pipeMul * (0.58 + 0.42 * maturity) * 100)));
          const failProb = Math.min(0.28, Math.max(0.05, unitBias.failBias * pProf.failMul * (1.28 - maturity * 0.45)));
          const failed = rng() < failProb;
          const failReasonRoll = rng();
          const failureReason: PipelineRun['failureReason'] = failed
            ? failReasonRoll < 0.42
              ? 'code'
              : failReasonRoll < 0.80
                ? 'flaky_test'
                : 'infra'
            : undefined;
          const autoRemediated = failed && rng() < (0.12 + maturity * 0.38) * pProf.pipeMul;
          const deployedToProd =
            ctx.unitType !== 'testing' &&
            !failed &&
            r === runCount - 1 &&
            (currentStage === 'Deployed' || rng() > 0.52);
          const causedIncident = deployedToProd && rng() < Math.max(0.03, 0.14 * pProf.failMul - maturity * 0.06);
          const isHotfix = deployedToProd && type === 'Bug' && rng() < 0.35;
          const rolledBack = deployedToProd && (causedIncident || rng() < 0.03);

          const stagesPassed = failed
            ? failureReason === 'code'
              ? ['Lint', 'Build']
              : failureReason === 'flaky_test'
                ? ['Lint', 'Build', 'Unit']
                : ['Lint']
            : ['Lint', 'Build', 'Unit', 'E2E', 'SAST', deployedToProd ? 'Prod Deploy' : 'Staging'];

          pipelines.push({
            id: `CI-${8000 + ciNum}`,
            pipelineName: pNames[ciNum % pNames.length],
            toolPlatform,
            prId,
            ticketKey: key,
            projectId: ctx.projectId,
            unitId: ctx.unitId,
            unitType: ctx.unitType,
            authorId: ctx.engineer.id,
            sprint,
            automatedStagesPct: pipeAuto,
            stagesPassed,
            queueWaitMin: Number((1.8 + rng() * 8.5 * pProf.speedMul).toFixed(1)),
            durationSec: Math.round((240 + (1 - maturity * 0.35) * 480 + rng() * 180) * (pProf.speedMul > 1.1 ? 1.2 : 0.95)),
            status: failed ? 'fail' : 'pass',
            failureReason,
            sastFindingsCount: rng() < 0.16 * pProf.failMul ? (rng() < 0.3 ? 2 : 1) : 0,
            autoRemediated,
            deployedToProd,
            isHotfix,
            rolledBack,
            causedIncident,
            recoveryHours: causedIncident ? Number((1.4 + (1 - maturity * 0.55) * 5.4 * pProf.speedMul + rng() * 1.6).toFixed(2)) : 0,
          });
        }
      }
    }
  }

  return {
    tickets,
    prs,
    pipelines,
    qualityScans,
    testBatches,
    finOpsRecords,
    snowRecords,
    monitoringEvents,
    copilotLogs,
    pulses,
  };
}

export function createInitialDataset(totalSprints = 12): SyntheticDataset {
  const nodes = buildOrgHierarchy();
  const dataset: SyntheticDataset = {
    nodes,
    tickets: [],
    prs: [],
    pipelines: [],
    qualityScans: [],
    testBatches: [],
    finOpsRecords: [],
    snowRecords: [],
    monitoringEvents: [],
    copilotLogs: [],
    pulses: [],
    currentSprint: totalSprints,
  };

  for (let s = 1; s <= totalSprints; s++) {
    const batch = generateSprintBatch(
      nodes,
      s,
      dataset.tickets.length,
      dataset.prs.length,
      dataset.pipelines.length,
      dataset.snowRecords.length,
      dataset.monitoringEvents.length,
      dataset.qualityScans.length,
      dataset.testBatches.length,
      dataset.finOpsRecords.length,
      dataset.copilotLogs.length
    );
    dataset.tickets.push(...batch.tickets);
    dataset.prs.push(...batch.prs);
    dataset.pipelines.push(...batch.pipelines);
    dataset.qualityScans.push(...batch.qualityScans);
    dataset.testBatches.push(...batch.testBatches);
    dataset.finOpsRecords.push(...batch.finOpsRecords);
    dataset.snowRecords.push(...batch.snowRecords);
    dataset.monitoringEvents.push(...batch.monitoringEvents);
    dataset.copilotLogs.push(...batch.copilotLogs);
    dataset.pulses.push(...batch.pulses);
  }

  return dataset;
}

export function appendNextSprint(dataset: SyntheticDataset): SyntheticDataset {
  const nextSprint = dataset.currentSprint + 1;
  const batch = generateSprintBatch(
    dataset.nodes,
    nextSprint,
    dataset.tickets.length,
    dataset.prs.length,
    dataset.pipelines.length,
    dataset.snowRecords.length,
    dataset.monitoringEvents.length,
    dataset.qualityScans.length,
    dataset.testBatches.length,
    dataset.finOpsRecords.length,
    dataset.copilotLogs.length
  );

  return {
    ...dataset,
    currentSprint: nextSprint,
    tickets: [...dataset.tickets, ...batch.tickets],
    prs: [...dataset.prs, ...batch.prs],
    pipelines: [...dataset.pipelines, ...batch.pipelines],
    qualityScans: [...dataset.qualityScans, ...batch.qualityScans],
    testBatches: [...dataset.testBatches, ...batch.testBatches],
    finOpsRecords: [...dataset.finOpsRecords, ...batch.finOpsRecords],
    snowRecords: [...dataset.snowRecords, ...batch.snowRecords],
    monitoringEvents: [...dataset.monitoringEvents, ...batch.monitoringEvents],
    copilotLogs: [...dataset.copilotLogs, ...batch.copilotLogs],
    pulses: [...dataset.pulses, ...batch.pulses],
  };
}
