# PulseFlow AI — SDLC & Engineering KPI Intelligence Platform

An interactive, end-to-end **SDLC & AI Engineering Intelligence Platform** modeled around a telecommunications enterprise (**TelcoNova Communications** — 5G eSIM, Converged Billing, Enterprise Fiber, and OSS/NOC Reliability). It combines industry-standard delivery benchmarks (**DORA**), engineering flow & quality diagnostics, **AI utilization with 14-day survival guardrails**, **7-level organizational rollups**, **executive dollar investment-to-return**, **KPI improvement playbooks**, and **V2 live Atlassian Jira Cloud & GitHub REST integrations**.

---

## Key Capabilities

1. **7-Level Hierarchical Rollup (`Organization → Multi-Unit → Unit → Project → Manager → Lead → Engineer`)**
   - Weighted bottom-up aggregation across **121 org nodes** and **77 engineers** (never averaging averages).
   - Direct global **Scope & Engineer Switcher** in the top bar plus **Prev/Next Engineer** controls and live engineer workload feeds (Jira tasks, ServiceNow tickets, Monitoring alerts, and AI Copilot IDE sessions).
   - Dedicated **Project Lens** comparing high-maturity squads (*5G eSIM & Onboarding App*) against legacy modernization bottlenecks (*Converged Billing & Charging*).

2. **Unit-Segregated Workbenches (`UnitsView`)**
   - **Delivery Engineering Unit:** Agile Sprint Predictability (story points committed vs. completed), DORA Delivery & Speed, PR hygiene, SonarQube Quality Gates, and 14-day AI Code Survival.
   - **Testing & QA Unit:** **Defects Raised in QA (Pre-Prod)** vs. **Production Defects Opened (Escaped)**, Defect Detection Efficiency (DDE), Zephyr/Xray test pass rate, requirement traceability, regression duration, TM Forum API contract pass rate, k6 p95 load latency, and flaky test share.
   - **Operations & SRE Unit:** **Total Ops Tickets**, **P1/P2/P3 Incident mix**, **L2/L3 Escalation Rate**, First-Contact Resolution (FTR), SLA Adherence, MTTA, MTBF, Alert Noise Deduplication, and observability alerts across Datadog APM, Prometheus Alertmanager, Dynatrace AI, and PagerDuty.
   - **Platform & DevOps Unit:** Zero-touch CI/CD automation, runner queue & build speed, SAST/Snyk CVE metrics, Kubecost CI compute cost, Terraform/ArgoCD IaC drift compliance, and OPA Auto-CAB gates.

3. **34 Tool-Mapped Industry Metrics & Raw Base Systems Explorer**
   - Inspect **9 base-system telemetry streams** (**Jira**, **SonarQube/Snyk/Veracode**, **Zephyr/Xray/TestRail**, **ServiceNow**, **Monitoring/APM**, **Kubecost/Terraform FinOps**, **GitHub PRs**, **CI/CD Pipelines**, **AI Copilot IDE**) plus a **Raw JSON Payloads** viewer, cross-system ticket lineage drawer, and CSV export.

4. **Executive Dollar ROI, What-If Simulator & KPI Improvement Advisor**
   - **Executive Investment vs. Return:** Annual investment in AI tools & CI/CD vs. gross dollar return, net dollar benefit, ROI multiple, and payback months.
   - **KPI Coach & Actions (`ImprovementAdvisorView`):** Automatically diagnoses triggered bottlenecks for the selected Org, Unit, or Project and surfaces prioritized `P1/P2/P3` playbooks with estimated dollar savings.
   - **What-If ROI Simulator (`RoiSimulatorView`):** Interactive sliders modeling AI coding, AI test generation, zero-touch pipelines, and auto-remediation with built-in quality guardrails.

5. **Guided Executive Walkthrough with Crisp Voice-Over (`DemoOverlay`)**
   - Compact bottom floating tour bar with **8 chapters**, **1.1x** natural Web Speech API voice-over, subtle chapter transition chimes, spotlight-and-blur framing, and auto-advance.

6. **V2 Live Jira & Git Integration (`server/app.py`)**
   - **Real Cloud Mode:** Connect your own **Atlassian Jira Cloud** (`https://<site>.atlassian.net` + API Token) and **GitHub Repository** (`owner/repo` + Personal Access Token) via REST APIs, including 1-click sample ticket/commit seeding and live sync into PulseFlow.
   - **Local Sandbox Mode:** Built-in SQLite Jira REST server (`/rest/api/3/...`, `/jira-board`) and 3 real on-disk Git repositories under `server/dummy_repos/` (`/api/v3/repos/...`, `/git-ui`).

---

## Project Structure

```text
SDLC_Intelligence/
├── index.html                        # Vite entry HTML
├── package.json                      # Scripts: dev, build, build:exe, typecheck
├── tsconfig.json                     # Strict TypeScript config
├── vite.config.ts                    # Vite + vite-plugin-singlefile config
├── Start_PulseFlow_V2.bat            # One-click Windows launcher for V2 server + UI
├── PulseFlow_SDLC_Intelligence.exe   # Standalone single-file Windows WebView2 app
├── PulseFlow_SDLC_Intelligence.zip   # Zipped shareable Windows executable
├── dist/
│   └── index.html                    # Self-contained single-file web bundle
├── packaging/
│   ├── Launcher.cs                   # Native .NET Framework 4.x WebView2 host
│   ├── build_exe.py                  # Compiles & packages dist/index.html into .exe/.zip
│   ├── res/                          # Gzipped embedded resources
│   └── wv2/                          # Microsoft.Web.WebView2 assemblies & loader
├── server/
│   ├── app.py                        # FastAPI V2 server (Cloud + Local Jira/Git + UI)
│   ├── cloud_connectors.py           # Real Atlassian Jira Cloud & GitHub REST adapters
│   ├── seed_dummy_systems.py         # Initializes local SQLite Jira DB & Git repos
│   ├── pulseflow_v2.db               # Local V2 SQLite database
│   └── dummy_repos/                  # Real on-disk Git repositories
└── src/
    ├── App.tsx                       # App shell, persona roles, V2 live sync, demo routing
    ├── main.tsx                      # React entry point
    ├── styles/theme.css              # Design tokens, dark rail, spotlight & layout CSS
    ├── types/sdlc.ts                 # Domain types for all 9 streams & 34+ KPIs
    ├── data/
    │   ├── baselines.ts              # Pre-AI baselines, DORA classification, persona metadata
    │   └── seedGenerator.ts          # Deterministic TelcoNova multi-sprint telemetry generator
    ├── engine/
    │   ├── rollupEngine.ts           # 7-tier weighted KPI rollup & ROI economics engine
    │   ├── roiCalculator.ts          # What-If AI & automation ROI simulation math
    │   ├── improvementAdvisor.ts     # Dynamic P1/P2/P3 KPI improvement playbook engine
    │   ├── liveConnector.ts          # Frontend API client & merger for V2 Jira/Git backend
    │   └── demoScript.ts             # 8-chapter guided tour & voice-over script
    ├── components/
    │   ├── SidebarRail.tsx           # Left navigation rail, persona switcher & simulation
    │   ├── ScopeBreadcrumb.tsx       # 7-level breadcrumb + global engineer/node switcher
    │   ├── MetricCard.tsx            # KPI summary card
    │   ├── Charts.tsx                # Custom SVG trend, handoff waterfall & bar charts
    │   ├── GranularKpiGrid.tsx       # 34 tool-mapped granular KPIs across 5 tabs
    │   └── DemoOverlay.tsx           # Compact floating tour bar + 1.1x voice-over player
    └── views/
        ├── OverviewView.tsx          # Executive Dollar ROI, scorecards, trends & granular KPIs
        ├── HierarchyView.tsx         # 7-tier drill-down, Project lens & Engineer activity
        ├── UnitsView.tsx             # 4 unit-distinct workbenches (Delivery, QA, Ops, Platform)
        ├── FlowPipelineView.tsx      # 9-system Raw Data Explorer, JSON viewer & ticket trace
        ├── LiveConnectorsView.tsx    # V2 Real Jira Cloud / GitHub & Local Sandbox console
        ├── ImprovementAdvisorView.tsx# Prioritized KPI improvement playbooks & uplift model
        ├── RoiSimulatorView.tsx      # Before/After proof & What-If AI ROI levers
        └── ArchitectureView.tsx      # Interactive 4-layer architecture & data contract viewer
```

---

## Quick Start

### Option 1: Standalone Windows App (Zero Setup)
Double-click `PulseFlow_SDLC_Intelligence.exe` (or open `dist/index.html` directly in any modern browser).
- Supports `--browser` (launches in Microsoft Edge app mode / default browser) and `--devtools` CLI flags.

### Option 2: Full V2 Stack (With Live Jira Cloud / GitHub & Local Sandbox)
1. **Start the V2 backend server** (requires Python 3.10+ with `fastapi`, `uvicorn`, `httpx`, `pydantic`, and `git`):
   ```powershell
   python server\app.py
   ```
   *(Or double-click `Start_PulseFlow_V2.bat`)*
2. Open **`http://127.0.0.1:8000/`** in your browser (Microsoft Edge is recommended for Windows Neural voice-over narration).
3. Additional standalone V2 endpoints served by FastAPI:
   - Local Jira Kanban Board: `http://127.0.0.1:8000/jira-board`
   - Local Git Repo Browser: `http://127.0.0.1:8000/git-ui`
   - API Docs (Swagger): `http://127.0.0.1:8000/docs`

### Connecting Real Atlassian Jira Cloud & GitHub Accounts (V2)
1. Register or use a sandbox **Atlassian Jira Cloud** site (`https://<site>.atlassian.net`) and create an API Token at `https://id.atlassian.com/manage-profile/security/api-tokens`.
2. Create a **GitHub** repository (initialized with a README) and generate a Personal Access Token at `https://github.com/settings/tokens` with `repo` scope.
3. In PulseFlow, open **Live Jira & Git (V2) → Real Cloud Jira & GitHub**, enter your credentials (held only in local backend memory), click **Test & Connect Real APIs**, and use **Seed 5 Sample Tickets** / **Seed 2 Sample Commits** to populate your real boards and sync live.

---

## Development & Build Commands

> **Windows PowerShell note:** Use `npm.cmd` if PowerShell execution policy restricts `.ps1` scripts.

```powershell
# Install frontend dependencies
npm.cmd install

# Run Vite dev server
npm.cmd run dev

# Typecheck only
npm.cmd run typecheck

# Build standalone single-file dist/index.html
npm.cmd run build

# Rebuild dist/index.html + PulseFlow_SDLC_Intelligence.exe + .zip
npm.cmd run build
python packaging\build_exe.py
```
