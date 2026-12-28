# Mr. Robot · Workflow reference

[← Back to product overview](../README.md) · [English](./WORKFLOWS.md) · [Polski](./WORKFLOWS.pl.md) · [Русский](./WORKFLOWS.ru.md)

Detailed reference for the available modules, planning rules, Bridge setup, installation, architecture and data handling. Features and export formats depend on the selected module.

---

## The workspace

<a name="mr-kpi"></a>

### 01 / KPI · Performance & people

Analyze employee productivity without manually rebuilding Excel formulas for each report. Process-specific views retain their own calculation rules and norm thresholds.

| Tool | What it provides |
|:---|:---|
| **Audyt** | KPI and INFO analysis of audit activity |
| **Scalanie / Pick** | Process results, norms and employee comparisons |
| **Rozkładanie** | Storage performance and process-specific classifications |
| **NADWE / VAS** | Quantity, time in hours and items per hour, presented separately for both processes |
| **Dec Oversell** | DecScal only: total items, hours and items/hour |
| **Statistics** | Target attainment, average and median, item/time totals, neutral target groups |
| **Pracownicy** | Employee directory, training registry, profile and schedule information from imported files |

Depending on the view, you can filter groups, shifts and dates, adjust saved norms, open linked employee profiles and export or print reports. **Mr. Bot / Intelligence** explains supported figures and rules inside the application.

<a name="mr-obsada"></a>

### 02 / Obsada · Workforce planning

**Obsada is a complete operational workflow, not just a staffing table.** It uses a locally maintained planning database, with controlled XLSX exchange between colleagues. The unused SharePoint / STAN connection is no longer part of the active workflow.

| Workspace | Purpose |
|:---|:---|
| **Rozstawienie** | View assignments for a selected date and hour, including overlapping teams |
| **Planowanie** | Assign people to processes hour by hour; manage teams, shifts, late arrivals and early departures |
| **Plan na jutro** | Prepare a next-day roster with team and absence sections; export to Excel or print |
| **Umiejętności** | Compare process knowledge across today’s teams, a selected team or all loaded rosters; export to Excel |
| **Historia** | Review local and imported records and inspect discrepancies |
| **Intelligence** | Compare working hours and days across employees, teams and selected processes |

**Planning in practice**

- Shifts can overlap and cross midnight; employees may move between processes during the same shift.
- Saved teams and functional roles are managed separately from individual hourly assignments.
- Several independent teams may use **the same shift hours**. Each team retains a separate name and member list; existing hourly assignments continue to be associated with employees and their time slots.
- Past hours can be corrected in the local plan. Completed hours are taken into account by the history logic.
- Tomorrow's plan respects selected employees and processes, with separate sections for each chosen team and for `WOLNY` / `URLOP` when included.

**Skills-based planning**

In Umiejętności, select the processes and roster you want to compare. Knowledge is recorded as knows / does not know, based on completed work history with manual corrections available. In Planowanie, selecting a worker reveals up to three quick process recommendations based on the previous assignment, recent history and known skills; expand More processes for the rest. Selecting a suggestion assigns the worker through the existing manual assignment workflow.

**Intelligence in practice**

Choose a **week, month or custom date range**, then select employees or saved teams. Filter by **one or several processes**: cards show only those processes, add their hours and count a day worked on two selected processes only once. **Ostatnia / Poprzednia** instead show the last two completed workdays across *all* processes, independently of the analysis filter. Absence-day indicators remain separate.

**Exchange local databases safely**

The **Przekaż koledze / Odbierz od kolegi** workflow exchanges XLSX files between colleagues. A preview identifies new entries and conflicts. Keep your local record, choose your colleague's record per conflict, or apply **Dane kolegi dla wszystkich** and then adjust individual choices. Before a merge, the app attempts to preserve a local backup and the received file in `Backup` and `Import`. This requires access to the configured folder; if access is lost, reconnect it before merging. Review any discrepancies between imported history and local assignments.

> [!IMPORTANT]
> The local database and exported XLSX files are separate copies. Back up your work before major merges, and update the app on both colleagues’ devices before exchanging files containing multiple teams per shift.

<a name="mr-rs"></a>

### 03 / RS · Totes, SKU and audits

Turn large MP/RS datasets into actionable stock locations and audit results.

- **Tote Finder:** match MP/RS records by supported SKU/EAN and shelf information to locate matching totes and quantities.
- **AUDYT GEEK / RET:** analyze stocktake records, exceptions and grouped audit results.
- **Scalanie Geek:** group SKU records and identify totes with small quantities using adjustable thresholds.
- **Operational outputs:** filters, selectable results, clipboard-ready tables and supported XLSX exports.

<a name="mr-mp"></a>

### 04 / MP · Location operations

Work with the location data behind audits, closures and inventory checks.

| Tool | Focus |
|:---|:---|
| **AL_AUDYT** | Audit results and INFO classification |
| **FORMATKA_59** | Dedicated quality-check workflow |
| **GODZINY_MDT** | Time-based MDT and location analysis |
| **STOCK** | Shelf closures by selected hours, operators and repeated events |
| **Scalanie** | Location selection and result exports |
| **Konsolidacja** | Identification of candidate locations for consolidation |

Location filters cover relevant `MP1 / MP2 / MP3` cases where supported. Some tools deliberately use different rules: **FORMATKA_59**, for example, has its own MP2-specific treatment. The application does not apply one blanket rule to every report.

<a name="mr-tools"></a>

### 05 / Inne · Everyday utilities

| Tool | Purpose |
|:---|:---|
| **Analiza przestojów** | Investigate qualifying downtime intervals and related employee records |
| **ARTLTT** | Produce operational LTT CSV files from product names |
| **Kreseczki** | Generate and print Code 128 barcodes locally |

<a name="mr-bot"></a>

## Mr. Bot · The in-app assistant

Mr. Bot is Mr. Robot's **built-in, animated assistant**, not a separate web service. It offers contextual guidance around supported app functions, warehouse terminology and report interpretation, with an offline dialogue and documentation library available in **PL, RU, EN and UK**.

| Part | What it does |
|:---|:---|
| **Ask Mr. Bot** | Answer supported questions about navigating modules, importing reports, filters and common workflows |
| **Knowledge & guides** | Explain documented calculations, processes and where to find tools in the app |
| **Animated companion** | React to actions such as loading, processing, completing, copying and errors with visual states |
| **Intelligence features** | Provide contextual explanations alongside supported KPI, RS, MP and STOCK views; Obsada Intelligence separately summarizes recorded staff history |

> [!NOTE]
> Mr. Bot's offline answers use predefined knowledge and dialogue rules. It is **not a cloud AI chatbot**, does not independently browse corporate systems, and should not be treated as a source of new report figures without loaded data.

<a name="mr-bridge"></a>

## Integrations · Mr. Robot Bridge

Bridge is an **optional Edge / Chrome extension**, currently **v0.3.29** in this repository. OpenReports obtains authorized WMS reports for local Excel analysis; the local Obsada folder is configured separately in Mr. Robot settings.

| Connection | What happens | What it does **not** do |
|:---|:---|:---|
| **OpenReports** | Requests supported WMS reports and downloads XLSX files for local processing | Bypass WMS access, store a login password or replace module calculations |
| **Folder MrRobot** | Local folder for Obsada database backups and exchange | It is not a SharePoint connection or an OpenReports access grant |

<a name="mr-architecture-reference"></a>

```mermaid
flowchart TB
    hosting["GitHub Pages"]
    subgraph source["OPERATIONAL DATA SOURCES"]
        reports["Authorized WMS reports<br/>OpenReports"] --> bridge["Optional Bridge"]
        manual["Manual import<br/>XLSX / CSV"]
        database[("Folder MrRobot<br/>Local Obsada XLSX database")]
    end
    subgraph browser["Browser / PWA · Vue 3 / JavaScript · Service Worker"]
        subgraph work["LOCAL WORKSPACE"]
            processing["Report processing<br/>SheetJS · Web Workers"] --> results["Operational modules<br/>KPI · RS · MP · Inne"]
            planning["Obsada<br/>Planning · staffing · history"]
            storage[("Browser storage<br/>IndexedDB · local data")]
            processing <--> storage
            planning <--> storage
            bot["MR. BOT<br/>Offline guides · explanations"]
        end
        subgraph profiles["BROWSER / PWA · PROFILE CHOICE"]
            localprofile["Local / guest<br/>No cloud account"]
            cloudprofile["Cloud account<br/>Optional sign-in"] --> client["Cloud account client<br/>Name / role · standard avatar · theme · language<br/>Session management · synchronization"]
        end
    end
    hosting --> browser
    bridge --> processing
    manual --> processing
    database <--> planning
    results --> exports["Supported exports<br/>Excel / CSV / printing · depending on module"]
    planning --> exports
    subgraph supabase["SUPABASE · CLOUD SERVICES · Account data only"]
        auth["Supabase Auth<br/>Email / password · signup code<br/>Recovery · account security"]
        postgres[("PostgreSQL via API<br/>Profile data · preferences<br/>Device sessions · last activity")]
    end
    client <-->|"HTTPS · Supabase JS"| auth
    client <-->|"HTTPS · Supabase JS"| postgres
    classDef cloud fill:#DDF5E7,stroke:#49966B,color:#163C29,stroke-width:1.5px;
    class cloudprofile,client,auth,postgres cloud;
```

**How to read the diagram:** The application is local-first. The left branch handles authorized WMS reports, manual imports, Obsada databases, local processing and exports. The right branch handles optional cloud authentication, profile preferences and device-session metadata via Supabase; it does not upload operational reports, employee records, photos or backups. Local profiles and guest mode do not require a cloud account. The diagram does not imply live WMS synchronization; exports depend on the module.

**Set up the extension**

1. Download the [Bridge v0.3.29 archive](../downloads/OpenReports-Bridge-v0.3.29.zip) and extract it.
2. Open `edge://extensions` or `chrome://extensions`, enable **Developer mode** and choose **Load unpacked**. Select the extracted extension folder containing `manifest.json`.
3. In Mr. Robot, open **Ustawienia → Bridge** and configure access and download folders.
4. Select **Folder MrRobot** separately in the Bridge settings if you want to save or exchange the local Obsada database.

**Source:** [extension/openreports-bridge/](../extension/openreports-bridge/) · **Version:** `0.3.29` · **Note:** unpacked extensions are updated manually; organizational browser policies may restrict installation.

## Installation

**[Open the live application](https://horkiroman4408-cyber.github.io/Mr.-Robot-App/)**, or install it as a PWA:

| Platform | Installation |
|:---|:---|
| **Windows / macOS** | Edge / Chrome → browser's **Install app** action |
| **Android** | Chrome menu → **Install app** (where available) |
| **iPhone** | Safari → **Share** → **Add to Home Screen** |

The first visit requires an internet connection to cache the app. Previously cached local features may then run offline. **Fresh WMS reports and application updates still need network access.** Browser storage is not a substitute for a backed-up XLSX file.

## Architecture · Local-first by design

The application combines **Vue 3**, browser-based XLSX processing with **SheetJS**, module-specific **Web Workers**, persistent **IndexedDB** data and an installable **Service Worker** shell. Bridge remains separate from the local calculations.

```text
Mr.-Robot-App/
├── index.html                         Vue application shell
├── css/                               App and module styles
├── js/
│   ├── app.js                         Main application state
│   ├── obsada-planner.js              Staff plans, local base, XLSX export
│   ├── obsada-team-intelligence.js    Hour and workday summaries
│   ├── obsada-merge.js                Database merge rules
│   ├── obsada-unified-history.js      Reconciled history
│   ├── changelog.js                   In-app "What's New"
│   └── workers/                       Report-processing workers
├── extension/openreports-bridge/      Optional browser extension
├── downloads/                         Release archives
├── tests/                             Project tests
├── manifest.webmanifest               PWA metadata
└── sw.js                              Caching and updates
```


## Data, privacy & operational boundaries

- Workbook analysis runs in the browser. Files you choose to export or connect to permitted systems follow those explicit actions.
- Local data may persist in IndexedDB and an authorized local folder. Clearing browser storage or losing folder access may affect availability; keep your own backups.
- Bridge actions require access to the underlying systems. Mr. Robot does not grant additional permissions.
- Use anonymized samples in public bug reports. Do **not** upload real employee records or confidential company reports to public issues.
- The tool supports operational work; it is not the authoritative WMS, HR or payroll system.

[← Back to product overview](../README.md)
