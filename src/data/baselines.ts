import { DoraBand, PersonaRole } from '../types/sdlc';

// Realistic Telco Pre-AI / Legacy Baseline (before AI & CI/CD automation rollout)
export const PRE_AI_BASELINE = {
  deploymentFreqPerWeek: 1.4,
  leadTimeHours: 162.0,
  changeFailureRatePct: 17.8,
  mttrHours: 8.6,
  experienceIndex: 49,
  prThroughputPerEng: 1.9,
  prReviewWaitHours: 24.0,
  focusHoursPerDay: 2.6,
  escapedDefectPct: 10.8,
  reworkPct: 15.6,
  aiCodeSharePct: 3.0,
  aiCodeSurvivalPct: 64.0,
  aiBugFixPct: 4.0,
  aiTestGenPct: 5.0,
  pipelineAutomationPct: 38.0,
  pipelineFailurePct: 22.4,
  autoRemediationPct: 6.0,
  avgTicketCycleHours: 128.0,
};

export const INDUSTRY_DORA_TARGETS = {
  elite: {
    label: 'DORA Elite',
    deploymentFreqPerWeek: 7.0,
    leadTimeHours: 24.0,
    changeFailureRatePct: 5.0,
    mttrHours: 1.0,
  },
  high: {
    label: 'DORA High',
    deploymentFreqPerWeek: 2.0,
    leadTimeHours: 168.0,
    changeFailureRatePct: 10.0,
    mttrHours: 24.0,
  },
};

export function classifyDoraBand(
  deployFreqPerWeek: number,
  leadTimeHours: number,
  cfrPct: number,
  mttrHours: number
): DoraBand {
  let score = 0;
  if (deployFreqPerWeek >= 6) score += 3;
  else if (deployFreqPerWeek >= 2.2) score += 2;
  else if (deployFreqPerWeek >= 0.8) score += 1;

  if (leadTimeHours <= 24) score += 3;
  else if (leadTimeHours <= 72) score += 2;
  else if (leadTimeHours <= 168) score += 1;

  if (cfrPct <= 5.5) score += 3;
  else if (cfrPct <= 11.5) score += 2;
  else if (cfrPct <= 18) score += 1;

  if (mttrHours <= 1.5) score += 3;
  else if (mttrHours <= 5.5) score += 2;
  else if (mttrHours <= 18) score += 1;

  if (score >= 10) return 'Elite';
  if (score >= 7) return 'High';
  if (score >= 4) return 'Medium';
  return 'Low';
}

export const PERSONA_META: Record<
  PersonaRole,
  { label: string; title: string; defaultScopeLevel: string; description: string }
> = {
  cto: {
    label: 'CTO / VP Telco Engineering',
    title: 'Executive Leadership View',
    defaultScopeLevel: 'org',
    description: 'Enterprise DORA posture, BSS/OSS unit comparisons, and dollar ROI.',
  },
  unit_head: {
    label: 'Unit Head',
    title: 'Functional Unit View',
    defaultScopeLevel: 'unit',
    description: 'Unit delivery efficiency, Jira handoff delays, and pipeline stability.',
  },
  manager: {
    label: 'Project Delivery Manager',
    title: 'Telco Project & Squad View',
    defaultScopeLevel: 'project',
    description: 'Project bottlenecks, sprint predictability, and KPI improvement plan.',
  },
  lead: {
    label: 'Tech Lead',
    title: 'Squad & PR Queue View',
    defaultScopeLevel: 'lead',
    description: 'PR size, review latency, flaky test triage, and AI pair-coding quality.',
  },
  engineer: {
    label: 'Software Engineer',
    title: 'Individual Flow & AI Coaching',
    defaultScopeLevel: 'engineer',
    description: 'Personal flow vs. wait time, Copilot activity, and unblocked tasks.',
  },
};
