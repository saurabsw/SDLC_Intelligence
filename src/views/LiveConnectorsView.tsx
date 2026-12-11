import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  ExternalLink,
  GitBranch,
  GitCommit,
  KeyRound,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Server,
  Unplug,
} from 'lucide-react';
import { MetricCard } from '../components/MetricCard';
import {
  CloudStatus,
  configureCloudConnections,
  createCloudJiraIssue,
  createLiveJiraIssue,
  disconnectCloudConnections,
  LiveHealth,
  LiveRepoSummary,
  LiveSyncPayload,
  pushCloudGithubCommit,
  pushLiveGitCommit,
  resetLiveBackend,
  seedCloudGithub,
  seedCloudJira,
  transitionLiveJiraIssue,
  V2_API_BASE,
} from '../engine/liveConnector';
import { OrgNode } from '../types/sdlc';

interface LiveConnectorsViewProps {
  nodes: OrgNode[];
  connected: boolean;
  health: LiveHealth | null;
  syncPayload: LiveSyncPayload | null;
  cloudStatus: CloudStatus | null;
  cloudSync: LiveSyncPayload | null;
  repos: LiveRepoSummary[];
  onRefreshSync: () => Promise<void>;
}

const STAGES = ['Backlog', 'In Progress', 'Code Review', 'In QA', 'Deployed'] as const;

export const LiveConnectorsView: React.FC<LiveConnectorsViewProps> = ({
  nodes,
  connected,
  health,
  syncPayload,
  cloudStatus,
  cloudSync,
  repos,
  onRefreshSync,
}) => {
  const engineers = nodes.filter((n) => n.level === 'engineer').slice(0, 12);
  const [modeTab, setModeTab] = useState<'cloud' | 'local'>('cloud');

  // Real External Cloud Jira + GitHub Credentials Form State
  const [jiraUrl, setJiraUrl] = useState(cloudStatus?.jira.baseUrl || '');
  const [jiraEmail, setJiraEmail] = useState(cloudStatus?.jira.email || '');
  const [jiraToken, setJiraToken] = useState('');
  const [jiraProjectKey, setJiraProjectKey] = useState(cloudStatus?.jira.projectKey || 'SCRUM');

  const [ghOwner, setGhOwner] = useState(cloudStatus?.github.owner || '');
  const [ghRepo, setGhRepo] = useState(cloudStatus?.github.repo || '');
  const [ghToken, setGhToken] = useState('');

  const [cloudIssueTitle, setCloudIssueTitle] = useState('Implement 5G eSIM carrier activation API');
  const [cloudCommitMsg, setCloudCommitMsg] = useState('feat(esim): add 5G activation retry handler');
  const [cloudFilePath, setCloudFilePath] = useState('src/esim_retry.ts');

  // Local Sandbox Form State
  const [jiraSummary, setJiraSummary] = useState('Add 5G standalone roaming QoS webhook');
  const [jiraProject, setJiraProject] = useState('proj-checkout');
  const [jiraType, setJiraType] = useState('Story');
  const [jiraEngineerId, setJiraEngineerId] = useState('eng-1');
  const [jiraAiTool, setJiraAiTool] = useState('AI Coding Copilot');

  const [gitRepo, setGitRepo] = useState('esim-onboarding');
  const [gitJiraKey, setGitJiraKey] = useState('BSS-2010');
  const [gitMessage, setGitMessage] = useState('Implement async eSIM QoS retry handler');
  const [gitAiPct, setGitAiPct] = useState(44);
  const [gitLoc, setGitLoc] = useState(96);

  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConnectCloud = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setLastResult(null);
    try {
      const res = await configureCloudConnections({
        jira_url: jiraUrl,
        jira_email: jiraEmail,
        jira_token: jiraToken,
        jira_project_key: jiraProjectKey,
        github_owner: ghOwner,
        github_repo: ghRepo,
        github_token: ghToken,
      });
      const parts: string[] = [];
      if (res.jira.connected) parts.push(`Jira Cloud (${res.jira.projectKey} as ${res.jira.account})`);
      if (res.github.connected) parts.push(`GitHub (${res.github.owner}/${res.github.repo})`);
      setLastResult(
        parts.length > 0
          ? `Connected live to ${parts.join(' & ')}! Synced telemetry into PulseFlow.`
          : 'No credentials entered — enter Jira Cloud and/or GitHub details.'
      );
      await onRefreshSync();
    } catch (err) {
      setErrorMsg(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSeedCloudJira = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await seedCloudJira();
      setLastResult(`Created real Jira Cloud tickets: ${res.createdKeys.join(', ')}!`);
      await onRefreshSync();
    } catch (err) {
      setErrorMsg(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCloudIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloudIssueTitle.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await createCloudJiraIssue(cloudIssueTitle.trim(), 'Task');
      setLastResult(`Created real Jira Cloud issue ${res.key} and synced into PulseFlow.`);
      await onRefreshSync();
    } catch (err) {
      setErrorMsg(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSeedCloudGithub = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await seedCloudGithub();
      setLastResult(
        `Pushed ${res.commits.length} real commits to GitHub (${res.commits.map((c) => c.sha).join(', ')})!`
      );
      await onRefreshSync();
    } catch (err) {
      setErrorMsg(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePushCloudCommit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloudCommitMsg.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await pushCloudGithubCommit(cloudFilePath, cloudCommitMsg.trim());
      setLastResult(`Pushed real GitHub commit ${res.sha} to ${ghOwner}/${ghRepo}!`);
      await onRefreshSync();
    } catch (err) {
      setErrorMsg(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnectCloud = async () => {
    setBusy(true);
    try {
      await disconnectCloudConnections();
      setLastResult('Disconnected external Jira Cloud & GitHub credentials from memory.');
      await onRefreshSync();
    } finally {
      setBusy(false);
    }
  };

  // Local Sandbox Handlers
  const handleCreateJira = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jiraSummary.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const eng = nodes.find((n) => n.id === jiraEngineerId);
      const res = await createLiveJiraIssue({
        summary: jiraSummary.trim(),
        issue_type: jiraType,
        priority: 'P1',
        project_id: jiraProject,
        assignee_id: jiraEngineerId,
        assignee_name: eng?.name ?? 'Elena Singh',
        story_points: 5,
        ai_tool_used: jiraAiTool,
      });
      setGitJiraKey(res.key);
      setLastResult(`Created Jira issue ${res.key} in local Jira server & synced to PulseFlow.`);
      await onRefreshSync();
    } catch (err) {
      setErrorMsg(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePushGit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gitMessage.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const eng = nodes.find((n) => n.id === jiraEngineerId);
      const res = await pushLiveGitCommit(gitRepo, {
        jira_key: gitJiraKey,
        message: gitMessage.trim(),
        author_id: jiraEngineerId,
        author_name: eng?.name ?? 'Elena Singh',
        ai_pct: gitAiPct,
        lines_added: gitLoc,
        ci_pass: true,
      });
      setLastResult(
        `Real git commit ${res.sha} pushed to ${res.repo} -> ${res.prId} -> ${res.ciId} (PASS). KPIs updated!`
      );
      await onRefreshSync();
    } catch (err) {
      setErrorMsg(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleTransition = async (key: string, nextStatus: string) => {
    setBusy(true);
    try {
      await transitionLiveJiraIssue(key, nextStatus);
      setLastResult(`Transitioned ${key} -> ${nextStatus} in Jira & updated PulseFlow metrics.`);
      await onRefreshSync();
    } catch (err) {
      setErrorMsg(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setBusy(true);
    try {
      await resetLiveBackend();
      setLastResult('Reset local Jira SQLite DB and on-disk Git repositories.');
      await onRefreshSync();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">V2 Live API Connectors · Real Jira Cloud &amp; GitHub</h1>
          <p className="page-subtitle">
            Connect your actual Atlassian Jira Cloud &amp; GitHub accounts (registered with a
            dummy/sandbox email) via REST APIs—or use the built-in local sandbox.
          </p>
        </div>

        <div className="tab-bar">
          <button
            type="button"
            className={`tab-btn ${modeTab === 'cloud' ? 'active' : ''}`}
            onClick={() => setModeTab('cloud')}
          >
            <Cloud size={13} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
            Real Cloud Jira &amp; GitHub
          </button>
          <button
            type="button"
            className={`tab-btn ${modeTab === 'local' ? 'active' : ''}`}
            onClick={() => setModeTab('local')}
          >
            <Server size={13} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
            Local Sandbox Server
          </button>
        </div>
      </div>

      {!connected ? (
        <div className="card" style={{ background: '#fffbeb', borderColor: '#f59e0b', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontWeight: 700, color: '#92400e', fontSize: 15 }}>
            V2 Integration Proxy Offline ({V2_API_BASE})
          </div>
          <div style={{ fontSize: 13, color: '#78350f' }}>
            The local Python connector proxy handles CORS &amp; Atlassian/GitHub REST calls safely.
            Start it in your workspace:
          </div>
          <pre className="mono" style={{ margin: 0, padding: 10, borderRadius: 8, background: '#111b2b', color: '#5eead4', fontSize: 12 }}>
            python server/app.py
          </pre>
          <div>
            <button type="button" className="crumb-btn current" onClick={() => onRefreshSync()}>
              <RefreshCw size={13} /> Retry Connection
            </button>
          </div>
        </div>
      ) : (
        <>
          {lastResult && (
            <div className="card" style={{ background: '#ecfdf5', borderColor: '#34d399', padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: '#065f46' }}>
              <CheckCircle2 size={16} />
              <span>{lastResult}</span>
            </div>
          )}

          {errorMsg && (
            <div className="card" style={{ background: '#fef2f2', borderColor: '#f87171', padding: '10px 14px', fontSize: 12.5, fontWeight: 600, color: '#991b1b' }}>
              {errorMsg}
            </div>
          )}

          {/* ===============================================================
              TAB 1: REAL EXTERNAL ATLASSIAN JIRA CLOUD + GITHUB CONNECTORS
             =============================================================== */}
          {modeTab === 'cloud' && (
            <>
              <div className="kpi-grid-4">
                <MetricCard
                  label="Atlassian Jira Cloud"
                  value={cloudStatus?.jira.connected ? cloudStatus.jira.projectKey : 'Not Linked'}
                  badgeText={cloudStatus?.jira.connected ? 'LIVE API' : 'Setup Needed'}
                  badgeTone={cloudStatus?.jira.connected ? 'green' : 'amber'}
                  footLeft={cloudStatus?.jira.connected ? cloudStatus.jira.account : 'REST v3 Basic Auth'}
                  footRight={`${cloudSync?.issues.length ?? 0} live issues`}
                />
                <MetricCard
                  label="GitHub Cloud Repo"
                  value={
                    cloudStatus?.github.connected
                      ? `${cloudStatus.github.owner}/${cloudStatus.github.repo}`
                      : 'Not Linked'
                  }
                  badgeText={cloudStatus?.github.connected ? 'LIVE API' : 'Setup Needed'}
                  badgeTone={cloudStatus?.github.connected ? 'green' : 'amber'}
                  footLeft={cloudStatus?.github.connected ? `@${cloudStatus.github.login}` : 'PAT Bearer Auth'}
                  footRight={`${cloudSync?.commits.length ?? 0} commits`}
                />
                <MetricCard
                  label="GitHub Pull Requests"
                  value={`${cloudSync?.prs.length ?? 0}`}
                  badgeText="Live synced"
                  badgeTone="blue"
                  footLeft="Real repo PRs"
                  footRight="Linked to metrics"
                />
                <MetricCard
                  label="GitHub Actions Runs"
                  value={`${cloudSync?.pipelines.length ?? 0}`}
                  badgeText="Live workflows"
                  badgeTone="purple"
                  footLeft="Real CI/CD runs"
                  footRight="DORA fed live"
                />
              </div>

              {/* Setup + Credentials Form */}
              <form className="card" onSubmit={handleConnectCloud} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="card-header" style={{ marginBottom: 0 }}>
                  <div>
                    <h3 className="card-title">
                      <KeyRound size={15} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                      Connect Your Dummy-Email Atlassian Jira Cloud &amp; GitHub Accounts
                    </h3>
                    <p className="card-sub">
                      Credentials stay strictly in local server memory (never saved into the app
                      bundle). Register free accounts with your demo email, generate tokens, and
                      connect below.
                    </p>
                  </div>
                  {(cloudStatus?.jira.connected || cloudStatus?.github.connected) && (
                    <button type="button" className="crumb-btn" onClick={handleDisconnectCloud}>
                      <Unplug size={13} /> Disconnect
                    </button>
                  )}
                </div>

                <div className="grid-2">
                  {/* Jira Cloud Card */}
                  <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid #dbe1ea', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: 13.5, color: '#0052cc' }}>1. Atlassian Jira Cloud</strong>
                      <a href="https://id.atlassian.com/manage-profile/security/api-tokens" target="_blank" rel="noreferrer" style={{ fontSize: 11, color: '#2563eb' }}>
                        Get Jira API Token ↗
                      </a>
                    </div>
                    <input
                      type="url"
                      value={jiraUrl}
                      onChange={(e) => setJiraUrl(e.target.value)}
                      placeholder="https://telconova-demo.atlassian.net"
                      style={{ padding: 7, borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5 }}
                    />
                    <input
                      type="email"
                      value={jiraEmail}
                      onChange={(e) => setJiraEmail(e.target.value)}
                      placeholder="Dummy/sandbox email (e.g. demo@gmail.com)"
                      style={{ padding: 7, borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5 }}
                    />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 8 }}>
                      <input
                        type="password"
                        value={jiraToken}
                        onChange={(e) => setJiraToken(e.target.value)}
                        placeholder="Atlassian API Token"
                        style={{ padding: 7, borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5 }}
                      />
                      <input
                        type="text"
                        value={jiraProjectKey}
                        onChange={(e) => setJiraProjectKey(e.target.value.toUpperCase())}
                        placeholder="Project Key"
                        style={{ padding: 7, borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5 }}
                      />
                    </div>
                  </div>

                  {/* GitHub Card */}
                  <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid #dbe1ea', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: 13.5, color: '#131d2e' }}>2. GitHub Repository</strong>
                      <a href="https://github.com/settings/tokens" target="_blank" rel="noreferrer" style={{ fontSize: 11, color: '#2563eb' }}>
                        Get GitHub PAT ↗
                      </a>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <input
                        type="text"
                        value={ghOwner}
                        onChange={(e) => setGhOwner(e.target.value)}
                        placeholder="GitHub username / org"
                        style={{ padding: 7, borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5 }}
                      />
                      <input
                        type="text"
                        value={ghRepo}
                        onChange={(e) => setGhRepo(e.target.value)}
                        placeholder="Repo name (e.g. telconova-esim)"
                        style={{ padding: 7, borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5 }}
                      />
                    </div>
                    <input
                      type="password"
                      value={ghToken}
                      onChange={(e) => setGhToken(e.target.value)}
                      placeholder="GitHub Personal Access Token (ghp_... or github_pat_...)"
                      style={{ padding: 7, borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5 }}
                    />
                    <div style={{ fontSize: 11, color: '#6b788e' }}>
                      PAT needs <code className="mono">repo</code> (or Contents read/write) scope to
                      seed &amp; read commits.
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="submit" disabled={busy} className="crumb-btn current" style={{ padding: '8px 16px' }}>
                    Test &amp; Connect Real APIs
                  </button>
                  <button type="button" disabled={busy} className="crumb-btn" onClick={() => onRefreshSync()}>
                    <RefreshCw size={13} /> Sync Live Data Now
                  </button>
                </div>
              </form>

              {/* Seed & Push Live Data into Connected Real Jira Cloud & GitHub */}
              {(cloudStatus?.jira.connected || cloudStatus?.github.connected) && (
                <div className="grid-2">
                  <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>Push Dummy Telco Tickets → Real Jira Cloud</strong>
                      <button type="button" disabled={busy || !cloudStatus.jira.connected} className="crumb-btn current" onClick={handleSeedCloudJira}>
                        Seed 5 Sample Tickets
                      </button>
                    </div>
                    <form onSubmit={handleCreateCloudIssue} style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="text"
                        value={cloudIssueTitle}
                        onChange={(e) => setCloudIssueTitle(e.target.value)}
                        style={{ flex: 1, padding: 7, borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5 }}
                      />
                      <button type="submit" disabled={busy || !cloudStatus.jira.connected} className="crumb-btn">
                        Create Issue
                      </button>
                    </form>
                    <div className="table-wrap" style={{ maxHeight: 210, overflowY: 'auto' }}>
                      <table className="data-table">
                        <thead><tr><th>Key</th><th>Summary</th><th>Status</th></tr></thead>
                        <tbody>
                          {(cloudSync?.issues ?? []).slice(0, 10).map((i) => (
                            <tr key={i.key}>
                              <td className="mono" style={{ fontWeight: 700, color: '#0052cc' }}>{i.key}</td>
                              <td>{i.title}</td>
                              <td><span className="badge badge-blue">{i.status}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>Push Real Commits → Connected GitHub Repo</strong>
                      <button type="button" disabled={busy || !cloudStatus.github.connected} className="crumb-btn current" onClick={handleSeedCloudGithub}>
                        Seed 2 Sample Commits
                      </button>
                    </div>
                    <form onSubmit={handlePushCloudCommit} style={{ display: 'grid', gridTemplateColumns: '140px 1fr auto', gap: 6 }}>
                      <input
                        type="text"
                        value={cloudFilePath}
                        onChange={(e) => setCloudFilePath(e.target.value)}
                        style={{ padding: 7, borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12 }}
                      />
                      <input
                        type="text"
                        value={cloudCommitMsg}
                        onChange={(e) => setCloudCommitMsg(e.target.value)}
                        style={{ padding: 7, borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12 }}
                      />
                      <button type="submit" disabled={busy || !cloudStatus.github.connected} className="crumb-btn">
                        Commit
                      </button>
                    </form>
                    <div className="table-wrap" style={{ maxHeight: 210, overflowY: 'auto' }}>
                      <table className="data-table">
                        <thead><tr><th>SHA</th><th>Commit Message</th><th>Author</th></tr></thead>
                        <tbody>
                          {(cloudSync?.commits ?? []).slice(0, 10).map((c) => (
                            <tr key={c.sha}>
                              <td className="mono" style={{ fontWeight: 700, color: '#0e7c7b' }}>{c.sha}</td>
                              <td>{c.message}</td>
                              <td>{c.author_name}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ===============================================================
              TAB 2: BUILT-IN LOCAL SANDBOX SERVER (ZERO-SIGNUP FALLBACK)
             =============================================================== */}
          {modeTab === 'local' && (
            <>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <a href={`${V2_API_BASE}/jira-board`} target="_blank" rel="noreferrer" className="crumb-btn current" style={{ textDecoration: 'none' }}>
                  Open Local Jira Board <ExternalLink size={13} />
                </a>
                <a href={`${V2_API_BASE}/git-ui`} target="_blank" rel="noreferrer" className="crumb-btn" style={{ textDecoration: 'none' }}>
                  Open Local Git Repos <ExternalLink size={13} />
                </a>
              </div>

              <div className="kpi-grid-4">
                <MetricCard label="Local Jira Server" value={`${health?.jiraIssues ?? 0} Issues`} badgeText="Connected" badgeTone="green" footLeft={`${V2_API_BASE}/rest/api/3`} footRight="SQLite live" />
                <MetricCard label="Local Git Repos" value={`${health?.gitRepos ?? 0} Repos`} badgeText={`${health?.gitCommits ?? 0} commits`} badgeTone="teal" footLeft="Real git CLI on disk" footRight="server/dummy_repos" />
                <MetricCard label="Synced PRs" value={`${health?.pullRequests ?? 0}`} badgeText="Live" badgeTone="blue" footLeft="Linked to Jira keys" footRight="AI LOC tracked" />
                <MetricCard label="CI/CD Runs" value={`${health?.pipelineRuns ?? 0}`} badgeText="Auto-triggered" badgeTone="purple" footLeft="Updates DORA & ROI" footRight="Real-time sync" />
              </div>

              <div className="grid-2">
                <form className="card" onSubmit={handleCreateJira} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <h3 className="card-title" style={{ margin: 0 }}>
                    <PlusCircle size={15} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
                    1. Create Local Jira Ticket
                  </h3>
                  <input type="text" value={jiraSummary} onChange={(e) => setJiraSummary(e.target.value)} style={{ padding: 8, borderRadius: 6, border: '1px solid #dbe1ea', fontSize: 13 }} />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <select className="sprint-select" value={jiraProject} onChange={(e) => setJiraProject(e.target.value)}>
                      <option value="proj-checkout">5G eSIM &amp; Onboarding</option>
                      <option value="proj-portal">Converged Billing</option>
                      <option value="proj-qa-grid">BSS End-to-End Test Grid</option>
                    </select>
                    <select className="sprint-select" value={jiraType} onChange={(e) => setJiraType(e.target.value)}>
                      <option value="Story">Story</option>
                      <option value="Bug">Bug</option>
                      <option value="Automation">Automation</option>
                      <option value="Security">Security</option>
                    </select>
                    <select className="sprint-select" value={jiraEngineerId} onChange={(e) => setJiraEngineerId(e.target.value)}>
                      {engineers.map((eng) => <option key={eng.id} value={eng.id}>{eng.name}</option>)}
                    </select>
                    <select className="sprint-select" value={jiraAiTool} onChange={(e) => setJiraAiTool(e.target.value)}>
                      <option value="AI Coding Copilot">AI Coding Copilot</option>
                      <option value="Autonomous PR Agent">Autonomous PR Agent</option>
                      <option value="AI Test Generator">AI Test Generator</option>
                      <option value="None">Manual</option>
                    </select>
                  </div>
                  <button type="submit" disabled={busy} className="crumb-btn current" style={{ justifyContent: 'center', padding: '9px 12px' }}>
                    Create Jira Issue &amp; Sync Live
                  </button>
                </form>

                <form className="card" onSubmit={handlePushGit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <h3 className="card-title" style={{ margin: 0 }}>
                    <GitCommit size={15} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
                    2. Push Real Local Git Commit + PR + CI
                  </h3>
                  <input type="text" value={gitMessage} onChange={(e) => setGitMessage(e.target.value)} style={{ padding: 8, borderRadius: 6, border: '1px solid #dbe1ea', fontSize: 13 }} />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <select className="sprint-select" value={gitRepo} onChange={(e) => setGitRepo(e.target.value)}>
                      {repos.map((r) => <option key={r.name} value={r.name}>Repo: {r.name}</option>)}
                    </select>
                    <select className="sprint-select" value={gitJiraKey} onChange={(e) => setGitJiraKey(e.target.value)}>
                      {(syncPayload?.issues ?? []).slice(0, 15).map((iss) => <option key={iss.key} value={iss.key}>{iss.key} ({iss.status})</option>)}
                    </select>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 12 }}>
                    <label>AI Code %: <strong>{gitAiPct}%</strong><input type="range" min={0} max={80} value={gitAiPct} onChange={(e) => setGitAiPct(Number(e.target.value))} /></label>
                    <label>Lines Added: <strong>{gitLoc} LOC</strong><input type="range" min={20} max={300} value={gitLoc} onChange={(e) => setGitLoc(Number(e.target.value))} /></label>
                  </div>
                  <button type="submit" disabled={busy} className="crumb-btn current" style={{ justifyContent: 'center', padding: '9px 12px' }}>
                    Run Real git commit + Open PR + Trigger CI
                  </button>
                </form>
              </div>

              <div className="grid-2">
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Local Jira Issues (Transition Stage)</h3>
                    <button type="button" className="crumb-btn" onClick={handleReset}><RotateCcw size={12} /> Reset Local DB</button>
                  </div>
                  <div className="table-wrap" style={{ maxHeight: 260, overflowY: 'auto' }}>
                    <table className="data-table">
                      <thead><tr><th>Key</th><th>Summary</th><th>Status</th><th>Next</th></tr></thead>
                      <tbody>
                        {(syncPayload?.issues ?? []).map((iss) => {
                          const idx = STAGES.indexOf(iss.status as (typeof STAGES)[number]);
                          const next = idx >= 0 && idx < STAGES.length - 1 ? STAGES[idx + 1] : null;
                          return (
                            <tr key={iss.key}>
                              <td className="mono" style={{ fontWeight: 700, color: '#0e7c7b' }}>{iss.key}</td>
                              <td>{iss.title}</td>
                              <td><span className={`badge badge-${iss.status === 'Deployed' ? 'green' : 'blue'}`}>{iss.status}</span></td>
                              <td>{next ? <button type="button" className="crumb-btn" disabled={busy} onClick={() => handleTransition(iss.key, next)}>→ {next}</button> : 'Prod'}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title"><GitBranch size={15} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />On-Disk Git Repos</h3>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {repos.map((r) => (
                      <div key={r.name} style={{ padding: 9, borderRadius: 8, background: '#f8fafc', border: '1px solid #dbe1ea', fontSize: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                          <span>{r.name}</span><span className="badge badge-teal">{r.totalGitCommits} commits</span>
                        </div>
                        {r.recentGitLog.slice(0, 2).map((c) => (
                          <div key={c.sha} className="mono" style={{ fontSize: 11, marginTop: 3 }}>
                            <strong style={{ color: '#0e7c7b' }}>{c.sha}</strong> {c.subject}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </>
  );
};

