import {
  AiToolKind,
  JiraStage,
  JiraTicket,
  PipelineRun,
  PullRequest,
  SyntheticDataset,
  UnitType,
} from '../types/sdlc';

export const V2_API_BASE = 'http://127.0.0.1:8000';

export interface LiveHealth {
  status: string;
  version: string;
  jiraIssues: number;
  gitRepos: number;
  gitCommits: number;
  pullRequests: number;
  pipelineRuns: number;
  reposPath: string;
  cloudJiraConnected?: boolean;
  cloudGithubConnected?: boolean;
}

export interface LiveJiraIssue {
  key: string;
  title: string;
  epic: string;
  issue_type: string;
  priority: string;
  project_id: string;
  unit_id: string;
  unit_type: string;
  assignee_id: string;
  assignee_name: string;
  sprint: number;
  status: string;
  story_points: number;
  ai_tool_used: string;
  stage_hours: {
    backlog: number;
    deliveryEng: number;
    codeReview: number;
    testingQa: number;
    releaseGate: number;
    opsDeploy: number;
  };
  created_at: string;
}

export interface LiveGitCommit {
  sha: string;
  repo_name: string;
  branch: string;
  jira_key: string;
  author_id: string;
  author_name: string;
  message: string;
  files_changed: number;
  lines_added: number;
  ai_lines: number;
  committed_at: string;
}

export interface LiveRepoSummary {
  name: string;
  projectId: string;
  projectName: string;
  diskPath: string;
  totalGitCommits: number;
  recentGitLog: Array<{ sha: string; author: string; date: string; subject: string }>;
}

export interface LiveActivityItem {
  id: number;
  source: string;
  summary: string;
  created_at: string;
}

export interface LiveSyncPayload {
  syncedAt: string;
  issues: LiveJiraIssue[];
  commits: LiveGitCommit[];
  prs: Array<{
    id: string;
    repo_name: string;
    jira_key: string;
    title: string;
    author_id: string;
    author_name: string;
    total_loc: number;
    ai_loc: number;
    ai_survived_loc: number;
    review_wait_hours: number;
    status: string;
    created_at: string;
  }>;
  pipelines: Array<{
    id: string;
    repo_name: string;
    pr_id: string;
    jira_key: string;
    status: string;
    automated_pct: number;
    duration_sec: number;
    deployed_to_prod: number;
    ran_at: string;
  }>;
  activity: LiveActivityItem[];
}

export interface CloudStatus {
  jira: {
    connected: boolean;
    baseUrl: string;
    email: string;
    projectKey: string;
    account: string;
  };
  github: {
    connected: boolean;
    owner: string;
    repo: string;
    login: string;
  };
}

async function fetchJson<T>(url: string, init?: RequestInit, timeoutMs = 2500): Promise<T> {
  const controller = new AbortController();
  const tid = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || `HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(tid);
  }
}

export async function fetchLiveHealth(): Promise<LiveHealth> {
  return fetchJson<LiveHealth>(`${V2_API_BASE}/api/health`, undefined, 1600);
}

export async function fetchLiveSync(): Promise<LiveSyncPayload> {
  return fetchJson<LiveSyncPayload>(`${V2_API_BASE}/api/v2/sync`);
}

export async function fetchLiveRepos(): Promise<{ repos: LiveRepoSummary[] }> {
  return fetchJson<{ repos: LiveRepoSummary[] }>(`${V2_API_BASE}/api/v3/repos`);
}

export async function createLiveJiraIssue(body: {
  summary: string;
  issue_type: string;
  priority: string;
  project_id: string;
  assignee_id: string;
  assignee_name: string;
  story_points: number;
  ai_tool_used: string;
}) {
  return fetchJson<{ key: string; status: string }>(`${V2_API_BASE}/rest/api/3/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function transitionLiveJiraIssue(key: string, status: string) {
  return fetchJson<{ key: string; status: string }>(
    `${V2_API_BASE}/rest/api/3/issue/${encodeURIComponent(key)}/transitions`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }
  );
}

export async function pushLiveGitCommit(
  repoName: string,
  body: {
    jira_key: string;
    message: string;
    author_id: string;
    author_name: string;
    ai_pct: number;
    lines_added: number;
    ci_pass: boolean;
  }
) {
  return fetchJson<{
    sha: string;
    repo: string;
    prId: string;
    ciId: string;
    diffStat: string;
  }>(`${V2_API_BASE}/api/v3/repos/${encodeURIComponent(repoName)}/commits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function resetLiveBackend() {
  return fetchJson<{ status: string }>(
    `${V2_API_BASE}/api/v2/reset`,
    { method: 'POST' },
    20000
  );
}

export async function fetchCloudStatus(): Promise<CloudStatus> {
  return fetchJson<CloudStatus>(`${V2_API_BASE}/api/v2/cloud/status`);
}

export async function configureCloudConnections(body: {
  jira_url: string;
  jira_email: string;
  jira_token: string;
  jira_project_key: string;
  github_owner: string;
  github_repo: string;
  github_token: string;
}) {
  return fetchJson<CloudStatus & { status: string }>(
    `${V2_API_BASE}/api/v2/cloud/config`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    15000
  );
}

export async function disconnectCloudConnections() {
  return fetchJson<{ status: string }>(`${V2_API_BASE}/api/v2/cloud/disconnect`, {
    method: 'POST',
  });
}

export async function seedCloudJira() {
  return fetchJson<{ createdKeys: string[] }>(
    `${V2_API_BASE}/api/v2/cloud/jira/seed`,
    { method: 'POST' },
    30000
  );
}

export async function createCloudJiraIssue(summary: string, issue_type = 'Task') {
  return fetchJson<{ key: string }>(
    `${V2_API_BASE}/api/v2/cloud/jira/issue`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ summary, issue_type }),
    },
    15000
  );
}

export async function seedCloudGithub() {
  return fetchJson<{ commits: Array<{ sha: string; htmlUrl: string }> }>(
    `${V2_API_BASE}/api/v2/cloud/github/seed`,
    { method: 'POST' },
    30000
  );
}

export async function pushCloudGithubCommit(file_path: string, message: string, content = '') {
  return fetchJson<{ sha: string; htmlUrl: string }>(
    `${V2_API_BASE}/api/v2/cloud/github/commit`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file_path, message, content }),
    },
    15000
  );
}

export async function fetchCloudSync(): Promise<LiveSyncPayload> {
  return fetchJson<LiveSyncPayload>(`${V2_API_BASE}/api/v2/cloud/sync`, undefined, 15000);
}

export function mergeLiveSyncIntoDataset(
  base: SyntheticDataset,
  sync: LiveSyncPayload
): SyntheticDataset {
  const existingKeys = new Set(base.tickets.map((t) => t.key));
  const liveTickets: JiraTicket[] = sync.issues
    .filter((i) => !existingKeys.has(i.key))
    .map((i) => ({
      key: i.key,
      title: i.title,
      epic: i.epic,
      type: (i.issue_type as JiraTicket['type']) || 'Story',
      priority: (i.priority as JiraTicket['priority']) || 'P2',
      projectId: i.project_id,
      unitId: i.unit_id,
      unitType: (i.unit_type as UnitType) || 'delivery',
      assigneeId: i.assignee_id,
      leadId: 'lead-1',
      managerId: 'mgr-1',
      sprint: base.currentSprint,
      currentStage: (i.status as JiraStage) || 'In Progress',
      stageHours: i.stage_hours,
      storyPoints: i.story_points,
      committedInSprint: true,
      addedMidSprint: false,
      completedInSprint: i.status === 'Deployed',
      qaBounceCount: 0,
      aiToolUsed: (i.ai_tool_used as AiToolKind) || 'AI Coding Copilot',
      aiAssistedFix: i.ai_tool_used !== 'None',
      aiGeneratedTests: i.ai_tool_used === 'AI Test Generator',
      escapedDefect: false,
    }));

  const existingPrIds = new Set(base.prs.map((p) => p.id));
  const livePrs: PullRequest[] = sync.prs
    .filter((p) => !existingPrIds.has(p.id))
    .map((p) => ({
      id: p.id,
      title: p.title,
      ticketKey: p.jira_key,
      projectId:
        p.repo_name === 'converged-billing'
          ? 'proj-portal'
          : p.repo_name === 'bss-qa-grid'
            ? 'proj-qa-grid'
            : 'proj-checkout',
      unitId: p.repo_name === 'bss-qa-grid' ? 'unit-testing' : 'unit-delivery',
      unitType: p.repo_name === 'bss-qa-grid' ? 'testing' : 'delivery',
      authorId: p.author_id,
      sprint: base.currentSprint,
      filesChanged: 3,
      totalLoc: p.total_loc,
      aiGeneratedLoc: p.ai_loc,
      aiSurvived14dLoc: p.ai_survived_loc,
      firstResponseHours: 1.8,
      reviewWaitHours: p.review_wait_hours,
      mergeAfterApprovalHours: 1.1,
      reviewIterations: 1,
      cycleHours: p.review_wait_hours + 3.2,
      reworkPct: 5.5,
      aiReviewCaughtIssue: true,
      unitCoveragePct: 82,
      merged: p.status === 'merged',
    }));

  const existingCiIds = new Set(base.pipelines.map((c) => c.id));
  const livePipes: PipelineRun[] = sync.pipelines
    .filter((c) => !existingCiIds.has(c.id))
    .map((c) => ({
      id: c.id,
      pipelineName: `${c.repo_name}-ci`,
      toolPlatform: c.repo_name === 'bss-qa-grid' ? 'Playwright Grid' : 'GitHub Actions',
      prId: c.pr_id,
      ticketKey: c.jira_key,
      projectId:
        c.repo_name === 'converged-billing'
          ? 'proj-portal'
          : c.repo_name === 'bss-qa-grid'
            ? 'proj-qa-grid'
            : 'proj-checkout',
      unitId: c.repo_name === 'bss-qa-grid' ? 'unit-testing' : 'unit-delivery',
      unitType: c.repo_name === 'bss-qa-grid' ? 'testing' : 'delivery',
      authorId: 'eng-1',
      sprint: base.currentSprint,
      automatedStagesPct: c.automated_pct,
      stagesPassed:
        c.status === 'pass'
          ? ['Lint', 'Build', 'Unit', 'E2E', 'SAST', 'Prod Deploy']
          : ['Lint', 'Build'],
      queueWaitMin: 1.4,
      durationSec: c.duration_sec,
      status: c.status === 'pass' ? 'pass' : 'fail',
      failureReason: c.status === 'fail' ? 'code' : undefined,
      sastFindingsCount: 0,
      autoRemediated: false,
      deployedToProd: c.deployed_to_prod === 1,
      isHotfix: false,
      rolledBack: false,
      causedIncident: false,
      recoveryHours: 0,
    }));

  return {
    ...base,
    tickets: [...base.tickets, ...liveTickets],
    prs: [...base.prs, ...livePrs],
    pipelines: [...base.pipelines, ...livePipes],
  };
}

