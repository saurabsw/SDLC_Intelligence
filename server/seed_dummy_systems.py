"""Seed real local Git repositories and a SQLite-backed Dummy Jira + SDLC database for PulseFlow V2."""

import json
import os
import pathlib
import random
import shutil
import sqlite3
import stat
import subprocess
from datetime import datetime, timedelta, timezone

SERVER_DIR = pathlib.Path(__file__).resolve().parent
REPOS_DIR = SERVER_DIR / "dummy_repos"
DB_PATH = SERVER_DIR / "pulseflow_v2.db"

REPOS = {
    "esim-onboarding": {
        "project_id": "proj-checkout",
        "project_name": "5G eSIM & Onboarding App",
        "unit_id": "unit-delivery",
        "unit_type": "delivery",
        "jira_prefix": "BSS",
        "file_path": "src/esim_activation.ts",
        "initial_code": (
            "// TelcoNova 5G eSIM Provisioning Service\n"
            "export async function activateEsimProfile(imsi: string, eid: string) {\n"
            "  return { status: 'ACTIVATED', imsi, eid, network: '5G-SA' };\n"
            "}\n"
        ),
        "authors": [
            ("eng-1", "Elena Singh", "elena.singh@telconova.local"),
            ("eng-2", "Marcus Bennett", "marcus.bennett@telconova.local"),
            ("eng-3", "Priya Nair", "priya.nair@telconova.local"),
        ],
    },
    "converged-billing": {
        "project_id": "proj-portal",
        "project_name": "Converged Billing & Charging",
        "unit_id": "unit-delivery",
        "unit_type": "delivery",
        "jira_prefix": "BSS",
        "file_path": "src/rating_engine.py",
        "initial_code": (
            "# TelcoNova Real-Time Converged Rating & Charging Engine\n"
            "def rate_cdr_event(zone: str, mb_used: float) -> float:\n"
            "    rate = 0.012 if zone == 'HOME' else 0.048\n"
            "    return round(mb_used * rate, 4)\n"
        ),
        "authors": [
            ("eng-15", "Aarav Sharma", "aarav.sharma@telconova.local"),
            ("eng-16", "Sophia Patel", "sophia.patel@telconova.local"),
        ],
    },
    "bss-qa-grid": {
        "project_id": "proj-qa-grid",
        "project_name": "BSS End-to-End Test Grid",
        "unit_id": "unit-testing",
        "unit_type": "testing",
        "jira_prefix": "QAE",
        "file_path": "tests/esim_checkout.spec.ts",
        "initial_code": (
            "// TelcoNova Playwright E2E Suite\n"
            "export const suiteConfig = { retries: 1, timeoutMs: 12000, env: 'staging-bss' };\n"
        ),
        "authors": [
            ("eng-29", "Vikram Kulkarni", "vikram.kulkarni@telconova.local"),
            ("eng-30", "Ananya Iyer", "ananya.iyer@telconova.local"),
        ],
    },
}

SAMPLE_ISSUES = [
    ("BSS-2001", "Implement 5G eSIM QR carrier fallback on iOS 19", "EP-101 · 5G Digital eSIM", "Story", "P1", "proj-checkout", "unit-delivery", "delivery", "eng-1", "Deployed", 5, "AI Coding Copilot"),
    ("BSS-2002", "Add velocity fraud check on instant SIM swap API", "EP-101 · 5G Digital eSIM", "Story", "P1", "proj-checkout", "unit-delivery", "delivery", "eng-2", "In QA", 5, "AI Coding Copilot"),
    ("BSS-2003", "Fix roaming data bundle rounding for APAC zone", "EP-102 · Converged Billing", "Bug", "P1", "proj-portal", "unit-delivery", "delivery", "eng-15", "Code Review", 3, "Autonomous PR Agent"),
    ("BSS-2004", "Optimize Diameter CDR mediation batch memory usage", "EP-102 · Converged Billing", "Story", "P2", "proj-portal", "unit-delivery", "delivery", "eng-16", "In Progress", 8, "AI Coding Copilot"),
    ("BSS-2005", "Support split invoice tax line items for enterprise B2B", "EP-102 · Converged Billing", "Story", "P2", "proj-portal", "unit-delivery", "delivery", "eng-15", "Backlog", 5, "None"),
    ("QAE-2006", "Generate TM Forum TMF622 contract test assertions", "QA-201 · TM Forum Assurance", "Automation", "P2", "proj-qa-grid", "unit-testing", "testing", "eng-29", "Deployed", 3, "AI Test Generator"),
    ("QAE-2007", "Quarantine flaky Playwright multi-SIM checkout spec", "QA-202 · Zero-Flake BSS Grid", "Bug", "P1", "proj-qa-grid", "unit-testing", "testing", "eng-30", "In QA", 3, "AI Test Generator"),
    ("QAE-2008", "Expand synthetic 50k TPS recharge surge regression", "QA-204 · Peak Surge Readiness", "QA Test Plan", "P2", "proj-qa-grid", "unit-testing", "testing", "eng-29", "In Progress", 5, "AI Test Generator"),
    ("BSS-2009", "Harden OAuth2 PKCE token refresh in self-care portal", "EP-101 · 5G Digital eSIM", "Security", "P1", "proj-checkout", "unit-delivery", "delivery", "eng-3", "Deployed", 3, "Autonomous PR Agent"),
    ("BSS-2010", "Add real-time prepaid balance webhook retry queue", "EP-101 · 5G Digital eSIM", "Story", "P2", "proj-checkout", "unit-delivery", "delivery", "eng-1", "Code Review", 5, "AI Coding Copilot"),
]


def run_git(repo_dir: pathlib.Path, args: list[str], env: dict[str, str] | None = None) -> str:
    merged_env = os.environ.copy()
    if env:
        merged_env.update(env)
    proc = subprocess.run(
        ["git", *args],
        cwd=str(repo_dir),
        env=merged_env,
        capture_output=True,
        text=True,
        check=True,
    )
    return proc.stdout.strip()


def init_db(conn: sqlite3.Connection) -> None:
    conn.executescript(
        """
        DROP TABLE IF EXISTS jira_issues;
        DROP TABLE IF EXISTS git_commits;
        DROP TABLE IF EXISTS pull_requests;
        DROP TABLE IF EXISTS pipeline_runs;
        DROP TABLE IF EXISTS activity_log;

        CREATE TABLE jira_issues (
            key TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            epic TEXT NOT NULL,
            issue_type TEXT NOT NULL,
            priority TEXT NOT NULL,
            project_id TEXT NOT NULL,
            unit_id TEXT NOT NULL,
            unit_type TEXT NOT NULL,
            assignee_id TEXT NOT NULL,
            assignee_name TEXT NOT NULL,
            sprint INTEGER NOT NULL,
            status TEXT NOT NULL,
            story_points INTEGER NOT NULL,
            ai_tool_used TEXT NOT NULL,
            stage_hours_json TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE git_commits (
            sha TEXT PRIMARY KEY,
            repo_name TEXT NOT NULL,
            branch TEXT NOT NULL,
            jira_key TEXT NOT NULL,
            author_id TEXT NOT NULL,
            author_name TEXT NOT NULL,
            author_email TEXT NOT NULL,
            message TEXT NOT NULL,
            files_changed INTEGER NOT NULL,
            lines_added INTEGER NOT NULL,
            ai_lines INTEGER NOT NULL,
            committed_at TEXT NOT NULL
        );

        CREATE TABLE pull_requests (
            id TEXT PRIMARY KEY,
            repo_name TEXT NOT NULL,
            jira_key TEXT NOT NULL,
            title TEXT NOT NULL,
            author_id TEXT NOT NULL,
            author_name TEXT NOT NULL,
            total_loc INTEGER NOT NULL,
            ai_loc INTEGER NOT NULL,
            ai_survived_loc INTEGER NOT NULL,
            review_wait_hours REAL NOT NULL,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE pipeline_runs (
            id TEXT PRIMARY KEY,
            repo_name TEXT NOT NULL,
            pr_id TEXT NOT NULL,
            jira_key TEXT NOT NULL,
            status TEXT NOT NULL,
            automated_pct INTEGER NOT NULL,
            duration_sec INTEGER NOT NULL,
            deployed_to_prod INTEGER NOT NULL,
            ran_at TEXT NOT NULL
        );

        CREATE TABLE activity_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            source TEXT NOT NULL,
            summary TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        """
    )


def seed_all(force: bool = True) -> None:
    REPOS_DIR.mkdir(parents=True, exist_ok=True)
    if DB_PATH.exists() and not force:
        return

    conn = sqlite3.connect(DB_PATH)
    init_db(conn)
    rng = random.Random(20261212)

    author_name_map = {}
    for cfg in REPOS.values():
        for aid, aname, _ in cfg["authors"]:
            author_name_map[aid] = aname

    now = datetime.now(timezone.utc).replace(tzinfo=None)

    for idx, row in enumerate(SAMPLE_ISSUES):
        (
            key,
            title,
            epic,
            issue_type,
            priority,
            project_id,
            unit_id,
            unit_type,
            assignee_id,
            status,
            sp,
            ai_tool,
        ) = row
        stage_hours = {
            "backlog": round(8 + rng.random() * 14, 1),
            "deliveryEng": round(10 + rng.random() * 18, 1),
            "codeReview": round(3.5 + rng.random() * 9, 1),
            "testingQa": round(6.5 + rng.random() * 12, 1),
            "releaseGate": round(2.5 + rng.random() * 7, 1),
            "opsDeploy": round(1.2 + rng.random() * 2.5, 1),
        }
        created = (now - timedelta(days=10 - idx)).isoformat(timespec="seconds") + "Z"
        conn.execute(
            "INSERT INTO jira_issues VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                key,
                title,
                epic,
                issue_type,
                priority,
                project_id,
                unit_id,
                unit_type,
                assignee_id,
                author_name_map.get(assignee_id, "Elena Singh"),
                12,
                status,
                sp,
                ai_tool,
                json.dumps(stage_hours),
                created,
            ),
        )

    pr_counter = 5000
    ci_counter = 9000

    for repo_name, cfg in REPOS.items():
        repo_path = REPOS_DIR / repo_name
        if repo_path.exists():
            def on_rm_error(func, path, _exc_info):
                os.chmod(path, stat.S_IWRITE)
                func(path)

            shutil.rmtree(repo_path, onerror=on_rm_error)

        repo_path.mkdir(parents=True, exist_ok=True)
        run_git(repo_path, ["init", "-b", "main"])
        run_git(repo_path, ["config", "user.name", cfg["authors"][0][1]])
        run_git(repo_path, ["config", "user.email", cfg["authors"][0][2]])

        target_file = repo_path / cfg["file_path"]
        target_file.parent.mkdir(parents=True, exist_ok=True)
        target_file.write_text(cfg["initial_code"], encoding="utf-8")
        (repo_path / "README.md").write_text(
            f"# {cfg['project_name']}\n\nTelcoNova repository managed by PulseFlow V2.\n",
            encoding="utf-8",
        )
        run_git(repo_path, ["add", "."])
        run_git(repo_path, ["commit", "-m", f"chore: bootstrap {repo_name} service"])

        matching_issues = [x for x in SAMPLE_ISSUES if x[5] == cfg["project_id"]]
        for c_idx, iss in enumerate(matching_issues):
            jira_key, title, *_ = iss
            aid, aname, aemail = cfg["authors"][c_idx % len(cfg["authors"])]
            branch = f"feat/{jira_key.lower()}"
            run_git(repo_path, ["checkout", "-b", branch])

            added_snippet = (
                f"\n// [{jira_key}] {title}\n"
                f"export const patch_{jira_key.replace('-', '_')} = () => ({{\n"
                f"  ticket: '{jira_key}',\n"
                f"  verifiedBy: 'PulseFlow-CI',\n"
                f"  timestamp: '{now.isoformat()}',\n"
                f"}});\n"
            )
            with open(target_file, "a", encoding="utf-8") as f:
                f.write(added_snippet)

            total_loc = rng.randint(68, 220)
            ai_loc = int(total_loc * rng.uniform(0.28, 0.56))
            commit_msg = (
                f"{jira_key}: {title}\n\n"
                f"Co-authored-by: PulseFlow AI Copilot <ai@telconova.local>\n"
                f"AI-Generated-Lines: {ai_loc}/{total_loc}"
            )
            ts = (now - timedelta(hours=(len(matching_issues) - c_idx) * 14)).strftime(
                "%Y-%m-%dT%H:%M:%SZ"
            )
            env = {
                "GIT_AUTHOR_NAME": aname,
                "GIT_AUTHOR_EMAIL": aemail,
                "GIT_COMMITTER_NAME": aname,
                "GIT_COMMITTER_EMAIL": aemail,
                "GIT_AUTHOR_DATE": ts,
                "GIT_COMMITTER_DATE": ts,
            }
            run_git(repo_path, ["add", "."], env=env)
            run_git(repo_path, ["commit", "-m", commit_msg], env=env)
            sha = run_git(repo_path, ["rev-parse", "--short", "HEAD"])

            run_git(repo_path, ["checkout", "main"])
            run_git(repo_path, ["merge", "--no-ff", branch, "-m", f"Merge {branch} ({jira_key})"], env=env)

            conn.execute(
                "INSERT INTO git_commits VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
                (
                    sha,
                    repo_name,
                    branch,
                    jira_key,
                    aid,
                    aname,
                    aemail,
                    f"{jira_key}: {title}",
                    rng.randint(2, 7),
                    total_loc,
                    ai_loc,
                    ts,
                ),
            )

            pr_counter += 1
            pr_id = f"PR-{pr_counter}"
            conn.execute(
                "INSERT INTO pull_requests VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
                (
                    pr_id,
                    repo_name,
                    jira_key,
                    f"{jira_key}: {title}",
                    aid,
                    aname,
                    total_loc,
                    ai_loc,
                    int(ai_loc * 0.84),
                    round(rng.uniform(2.1, 7.5), 1),
                    "merged" if iss[9] in ("Deployed", "In QA") else "open",
                    ts,
                ),
            )

            ci_counter += 1
            ci_id = f"CI-{ci_counter}"
            conn.execute(
                "INSERT INTO pipeline_runs VALUES (?,?,?,?,?,?,?,?,?)",
                (
                    ci_id,
                    repo_name,
                    pr_id,
                    jira_key,
                    "pass",
                    rng.randint(76, 92),
                    rng.randint(210, 420),
                    1 if iss[9] == "Deployed" else 0,
                    ts,
                ),
            )

    conn.execute(
        "INSERT INTO activity_log (source, summary, created_at) VALUES (?,?,?)",
        (
            "BOOTSTRAP",
            f"Initialized 3 real Git repositories and {len(SAMPLE_ISSUES)} Jira issues.",
            now.isoformat(timespec="seconds") + "Z",
        ),
    )
    conn.commit()
    conn.close()


if __name__ == "__main__":
    seed_all(force=True)

