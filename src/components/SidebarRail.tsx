import React from 'react';
import {
  Activity,
  Building2,
  Cpu,
  GitBranch,
  Layers,
  Lightbulb,
  Play,
  PlugZap,
  RotateCcw,
  Sparkles,
  Square,
  TrendingUp,
  Workflow,
} from 'lucide-react';
import { PERSONA_META } from '../data/baselines';
import { PersonaRole, ViewId } from '../types/sdlc';

interface SidebarRailProps {
  activeView: ViewId;
  onSelectView: (v: ViewId) => void;
  role: PersonaRole;
  onChangeRole: (r: PersonaRole) => void;
  currentSprint: number;
  autoRun: boolean;
  onToggleAutoRun: () => void;
  onRunNextSprint: () => void;
  onStartDemo: () => void;
  onReset: () => void;
  ticketCount: number;
  totalDatasetRecords: number;
  liveConnected: boolean;
}

const NAV_ITEMS: Array<{ id: ViewId; label: string; icon: React.ReactNode; badge?: string }> = [
  { id: 'overview', label: 'Executive Overview', icon: <Activity size={16} /> },
  { id: 'hierarchy', label: '7-Level & Projects', icon: <Layers size={16} />, badge: '7 Tiers' },
  { id: 'units', label: 'Unit Workbenches', icon: <Building2 size={16} />, badge: '4 Units' },
  { id: 'flow', label: 'Raw Systems (Jira/SNOW)', icon: <GitBranch size={16} /> },
  { id: 'live', label: 'Live Jira & Git (V2)', icon: <PlugZap size={16} /> },
  { id: 'advisor', label: 'KPI Coach & Actions', icon: <Lightbulb size={16} />, badge: 'Next' },
  { id: 'roi', label: 'AI ROI & Simulator', icon: <TrendingUp size={16} /> },
  { id: 'architecture', label: 'System Architecture', icon: <Workflow size={16} /> },
];

export const SidebarRail: React.FC<SidebarRailProps> = ({
  activeView,
  onSelectView,
  role,
  onChangeRole,
  currentSprint,
  autoRun,
  onToggleAutoRun,
  onRunNextSprint,
  onStartDemo,
  onReset,
  ticketCount,
  totalDatasetRecords,
  liveConnected,
}) => {
  return (
    <aside className="rail">
      <div className="brand-box">
        <div className="brand-eyebrow">TelcoNova · SDLC Intelligence</div>
        <div className="brand-title">PulseFlow AI · KPI Hub</div>
        <div className="brand-sub">
          Enterprise Engineering, Quality, SRE &amp; FinOps Intelligence across 7 Org Tiers
        </div>
      </div>

      <div className="rail-section-label">Persona Lens</div>
      <div className="persona-box">
        <select
          className="persona-select"
          aria-label="Select Persona Role"
          value={role}
          onChange={(e) => onChangeRole(e.target.value as PersonaRole)}
        >
          {(Object.keys(PERSONA_META) as PersonaRole[]).map((r) => (
            <option key={r} value={r}>
              {PERSONA_META[r].label}
            </option>
          ))}
        </select>
        <div className="persona-desc">{PERSONA_META[role].description}</div>
      </div>

      <div className="rail-section-label">Platform Views</div>
      <nav className="nav-list" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-btn ${activeView === item.id ? 'active' : ''}`}
            onClick={() => onSelectView(item.id)}
          >
            <span className="nav-btn-left">
              {item.icon}
              <span>{item.label}</span>
            </span>
            {item.id === 'flow' ? (
              <span className="nav-pill">{ticketCount.toLocaleString()}</span>
            ) : item.id === 'live' ? (
              <span
                className="nav-pill"
                style={{
                  background: liveConnected ? 'rgba(34, 197, 94, 0.25)' : undefined,
                  color: liveConnected ? '#86efac' : undefined,
                }}
              >
                {liveConnected ? 'LIVE' : 'V2'}
              </span>
            ) : item.badge ? (
              <span className="nav-pill">{item.badge}</span>
            ) : null}
          </button>
        ))}
      </nav>

      <div className="sim-panel">
        <div className="rail-section-label" style={{ padding: 0 }}>
          Live Simulation · Sprint {currentSprint}
        </div>
        <div className="sim-row">
          <button type="button" className="rail-action-btn primary" onClick={onRunNextSprint}>
            <Cpu size={14} />
            Run Sprint {currentSprint + 1}
          </button>
          <button type="button" className="rail-action-btn" onClick={onToggleAutoRun}>
            {autoRun ? <Square size={13} /> : <Play size={13} />}
            {autoRun ? 'Stop' : 'Auto'}
          </button>
        </div>
        <button type="button" className="rail-action-btn demo" onClick={onStartDemo}>
          <Sparkles size={14} />
          Launch Guided Tour
        </button>
        <button type="button" className="rail-action-btn" onClick={onReset}>
          <RotateCcw size={13} />
          Reset Baseline Data
        </button>
      </div>

      <div className="rail-footer">
        Connected: Jira, SNOW, SonarQube, Zephyr, Datadog &amp; Git ({totalDatasetRecords.toLocaleString()}{' '}
        events).
      </div>
    </aside>
  );
};
