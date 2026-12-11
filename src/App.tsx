import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DemoOverlay } from './components/DemoOverlay';
import { ScopeBreadcrumb } from './components/ScopeBreadcrumb';
import { SidebarRail } from './components/SidebarRail';
import { appendNextSprint, createInitialDataset } from './data/seedGenerator';
import { DEMO_CHAPTERS } from './engine/demoScript';
import {
  CloudStatus,
  fetchCloudStatus,
  fetchCloudSync,
  fetchLiveHealth,
  fetchLiveRepos,
  fetchLiveSync,
  LiveHealth,
  LiveRepoSummary,
  LiveSyncPayload,
  mergeLiveSyncIntoDataset,
} from './engine/liveConnector';
import { computeMetricsForScope } from './engine/rollupEngine';
import { PersonaRole, SyntheticDataset, ViewId } from './types/sdlc';
import { ArchitectureView } from './views/ArchitectureView';
import { FlowPipelineView } from './views/FlowPipelineView';
import { HierarchyView } from './views/HierarchyView';
import { ImprovementAdvisorView } from './views/ImprovementAdvisorView';
import { LiveConnectorsView } from './views/LiveConnectorsView';
import { OverviewView } from './views/OverviewView';
import { RoiSimulatorView } from './views/RoiSimulatorView';
import { UnitsView } from './views/UnitsView';

const DEFAULT_SCOPE_FOR_ROLE: Record<PersonaRole, string> = {
  cto: 'org-1',
  unit_head: 'unit-delivery',
  manager: 'proj-checkout',
  lead: 'lead-1',
  engineer: 'eng-1',
};

export const App: React.FC = () => {
  const [baseDataset, setBaseDataset] = useState<SyntheticDataset>(() => createInitialDataset(12));
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [role, setRole] = useState<PersonaRole>('cto');
  const [scopeId, setScopeId] = useState<string>('org-1');
  const [sprintRange, setSprintRange] = useState<'latest1' | 'last3' | 'all'>('last3');
  const [autoRun, setAutoRun] = useState<boolean>(false);
  const [demoIndex, setDemoIndex] = useState<number | null>(null);

  const [liveConnected, setLiveConnected] = useState<boolean>(false);
  const [liveHealth, setLiveHealth] = useState<LiveHealth | null>(null);
  const [liveSync, setLiveSync] = useState<LiveSyncPayload | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudStatus | null>(null);
  const [cloudSync, setCloudSync] = useState<LiveSyncPayload | null>(null);
  const [liveRepos, setLiveRepos] = useState<LiveRepoSummary[]>([]);

  const refreshLiveBackend = useCallback(async () => {
    try {
      const [h, s, r, cs] = await Promise.all([
        fetchLiveHealth(),
        fetchLiveSync(),
        fetchLiveRepos(),
        fetchCloudStatus(),
      ]);
      setLiveHealth(h);
      setLiveSync(s);
      setLiveRepos(r.repos);
      setCloudStatus(cs);
      if (cs.jira.connected || cs.github.connected) {
        const cSync = await fetchCloudSync();
        setCloudSync(cSync);
      } else {
        setCloudSync(null);
      }
      setLiveConnected(true);
    } catch {
      setLiveConnected(false);
    }
  }, []);

  useEffect(() => {
    refreshLiveBackend();
    const tid = window.setInterval(refreshLiveBackend, 10000);
    return () => window.clearInterval(tid);
  }, [refreshLiveBackend]);

  const dataset = useMemo(() => {
    let d = baseDataset;
    if (liveConnected && liveSync) d = mergeLiveSyncIntoDataset(d, liveSync);
    if (liveConnected && cloudSync) d = mergeLiveSyncIntoDataset(d, cloudSync);
    return d;
  }, [baseDataset, liveConnected, liveSync, cloudSync]);

  useEffect(() => {
    if (!autoRun) return;
    const id = window.setInterval(() => {
      setBaseDataset((prev) => (prev.currentSprint >= 24 ? prev : appendNextSprint(prev)));
    }, 1800);
    return () => window.clearInterval(id);
  }, [autoRun]);

  const sprintWindow = useMemo(() => {
    const cur = dataset.currentSprint;
    if (sprintRange === 'latest1') return [cur];
    if (sprintRange === 'last3') {
      return [Math.max(1, cur - 2), Math.max(1, cur - 1), cur].filter(
        (v, i, a) => a.indexOf(v) === i
      );
    }
    return Array.from({ length: cur }, (_, i) => i + 1);
  }, [dataset.currentSprint, sprintRange]);

  const metrics = useMemo(
    () => computeMetricsForScope(dataset, scopeId, sprintWindow),
    [dataset, scopeId, sprintWindow]
  );

  const handleRoleChange = (nextRole: PersonaRole) => {
    setRole(nextRole);
    setScopeId(DEFAULT_SCOPE_FOR_ROLE[nextRole]);
  };

  const applyDemoChapter = (idx: number) => {
    const ch = DEMO_CHAPTERS[idx];
    if (!ch) return;
    setDemoIndex(idx);
    setActiveView(ch.targetView);
    if (ch.targetRole) setRole(ch.targetRole);
    if (ch.targetScopeId) setScopeId(ch.targetScopeId);
  };

  const handleReset = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setAutoRun(false);
    setBaseDataset(createInitialDataset(12));
    setRole('cto');
    setScopeId('org-1');
    setSprintRange('last3');
    setDemoIndex(null);
    setActiveView('overview');
  };

  const activeNode = dataset.nodes.find((n) => n.id === scopeId);
  const activeDemoChapter = demoIndex !== null ? DEMO_CHAPTERS[demoIndex] : null;
  const highlightKey = activeDemoChapter?.highlightKey;
  const totalDatasetRecords =
    dataset.tickets.length +
    dataset.prs.length +
    dataset.pipelines.length +
    dataset.qualityScans.length +
    dataset.testBatches.length +
    dataset.finOpsRecords.length +
    dataset.snowRecords.length +
    dataset.monitoringEvents.length +
    dataset.copilotLogs.length;

  return (
    <div className={demoIndex !== null ? 'app-shell demo-active' : 'app-shell'}>
      <SidebarRail
        activeView={activeView}
        onSelectView={setActiveView}
        role={role}
        onChangeRole={handleRoleChange}
        currentSprint={dataset.currentSprint}
        autoRun={autoRun}
        onToggleAutoRun={() => setAutoRun((v) => !v)}
        onRunNextSprint={() => setBaseDataset((prev) => appendNextSprint(prev))}
        onStartDemo={() => applyDemoChapter(0)}
        onReset={handleReset}
        ticketCount={metrics.ticketCount}
        totalDatasetRecords={totalDatasetRecords}
        liveConnected={liveConnected}
      />

      <div className="main-area">
        <ScopeBreadcrumb
          nodes={dataset.nodes}
          scopeId={scopeId}
          onSelectScope={setScopeId}
          sprintRange={sprintRange}
          onChangeSprintRange={setSprintRange}
          currentSprint={dataset.currentSprint}
          engineerCount={metrics.engineerCount}
        />

        <main className="page-body">
          {activeView === 'overview' && (
            <OverviewView
              dataset={dataset}
              metrics={metrics}
              sprintWindow={sprintWindow}
              highlightKey={highlightKey}
              onDrillToNode={setScopeId}
              onGoToView={(v) => setActiveView(v)}
            />
          )}

          {activeView === 'hierarchy' && (
            <HierarchyView
              dataset={dataset}
              metrics={metrics}
              sprintWindow={sprintWindow}
              highlightKey={highlightKey}
              onSelectScope={setScopeId}
            />
          )}

          {activeView === 'units' && (
            <UnitsView
              dataset={dataset}
              sprintWindow={sprintWindow}
              initialUnitType={activeNode?.unitType ?? 'delivery'}
              highlightKey={highlightKey}
              onDrillToUnit={setScopeId}
            />
          )}

          {activeView === 'flow' && (
            <FlowPipelineView
              dataset={dataset}
              metrics={metrics}
              sprintWindow={sprintWindow}
              highlightKey={highlightKey}
              autoOpenSampleTicket={Boolean(activeDemoChapter?.openSampleTicket)}
            />
          )}

          {activeView === 'live' && (
            <LiveConnectorsView
              nodes={dataset.nodes}
              connected={liveConnected}
              health={liveHealth}
              syncPayload={liveSync}
              cloudStatus={cloudStatus}
              cloudSync={cloudSync}
              repos={liveRepos}
              onRefreshSync={refreshLiveBackend}
            />
          )}

          {activeView === 'advisor' && (
            <ImprovementAdvisorView
              metrics={metrics}
              nodes={dataset.nodes}
              onSelectScope={setScopeId}
              highlightKey={highlightKey}
            />
          )}

          {activeView === 'roi' && (
            <RoiSimulatorView metrics={metrics} highlightKey={highlightKey} />
          )}

          {activeView === 'architecture' && (
            <ArchitectureView dataset={dataset} highlightKey={highlightKey} />
          )}
        </main>
      </div>

      {demoIndex !== null && (
        <DemoOverlay
          chapters={DEMO_CHAPTERS}
          currentIndex={demoIndex}
          onSelectChapter={applyDemoChapter}
          onClose={() => setDemoIndex(null)}
        />
      )}
    </div>
  );
};

export default App;
