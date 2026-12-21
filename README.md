<p align="center">
  <img src="./docs/media/mr-robot-cover.png" alt="Mr. Robot — Warehouse Operations Workspace; conceptual artwork of a modern logistics warehouse" width="1100" />
</p>

<h1 align="center">Warehouse operations. One workspace.</h1>
<p align="center">Mr. Robot turns permitted Excel and WMS exports into productivity analysis, hourly staffing plans, inventory checks and operational reports. It runs locally in the browser as an installable progressive web app.</p>

<p align="center"><a href="https://horkiroman4408-cyber.github.io/Mr.-Robot-App/"><b>Launch Mr. Robot</b></a> · <a href="#mr-start">Quick start</a> · <a href="#mr-workspace">Explore modules</a> · <a href="#mr-architecture">Architecture</a> · <a href="#mr-documentation">Documentation</a></p>
<p align="center"><b>English</b> · <a href="./README.pl.md">Polski</a> · <a href="./README.ru.md">Русский</a></p>

<p align="center">
  <img alt="Version 3.29.1" src="https://img.shields.io/badge/Version-3.29.1-365F89?style=flat-square">
  <img alt="Installable PWA" src="https://img.shields.io/badge/PWA-installable-526981?style=flat-square">
  <img alt="Local-first" src="https://img.shields.io/badge/Data-local--first-287C70?style=flat-square">
  <img alt="Four interface languages" src="https://img.shields.io/badge/PL%20%2F%20RU%20%2F%20EN%20%2F%20UK-interface-526981?style=flat-square">
</p>

<p align="center"><sub>Conceptual cover artwork · not an image of a real facility or a software screenshot.</sub></p>

---

<a name="mr-start"></a>

## Quick start

1. **Open** the [application](https://horkiroman4408-cyber.github.io/Mr.-Robot-App/) in your browser. No Mr. Robot account or separate installation is required.
2. **Choose** a module and import a permitted XLSX/CSV report or, for supported WMS reports, use the optional Bridge. Prepare or open the local planning database in Obsada.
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
      <p>Hourly assignments, overlapping teams, current staffing, tomorrow’s plan, local history and controlled database exchange.</p>
      <p><b>Planowanie · Rozstawienie · Historia · Intelligence</b></p>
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

<a name="mr-architecture"></a>

## Architecture

A local-first application with optional report acquisition. Manual import works independently of Bridge.

<p align="center">
  <img src="./docs/media/architecture-en.png" width="740" alt="Architecture: authorized reports, local processing, Obsada and supported exports" />
</p>

[Editable architecture diagram (Mermaid)](./docs/WORKFLOWS.md#mr-architecture-reference)

| Layer | Implementation |
|:---|:---|
| User interface | Vue 3, HTML, CSS and JavaScript |
| Data processing | SheetJS for workbooks; Web Workers for supported report parsing |
| Local persistence | IndexedDB, local preferences and the configured Obsada XLSX folder |
| Distribution | GitHub Pages, Web App Manifest and Service Worker |
| Integration | Separate, optional OpenReports Bridge browser extension |

[Developer guide (RU)](./DEVELOPMENT.md) · [Processing workers](./js/workers/) · [Bridge source](./extension/openreports-bridge/) · [Regression tests](./tests/)

The diagram shows possible local data paths, not live automatic synchronization. Supported exports depend on the module.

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

The first visit requires a network connection. Previously cached tools and saved local data can work offline; fresh WMS reports and updates require connectivity. The interface supports Polish, Russian, English and Ukrainian, plus four visual themes.

## Data and privacy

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

> [!NOTE]
> **v3.29.1 · 21 December 2026** — KPI workspace refinements, improved date contrast across themes and neutral, target-based statistics. NADWE and VAS are separate views; Dec Oversell is based on DecScal.

---

## Project, credits & rights

Created and maintained by **Raman Horki**. Contributions, feedback and reproducible bug reports are welcome through [GitHub Issues](https://github.com/horkiroman4408-cyber/Mr.-Robot-App/issues).

**License:** [Mr. Robot Personal & Workplace Use License](./LICENSE.en.md) ([Polski](./LICENSE.pl.md) · [Русский](./LICENSE.ru.md) · [Українська](./LICENSE.uk.md)). The official application may be used free of charge for personal and internal workplace tasks, including in other organizations. Modification of the original source code, including for private or internal use, is not permitted without separate authorization, except as independently allowed by law or third-party licenses. Publishing, selling or distributing other versions also requires separate rights or permission. This is **not an open-source license**. [Third-party notices](./THIRD_PARTY_NOTICES.md) continue to apply, and the grant only covers materials the licensor is entitled to license.

---
<div align="center">
  <sub>© 2026 Raman Horki</sub>
</div>
