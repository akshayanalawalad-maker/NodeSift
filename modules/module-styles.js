const style = document.createElement("style");
style.textContent = `
  .module-workspace { min-width: 0; }
  .settings-page { display: grid; gap: 16px; max-width: 860px; padding-bottom: 24px; }
  .settings-heading { margin-bottom: 2px; }
  .settings-heading p, .settings-card-heading p, .settings-row p { color: var(--muted); }
  .settings-card { overflow: hidden; background: var(--panel); border: 1px solid var(--border); border-top: 3px solid var(--red); border-radius: 9px; }
  .settings-card-heading { padding: 18px 20px; background: var(--red-dark); border-bottom: 1px solid var(--border); }
  .settings-card-heading h3 { margin: 0 0 4px; color: var(--red); }
  .settings-row { display: flex; justify-content: space-between; align-items: center; gap: 18px; min-height: 68px; padding: 14px 20px; border-bottom: 1px solid var(--border); }
  .settings-row:last-child { border-bottom: 0; }
  .settings-row p { margin-top: 3px; font-size: 12px; }
  .settings-action, .settings-theme { flex: 0 0 auto; padding: 9px 12px; color: var(--text); background: var(--background); border: 1px solid var(--border); border-radius: 6px; }
  .settings-action:hover { border-color: var(--red); }
  .module-workspace .settings-card button:not(.primary-button) { color: var(--text); background: var(--background); border-color: var(--border); }
  .settings-status { padding: 5px 9px; color: #16834f; background: #e4f6ed; border-radius: 999px; font-size: 12px; font-weight: 700; }
  .module-workspace h2 { margin-bottom: 6px; }
  .module-workspace h3 { margin-bottom: 12px; }
  .module-workspace .packet-filters,
  .module-workspace .threat-filters,
  .module-workspace .traffic-metrics { display: flex; flex-wrap: wrap; gap: 10px; margin: 16px 0; }
  .module-workspace .packet-filters button,
  .module-workspace button:not(.primary-button) { padding: 8px 12px; color: var(--text); background: #25232e; border: 1px solid #403b49; border-radius: 6px; }
  .module-workspace input,
  .module-workspace select { min-width: 0; padding: 10px 12px; color: var(--text); background: #111119; border: 1px solid var(--border); border-radius: 6px; }
  .module-workspace #packet-search-box { width: min(100%, 420px); margin: 14px 0 4px; }
  .module-workspace #packet-details { margin-top: 16px; padding: 16px; border: 1px solid var(--border); border-radius: 8px; }
  .module-workspace #packet-details p { margin-top: 5px; }
  .module-workspace .traffic-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .module-workspace .traffic-metrics .stat-card { padding: 16px; }
  .module-workspace .traffic-analysis-panel,
  .module-workspace .protocol-panel,
  .module-workspace .threat-panel { margin: 16px 0; padding: 18px; }
  .module-workspace #traffic-activity-chart { display: block; width: 100%; }
  .module-workspace .protocol-share { display: grid; grid-template-columns: 50px minmax(40px, 1fr) 44px; gap: 12px; align-items: center; margin: 12px 0; }
  .module-workspace .protocol-share > div,
  .module-workspace .severity-track { height: 8px; overflow: hidden; background: #30303b; border-radius: 5px; }
  .module-workspace .protocol-share i,
  .module-workspace .severity-track i { display: block; height: 100%; background: var(--red); border-radius: inherit; }
  .module-workspace .threat-heading { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; margin-bottom: 16px; padding: 22px; border: 1px solid #34303d; border-radius: 8px; background: linear-gradient(120deg, #271a20, #19191f 65%); }
  .module-workspace .threat-heading h2 { margin: 6px 0; font-size: 24px; }
  .module-workspace .threat-heading .eyebrow { color: #ff6674; font-weight: 700; }
  .module-workspace .threat-status { padding: 7px 10px; color: #70e5ae; background: #142c25; border: 1px solid #315b4b; border-radius: 5px; font-size: 11px; font-weight: 700; }
  .module-workspace .threat-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 16px; }
  .module-workspace .threat-metrics article { min-width: 0; padding: 14px; background: var(--panel); border: 1px solid var(--border); border-radius: 8px; }
  .module-workspace .threat-metrics span { display: block; color: var(--muted); font-size: 12px; }
  .module-workspace .threat-metrics strong { display: block; margin-top: 8px; font-size: 25px; }
  .module-workspace .severity-panel { margin: 0 0 16px; padding: 18px; }
  .module-workspace .severity-list { display: grid; gap: 12px; }
  .module-workspace .severity-row { display: grid; grid-template-columns: 80px minmax(40px, 1fr) 24px; gap: 10px; align-items: center; font-size: 12px; }
  .module-workspace .threat-filters input { flex: 1 1 220px; }
  .module-workspace .threat-filters select { flex: 0 1 150px; }
  .module-workspace .threat-panel .panel-heading { flex-wrap: wrap; }
  .module-workspace .threat-panel .panel-heading p { margin-top: 4px; }
  .module-workspace .threat-panel table { min-width: 760px; }
  .module-workspace .threat-panel td span { color: var(--muted); font-size: 11px; }
  .module-workspace .severity-badge { font-size: 10px; }
  .module-workspace .threat-footnote { margin-top: 12px; font-size: 11px; }
  .module-workspace .empty { padding: 24px; text-align: center; }
  .report-module { color: #e8eaf2; padding-bottom: 24px; }
  .print-report-header { display: none; }
  .report-module * { box-sizing: border-box; }
  .report-hero { padding: 22px; margin-bottom: 14px; border: 1px solid #3b303e; border-radius: 8px; background: linear-gradient(120deg, #271a20, #19191f 65%); }
  .report-hero .eyebrow { color: #ff7180; font-weight: 700; }
  .report-hero h2 { margin: 7px 0; }
  .report-hero #report-generated { margin-top: 8px; font-size: 11px; }
  .report-toolbar { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
  .report-toolbar button:not(.primary-button) { padding: 9px 12px; color: var(--text); background: #25232e; border: 1px solid #403b49; border-radius: 6px; }
  .report-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px; }
  .report-metrics article { min-width: 0; padding: 14px; background: var(--panel); border: 1px solid var(--border); border-radius: 8px; }
  .report-metrics span, .report-metrics small { display: block; color: var(--muted); font-size: 11px; }
  .report-metrics strong { display: block; margin: 8px 0 4px; font-size: 25px; overflow-wrap: anywhere; }
  .report-metrics .report-ready { color: #53dca0; font-size: 19px; }
  .report-layout { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
  .report-panel { min-width: 0; padding: 16px; }
  .report-protocol-row { display: grid; grid-template-columns: 50px minmax(40px, 1fr) 28px; gap: 10px; align-items: center; margin: 13px 0; font-size: 12px; }
  .report-protocol-row > div { height: 8px; overflow: hidden; background: #30303b; border-radius: 5px; }
  .report-protocol-row i { display: block; height: 100%; background: var(--red); border-radius: inherit; }
  .report-information p { margin: 10px 0 2px; font-size: 11px; }
  .report-information strong { display: block; overflow-wrap: anywhere; }
  .report-information small, .report-note { display: block; margin-top: 12px; color: var(--muted); font-size: 11px; line-height: 1.5; }
  .report-table-heading { display: flex; justify-content: space-between; gap: 10px; align-items: center; margin-bottom: 12px; }
  .report-table-heading span { color: var(--muted); font-size: 11px; }
  @media (max-width: 760px) {
    .report-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .report-layout { grid-template-columns: 1fr; }
  }
  @media print {
    body * { visibility: hidden !important; }
    #module-message, #module-message * { visibility: visible !important; }
    #module-message { position: absolute; inset: 0 auto auto 0; width: 100%; }
    .report-module { color: #171717 !important; padding: 0; }
    .print-report-header { display: block !important; margin-bottom: 20px; padding-bottom: 12px; border-bottom: 2px solid #444; break-inside: avoid; }
    .print-report-header h1 { font-size: 26px; margin-bottom: 4px; }
    .print-report-header h2 { font-size: 18px; margin-bottom: 6px; }
    .print-report-header p { font-size: 11px; margin: 4px 0; }
    .print-report-header hr { display: none; }
    a { color: #111 !important; text-decoration: none !important; }
    .report-hero, .report-metrics article, .report-panel { background: white !important; color: #171717 !important; border-color: #bbb !important; }
    .report-module p, .report-module small, .report-module .eyebrow { color: #444 !important; }
    .report-toolbar { display: none !important; }
    .report-module table { min-width: 0 !important; }
  }
  @media (max-width: 760px) {
    .module-workspace .threat-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .module-workspace .traffic-metrics { grid-template-columns: 1fr; }
  }
`;
document.head.appendChild(style);