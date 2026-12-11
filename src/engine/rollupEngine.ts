import { classifyDoraBand, PRE_AI_BASELINE } from '../data/baselines';
import {
  ComputedMetrics,
  OrgNode,
  SprintTrendPoint,
  StageHours,
  SyntheticDataset,
} from '../types/sdlc';

export function getDescendantEngineerIds(nodes: OrgNode[], scopeId: string): Set<string> {
  const childrenMap = new Map<string, OrgNode[]>();
  const byId = new Map<string, OrgNode>();
  for (const n of nodes) {
    byId.set(n.id, n);
    if (n.parentId) {
      const arr = childrenMap.get(n.parentId) ?? [];
      arr.push(n);
      childrenMap.set(n.parentId, arr);
    }
  }

  const engineers = new Set<string>();
  const queue: string[] = [scopeId];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const node = byId.get(cur);
    if (!node) continue;
    if (node.level === 'engineer') {
      engineers.add(node.id);
    } else {
      for (const ch of childrenMap.get(cur) ?? []) {
        queue.push(ch.id);
      }
    }
  }
  return engineers;
}

export function getDirectChildren(nodes: OrgNode[], scopeId: string): OrgNode[] {
  return nodes.filter((n) => n.parentId === scopeId);
}

export function getAncestors(nodes: OrgNode[], scopeId: string): OrgNode[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const chain: OrgNode[] = [];
  let cur = byId.get(scopeId);
  while (cur) {
    chain.unshift(cur);
    cur = cur.parentId ? byId.get(cur.parentId) : undefined;
  }
  return chain;
}

function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function computeMetricsForScope(
  dataset: SyntheticDataset,
  scopeId: string,
  sprintWindow: number[]
): ComputedMetrics {
  const scopeNode = dataset.nodes.find((n) => n.id === scopeId) ?? dataset.nodes[0];
  const engIds = getDescendantEngineerIds(dataset.nodes, scopeNode.id);
  const sprintSet = new Set(sprintWindow);

  const tickets = dataset.tickets.filter(
    (t) => engIds.has(t.assigneeId) && sprintSet.has(t.sprint)
  );
  const prs = dataset.prs.filter(
    (p) => engIds.has(p.authorId) && sprintSet.has(p.sprint)
  );
  const pipes = dataset.pipelines.filter(
    (ci) => engIds.has(ci.authorId) && sprintSet.has(ci.sprint)
  );
  const scans = dataset.qualityScans.filter(
    (q) => engIds.has(q.authorId) && sprintSet.has(q.sprint)
  );
  const tests = dataset.testBatches.filter(
    (tb) => engIds.has(tb.executorId) && sprintSet.has(tb.sprint)
  );
  const finOps = dataset.finOpsRecords.filter(
    (f) => engIds.has(f.ownerId) && sprintSet.has(f.sprint)
  );
  const snows = dataset.snowRecords.filter(
    (sn) => engIds.has(sn.assigneeId) && sprintSet.has(sn.sprint)
  );
  const mons = dataset.monitoringEvents.filter(
    (mn) => engIds.has(mn.responderId) && sprintSet.has(mn.sprint)
  );
  const copilot = dataset.copilotLogs.filter(
    (cp) => engIds.has(cp.engineerId) && sprintSet.has(cp.sprint)
  );
  const pulses = dataset.pulses.filter(
    (pu) => engIds.has(pu.engineerId) && sprintSet.has(pu.sprint)
  );

  const numWeeks = Math.max(1, sprintWindow.length * 2);
  const prodDeploys = pipes.filter((p) => p.deployedToProd);
  const incidents = prodDeploys.filter((p) => p.causedIncident);
  const snowIncidents = snows.filter((s) => s.recordType === 'Incident');

  // DORA Delivery & Stability
  const deploymentFreqPerWeek = Number((prodDeploys.length / numWeeks).toFixed(1));
  const ticketLeadTimes = tickets.map(
    (t) =>
      t.stageHours.deliveryEng +
      t.stageHours.codeReview +
      t.stageHours.testingQa +
      t.stageHours.releaseGate +
      t.stageHours.opsDeploy
  );
  const leadTimeHours = Number(median(ticketLeadTimes).toFixed(1));
  const changeFailureRatePct = Number(
    (prodDeploys.length > 0 ? (incidents.length / prodDeploys.length) * 100 : 0).toFixed(1)
  );
  const mttrSamples = [
    ...incidents.map((i) => i.recoveryHours),
    ...snowIncidents.map((s) => s.mttrHours),
  ].filter((x) => x > 0);
  const mttrHours = Number((mttrSamples.length > 0 ? avg(mttrSamples) : 2.1).toFixed(1));
  const doraBand = classifyDoraBand(
    deploymentFreqPerWeek,
    leadTimeHours,
    changeFailureRatePct,
    mttrHours
  );

  const experienceIndex = Math.round(avg(pulses.map((p) => p.experienceScore)));
  const engCount = Math.max(1, engIds.size);
  const prThroughputPerEng = Number((prs.length / engCount / sprintWindow.length).toFixed(1));
  const prReviewWaitHours = Number(avg(prs.map((p) => p.reviewWaitHours)).toFixed(1));
  const focusHoursPerDay = Number(avg(pulses.map((p) => p.focusHoursPerDay)).toFixed(1));
  const bugTickets = tickets.filter((t) => t.type === 'Bug' || t.type === 'Incident');
  const escapedCount = tickets.filter((t) => t.escapedDefect).length;
  const escapedDefectPct = Number(
    (tickets.length > 0 ? (escapedCount / tickets.length) * 100 : 0).toFixed(1)
  );
  const reworkPct = Number(avg(prs.map((p) => p.reworkPct)).toFixed(1));
  const featureTickets = tickets.filter(
    (t) => t.type === 'Story' || t.type === 'Automation' || t.type === 'QA Test Plan'
  ).length;
  const featureAllocationPct = Number(
    (tickets.length > 0 ? (featureTickets / tickets.length) * 100 : 0).toFixed(1)
  );

  // Minute-level PR & Agile Flow
  const avgPrSizeLoc = Math.round(avg(prs.map((p) => p.totalLoc)));
  const oversizedPrPct = Number(
    (prs.length > 0 ? (prs.filter((p) => p.totalLoc > 350).length / prs.length) * 100 : 0).toFixed(1)
  );
  const prFirstResponseHours = Number(avg(prs.map((p) => p.firstResponseHours)).toFixed(1));
  const prMergeAfterApprovalHours = Number(
    avg(prs.map((p) => p.mergeAfterApprovalHours)).toFixed(1)
  );
  const avgReviewIterations = Number(avg(prs.map((p) => p.reviewIterations)).toFixed(1));
  const committed = tickets.filter((t) => t.committedInSprint);
  const sprintPredictabilityPct = Number(
    (committed.length > 0
      ? (committed.filter((t) => t.completedInSprint).length / committed.length) * 100
      : 0
    ).toFixed(1)
  );
  const scopeCreepPct = Number(
    (tickets.length > 0
      ? (tickets.filter((t) => t.addedMidSprint).length / tickets.length) * 100
      : 0
    ).toFixed(1)
  );

  const activeWorkSum = tickets.reduce(
    (s, t) => s + t.stageHours.deliveryEng + t.stageHours.opsDeploy,
    0
  );
  const totalElapsedSum = tickets.reduce(
    (s, t) =>
      s +
      t.stageHours.deliveryEng +
      t.stageHours.codeReview +
      t.stageHours.testingQa +
      t.stageHours.releaseGate +
      t.stageHours.opsDeploy,
    0
  );
  const flowEfficiencyPct = Number(
    (totalElapsedSum > 0 ? (activeWorkSum / totalElapsedSum) * 100 : 35).toFixed(1)
  );
  const avgWipPerEng = Number(avg(pulses.map((p) => p.wipCount)).toFixed(1));
  const committedStoryPoints = committed.reduce((s, t) => s + t.storyPoints, 0);
  const completedStoryPoints = committed
    .filter((t) => t.completedInSprint)
    .reduce((s, t) => s + t.storyPoints, 0);

  // Code Quality & Security (SonarQube / Snyk / Veracode)
  const sonarQualityGatePassPct = Number(
    (scans.length > 0
      ? (scans.filter((s) => s.qualityGatePassed).length / scans.length) * 100
      : 84
    ).toFixed(1)
  );
  const codeDuplicationPct = Number(
    (scans.length > 0 ? avg(scans.map((s) => s.codeDuplicationPct)) : 3.4).toFixed(1)
  );
  const avgCognitiveComplexity = Number(
    (scans.length > 0 ? avg(scans.map((s) => s.cognitiveComplexity)) : 12.0).toFixed(1)
  );
  const techDebtHours = Math.round(scans.reduce((s, q) => s + q.techDebtHours, 0));
  const criticalHighCvesCount = scans.reduce((s, q) => s + q.criticalHighCves, 0);
  const cvePatches = scans.filter((s) => s.cvePatchDays > 0).map((s) => s.cvePatchDays);
  const avgCvePatchDays = Number((cvePatches.length > 0 ? avg(cvePatches) : 2.8).toFixed(1));

  // QA & Test Management (Zephyr / Xray / TestRail / Playwright / k6)
  const qaDefectsRaisedCount = tickets.filter((t) => t.type === 'Bug' && !t.escapedDefect).length;
  const prodDefectsOpenedCount =
    tickets.filter((t) => t.escapedDefect).length + incidents.length;
  const totalDefects = qaDefectsRaisedCount + prodDefectsOpenedCount;
  const defectDetectionEfficiencyPct = Number(
    (totalDefects > 0 ? (qaDefectsRaisedCount / totalDefects) * 100 : 92).toFixed(1)
  );
  const totalCases = tests.reduce((s, t) => s + t.totalCases, 0);
  const passedCases = tests.reduce((s, t) => s + t.passedCases, 0);
  const testPassRatePct = Number(
    (totalCases > 0 ? (passedCases / totalCases) * 100 : 91.5).toFixed(1)
  );
  const requirementTraceabilityPct = Number(
    (tests.length > 0 ? avg(tests.map((t) => t.requirementTraceabilityPct)) : 88.0).toFixed(1)
  );
  const avgRegressionHours = Number(
    (tests.length > 0 ? avg(tests.map((t) => t.regressionDurationHours)) : 3.2).toFixed(1)
  );
  const apiContractPassPct = Number(
    (tests.length > 0 ? avg(tests.map((t) => t.apiContractPassPct)) : 94.5).toFixed(1)
  );
  const p95LoadLatencyMs = Math.round(
    tests.length > 0 ? avg(tests.map((t) => t.p95LoadLatencyMs)) : 210
  );

  const unitTestCoveragePct = Number(avg(prs.map((p) => p.unitCoveragePct)).toFixed(1));
  const qaBounceRatePct = Number(
    (tickets.length > 0
      ? (tickets.filter((t) => t.qaBounceCount > 0).length / tickets.length) * 100
      : 0
    ).toFixed(1)
  );

  const totalLoc = prs.reduce((s, p) => s + p.totalLoc, 0);
  const defectDensityPerKloc = Number(
    (totalLoc > 0 ? bugTickets.length / (totalLoc / 1000) : 0).toFixed(2)
  );

  // Operations, ITSM, Observability & FinOps
  const opsTotalTicketsCount = snows.length + tickets.filter((t) => t.unitType === 'operations').length;
  const opsP1Count =
    snows.filter((s) => s.priority === 'P1').length +
    mons.filter((m) => m.severity === 'Critical' && !m.linkedSnowNumber).length;
  const opsP2Count = snows.filter((s) => s.priority === 'P2').length;
  const opsP3Count = snows.filter((s) => s.priority === 'P3').length;
  const opsEscalatedCount = snows.filter((s) => s.escalated).length;
  const opsEscalationRatePct = Number(
    (snows.length > 0 ? (opsEscalatedCount / snows.length) * 100 : 0).toFixed(1)
  );
  const firstContactResolutionPct = Number(Math.max(0, 100 - opsEscalationRatePct).toFixed(1));
  const opsSlaCompliancePct = Number(
    (snows.length > 0
      ? (snows.filter((s) => !s.slaBreached).length / snows.length) * 100
      : 98.5
    ).toFixed(1)
  );
  const mttaMinutes = Number(
    (mons.length > 0 ? avg(mons.map((m) => m.ackMinutes)) : 4.5).toFixed(1)
  );
  const totalWindowHours = numWeeks * 168;
  const totalIncs = Math.max(1, incidents.length + snowIncidents.length);
  const mtbfHours = Number((totalWindowHours / totalIncs).toFixed(1));
  const alertNoiseDeduplicationPct = Number(
    (mons.length > 0 ? avg(mons.map((m) => m.deduplicatedNoisePct)) : 62.0).toFixed(1)
  );

  // AI & Pipeline Differentiation
  const totalAiLoc = prs.reduce((s, p) => s + p.aiGeneratedLoc, 0);
  const totalSurvivedAiLoc = prs.reduce((s, p) => s + p.aiSurvived14dLoc, 0);

  const aiCodeSharePct = Number(
    (totalLoc > 0 ? (totalAiLoc / totalLoc) * 100 : 0).toFixed(1)
  );
  const aiCodeSurvivalPct = Number(
    (totalAiLoc > 0 ? (totalSurvivedAiLoc / totalAiLoc) * 100 : 0).toFixed(1)
  );

  const shownSum = copilot.reduce((s, c) => s + c.suggestionsShown, 0);
  const acceptSum = copilot.reduce((s, c) => s + c.suggestionsAccepted, 0);
  const aiSuggestionAcceptRatePct = Number(
    (shownSum > 0 ? (acceptSum / shownSum) * 100 : 0).toFixed(1)
  );
  const aiPrReviewCatchPct = Number(
    (prs.length > 0
      ? (prs.filter((p) => p.aiReviewCaughtIssue).length / prs.length) * 100
      : 0
    ).toFixed(1)
  );
  const aiAdoptionSpreadPct = Number(
    (pulses.length > 0
      ? (pulses.filter((p) => p.aiToolActiveDaysPct >= 55).length / pulses.length) * 100
      : 0
    ).toFixed(1)
  );

  const aiBugFixPct = Number(
    (bugTickets.length > 0
      ? (bugTickets.filter((b) => b.aiAssistedFix).length / bugTickets.length) * 100
      : 0
    ).toFixed(1)
  );
  const aiTestGenPct = Number(
    (tickets.length > 0
      ? (tickets.filter((t) => t.aiGeneratedTests).length / tickets.length) * 100
      : 0
    ).toFixed(1)
  );

  const pipelineAutomationPct = Number(
    avg(pipes.map((p) => p.automatedStagesPct)).toFixed(1)
  );
  const failedPipes = pipes.filter((p) => p.status === 'fail');
  const pipelineFailurePct = Number(
    (pipes.length > 0 ? (failedPipes.length / pipes.length) * 100 : 0).toFixed(1)
  );
  const flakyTestFailureSharePct = Number(
    (failedPipes.length > 0
      ? (failedPipes.filter((p) => p.failureReason === 'flaky_test').length / failedPipes.length) *
        100
      : 0
    ).toFixed(1)
  );
  const autoRemediationPct = Number(
    (failedPipes.length > 0
      ? (failedPipes.filter((p) => p.autoRemediated).length / failedPipes.length) * 100
      : 0
    ).toFixed(1)
  );

  const buildQueueWaitMin = Number(avg(pipes.map((p) => p.queueWaitMin)).toFixed(1));
  const avgCiDurationMin = Number((avg(pipes.map((p) => p.durationSec)) / 60).toFixed(1));
  const totalSast = pipes.reduce((s, p) => s + p.sastFindingsCount, 0);
  const sastFindingsPer100Runs = Number(
    (pipes.length > 0 ? (totalSast / pipes.length) * 100 : 0).toFixed(1)
  );
  const hotfixSharePct = Number(
    (prodDeploys.length > 0
      ? (prodDeploys.filter((p) => p.isHotfix).length / prodDeploys.length) * 100
      : 0
    ).toFixed(1)
  );
  const rollbackRatePct = Number(
    (prodDeploys.length > 0
      ? (prodDeploys.filter((p) => p.rolledBack).length / prodDeploys.length) * 100
      : 0
    ).toFixed(1)
  );

  const snowChanges = snows.filter((s) => s.recordType === 'Change Request');
  const snowAutoApprovalPct = Number(
    (snowChanges.length > 0
      ? (snowChanges.filter((c) => c.cabAutoApproved).length / snowChanges.length) * 100
      : 0
    ).toFixed(1)
  );
  const snowCabWaitHours = Number(avg(snowChanges.map((c) => c.approvalWaitHours)).toFixed(1));

  const monitoringAutoHealPct = Number(
    (mons.length > 0
      ? (mons.filter((m) => m.autoHealed).length / mons.length) * 100
      : 0
    ).toFixed(1)
  );
  const sloImpactSum = mons.reduce((s, m) => s + m.sloImpactPct, 0);
  const sloCompliancePct = Number(
    Math.max(97.5, 99.98 - sloImpactSum / Math.max(1, engCount * 2)).toFixed(2)
  );

  const ciComputeCostPerSprintUsd = Math.round(
    finOps.reduce((s, f) => s + f.ciComputeCostUsd, 0) / Math.max(1, sprintWindow.length)
  );
  const idleEnvWastePct = Number(
    (finOps.length > 0 ? avg(finOps.map((f) => f.idleEnvWastePct)) : 12.5).toFixed(1)
  );
  const iacDriftCompliancePct = Number(
    (finOps.length > 0
      ? (finOps.filter((f) => f.iacDriftCompliant).length / finOps.length) * 100
      : 88.0
    ).toFixed(1)
  );

  const avgStageHours: StageHours = {
    backlog: Number(avg(tickets.map((t) => t.stageHours.backlog)).toFixed(1)),
    deliveryEng: Number(avg(tickets.map((t) => t.stageHours.deliveryEng)).toFixed(1)),
    codeReview: Number(avg(tickets.map((t) => t.stageHours.codeReview)).toFixed(1)),
    testingQa: Number(avg(tickets.map((t) => t.stageHours.testingQa)).toFixed(1)),
    releaseGate: Number(avg(tickets.map((t) => t.stageHours.releaseGate)).toFixed(1)),
    opsDeploy: Number(avg(tickets.map((t) => t.stageHours.opsDeploy)).toFixed(1)),
  };

  const baselineLead = PRE_AI_BASELINE.leadTimeHours;
  const leadTimeCompressionPct = Number(
    Math.max(0, ((baselineLead - leadTimeHours) / baselineLead) * 100).toFixed(1)
  );

  const hoursSavedPerEngSprint =
    (aiCodeSharePct / 100) * (aiCodeSurvivalPct / 100) * 10.2 +
    (pipelineAutomationPct / 100) * 4.8 +
    (aiTestGenPct / 100) * 3.1 +
    (monitoringAutoHealPct / 100) * 2.4;
  const hoursSavedPerSprint = Math.round(hoursSavedPerEngSprint * engCount);
  const fteCapacityUnlocked = Number((hoursSavedPerSprint / 80).toFixed(1));

  const annualInvestmentUsd = engCount * 4600;
  const capacityReturnUsd = fteCapacityUnlocked * 140000;
  const qualityAvoidanceUsd =
    Math.max(0, PRE_AI_BASELINE.changeFailureRatePct - changeFailureRatePct) * engCount * 280;
  const annualReturnUsd = Math.round(capacityReturnUsd + qualityAvoidanceUsd);
  const netDollarBenefitUsd = annualReturnUsd - annualInvestmentUsd;
  const roiMultiple = Number(
    (annualReturnUsd / Math.max(1, annualInvestmentUsd)).toFixed(1)
  );
  const paybackMonths = Number(
    Math.max(0.8, (annualInvestmentUsd / Math.max(1, annualReturnUsd)) * 12).toFixed(1)
  );

  return {
    scopeId: scopeNode.id,
    scopeName: scopeNode.name,
    scopeLevel: scopeNode.level,
    engineerCount: engIds.size,
    ticketCount: tickets.length,
    prCount: prs.length,
    pipelineCount: pipes.length,
    snowCount: snows.length,
    monitoringCount: mons.length,
    qualityScanCount: scans.length,
    testBatchCount: tests.length,
    finOpsCount: finOps.length,
    prodDeployCount: prodDeploys.length,
    incidentCount: incidents.length + snowIncidents.length,
    deploymentFreqPerWeek,
    leadTimeHours,
    changeFailureRatePct,
    mttrHours,
    doraBand,
    experienceIndex,
    prThroughputPerEng,
    prReviewWaitHours,
    focusHoursPerDay,
    escapedDefectPct,
    reworkPct,
    featureAllocationPct,
    avgPrSizeLoc,
    oversizedPrPct,
    prFirstResponseHours,
    prMergeAfterApprovalHours,
    avgReviewIterations,
    sprintPredictabilityPct,
    scopeCreepPct,
    flowEfficiencyPct,
    avgWipPerEng,
    completedStoryPoints,
    committedStoryPoints,
    sonarQualityGatePassPct,
    codeDuplicationPct,
    avgCognitiveComplexity,
    techDebtHours,
    criticalHighCvesCount,
    avgCvePatchDays,
    qaDefectsRaisedCount,
    prodDefectsOpenedCount,
    defectDetectionEfficiencyPct,
    testPassRatePct,
    requirementTraceabilityPct,
    avgRegressionHours,
    apiContractPassPct,
    p95LoadLatencyMs,
    unitTestCoveragePct,
    qaBounceRatePct,
    flakyTestFailureSharePct,
    defectDensityPerKloc,
    opsTotalTicketsCount,
    opsP1Count,
    opsP2Count,
    opsP3Count,
    opsEscalatedCount,
    opsEscalationRatePct,
    firstContactResolutionPct,
    opsSlaCompliancePct,
    mttaMinutes,
    mtbfHours,
    alertNoiseDeduplicationPct,
    buildQueueWaitMin,
    avgCiDurationMin,
    sastFindingsPer100Runs,
    hotfixSharePct,
    rollbackRatePct,
    snowCabWaitHours,
    snowAutoApprovalPct,
    monitoringAutoHealPct,
    sloCompliancePct,
    ciComputeCostPerSprintUsd,
    idleEnvWastePct,
    iacDriftCompliancePct,
    aiCodeSharePct,
    aiCodeSurvivalPct,
    aiSuggestionAcceptRatePct,
    aiPrReviewCatchPct,
    aiAdoptionSpreadPct,
    aiBugFixPct,
    aiTestGenPct,
    pipelineAutomationPct,
    pipelineFailurePct,
    autoRemediationPct,
    avgStageHours,
    hoursSavedPerSprint,
    leadTimeCompressionPct,
    fteCapacityUnlocked,
    annualInvestmentUsd,
    annualReturnUsd,
    netDollarBenefitUsd,
    roiMultiple,
    paybackMonths,
    annualizedSavingsUsd: annualReturnUsd,
  };
}

export function computeSprintTrends(
  dataset: SyntheticDataset,
  scopeId: string
): SprintTrendPoint[] {
  const points: SprintTrendPoint[] = [];
  for (let s = 1; s <= dataset.currentSprint; s++) {
    const m = computeMetricsForScope(dataset, scopeId, [s]);
    points.push({
      sprint: s,
      label: `S${s}`,
      deploymentFreqPerWeek: m.deploymentFreqPerWeek,
      leadTimeHours: m.leadTimeHours,
      changeFailureRatePct: m.changeFailureRatePct,
      experienceIndex: m.experienceIndex,
      aiCodeSharePct: m.aiCodeSharePct,
      aiCodeSurvivalPct: m.aiCodeSurvivalPct,
      pipelineAutomationPct: m.pipelineAutomationPct,
      pipelineFailurePct: m.pipelineFailurePct,
      hoursSaved: m.hoursSavedPerSprint,
    });
  }
  return points;
}
