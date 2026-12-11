import { PRE_AI_BASELINE } from '../data/baselines';
import { ComputedMetrics } from '../types/sdlc';

export interface WhatIfParams {
  aiCodingAdoptionPct: number;
  aiTestGenPct: number;
  pipelineAutomationPct: number;
  autoRemediationPct: number;
}

export interface RoiProjection {
  projectedLeadTimeHours: number;
  projectedCfrPct: number;
  projectedDeployFreq: number;
  projectedExperienceIndex: number;
  projectedPipelineFailurePct: number;
  hoursSavedPerSprint: number;
  fteCapacityUnlocked: number;
  annualizedSavingsUsd: number;
  roiMultiple: number;
  toolCostAnnualUsd: number;
}

export function calculateWhatIfRoi(
  current: ComputedMetrics,
  params: WhatIfParams
): RoiProjection {
  const engCount = Math.max(1, current.engineerCount);

  const testSafetyFactor = params.aiTestGenPct / 100;
  const pipeSafetyFactor = params.pipelineAutomationPct / 100;

  const leadCompression =
    0.45 * (params.aiCodingAdoptionPct / 100) +
    0.35 * pipeSafetyFactor +
    0.22 * testSafetyFactor;

  const projectedLeadTimeHours = Number(
    Math.max(12, PRE_AI_BASELINE.leadTimeHours * (1 - Math.min(0.86, leadCompression))).toFixed(1)
  );

  const cfrReduction =
    0.45 * testSafetyFactor +
    0.32 * pipeSafetyFactor +
    0.15 * (params.autoRemediationPct / 100) -
    Math.max(0, (params.aiCodingAdoptionPct - 65) / 100) * 0.18;

  const projectedCfrPct = Number(
    Math.max(2.1, PRE_AI_BASELINE.changeFailureRatePct * (1 - Math.min(0.82, cfrReduction))).toFixed(1)
  );

  const projectedDeployFreq = Number(
    (
      PRE_AI_BASELINE.deploymentFreqPerWeek *
      (1 + 1.8 * pipeSafetyFactor + 0.7 * (params.aiCodingAdoptionPct / 100))
    ).toFixed(1)
  );

  const projectedPipelineFailurePct = Number(
    Math.max(
      2.4,
      PRE_AI_BASELINE.pipelineFailurePct *
        (1 - 0.55 * pipeSafetyFactor - 0.25 * (params.autoRemediationPct / 100))
    ).toFixed(1)
  );

  const projectedExperienceIndex = Math.min(
    96,
    Math.round(
      PRE_AI_BASELINE.experienceIndex +
        18 * (params.aiCodingAdoptionPct / 100) +
        16 * pipeSafetyFactor +
        8 * testSafetyFactor
    )
  );

  const hoursSavedPerEngSprint =
    (params.aiCodingAdoptionPct / 100) * 10.8 +
    pipeSafetyFactor * 7.2 +
    testSafetyFactor * 4.5 +
    (params.autoRemediationPct / 100) * 2.8;

  const hoursSavedPerSprint = Math.round(hoursSavedPerEngSprint * engCount);
  const fteCapacityUnlocked = Number((hoursSavedPerSprint / 80).toFixed(1));
  const annualizedSavingsUsd = Math.round(fteCapacityUnlocked * 145000);
  const toolCostAnnualUsd = engCount * 1800;
  const roiMultiple = Number((annualizedSavingsUsd / Math.max(1, toolCostAnnualUsd)).toFixed(1));

  return {
    projectedLeadTimeHours,
    projectedCfrPct,
    projectedDeployFreq,
    projectedExperienceIndex,
    projectedPipelineFailurePct,
    hoursSavedPerSprint,
    fteCapacityUnlocked,
    annualizedSavingsUsd,
    roiMultiple,
    toolCostAnnualUsd,
  };
}
