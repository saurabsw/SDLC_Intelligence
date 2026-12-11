import React, { useState } from 'react';
import { HorizontalBarGroup } from '../components/Charts';
import { MetricCard } from '../components/MetricCard';
import { PRE_AI_BASELINE } from '../data/baselines';
import { calculateWhatIfRoi, WhatIfParams } from '../engine/roiCalculator';
import { ComputedMetrics } from '../types/sdlc';

interface RoiSimulatorViewProps {
  metrics: ComputedMetrics;
  highlightKey?: string;
}

export const RoiSimulatorView: React.FC<RoiSimulatorViewProps> = ({ metrics, highlightKey }) => {
  const [params, setParams] = useState<WhatIfParams>({
    aiCodingAdoptionPct: Math.round(metrics.aiCodeSharePct),
    aiTestGenPct: Math.round(metrics.aiTestGenPct),
    pipelineAutomationPct: Math.round(metrics.pipelineAutomationPct),
    autoRemediationPct: Math.round(metrics.autoRemediationPct),
  });

  const proj = calculateWhatIfRoi(metrics, params);

  const applyPreset = (preset: 'current' | 'target' | 'elite') => {
    if (preset === 'current') {
      setParams({
        aiCodingAdoptionPct: Math.round(metrics.aiCodeSharePct),
        aiTestGenPct: Math.round(metrics.aiTestGenPct),
        pipelineAutomationPct: Math.round(metrics.pipelineAutomationPct),
        autoRemediationPct: Math.round(metrics.autoRemediationPct),
      });
    } else if (preset === 'target') {
      setParams({
        aiCodingAdoptionPct: 55,
        aiTestGenPct: 70,
        pipelineAutomationPct: 90,
        autoRemediationPct: 60,
      });
    } else {
      setParams({
        aiCodingAdoptionPct: 70,
        aiTestGenPct: 85,
        pipelineAutomationPct: 96,
        autoRemediationPct: 78,
      });
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Efficiency Proof &amp; What-If AI ROI Simulator</h1>
          <p className="page-subtitle">
            Quantifies concrete engineering &amp; business benefits for{' '}
            <strong>{metrics.scopeName}</strong> ({metrics.engineerCount} engineers) by comparing{' '}
            <strong>Pre-AI Baseline</strong> vs. <strong>Current</strong> vs.{' '}
            <strong>Simulated Target</strong>.
          </p>
        </div>

        <div className="tab-bar">
          <button type="button" className="tab-btn" onClick={() => applyPreset('current')}>
            Reset to Current
          </button>
          <button type="button" className="tab-btn" onClick={() => applyPreset('target')}>
            FY27 Target Scenario
          </button>
          <button type="button" className="tab-btn active" onClick={() => applyPreset('elite')}>
            Agentic Elite Scenario
          </button>
        </div>
      </div>

      <div className="kpi-grid-4">
        <MetricCard
          label="Projected Hours Saved"
          value={`${proj.hoursSavedPerSprint.toLocaleString()} hrs`}
          badgeText="Per 2-week sprint"
          badgeTone="purple"
          footLeft={`${proj.fteCapacityUnlocked} FTE capacity`}
          footRight={`Scope: ${metrics.engineerCount} eng`}
        />
        <MetricCard
          label="Annualized Value Unlocked"
          value={`$${(proj.annualizedSavingsUsd / 1000000).toFixed(2)}M`}
          badgeText={`${proj.roiMultiple}x Net ROI`}
          badgeTone="green"
          footLeft={`Tool cost: $${(proj.toolCostAnnualUsd / 1000).toFixed(0)}k/yr`}
          footRight="Engineering capacity"
        />
        <MetricCard
          label="Projected Lead Time"
          value={`${proj.projectedLeadTimeHours}h`}
          badgeText={`From ${PRE_AI_BASELINE.leadTimeHours}h`}
          badgeTone="teal"
          footLeft={`-${Math.round(((PRE_AI_BASELINE.leadTimeHours - proj.projectedLeadTimeHours) / PRE_AI_BASELINE.leadTimeHours) * 100)}% compression`}
          footRight={`Deploys: ${proj.projectedDeployFreq}/wk`}
        />
        <MetricCard
          label="Projected Stability & Flow"
          value={`${proj.projectedCfrPct}% CFR`}
          badgeText={`Flow ${proj.projectedExperienceIndex}/100`}
          badgeTone="blue"
          footLeft={`Base CFR: ${PRE_AI_BASELINE.changeFailureRatePct}%`}
          footRight={`CI Fail: ${proj.projectedPipelineFailurePct}%`}
        />
      </div>

      <div className={`grid-2 ${highlightKey === 'roi-controls' ? 'demo-spotlight' : ''}`}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h3 className="card-title">Interactive AI &amp; Automation Levers</h3>
              <p className="card-sub">
                Adjust adoption targets; raising AI coding above 65% without matching test
                automation triggers a CFR quality guardrail.
              </p>
            </div>
          </div>

          <div className="slider-row">
            <div className="slider-label">
              <span>AI Code Assistance Adoption</span>
              <span>{params.aiCodingAdoptionPct}%</span>
            </div>
            <input
              type="range"
              min={5}
              max={85}
              value={params.aiCodingAdoptionPct}
              onChange={(e) =>
                setParams({ ...params, aiCodingAdoptionPct: Number(e.target.value) })
              }
            />
          </div>

          <div className="slider-row">
            <div className="slider-label">
              <span>AI Test Generation &amp; QA Coverage</span>
              <span>{params.aiTestGenPct}%</span>
            </div>
            <input
              type="range"
              min={5}
              max={95}
              value={params.aiTestGenPct}
              onChange={(e) => setParams({ ...params, aiTestGenPct: Number(e.target.value) })}
            />
          </div>

          <div className="slider-row">
            <div className="slider-label">
              <span>Zero-Touch CI/CD Pipeline Automation</span>
              <span>{params.pipelineAutomationPct}%</span>
            </div>
            <input
              type="range"
              min={25}
              max={98}
              value={params.pipelineAutomationPct}
              onChange={(e) =>
                setParams({ ...params, pipelineAutomationPct: Number(e.target.value) })
              }
            />
          </div>

          <div className="slider-row">
            <div className="slider-label">
              <span>CI / Ops Auto-Remediation Rate</span>
              <span>{params.autoRemediationPct}%</span>
            </div>
            <input
              type="range"
              min={5}
              max={85}
              value={params.autoRemediationPct}
              onChange={(e) =>
                setParams({ ...params, autoRemediationPct: Number(e.target.value) })
              }
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Before vs. After Efficiency Proof</h3>
              <p className="card-sub">
                Side-by-side validation across Pre-AI Baseline, Current State, and Projected
                Target Scenario
              </p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Outcome Metric</th>
                  <th>Pre-AI Baseline</th>
                  <th>Current State</th>
                  <th>Simulated</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>Lead Time for Changes</strong>
                  </td>
                  <td>{PRE_AI_BASELINE.leadTimeHours}h</td>
                  <td>{metrics.leadTimeHours}h</td>
                  <td>
                    <span className="badge badge-green">{proj.projectedLeadTimeHours}h</span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Deployment Frequency</strong>
                  </td>
                  <td>{PRE_AI_BASELINE.deploymentFreqPerWeek}/wk</td>
                  <td>{metrics.deploymentFreqPerWeek}/wk</td>
                  <td>
                    <span className="badge badge-teal">{proj.projectedDeployFreq}/wk</span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Change Failure Rate</strong>
                  </td>
                  <td>{PRE_AI_BASELINE.changeFailureRatePct}%</td>
                  <td>{metrics.changeFailureRatePct}%</td>
                  <td>
                    <span className="badge badge-green">{proj.projectedCfrPct}%</span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Pipeline Failure Rate</strong>
                  </td>
                  <td>{PRE_AI_BASELINE.pipelineFailurePct}%</td>
                  <td>{metrics.pipelineFailurePct}%</td>
                  <td>
                    <span className="badge badge-blue">{proj.projectedPipelineFailurePct}%</span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Flow &amp; Experience Index</strong>
                  </td>
                  <td>{PRE_AI_BASELINE.experienceIndex}/100</td>
                  <td>{metrics.experienceIndex}/100</td>
                  <td>
                    <span className="badge badge-purple">{proj.projectedExperienceIndex}/100</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: 14 }}>
            <HorizontalBarGroup
              items={[
                {
                  label: 'Capacity Reclaimed (Hours / Sprint)',
                  value: proj.hoursSavedPerSprint,
                  max: Math.max(proj.hoursSavedPerSprint, metrics.engineerCount * 24),
                  color: '#6d28d9',
                  suffix: 'h',
                },
              ]}
            />
          </div>
        </div>
      </div>
    </>
  );
};
