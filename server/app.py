"""PulseFlow V2 Live Integration Server: Local Sandbox + Real Atlassian Jira Cloud & GitHub Connectors."""

import json
import os
import pathlib
import random
import sqlite3
import subprocess
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse
from pydantic import BaseModel

from cloud_connectors import (
    create_real_jira_issue,
    fetch_real_github_data,
    fetch_real_jira_issues,
    push_real_github_file_commit,
    test_github_connection,
    test_jira_connection,
)
from seed_dummy_systems import DB_PATH, REPOS, REPOS_DIR, seed_all

ROOT_DIR = pathlib.Path(__file__).resolve().parent.parent
DIST_HTML = ROOT_DIR / "dist" / "index.html"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if not DB_PATH.exists() or not (REPOS_DIR / "esim-onboarding").exists():
        seed_all(force=True)
    yield


app = FastAPI(
    title="PulseFlow V2 — Live Jira & Git Integration Server",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def get_conn() -> sqlite3.Connection:
    if not DB_PATH.exists():
        seed_all(force=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def run_git(repo_dir: pathlib.Path, args: list[str], env: dict[str, str] | None = None) -> str:
    merged = os.environ.copy()
    if env:
        merged.update(env)
    proc = subprocess.run(
        ["git", *args],
        cwd=str(repo_dir),
        env=merged,
        capture_output=True,
        text=True,
        check=True,
    )
    return proc.stdout.strip()


class CreateJiraIssueReq(BaseModel):
    summary: str
    issue_type: Literal["Story", "Bug", "Automation", "Security", "QA Test Plan"] = "Story"
    priority: Literal["P1", "P2", "P3"] = "P2"
    project_id: str = "proj-checkout"
    assignee_id: str = "eng-1"
    assignee_name: str = "Elena Singh"
    story_points: int = 5
    ai_tool_used: str = "AI Coding Copilot"


class TransitionJiraReq(BaseModel):
    status: Literal["Backlog", "In Progress", "Code Review", "In QA", "Deployed"]


class CreateGitCommitReq(BaseModel):
    jira_key: str
    message: str
    author_id: str = "eng-1"
    author_name: str = "Elena Singh"
    ai_pct: int = 42
    lines_added: int = 85
    ci_pass: bool = True


# In-memory credentials for Real External Atlassian Jira Cloud & GitHub
CLOUD_STATE: dict[str, dict] = {
    "jira": {"connected": False, "base_url": "", "email": "", "api_token": "", "project_key": "", "account": ""},
    "github": {"connected": False, "owner": "", "repo": "", "token": "", "login": ""},
}


class CloudConfigReq(BaseModel):
    jira_url: str = ""
    jira_email: str = ""
    jira_token: str = ""
    jira_project_key: str = ""
    github_owner: str = ""
    github_repo: str = ""
    github_token: str = ""


class CloudJiraIssueReq(BaseModel):
    summary: str
    issue_type: str = "Task"


class CloudGitCommitReq(BaseModel):
    file_path: str = "src/telconova_service.ts"
    message: str
    content: str = ""


@app.get("/")
def serve_app():
    if DIST_HTML.exists():
        return FileResponse(DIST_HTML)
    return HTMLResponse("<h2>dist/index.html not built yet. Run npm run build.</h2>")


@app.get("/api/health")
def health():
    conn = get_conn()
    try:
        jira_cnt = conn.execute("SELECT COUNT(*) FROM jira_issues").fetchone()[0]
        commit_cnt = conn.execute("SELECT COUNT(*) FROM git_commits").fetchone()[0]
        pr_cnt = conn.execute("SELECT COUNT(*) FROM pull_requests").fetchone()[0]
        ci_cnt = conn.execute("SELECT COUNT(*) FROM pipeline_runs").fetchone()[0]
        return {
            "status": "connected",
            "version": "2.0.0",
            "jiraIssues": jira_cnt,
            "gitRepos": len(REPOS),
            "gitCommits": commit_cnt,
            "pullRequests": pr_cnt,
            "pipelineRuns": ci_cnt,
            "reposPath": str(REPOS_DIR),
            "cloudJiraConnected": CLOUD_STATE["jira"]["connected"],
            "cloudGithubConnected": CLOUD_STATE["github"]["connected"],
        }
    finally:
        conn.close()


@app.get("/rest/api/3/search")
def jira_search():
    conn = get_conn()
    try:
        rows = conn.execute("SELECT * FROM jira_issues ORDER BY created_at DESC").fetchall()
        issues = []
        for r in rows:
            d = dict(r)
            d["stage_hours"] = json.loads(d.pop("stage_hours_json"))
            issues.append(d)
        return {"total": len(issues), "issues": issues}
    finally:
        conn.close()


@app.post("/rest/api/3/issue")
def create_jira_issue(req: CreateJiraIssueReq):
    conn = get_conn()
    try:
        proj_meta = {
            "proj-checkout": ("BSS", "EP-101 · 5G Digital eSIM", "unit-delivery", "delivery"),
            "proj-portal": ("BSS", "EP-102 · Converged Billing", "unit-delivery", "delivery"),
            "proj-qa-grid": ("QAE", "QA-202 · Zero-Flake BSS Grid", "unit-testing", "testing"),
        }.get(req.project_id, ("BSS", "EP-101 · 5G Digital eSIM", "unit-delivery", "delivery"))
        prefix, epic, unit_id, unit_type = proj_meta

        cnt = conn.execute("SELECT COUNT(*) FROM jira_issues").fetchone()[0]
        key = f"{prefix}-{2101 + cnt}"
        now_iso = utc_now_iso()
        stage_hours = {
            "backlog": 4.0,
            "deliveryEng": 9.5,
            "codeReview": 3.2,
            "testingQa": 6.0,
            "releaseGate": 2.4,
            "opsDeploy": 1.1,
        }
        conn.execute(
            "INSERT INTO jira_issues VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                key,
                req.summary,
                epic,
                req.issue_type,
                req.priority,
                req.project_id,
                unit_id,
                unit_type,
                req.assignee_id,
                req.assignee_name,
                12,
                "In Progress",
                req.story_points,
                req.ai_tool_used,
                json.dumps(stage_hours),
                now_iso,
            ),
        )
        conn.execute(
            "INSERT INTO activity_log (source, summary, created_at) VALUES (?,?,?)",
            ("JIRA", f"Created {key}: {req.summary} ({req.assignee_name})", now_iso),
        )
        conn.commit()
        return {"key": key, "status": "In Progress", "createdAt": now_iso}
    finally:
        conn.close()


@app.post("/rest/api/3/issue/{key}/transitions")
def transition_jira_issue(key: str, req: TransitionJiraReq):
    conn = get_conn()
    try:
        cur = conn.execute("SELECT * FROM jira_issues WHERE key = ?", (key,)).fetchone()
        if not cur:
            raise HTTPException(status_code=404, detail=f"Jira issue {key} not found")
        now_iso = utc_now_iso()
        conn.execute("UPDATE jira_issues SET status = ? WHERE key = ?", (req.status, key))
        conn.execute(
            "INSERT INTO activity_log (source, summary, created_at) VALUES (?,?,?)",
            ("JIRA", f"Transitioned {key} -> {req.status}", now_iso),
        )
        if req.status == "Deployed":
            ci_cnt = conn.execute("SELECT COUNT(*) FROM pipeline_runs").fetchone()[0]
            ci_id = f"CI-{9500 + ci_cnt}"
            repo_name = (
                "converged-billing"
                if cur["project_id"] == "proj-portal"
                else "bss-qa-grid"
                if cur["project_id"] == "proj-qa-grid"
                else "esim-onboarding"
            )
            conn.execute(
                "INSERT INTO pipeline_runs VALUES (?,?,?,?,?,?,?,?,?)",
                (ci_id, repo_name, "PR-LIVE", key, "pass", 86, 230, 1, now_iso),
            )
            conn.execute(
                "INSERT INTO activity_log (source, summary, created_at) VALUES (?,?,?)",
                ("CI/CD", f"{ci_id} deployed {key} to production via ArgoCD", now_iso),
            )
        conn.commit()
        return {"key": key, "status": req.status}
    finally:
        conn.close()


@app.get("/api/v3/repos")
def list_git_repos():
    out = []
    for repo_name, cfg in REPOS.items():
        repo_path = REPOS_DIR / repo_name
        commit_total = 0
        recent_log = []
        if repo_path.exists():
            commit_total = int(run_git(repo_path, ["rev-list", "--count", "HEAD"]))
            raw = run_git(repo_path, ["log", "-n", "6", "--pretty=format:%h|%an|%ad|%s", "--date=short"])
            for line in raw.splitlines():
                parts = line.split("|", 3)
                if len(parts) == 4:
                    recent_log.append(
                        {"sha": parts[0], "author": parts[1], "date": parts[2], "subject": parts[3]}
                    )
        out.append(
            {
                "name": repo_name,
                "projectId": cfg["project_id"],
                "projectName": cfg["project_name"],
                "diskPath": str(repo_path),
                "totalGitCommits": commit_total,
                "recentGitLog": recent_log,
            }
        )
    return {"repos": out}


@app.get("/api/v3/repos/{repo_name}/commits")
def get_repo_commits(repo_name: str):
    if repo_name not in REPOS:
        raise HTTPException(status_code=404, detail="Unknown repo")
    repo_path = REPOS_DIR / repo_name
    raw_log = run_git(repo_path, ["log", "-n", "12", "--stat", "--pretty=format:===%h|%an|%ai|%s"])
    conn = get_conn()
    try:
        rows = conn.execute(
            "SELECT * FROM git_commits WHERE repo_name = ? ORDER BY committed_at DESC", (repo_name,)
        ).fetchall()
        return {"repo": repo_name, "commits": [dict(r) for r in rows], "rawGitLog": raw_log}
    finally:
        conn.close()


@app.post("/api/v3/repos/{repo_name}/commits")
def create_live_git_commit(repo_name: str, req: CreateGitCommitReq):
    if repo_name not in REPOS:
        raise HTTPException(status_code=404, detail="Unknown repo")
    cfg = REPOS[repo_name]
    repo_path = REPOS_DIR / repo_name
    target_file = repo_path / cfg["file_path"]
    now_iso = utc_now_iso()

    ai_lines = max(0, min(req.lines_added, int(req.lines_added * (req.ai_pct / 100.0))))
    safe_key = req.jira_key.replace("-", "_")
    suffix = random.randint(100, 999)
    code_block = (
        f"\n// [{req.jira_key}] {req.message}\n"
        f"export const liveChange_{safe_key}_{suffix} = () => ({{\n"
        f"  jira: '{req.jira_key}',\n"
        f"  author: '{req.author_name}',\n"
        f"  aiLines: {ai_lines},\n"
        f"  committedAt: '{now_iso}',\n"
        f"}});\n"
    )
    with open(target_file, "a", encoding="utf-8") as f:
        f.write(code_block)

    email = req.author_name.lower().replace(" ", ".") + "@telconova.local"
    env = {
        "GIT_AUTHOR_NAME": req.author_name,
        "GIT_AUTHOR_EMAIL": email,
        "GIT_COMMITTER_NAME": req.author_name,
        "GIT_COMMITTER_EMAIL": email,
    }
    commit_msg = (
        f"{req.jira_key}: {req.message}\n\n"
        f"Co-authored-by: PulseFlow AI Copilot <ai@telconova.local>\n"
        f"AI-Generated-Lines: {ai_lines}/{req.lines_added}"
    )
    run_git(repo_path, ["add", "."], env=env)
    run_git(repo_path, ["commit", "-m", commit_msg], env=env)
    sha = run_git(repo_path, ["rev-parse", "--short", "HEAD"])
    diff_stat = run_git(repo_path, ["show", "--stat", "--oneline", sha])

    conn = get_conn()
    try:
        conn.execute(
            "INSERT INTO git_commits VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                sha,
                repo_name,
                "main",
                req.jira_key,
                req.author_id,
                req.author_name,
                email,
                f"{req.jira_key}: {req.message}",
                1,
                req.lines_added,
                ai_lines,
                now_iso,
            ),
        )
        pr_cnt = conn.execute("SELECT COUNT(*) FROM pull_requests").fetchone()[0]
        pr_id = f"PR-{5500 + pr_cnt}"
        conn.execute(
            "INSERT INTO pull_requests VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                pr_id,
                repo_name,
                req.jira_key,
                f"{req.jira_key}: {req.message}",
                req.author_id,
                req.author_name,
                req.lines_added,
                ai_lines,
                int(ai_lines * 0.85),
                2.4,
                "merged" if req.ci_pass else "open",
                now_iso,
            ),
        )

        ci_cnt = conn.execute("SELECT COUNT(*) FROM pipeline_runs").fetchone()[0]
        ci_id = f"CI-{9500 + ci_cnt}"
        conn.execute(
            "INSERT INTO pipeline_runs VALUES (?,?,?,?,?,?,?,?,?)",
            (
                ci_id,
                repo_name,
                pr_id,
                req.jira_key,
                "pass" if req.ci_pass else "fail",
                84,
                245,
                1 if req.ci_pass else 0,
                now_iso,
            ),
        )
        conn.commit()
        return {
            "sha": sha,
            "repo": repo_name,
            "prId": pr_id,
            "ciId": ci_id,
            "diffStat": diff_stat,
            "committedAt": now_iso,
        }
    finally:
        conn.close()


@app.get("/api/v2/sync")
def sync_all():
    conn = get_conn()
    try:
        issues = []
        for r in conn.execute("SELECT * FROM jira_issues ORDER BY created_at DESC").fetchall():
            d = dict(r)
            d["stage_hours"] = json.loads(d.pop("stage_hours_json"))
            issues.append(d)
        commits = [dict(r) for r in conn.execute("SELECT * FROM git_commits ORDER BY committed_at DESC").fetchall()]
        prs = [dict(r) for r in conn.execute("SELECT * FROM pull_requests ORDER BY created_at DESC").fetchall()]
        pipelines = [dict(r) for r in conn.execute("SELECT * FROM pipeline_runs ORDER BY ran_at DESC").fetchall()]
        activity = [dict(r) for r in conn.execute("SELECT * FROM activity_log ORDER BY id DESC LIMIT 30").fetchall()]
        return {
            "syncedAt": utc_now_iso(),
            "issues": issues,
            "commits": commits,
            "prs": prs,
            "pipelines": pipelines,
            "activity": activity,
        }
    finally:
        conn.close()


@app.post("/api/v2/reset")
def reset_dummy_systems():
    seed_all(force=True)
    return {"status": "reset", "at": utc_now_iso()}


# ---------------------------------------------------------------------------
# REAL EXTERNAL ATLASSIAN JIRA CLOUD + GITHUB CLOUD API ENDPOINTS
# ---------------------------------------------------------------------------
@app.get("/api/v2/cloud/status")
def cloud_status():
    return {
        "jira": {
            "connected": CLOUD_STATE["jira"]["connected"],
            "baseUrl": CLOUD_STATE["jira"]["base_url"],
            "email": CLOUD_STATE["jira"]["email"],
            "projectKey": CLOUD_STATE["jira"]["project_key"],
            "account": CLOUD_STATE["jira"]["account"],
        },
        "github": {
            "connected": CLOUD_STATE["github"]["connected"],
            "owner": CLOUD_STATE["github"]["owner"],
            "repo": CLOUD_STATE["github"]["repo"],
            "login": CLOUD_STATE["github"]["login"],
        },
    }


@app.post("/api/v2/cloud/config")
def cloud_configure(req: CloudConfigReq):
    results: dict[str, object] = {}

    if req.jira_url.strip() and req.jira_email.strip() and req.jira_token.strip() and req.jira_project_key.strip():
        try:
            info = test_jira_connection(
                req.jira_url.strip(), req.jira_email.strip(), req.jira_token.strip(), req.jira_project_key.strip()
            )
            CLOUD_STATE["jira"] = {
                "connected": True,
                "base_url": req.jira_url.strip(),
                "email": req.jira_email.strip(),
                "api_token": req.jira_token.strip(),
                "project_key": req.jira_project_key.strip(),
                "account": info["account"],
            }
            results["jira"] = {"ok": True, **info}
        except Exception as exc:
            raise HTTPException(status_code=400, detail=str(exc))

    if req.github_owner.strip() and req.github_repo.strip() and req.github_token.strip():
        try:
            info = test_github_connection(req.github_owner.strip(), req.github_repo.strip(), req.github_token.strip())
            CLOUD_STATE["github"] = {
                "connected": True,
                "owner": req.github_owner.strip(),
                "repo": req.github_repo.strip(),
                "token": req.github_token.strip(),
                "login": info["login"],
            }
            results["github"] = {"ok": True, **info}
        except Exception as exc:
            raise HTTPException(status_code=400, detail=str(exc))

    return {"status": "configured", "results": results, **cloud_status()}


@app.post("/api/v2/cloud/disconnect")
def cloud_disconnect():
    CLOUD_STATE["jira"] = {"connected": False, "base_url": "", "email": "", "api_token": "", "project_key": "", "account": ""}
    CLOUD_STATE["github"] = {"connected": False, "owner": "", "repo": "", "token": "", "login": ""}
    return {"status": "disconnected"}


@app.post("/api/v2/cloud/jira/seed")
def cloud_seed_jira():
    j = CLOUD_STATE["jira"]
    if not j["connected"]:
        raise HTTPException(status_code=400, detail="Connect Atlassian Jira Cloud first.")
    samples = [
        ("Implement 5G eSIM QR carrier activation webhook", "Story"),
        ("Fix roaming data rating rounding for APAC zone", "Bug"),
        ("Automate TM Forum TMF622 contract test suite", "Task"),
        ("Harden OAuth2 PKCE token refresh in self-care portal", "Task"),
        ("Optimize converged billing CDR mediation batch", "Story"),
    ]
    created = []
    for summary, itype in samples:
        try:
            res = create_real_jira_issue(
                j["base_url"], j["email"], j["api_token"], j["project_key"], summary, issue_type=itype
            )
            created.append(res.get("key"))
        except Exception:
            res = create_real_jira_issue(
                j["base_url"], j["email"], j["api_token"], j["project_key"], summary, issue_type="Task"
            )
            created.append(res.get("key"))
    return {"createdKeys": created}


@app.post("/api/v2/cloud/jira/issue")
def cloud_create_jira_issue(req: CloudJiraIssueReq):
    j = CLOUD_STATE["jira"]
    if not j["connected"]:
        raise HTTPException(status_code=400, detail="Connect Atlassian Jira Cloud first.")
    try:
        return create_real_jira_issue(
            j["base_url"], j["email"], j["api_token"], j["project_key"], req.summary, issue_type=req.issue_type
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/v2/cloud/github/seed")
def cloud_seed_github():
    g = CLOUD_STATE["github"]
    if not g["connected"]:
        raise HTTPException(status_code=400, detail="Connect GitHub repo first.")
    now_iso = utc_now_iso()
    files = [
        (
            "src/esim_activation.ts",
            "feat(esim): add 5G standalone activation service (Co-authored-by: AI Copilot)",
            f"// TelcoNova 5G eSIM Activation ({now_iso})\nexport const activateEsim = (eid: string) => ({{ eid, status: 'ACTIVE' }});\n",
        ),
        (
            "src/converged_billing.py",
            "fix(billing): optimize roaming CDR batch rating (AI assisted)",
            f"# TelcoNova Converged Billing ({now_iso})\ndef rate_roaming(mb: float) -> float:\n    return round(mb * 0.042, 4)\n",
        ),
    ]
    commits = []
    for path, msg, content in files:
        res = push_real_github_file_commit(g["owner"], g["repo"], g["token"], path, msg, content)
        commits.append(res)
    return {"commits": commits}


@app.post("/api/v2/cloud/github/commit")
def cloud_push_github_commit(req: CloudGitCommitReq):
    g = CLOUD_STATE["github"]
    if not g["connected"]:
        raise HTTPException(status_code=400, detail="Connect GitHub repo first.")
    now_iso = utc_now_iso()
    body = req.content.strip() or f"// Updated via PulseFlow V2 at {now_iso}\nexport const updated = '{now_iso}';\n"
    try:
        return push_real_github_file_commit(
            g["owner"], g["repo"], g["token"], req.file_path, req.message, body
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.get("/api/v2/cloud/sync")
def cloud_sync():
    issues = []
    commits = []
    prs = []
    pipelines = []
    j = CLOUD_STATE["jira"]
    g = CLOUD_STATE["github"]
    if j["connected"]:
        issues = fetch_real_jira_issues(j["base_url"], j["email"], j["api_token"], j["project_key"])
    if g["connected"]:
        gh = fetch_real_github_data(g["owner"], g["repo"], g["token"])
        commits = gh["commits"]
        prs = gh["prs"]
        pipelines = gh["pipelines"]
    return {
        "syncedAt": utc_now_iso(),
        "issues": issues,
        "commits": commits,
        "prs": prs,
        "pipelines": pipelines,
        "activity": [],
    }


@app.get("/jira-board", response_class=HTMLResponse)
def standalone_jira_board():
    return """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>TelcoNova Jira Board (Local V2)</title>
<style>
body{font-family:Segoe UI,system-ui,sans-serif;background:#f4f5f7;margin:0;color:#172b4d}
header{background:#0747a6;color:#fff;padding:12px 24px;display:flex;justify-content:space-between;align-items:center}
.wrap{padding:20px 24px;max-width:1360px;margin:0 auto}
.toolbar{background:#fff;padding:12px 16px;border-radius:8px;border:1px solid #dfe1e6;display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}
input,select,button{padding:7px 10px;border-radius:6px;border:1px solid #c1c7d0;font-size:13px}
button{background:#0052cc;color:#fff;border:0;font-weight:600;cursor:pointer}
.cols{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
.col{background:#ebecf0;border-radius:8px;padding:10px;min-height:420px}
.col h3{margin:0 0 10px;font-size:12px;text-transform:uppercase;color:#5e6c84}
.card{background:#fff;border-radius:6px;padding:10px;margin-bottom:8px;box-shadow:0 1px 2px rgba(9,30,66,.15);font-size:12.5px}
.key{font-family:Consolas,monospace;font-weight:700;color:#0052cc;font-size:11.5px}
.row{display:flex;justify-content:space-between;align-items:center;margin-top:6px;gap:4px}
.move{background:#e9f2ff;color:#0052cc;padding:3px 7px;font-size:11px;border-radius:4px}
</style></head><body>
<header><strong>TelcoNova Jira · BSS &amp; QA Board (http://localhost:8000/rest/api/3)</strong><a href="/" style="color:#b3d4ff;font-size:13px">Back to PulseFlow Analytics →</a></header>
<div class="wrap">
<div class="toolbar">
  <input id="sum" placeholder="New Jira story or bug summary..." style="flex:1;min-width:240px">
  <select id="proj"><option value="proj-checkout">5G eSIM (BSS)</option><option value="proj-portal">Converged Billing (BSS)</option><option value="proj-qa-grid">BSS QA Grid (QAE)</option></select>
  <select id="typ"><option>Story</option><option>Bug</option><option>Automation</option><option>Security</option></select>
  <button onclick="addIssue()">+ Create Jira Issue</button>
</div>
<div class="cols" id="board"></div>
</div>
<script>
const STAGES=['Backlog','In Progress','Code Review','In QA','Deployed'];
async function load(){
  const r=await fetch('/rest/api/3/search'); const d=await r.json();
  const b=document.getElementById('board'); b.innerHTML='';
  for(const st of STAGES){
    const list=d.issues.filter(x=>x.status===st);
    const col=document.createElement('div'); col.className='col';
    col.innerHTML=`<h3>${st} (${list.length})</h3>`+list.map(i=>{
      const nxt=STAGES[Math.min(STAGES.length-1,STAGES.indexOf(st)+1)];
      return `<div class="card"><div class="key">${i.key} · ${i.issue_type}</div><div style="margin-top:4px;font-weight:600">${i.title}</div><div class="row"><span style="font-size:11px;color:#5e6c84">${i.assignee_name}</span>${st!=='Deployed'?`<button class="move" onclick="move('${i.key}','${nxt}')">Move → ${nxt}</button>`:`<span style="color:#006644;font-weight:700;font-size:11px">Live</span>`}</div></div>`;
    }).join('');
    b.appendChild(col);
  }
}
async function addIssue(){
  const summary=document.getElementById('sum').value.trim(); if(!summary)return;
  await fetch('/rest/api/3/issue',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({summary,project_id:document.getElementById('proj').value,issue_type:document.getElementById('typ').value})});
  document.getElementById('sum').value=''; load();
}
async function move(k,s){
  await fetch(`/rest/api/3/issue/${k}/transitions`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({status:s})});
  load();
}
load();
</script></body></html>"""


@app.get("/git-ui", response_class=HTMLResponse)
def standalone_git_ui():
    return """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>TelcoNova Git Repositories (Local V2)</title>
<style>
body{font-family:Segoe UI,system-ui,sans-serif;background:#0d1117;color:#c9d1d9;margin:0}
header{background:#161b22;border-bottom:1px solid #30363d;padding:12px 24px;display:flex;justify-content:space-between;align-items:center}
.wrap{padding:20px 24px;max-width:1180px;margin:0 auto;display:grid;gap:16px}
.card{background:#161b22;border:1px solid #30363d;border-radius:10px;padding:16px}
pre{background:#010409;border:1px solid #30363d;padding:12px;border-radius:8px;overflow:auto;font-size:12px;color:#7ee787}
a{color:#58a6ff}
</style></head><body>
<header><strong>TelcoNova Local GitHub / Git Server (Real On-Disk Repos)</strong><a href="/">Back to PulseFlow Analytics →</a></header>
<div class="wrap" id="repos">Loading real git repositories...</div>
<script>
async function load(){
  const r=await fetch('/api/v3/repos'); const d=await r.json();
  const root=document.getElementById('repos'); root.innerHTML='';
  for(const repo of d.repos){
    const cRes=await fetch(`/api/v3/repos/${repo.name}/commits`); const cData=await cRes.json();
    const div=document.createElement('div'); div.className='card';
    div.innerHTML=`<h3 style="margin:0 0 4px;color:#fff">${repo.name} <span style="font-weight:400;font-size:13px;color:#8b949e">(${repo.totalGitCommits} commits on disk · ${repo.diskPath})</span></h3>
    <pre>${cData.rawGitLog.replace(/</g,'&lt;')}</pre>`;
    root.appendChild(div);
  }
}
load();
</script></body></html>"""


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)

