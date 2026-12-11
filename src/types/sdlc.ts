export type OrgLevel =
  | 'org'
  | 'multi_unit'
  | 'unit'
  | 'project'
  | 'manager'
  | 'lead'
  | 'engineer';

export type UnitType = 'delivery' | 'testing' | 'operations' | 'platform';

export type PersonaRole =
  | 'cto'
  | 'unit_head'
  | 'manager'
  | 'lead'
  | 'engineer';

export type ViewId =
  | 'overview'
  | 'hierarchy'
  | 'units'
  | 'flow'
  | 'advisor'
  | 'roi'
  | 'architecture';

export type DoraBand = 'Elite' | 'High' | 'Medium' | 'Low';

export type AiToolKind =
  | 'AI Coding Copilot'
  | 'Autonomous PR Agent'
  | 'AI Test Generator'
  | 'AI Incident Triage'
  | 'None';

export interface OrgNode {
  id: string;
  name: string;
  title: string;
  level: OrgLevel;
  parentId: string | null;
  unitType?: UnitType;
  regionOrDomain?: string;
}

export type JiraStage =
  | 'Backlog'
  | 'In Progress'
  | 'Code Review'
  | 'In QA'
  | 'Release Gate'
  | 'Deployed'
  | 'Incident';

export interface StageHours {
  backlog: number;
  deliveryEng: number;
  codeReview: number;
  testingQa: number;
  releaseGate: number;
  opsDeploy: number;
}

export interface JiraTicket {
  key: string;
  title: string;
  epic: string;
  type: 'Story' | 'Bug' | 'Incident' | 'Automation' | 'Security' | 'QA Test Plan' | 'Ops Task';
  priority: 'P1' | 'P2' | 'P3';
  projectId: string;
  unitId: string;
  unitType: UnitType;
  assigneeId: string;
  leadId: string;
  managerId: string;
  sprint: number;
  currentStage: JiraStage;
  stageHours: StageHours;
  storyPoints: number;
  committedInSprint: boolean;
  addedMidSprint: boolean;
  completedInSprint: boolean;
  qaBounceCount: number;
  aiToolUsed: AiToolKind;
  aiAssistedFix: boolean;
  aiGeneratedTests: boolean;
  escapedDefect: boolean;
}

export interface PullRequest {
  id: string;
  title: string;
  ticketKey: string;
  projectId: string;
  unitId: string;
  unitType: UnitType;
  authorId: string;
  sprint: number;
  filesChanged: number;
  totalLoc: number;
  aiGeneratedLoc: number;
  aiSurvived14dLoc: number;
  firstResponseHours: number;
  reviewWaitHours: number;
  mergeAfterApprovalHours: number;
  reviewIterations: number;
  cycleHours: number;
  reworkPct: number;
  aiReviewCaughtIssue: boolean;
  unitCoveragePct: number;
  merged: boolean;
}

export interface PipelineRun {
  id: string;
  pipelineName: string;
  toolPlatform: 'GitHub Actions' | 'Jenkins CI' | 'Playwright Grid' | 'ArgoCD Rollout';
  prId: string;
  ticketKey: string;
  projectId: string;
  unitId: string;
  unitType: UnitType;
  authorId: string;
  sprint: number;
  automatedStagesPct: number;
  stagesPassed: string[];
  queueWaitMin: number;
  durationSec: number;
  status: 'pass' | 'fail';
  failureReason?: 'code' | 'flaky_test' | 'infra';
  sastFindingsCount: number;
  autoRemediated: boolean;
  deployedToProd: boolean;
  isHotfix: boolean;
  rolledBack: boolean;
  causedIncident: boolean;
  recoveryHours: number;
}

export interface QualitySecurityScan {
  id: string; // SQ-50001
  tool: 'SonarQube' | 'Snyk Container' | 'Veracode SAST';
  repoName: string;
  linkedPrId: string;
  projectId: string;
  unitId: string;
  unitType: UnitType;
  authorId: string;
  sprint: number;
  qualityGatePassed: boolean;
  reliabilityRating: 'A' | 'B' | 'C';
  codeDuplicationPct: number;
  cognitiveComplexity: number;
  techDebtHours: number;
  criticalHighCves: number;
  cvePatchDays: number;
}

export interface TestExecutionBatch {
  id: string; // ZEP-30001
  tool: 'Zephyr Scale' | 'Xray Jira' | 'TestRail';
  suiteName: string;
  linkedTicketKey: string;
  projectId: string;
  unitId: string;
  unitType: UnitType;
  executorId: string;
  sprint: number;
  totalCases: number;
  passedCases: number;
  automatedCases: number;
  requirementTraceabilityPct: number;
  regressionDurationHours: number;
  apiContractPassPct: number;
  p95LoadLatencyMs: number;
}

export interface CloudFinOpsRecord {
  id: string; // FIN-90001
  tool: 'Kubecost' | 'Terraform Cloud' | 'ArgoCD';
  clusterOrEnv: string;
  projectId: string;
  unitId: string;
  unitType: UnitType;
  ownerId: string;
  sprint: number;
  ciComputeCostUsd: number;
  idleEnvWastePct: number;
  iacDriftCompliant: boolean;
  deployRollbackCount: number;
}

export interface SnowRecord {
  number: string;
  recordType: 'Change Request' | 'Incident' | 'Problem';
  priority: 'P1' | 'P2' | 'P3';
  escalated: boolean;
  escalationTier?: 'L2 App Ops' | 'L3 Core SRE' | 'Vendor NOC';
  slaBreached: boolean;
  shortDescription: string;
  linkedJiraKey: string;
  cmdbService: string;
  assignmentGroup: string;
  unitId: string;
  unitType: UnitType;
  projectId: string;
  assigneeId: string;
  sprint: number;
  state: 'Closed Complete' | 'Resolved' | 'Implement' | 'Assess';
  riskScore: 'Low' | 'Moderate' | 'High';
  cabAutoApproved: boolean;
  approvalWaitHours: number;
  mttrHours: number;
  aiTriageUsed: boolean;
}

export interface MonitoringEvent {
  id: string;
  sourceTool: 'Datadog APM' | 'Prometheus Alertmanager' | 'Dynatrace AI' | 'PagerDuty';
  severity: 'Critical' | 'Warning' | 'Info';
  signalName: string;
  serviceName: string;
  unitId: string;
  unitType: UnitType;
  projectId: string;
  responderId: string;
  sprint: number;
  linkedSnowNumber?: string;
  deduplicatedNoisePct: number;
  autoHealed: boolean;
  sloImpactPct: number;
  ackMinutes: number;
  resolvedMinutes: number;
}

export interface CopilotActivity {
  id: string;
  engineerId: string;
  projectId: string;
  unitType: UnitType;
  sprint: number;
  activityType:
    | 'Feature Scaffolding'
    | 'Bug Root-Cause & Fix'
    | 'Unit / E2E Test Gen'
    | 'PR Review & Refactor'
    | 'CI/CD YAML & IaC'
    | 'Runbook & Alert Triage';
  tool: AiToolKind;
  language: 'TypeScript' | 'Python' | 'Java' | 'Go' | 'Terraform';
  suggestionsShown: number;
  suggestionsAccepted: number;
  locAccepted: number;
  minutesSaved: number;
  linkedJiraKey: string;
}

export interface EngineerDailyPulse {
  engineerId: string;
  sprint: number;
  focusHoursPerDay: number;
  experienceScore: number;
  aiToolActiveDaysPct: number;
  wipCount: number;
}

export interface ComputedMetrics {
  scopeId: string;
  scopeName: string;
  scopeLevel: OrgLevel;
  engineerCount: number;
  ticketCount: number;
  prCount: number;
  pipelineCount: number;
  snowCount: number;
  monitoringCount: number;
  qualityScanCount: number;
  testBatchCount: number;
  finOpsCount: number;
  prodDeployCount: number;
  incidentCount: number;

  // DORA Delivery & Stability
  deploymentFreqPerWeek: number;
  leadTimeHours: number;
  changeFailureRatePct: number;
  mttrHours: number;
  doraBand: DoraBand;

  // Engineering Flow, Quality & Experience
  experienceIndex: number;
  prThroughputPerEng: number;
  prReviewWaitHours: number;
  focusHoursPerDay: number;
  escapedDefectPct: number;
  reworkPct: number;
  featureAllocationPct: number;

  // Minute-level PR, Code & Agile Flow Metrics
  avgPrSizeLoc: number;
  oversizedPrPct: number;
  prFirstResponseHours: number;
  prMergeAfterApprovalHours: number;
  avgReviewIterations: number;
  sprintPredictabilityPct: number;
  scopeCreepPct: number;
  flowEfficiencyPct: number;
  avgWipPerEng: number;
  completedStoryPoints: number;
  committedStoryPoints: number;

  // Code Quality & Security (SonarQube / Snyk / Veracode)
  sonarQualityGatePassPct: number;
  codeDuplicationPct: number;
  avgCognitiveComplexity: number;
  techDebtHours: number;
  criticalHighCvesCount: number;
  avgCvePatchDays: number;

  // Test Management & QA (Zephyr / Xray / TestRail / Playwright / k6)
  qaDefectsRaisedCount: number;
  prodDefectsOpenedCount: number;
  defectDetectionEfficiencyPct: number;
  testPassRatePct: number;
  requirementTraceabilityPct: number;
  avgRegressionHours: number;
  apiContractPassPct: number;
  p95LoadLatencyMs: number;
  unitTestCoveragePct: number;
  qaBounceRatePct: number;
  flakyTestFailureSharePct: number;
  defectDensityPerKloc: number;

  // Operations, ITSM, Observability & FinOps
  opsTotalTicketsCount: number;
  opsP1Count: number;
  opsP2Count: number;
  opsP3Count: number;
  opsEscalatedCount: number;
  opsEscalationRatePct: number;
  firstContactResolutionPct: number;
  opsSlaCompliancePct: number;
  mttaMinutes: number;
  mtbfHours: number;
  alertNoiseDeduplicationPct: number;
  buildQueueWaitMin: number;
  avgCiDurationMin: number;
  sastFindingsPer100Runs: number;
  hotfixSharePct: number;
  rollbackRatePct: number;
  snowCabWaitHours: number;
  snowAutoApprovalPct: number;
  monitoringAutoHealPct: number;
  sloCompliancePct: number;
  ciComputeCostPerSprintUsd: number;
  idleEnvWastePct: number;
  iacDriftCompliancePct: number;

  // AI Precision Metrics
  aiCodeSharePct: number;
  aiCodeSurvivalPct: number;
  aiSuggestionAcceptRatePct: number;
  aiPrReviewCatchPct: number;
  aiAdoptionSpreadPct: number;
  aiBugFixPct: number;
  aiTestGenPct: number;
  pipelineAutomationPct: number;
  pipelineFailurePct: number;
  autoRemediationPct: number;

  avgStageHours: StageHours;

  // Executive Investment-to-Return ($)
  hoursSavedPerSprint: number;
  leadTimeCompressionPct: number;
  fteCapacityUnlocked: number;
  annualInvestmentUsd: number;
  annualReturnUsd: number;
  netDollarBenefitUsd: number;
  roiMultiple: number;
  paybackMonths: number;
  annualizedSavingsUsd: number;
}

export interface KpiImprovementAction {
  id: string;
  priority: 'P1 · High Impact' | 'P2 · Medium' | 'P3 · Quick Win';
  category:
    | 'Delivery & PR Flow'
    | 'QA & Test Stability'
    | 'AI Quality Guardrail'
    | 'CI/CD & SNOW Governance';
  title: string;
  ownerUnit: string;
  triggerMetricLabel: string;
  currentValue: string;
  targetValue: string;
  rootCause: string;
  actionSteps: string[];
  estimatedImpact: string;
  estimatedSavingsUsd: number;
}

export interface SprintTrendPoint {
  sprint: number;
  label: string;
  deploymentFreqPerWeek: number;
  leadTimeHours: number;
  changeFailureRatePct: number;
  experienceIndex: number;
  aiCodeSharePct: number;
  aiCodeSurvivalPct: number;
  pipelineAutomationPct: number;
  pipelineFailurePct: number;
  hoursSaved: number;
}

export interface SyntheticDataset {
  nodes: OrgNode[];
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
  currentSprint: number;
}

export interface DemoChapter {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  spotlightBadge: string;
  targetView: ViewId;
  targetRole?: PersonaRole;
  targetScopeId?: string;
  highlightKey?: string;
  openSampleTicket?: boolean;
  narrative: string;
  voiceOverSentences: string[];
}
