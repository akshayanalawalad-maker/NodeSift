import { hydrateIncidentsFromServer, NetSentinelStore } from "./data-store.js";

const severityColors = {
  Critical: "#ff3b4f",
  High: "#ff813d",
  Medium: "#f5bd4f",
  Low: "#36c98f"
};

let activeWorkspace = null;
let activeRows = null;

export async function addTrafficIncident(sample) {
  try {
    await NetSentinelStore.addIncident({
      title: "Simulated Traffic Anomaly",
      source: sample.packet?.source || "Unknown",
      protocol: sample.packet?.protocol || "Unknown",
      severity: "High",
      category: "Traffic Anomaly"
    });
  } catch (error) {
    console.error("Could not save detected incident:", error);
  }
}

function refreshActiveView() {
  if (!activeWorkspace?.isConnected || activeWorkspace.querySelector("#ns-incident-rows") !== activeRows) {
    return;
  }

  const query = activeWorkspace.querySelector("#ns-search").value.trim().toLowerCase();
  const severity = activeWorkspace.querySelector("#ns-severity-filter").value;
  const status = activeWorkspace.querySelector("#ns-status-filter").value;
  const filtered = NetSentinelStore.incidents.filter(item =>
    [item.id, item.title, item.source, item.protocol, item.category, item.severity, item.status]
      .some(value => value.toLowerCase().includes(query)) &&
    (severity === "All" || item.severity === severity) &&
    (status === "All" || item.status === status)
  );

  activeRows.innerHTML = filtered.length ? filtered.map(item => `
    <tr>
      <td><strong>${item.id}</strong><br><span>${item.time}</span></td>
      <td><strong>${item.title}</strong><br><span>${item.category}</span></td>
      <td>${item.source}</td><td>${item.protocol}</td>
      <td><b class="severity-badge" style="color:${severityColors[item.severity]}">${item.severity.toUpperCase()}</b></td>
      <td>${item.status === "Active"
        ? item.dbId != null
          ? `<button type="button" data-resolve="${item.dbId}">Resolve</button>`
          : "Not in database"
        : "Resolved"}</td>
    </tr>
  `).join("") : '<tr><td colspan="6" class="empty">No incidents match your filters.</td></tr>';

  const active = NetSentinelStore.incidents.filter(item => item.status === "Active");
  activeWorkspace.querySelector("#ns-active").textContent = active.length;
  activeWorkspace.querySelector("#ns-critical").textContent = active.filter(item => item.severity === "Critical").length;
  activeWorkspace.querySelector("#ns-high").textContent = active.filter(item => item.severity === "High").length;
  activeWorkspace.querySelector("#ns-resolved").textContent = NetSentinelStore.incidents.length - active.length;

  const counts = ["Critical", "High", "Medium", "Low"].map(level =>
    active.filter(item => item.severity === level).length
  );
  const max = Math.max(1, ...counts);
  activeWorkspace.querySelector("#ns-severity").innerHTML = ["Critical", "High", "Medium", "Low"]
    .map((level, index) => `
      <div class="severity-row"><span>${level}</span><div class="severity-track">
        <i style="width:${counts[index] / max * 100}%;background:${severityColors[level]}"></i>
      </div><strong>${counts[index]}</strong></div>
    `).join("");
}

NetSentinelStore.subscribe(type => {
  if (["incident-added", "incident-updated", "incidents-reset"].includes(type)) {
    refreshActiveView();
  }
});

export function renderThreatDetection(workspace) {
  workspace.innerHTML = `
    <section class="threat-module">
      <header class="threat-heading">
        <div><p class="eyebrow">NETSENTINEL / SECURITY OPERATIONS</p>
          <h2>Threat Intelligence Center</h2>
          <p>Security incidents, anomaly monitoring and response management.</p></div>
        <span class="threat-status">DEMO MONITORING</span>
      </header>
      <div class="threat-metrics">
        <article><span>Active incidents</span><strong id="ns-active">0</strong></article>
        <article><span>Critical alerts</span><strong id="ns-critical">0</strong></article>
        <article><span>High severity</span><strong id="ns-high">0</strong></article>
        <article><span>Resolved</span><strong id="ns-resolved">0</strong></article>
      </div>
      <section class="panel severity-panel">
        <h3>Severity Breakdown</h3>
        <div id="ns-severity" class="severity-list"></div>
      </section>
      <section class="panel threat-panel">
        <div class="panel-heading"><div><h3>Security Incidents</h3>
          <p>Sample detections and traffic anomalies from the simulator.</p></div>
          <button id="ns-reset" type="button">Reload from database</button></div>
        <div class="threat-filters">
          <input id="ns-search" type="search" placeholder="Search incident, ID, IP or protocol..." aria-label="Search incidents">
          <select id="ns-severity-filter" aria-label="Filter by severity">
            <option>All</option><option>Critical</option><option>High</option><option>Medium</option><option>Low</option>
          </select>
          <select id="ns-status-filter" aria-label="Filter by status">
            <option>All</option><option>Active</option><option>Resolved</option>
          </select>
        </div>
        <div class="table-wrapper"><table><thead><tr>
          <th>Incident</th><th>Detection</th><th>Source IP</th><th>Protocol</th><th>Severity</th><th>Status / Action</th>
        </tr></thead><tbody id="ns-incident-rows"></tbody></table></div>
        <p class="threat-footnote">Demo records use documentation-only IP ranges. No live attack has been detected.</p>
      </section>
    </section>
  `;

  activeWorkspace = workspace;
  activeRows = workspace.querySelector("#ns-incident-rows");
  const search = workspace.querySelector("#ns-search");
  const severity = workspace.querySelector("#ns-severity-filter");
  const status = workspace.querySelector("#ns-status-filter");

  search.addEventListener("input", refreshActiveView);
  severity.addEventListener("change", refreshActiveView);
  status.addEventListener("change", refreshActiveView);
  activeRows.addEventListener("click", async event => {
    const button = event.target.closest("[data-resolve]");
    if (!button) return;

    button.disabled = true;

    const resolved = await NetSentinelStore.resolveIncident(button.dataset.resolve);
    if (resolved) return;

    button.disabled = false;
    alert("Could not resolve the incident. Check Flask and try again.");
  });
  workspace.querySelector("#ns-reset").addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    const loaded = await hydrateIncidentsFromServer();
    button.disabled = false;
    if (!loaded) {
      alert("Could not reload incidents from the database. Check Flask and try again.");
      return;
    }

    search.value = "";
    severity.value = "All";
    status.value = "All";
    refreshActiveView();
  });

  refreshActiveView();
}