<p align="center">
  <img src="./docs/media/mr-robot-cover.png" alt="Mr. Robot — Warehouse Operations Workspace; conceptual artwork of a modern logistics warehouse" width="1100" />
</p>

<h1 align="center">Warehouse operations. One workspace.</h1>
<p align="center">Mr. Robot turns permitted Excel and WMS exports into productivity analysis, hourly staffing plans, inventory checks and operational reports. It runs as an installable, local-first PWA with optional cloud accounts and shared Obsada.</p>

<p align="center"><a href="https://horkiroman4408-cyber.github.io/Mr.-Robot-App/"><b>Launch Mr. Robot</b></a> · <a href="#mr-start">Quick start</a> · <a href="#mr-workspace">Explore modules</a> · <a href="#mr-cloud">Cloud accounts</a> · <a href="#mr-shared-obsada">Shared Obsada & collaboration</a> · <a href="#mr-architecture">Architecture</a> · <a href="#mr-documentation">Documentation</a></p>
<p align="center"><b>English</b> · <a href="./README.pl.md">Polski</a> · <a href="./README.ru.md">Русский</a></p>

<p align="center">
  <img alt="Version 4.2.2" src="./docs/media/badges/version.svg">
  <img alt="Installable PWA" src="./docs/media/badges/pwa.svg">
  <img alt="Local-first" src="./docs/media/badges/local-first.svg">
  <img alt="Four interface languages" src="./docs/media/badges/languages.svg">
</p>

<p align="center"><sub>Conceptual cover artwork · not an image of a real facility or a software screenshot.</sub></p>

---

## New in 4.2.2 · 2 January 2027

- **Roster period:** KPI → Rosters. Set the month and year or use the month arrows; the current period appears on the button. The period applies to SINSAY and MOHITO rosters.
- **Employee profile → Processes:** an authorized cloud account reads published assignments from shared Obsada, without opening the planner or writing to the database. Guest/local profiles use local planning data. A roster is still needed for the employee schedule; a planned assignment is not proof of attendance.
- **Interface:** compact source and refresh indicator, centered empty table states, and a HUB description reflecting local reports and shared collaboration.

---

<a name="mr-start"></a>

## Quick start

1. **Open** the [application](https://horkiroman4408-cyber.github.io/Mr.-Robot-App/) in your browser. Choose a cloud account, a local profile or guest mode. Installation is optional.
2. **Choose** a module and import a permitted XLSX/CSV report or, for supported WMS reports, use the optional Bridge. In Obsada, open a local database or the shared database if your cloud account has been approved.
3. **Work** with the results: adjust filters and norms, inspect details, plan assignments, then export or print where supported.

> [!TIP]
> You can explore the application without connecting to a WMS. Use anonymized or synthetic files when demonstrating it.

## Built for the warehouse workday

Operational information rarely arrives in a single place: KPI workbooks, shift schedules and WMS exports serve different purposes. Mr. Robot keeps the calculation rules of each process intact while bringing these workflows into a consistent interface.

| Situation | Workflow in Mr. Robot | Useful output |
|:---|:---|:---|
| A shift has just finished | Open KPI → select the process and reporting scope → review norms and results | Productivity overview, individual records, supported Excel/print reports |
| People need to be assigned | Open Obsada → select the date and teams → plan hourly assignments | Current staffing, next-day plan and historical analysis |
| An item or location needs checking | Open RS or MP → match inventory records, shelf information and audit or stock events | Filtered candidates, exceptions, copy-ready or exportable results |
| A routine report is needed again | Import a workbook manually or request a supported report through Bridge | Repeatable local analysis without rebuilding the same formulas |

The goal is not to replace the WMS or HR system, but to make the data that is already available easier to use during everyday operations.

<a name="mr-workspace"></a>

## The workspace

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>KPI · Performance</h3>
      <p>Process-specific norms and productivity, searchable employees, neutral statistics and explainable calculations.</p>
      <p><b>Audyt · Scalanie · Rozkładanie · NADWE · VAS · Dec Oversell</b></p>
      <a href="./docs/WORKFLOWS.md#mr-kpi">Explore KPI →</a>
    </td>
    <td width="50%" valign="top">
      <h3>Obsada · Workforce planning</h3>
      <p>Hourly assignments, overlapping teams, competency matrix, smart rotation and hourly staffing recommendations, tomorrow’s plan and local database exchange or shared cloud mode.</p>
      <p><b>Rozstawienie · Planowanie · Plan na jutro · Umiejętności · Analiza</b></p>
      <a href="./docs/WORKFLOWS.md#mr-obsada">Explore Obsada →</a>
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>RS · Totes &amp; audits</h3>
      <p>Find matching totes by SKU/EAN, analyze RET audits and identify small-quantity totes for merging with adjustable rules.</p>
      <p><b>Tote Finder · Audyt Geek · Scalanie Geek</b></p>
      <a href="./docs/WORKFLOWS.md#mr-rs">Explore RS →</a>
    </td>
    <td valign="top">
      <h3>MP · Location operations</h3>
      <p>Analyze locations, time-based events, shelf closures, audits, consolidation and operational exports.</p>
      <p><b>FORMATKA_59 · GODZINY_MDT · STOCK · Konsolidacja</b></p>
      <a href="./docs/WORKFLOWS.md#mr-mp">Explore MP →</a>
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>Inne · Everyday tools</h3>
      <p>Investigate downtime, prepare LTT CSV files and generate printable Code 128 barcodes locally.</p>
      <p><b>Analiza przestojów · ARTLTT · Kreseczki</b></p>
      <a href="./docs/WORKFLOWS.md#mr-tools">Explore tools →</a>
    </td>
    <td valign="top">
      <h3>Mr. Bot · Intelligence</h3>
      <p>Contextual guides, explanations of supported calculations and an animated in-app companion.</p>
      <p><b>Offline knowledge · PL / RU / EN / UK</b></p>
      <a href="./docs/WORKFLOWS.md#mr-bot">Explore Mr. Bot →</a>
    </td>
  </tr>
</table>

### A few details that matter

- **KPI:** NADWE and VAS share their source report but retain independent filters and norms. Dec Oversell uses only DecScal records, including time on rows with no item quantity.
- **Obsada:** multiple teams can share shift hours, including shifts that cross midnight. Local XLSX exchange previews conflicts rather than silently overwriting records.
- **Intelligence:** supported figures link to context and calculation rules. Mr. Bot uses predefined offline knowledge, not a cloud AI service.

---

<a name="mr-cloud"></a>

## Mr. Robot · Cloud accounts

Mr. Robot offers optional accounts built on **Supabase Auth and PostgreSQL**, plus an independently authorized shared Obsada workspace.

| Cloud account | Local profile | Guest mode |
|:---|:---|:---|
| Email and password; verify signup with an emailed code. | No email or password; stored on this device. | Work without a saved personal profile. |
| Synchronizes profile details, standard avatar, theme and language between devices. | Personal settings remain on this browser/device. | No account synchronization. |

- Sign in on a computer or phone with the same account. Automatic sign-in is optional; the profile chooser remains available.
- Manage password, email, account deletion and other sessions in **Settings → My profile → Cloud account**. Removing a saved account from a device is not account deletion.
- **Mr. Robot Bridge** shows the Supabase account connection status separately from OpenReports and Folder MrRobot.
- Device entries represent browser/PWA sessions and recent activity, not a precise live device tracker.
- **Profile synchronization covers account information and preferences.** Shared Obsada is a separate, permission-controlled service. Other Excel reports, WMS inputs, custom photos and Bridge files remain local.
- MR. BOT includes account-related guides and answers in all four interface languages.

Cloud authentication and synchronization require a network connection. Local tools remain available as before; email delivery depends on the mail provider.

---

<a name="mr-shared-obsada"></a>

## Shared Obsada & collaboration

The same Obsada planning, history, teams, skills and staffing tools can work against either a local XLSX database or a shared cloud workbook. Local and cloud modes are independent.

- **Access:** verified cloud accounts need explicit approval. The owner manages permissions in Mr. Robot Admin, including granting and revoking access, registered users, sessions, last workbook update and an access-change log.
- **Shared workbook:** authorized users open the same versioned XLSX database. Initialize only an empty cloud database with a permitted file; do not reimport the workbook at each login.
- **Synchronization:** Supabase publishes an atomic revision. Other clients receive changes via Realtime with a polling fallback. The full XLSX is stored privately; receivers can use SHA-256-verified byte deltas, with full-file fallback when necessary. Conflicts preserve the pending draft and prevent silent overwrites.
- **Revision control:** Identical assignments retain their timestamps; unchanged workbook bytes or unchanged app-generated data are not republished. A revision counts a committed workbook publication, not an app release or an individual hour.
- **Performance:** Shared XLSX parsing runs in a Web Worker when available; the main thread handles the UI.
- **Recovery:** the cloud retains the latest 10 committed versions and daily checkpoints for the last 7 days, subject to cleanup. Local copies and manual backups remain available.
- **Version history:** Settings → Data and backups → Cloud versions; the Activity history button on the shared Obsada database card shows committed assignment changes. The global bell opens recent colleague activity and system notifications, with in-app banners and individual event details. Process history is under Analysis → Process history. Members can compare available revisions and download their exact XLSX. The owner can compare with the current revision and restore a historical copy as a new revision. Unpublished drafts and revision conflicts block restoration. Browser files, the local Obsada database and disk backups stay separate.
- **Notifications and navigation:** Colleagues, bell and profile are consistently in the top-right corner. Click an in-app banner or notification to view that event, with consecutive identical assignment hours grouped. Read status is device-local. The unified notification center also receives app messages: errors, warnings, imports, exports, copying and saves. Search and type filters, repeat grouping, clearing read events, reasons and recommended actions. Local history retains up to 100 safe events for 7 days per profile; full messages remain in the current session only. The full activity log remains in Obsada; the center shows individual events. Errors that require correction remain visible in forms. Modules provide explicit operation types and statuses rather than inferring them from message text. Report results show the filename and actual counts; audit discrepancies are not app failures. Technical details are available for errors and warnings.
- **Colleagues:** approved members see names, avatars, online status, current module and last seen; the last signal is kept up to 7 days. Presence refreshes around every 30 seconds; offline appears around 90 seconds after the last signal, plus refresh delay. No file contents or navigation history are shared by presence. The app informs users when participating; there is no hide-activity toggle.

Shared mode requires an internet connection and access to the authorized workspace. Local reports and tools remain available independently. Cloud access is not WMS access.

<a name="mr-architecture"></a>

## Architecture

Local-first tools with optional cloud identity and a permission-controlled shared Obsada workbook. Manual report import works independently of Bridge.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/architecture-en-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/architecture-en.png">
    <img src="./docs/media/architecture-en.png" width="1000" alt="Mr. Robot architecture — local tools, shared Obsada and Supabase">
  </picture>
</p>

[Editable architecture diagram (Mermaid)](./docs/WORKFLOWS.md#mr-architecture-reference)

| Layer | Implementation |
|:---|:---|
| User interface | Vue 3, HTML, CSS and JavaScript |
| Data processing | SheetJS for workbooks; Web Workers for supported report parsing |
| Local persistence | IndexedDB, local preferences and the configured Obsada XLSX folder |
| Cloud identity and profile sync | Supabase Auth and PostgreSQL |
| Shared Obsada and team collaboration | Supabase PostgreSQL (revision, access, presence) and private Storage (XLSX snapshots); verified deltas and Realtime / polling |
| Distribution | GitHub Pages, Web App Manifest and Service Worker |
| Integration | Separate, optional OpenReports Bridge browser extension |

[Developer guide (RU)](./DEVELOPMENT.md) · [Processing workers](./js/workers/) · [Bridge source](./extension/openreports-bridge/) · [Regression tests](./tests/)

The diagram distinguishes local report processing, local or shared Obsada, and cloud identity. Only the authorized shared workbook is published to private Storage; no live WMS synchronization is implied.

## Optional integrations

**OpenReports Bridge v0.3.29** (Edge / Chrome) obtains supported authorized reports for local Excel analysis. It does not grant access to WMS, store login passwords or replace process calculations.

**Folder MrRobot** is configured separately for local Obsada backup and database exchange. This is not an active SharePoint synchronization.

[Download Bridge v0.3.29](./downloads/OpenReports-Bridge-v0.3.29.zip) · [Setup & permissions](./docs/WORKFLOWS.md#mr-bridge)

---

## Installation

The browser version can be used directly, or installed as a PWA.

| Platform | Install |
|:---|:---|
| Windows / macOS | Edge or Chrome → Install app |
| Android | Chrome menu → Install app (where available) |
| iPhone / iPad | Safari → Share → Add to Home Screen |

The first visit requires a network connection. Previously cached tools and saved local data can work offline; fresh WMS reports and updates require connectivity. The interface supports Polish, Russian, English and Ukrainian, plus six visual themes.

## Data and privacy

- Supabase handles cloud authentication, profile preferences, account sessions, the explicitly shared Obsada workbook and team presence. Other operational reports and personal photos are not uploaded by profile synchronization.

- Workbook analysis runs in the browser; exported files and permitted connections are explicit user actions.
- Local reports, preferences and planning records may persist in browser storage. Keep backups before clearing storage or exchanging planning databases.
- Access to WMS and local folders remains subject to existing permissions.
- Use anonymized examples in public issues. Never publish real staff records or confidential warehouse workbooks.
- Mr. Robot is a workflow aid, not the authoritative WMS, HR or payroll system.

<a name="mr-documentation"></a>

## Documentation

| Resource | Purpose |
|:---|:---|
| [Workflow reference](./docs/WORKFLOWS.md) | Detailed module catalogue, Obsada rules, report formats, Intelligence and operating boundaries |
| [Bridge installation](./docs/WORKFLOWS.md#mr-bridge) | Supported connection, permissions and local database folder |
| [Developer guide (RU)](./DEVELOPMENT.md) | Code organization and maintenance |
| [In-app changelog](./js/changelog.js) | Version history and release details |
| [GitHub Issues](https://github.com/horkiroman4408-cyber/Mr.-Robot-App/issues) | Reproducible bugs and feature suggestions |

---

## Project, credits & rights

Created and maintained by **Raman Horki**. Contributions, feedback and reproducible bug reports are welcome through [GitHub Issues](https://github.com/horkiroman4408-cyber/Mr.-Robot-App/issues).

**License:** [Mr. Robot Personal & Workplace Use License](./LICENSE.en.md) ([Polski](./LICENSE.pl.md) · [Русский](./LICENSE.ru.md) · [Українська](./LICENSE.uk.md)). The official application may be used free of charge for personal and internal workplace tasks, including in other organizations. Modification of the original source code, including for private or internal use, is not permitted without separate authorization, except as independently allowed by law or third-party licenses. Publishing, selling or distributing other versions also requires separate rights or permission. This is **not an open-source license**. [Third-party notices](./THIRD_PARTY_NOTICES.md) continue to apply, and the grant only covers materials the licensor is entitled to license.

---
<div align="center">
  <sub>© 2026 Raman Horki</sub>
</div>
