import { NetSentinelStore } from "./data-store.js";

async function updateLiveDashboardCards() {
  try {
    const [summaryResponse, packetsResponse] = await Promise.all([
      fetch("/api/summary"),
      fetch("/api/packets")
    ]);

    if (!summaryResponse.ok || !packetsResponse.ok) {
      throw new Error("Could not load dashboard data");
    }

    const summary = await summaryResponse.json();
    const packetData = await packetsResponse.json();
    const packets = Array.isArray(packetData)
      ? packetData
      : (Array.isArray(packetData.packets) ? packetData.packets : []);

    const packetCount = document.getElementById("packet-count");
    if (packetCount) {
      packetCount.textContent = Number(summary.total_packets ?? packets.length).toLocaleString();
    }

    const alertCount = document.getElementById("alert-count");
    if (alertCount) {
      alertCount.textContent = Number(summary.active_incidents ?? 0).toLocaleString();
    }

    const hostCount = document.getElementById("host-count");
    if (hostCount) {
      const uniqueHosts = Number(
        summary.unique_hosts ??
        new Set(
          packets
            .map(packet => packet.source ?? packet.source_ip)
            .filter(Boolean)
        ).size
      );

      hostCount.textContent = uniqueHosts.toLocaleString();
    }

    console.log("Dashboard cards updated successfully.");
  } catch (error) {
    console.error("Dashboard update failed:", error);
  }
}

function renderDashboard() {
  const summary = NetSentinelStore.getPacketSummary();
  const bandwidth = document.getElementById("bandwidth");

  if (bandwidth) bandwidth.textContent = `${summary.bandwidth.toFixed(1)} MB/s`;

  const history = NetSentinelStore.traffic.history;
  const bars = document.querySelectorAll(".chart-bars .bar");
  bars.forEach((bar, index) => {
    const historyIndex = history.length - bars.length + index;
    if (historyIndex >= 0) bar.style.height = `${history[historyIndex]}%`;
  });

  const events = document.getElementById("security-events");
  if (!events) return;
  events.replaceChildren();

  if (NetSentinelStore.incidents.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "table-message";
    emptyMessage.textContent =
      "No saved security events yet. Start the demo to generate simulated events.";
    events.appendChild(emptyMessage);
    return;
  }

  NetSentinelStore.incidents.slice(0, 3).forEach(incident => {
    const item = document.createElement("div");
    item.className = "alert-item";

    const icon = document.createElement("span");
    icon.className = "alert-icon";
    icon.textContent = incident.status === "Resolved" ? "i" : "!";

    const details = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = incident.title;
    const description = document.createElement("p");
    description.textContent = `${incident.category} · ${incident.status}`;
    details.append(title, description);

    const severity = document.createElement("span");
    const levelClass = incident.severity === "Critical" || incident.severity === "High"
      ? "high"
      : incident.severity.toLowerCase();
    severity.className = `severity ${levelClass}`;
    severity.textContent = incident.status === "Resolved"
      ? "RESOLVED"
      : incident.severity.toUpperCase();

    item.append(icon, details, severity);
    events.appendChild(item);
  });
}

export function initializeDashboard() {
  updateLiveDashboardCards();
  window.setInterval(updateLiveDashboardCards, 5000);

  NetSentinelStore.subscribe(type => {
    if ([
      "packet-added",
      "packets-loaded",
      "traffic-updated",
      "incident-added",
      "incident-updated",
      "incidents-reset"
    ].includes(type)) {
      renderDashboard();
      updateLiveDashboardCards();
    }
  });

  renderDashboard();
}