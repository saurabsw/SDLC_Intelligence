import React, { useMemo } from 'react';
import { ChevronRight, UserCheck } from 'lucide-react';
import { getAncestors } from '../engine/rollupEngine';
import { OrgLevel, OrgNode } from '../types/sdlc';

interface ScopeBreadcrumbProps {
  nodes: OrgNode[];
  scopeId: string;
  onSelectScope: (id: string) => void;
  sprintRange: 'latest1' | 'last3' | 'all';
  onChangeSprintRange: (r: 'latest1' | 'last3' | 'all') => void;
  currentSprint: number;
  engineerCount: number;
}

const LEVEL_SHORT: Record<OrgLevel, string> = {
  org: 'Org',
  multi_unit: 'Multi-Unit',
  unit: 'Unit',
  project: 'Project',
  manager: 'Manager',
  lead: 'Lead',
  engineer: 'Engineer',
};

export const ScopeBreadcrumb: React.FC<ScopeBreadcrumbProps> = ({
  nodes,
  scopeId,
  onSelectScope,
  sprintRange,
  onChangeSprintRange,
  currentSprint,
  engineerCount,
}) => {
  const chain = getAncestors(nodes, scopeId);

  const units = useMemo(() => nodes.filter((n) => n.level === 'unit'), [nodes]);
  const projects = useMemo(() => nodes.filter((n) => n.level === 'project'), [nodes]);
  const engineers = useMemo(() => nodes.filter((n) => n.level === 'engineer'), [nodes]);

  return (
    <header className="topbar">
      <div className="breadcrumb-wrap" aria-label="Organization scope breadcrumb">
        {chain.map((node, idx) => (
          <React.Fragment key={node.id}>
            {idx > 0 && <ChevronRight size={14} color="#6b788e" />}
            <button
              type="button"
              className={`crumb-btn ${node.id === scopeId ? 'current' : ''}`}
              onClick={() => onSelectScope(node.id)}
              title={`${node.title} (${node.level})`}
            >
              <span className="crumb-level">{LEVEL_SHORT[node.level]}</span>
              <span>{node.name}</span>
            </button>
          </React.Fragment>
        ))}
      </div>

      <div className="topbar-meta">
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            background: '#f6f8fb',
            border: '1px solid #dbe1ea',
            borderRadius: 7,
            padding: '3px 7px',
          }}
        >
          <UserCheck size={14} color="#0e7c7b" />
          <select
            aria-label="Quick Switch Scope or Engineer"
            value={scopeId}
            onChange={(e) => onSelectScope(e.target.value)}
            style={{
              border: 0,
              background: 'transparent',
              fontSize: 12,
              fontWeight: 600,
              color: '#131d2e',
              cursor: 'pointer',
              maxWidth: 210,
            }}
          >
            <option value="org-1">Enterprise · TelcoNova Communications</option>
            <optgroup label="Functional Units">
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  Unit · {u.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Projects">
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  Project · {p.name}
                </option>
              ))}
            </optgroup>
            <optgroup label={`Switch Engineer (${engineers.length})`}>
              {engineers.map((e) => (
                <option key={e.id} value={e.id}>
                  Eng · {e.name} ({e.unitType})
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <span className="meta-chip">{engineerCount} Engineers</span>
        <select
          className="sprint-select"
          aria-label="Select sprint window"
          value={sprintRange}
          onChange={(e) => onChangeSprintRange(e.target.value as 'latest1' | 'last3' | 'all')}
        >
          <option value="latest1">Latest Sprint (S{currentSprint})</option>
          <option value="last3">
            Last 3 Sprints (S{Math.max(1, currentSprint - 2)}–S{currentSprint})
          </option>
          <option value="all">All Sprints (S1–S{currentSprint})</option>
        </select>
      </div>
    </header>
  );
};
