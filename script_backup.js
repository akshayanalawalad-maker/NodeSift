
"use strict";

// MODULE 1: Sample data
// These records are fictional, not captured from a network.

const samplePackets = [
    {
        time: "09:35:01",
        source: "192.168.1.10",
        destination: "192.168.1.20",
        protocol: "TCP",
        size: 512
    },
    {
        time: "09:35:03",
        source: "192.168.1.15",
        destination: "192.168.1.1",
        protocol: "UDP",
        size: 128
    },
    {
        time: "09:35:06",
        source: "192.168.1.20",
        destination: "192.168.1.10",
        protocol: "TCP",
        size: 1024
    },
    {
        time: "09:35:08",
        source: "192.168.1.1",
        destination: "192.168.1.30",
        protocol: "ICMP",
        size: 64
    },
    {
        time: "09:35:10",
        source: "192.168.1.30",
        destination: "192.168.1.1",
        protocol: "ARP",
        size: 60
    },
    {
        time: "09:35:12",
        source: "192.168.1.12",
        destination: "192.168.1.20",
        protocol: "UDP",
        size: 256
    }
];

// MODULE 2: Packet table renderer

function renderPackets(packets) {
    const table = document.getElementById("packet-table");
    const message = document.getElementById("table-message");

    table.replaceChildren();

    if (packets.length === 0) {
        message.textContent = "No matching sample records found.";
        return;
    }

    message.textContent = `${packets.length} sample record(s) shown.`;

    packets.forEach(packet => {
        const row = document.createElement("tr");

        const values = [
            packet.time,
            packet.source,
            packet.destination,
            packet.protocol,
            `${packet.size} bytes`
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");

            if (index === 3) {
                const badge = document.createElement("span");
                badge.className = "protocol";
                badge.textContent = value;
                cell.appendChild(badge);
            } else {
                cell.textContent = value;
            }

            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}

// MODULE 3: Search

const searchInput = document.getElementById("packet-search");

searchInput.addEventListener("input", () => {
    const query = searchInput.value.trim().toLowerCase();

    const filteredPackets = samplePackets.filter(packet => {
        return packet.protocol.toLowerCase().includes(query);
    });

    renderPackets(filteredPackets);
});

// MODULE 4: Navigation


const navigationButtons = document.querySelectorAll(".nav-link");
const pageTitle = document.getElementById("page-title");

// Find the existing dashboard sections
const workspaceSections = document.querySelectorAll(
  ".welcome, .stats-grid, .panel, .bottom-grid"
);

navigationButtons.forEach(button => {
  button.addEventListener("click", () => {
    navigationButtons.forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    const selectedPage = button.dataset.page;
    pageTitle.textContent = selectedPage;

    // Show the dashboard sections only on Dashboard
    workspaceSections.forEach(section => {
      section.style.display =
        selectedPage === "Dashboard" ? "" : "none";
    });

    // Display a message for the selected module
    let moduleMessage = document.getElementById("module-message");

    if (!moduleMessage) {
      moduleMessage = document.createElement("section");
      moduleMessage.id = "module-message";
      moduleMessage.className = "welcome";

      const main = document.querySelector(".main-content");
      main.appendChild(moduleMessage);
    }

    if (selectedPage === "Dashboard") {
      moduleMessage.style.display = "none";
    } else {
      moduleMessage.style.display = "block";

      const descriptions = {
        "Packet Analyzer":
          "View and filter network packet records. Packet capture will be added next.",
        "Traffic Analysis":
          "Analyze network traffic patterns. Detailed analysis will be added next.",
        "Threat Detection":
          "Threat detection module. Detection features will be added next.",
        "Reports":
          "Network reports module. Report generation will be added next."
      };

      moduleMessage.innerHTML = `
        <h2>${selectedPage}</h2>
        <p>${descriptions[selectedPage] || "Module coming soon."}</p>
      `;
    }
  });
});


// MODULE 5: Demo monitoring controls

let isMonitoring = false;
let demoTimer = null;
let demoPacketCount = 1284;
let updateTrafficAnalysisChart = null;
let updateThreatDetection = null;
let pendingTrafficIncidents = [];
let trafficIncidentSequence = 1043;

const monitorButton = document.getElementById("monitor-button");
const monitorStatus = document.getElementById("monitor-status");
const packetCount = document.getElementById("packet-count");
const bandwidth = document.getElementById("bandwidth");
const dashboardBars = Array.from(document.querySelectorAll(".chart-bars .bar"));
const trafficBadge = document.querySelector(".traffic-panel .subtle-badge");
let dashboardTrafficValues = dashboardBars.map(bar =>
  Number.parseFloat(bar.style.height) || 50
);

function updateMonitoringUI() {
    monitorButton.textContent = isMonitoring
        ? "Stop Demo"
        : "Start Demo";

    monitorStatus.textContent = isMonitoring
        ? "Demo running"
        : "Demo stopped";

    const dot = document.querySelector(".live-label .status-dot");

    dot.style.background = isMonitoring
        ? "#7cdca5"
        : "#f0ad4e";

    const trafficDemoButton = document.getElementById("traffic-demo-toggle");
    if (trafficDemoButton) {
      trafficDemoButton.textContent = isMonitoring
        ? "Stop Traffic Demo"
        : "Start Traffic Demo";
    }
}

function startDemo() {
    if (isMonitoring) return;

    isMonitoring = true;
    updateMonitoringUI();
    trafficBadge.textContent = "LIVE DEMO";
    dashboardBars[dashboardBars.length - 1]?.classList.add("is-current");
    updateTrafficAnalysisChart?.();

    demoTimer = setInterval(() => {
        // Fake counter updates for interface testing only.
        demoPacketCount += Math.floor(Math.random() * 12) + 1;

        packetCount.textContent =
            demoPacketCount.toLocaleString("en-IN");

      bandwidth.textContent = `${(1.2 + Math.random() * 4.8).toFixed(1)} MB/s`;

      const previousTrafficLevel = dashboardTrafficValues[dashboardTrafficValues.length - 1] ?? 0;
      dashboardTrafficValues.shift();
      const trafficLevel = 18 + Math.floor(Math.random() * 78);
      dashboardTrafficValues.push(trafficLevel);

      dashboardBars.forEach((bar, index) => {
        bar.style.height = `${dashboardTrafficValues[index]}%`;
      });

      if (previousTrafficLevel < 80 && trafficLevel >= 80) {
        const incident = {
          id: `NS-${trafficIncidentSequence++}`,
          title: "Traffic spike detected",
          source: "198.51.100.24",
          protocol: "MIXED",
          severity: trafficLevel >= 90 ? "Critical" : "High",
          category: `Traffic Anomaly (${trafficLevel}% activity)`,
          time: new Date().toLocaleTimeString("en-GB"),
          status: "Active"
        };

        if (!updateThreatDetection?.(incident)) {
          pendingTrafficIncidents.push(incident);
        }
      }

      updateTrafficAnalysisChart?.();
    }, 1500);
}

function stopDemo() {
    isMonitoring = false;

    if (demoTimer !== null) {
        clearInterval(demoTimer);
        demoTimer = null;
    }

    updateMonitoringUI();
    trafficBadge.textContent = "DEMO DATA";
    dashboardBars[dashboardBars.length - 1]?.classList.remove("is-current");
}

monitorButton.addEventListener("click", () => {
    if (isMonitoring) {
        stopDemo();
    } else {
        startDemo();
    }
});

// MODULE 6: Initial setup

renderPackets(samplePackets);
updateMonitoringUI();


/* MODULE 7: Packet Analyzer — simulated data */

const samplePacketRecords = [
  { id: 1, time: "09:00:01", source: "192.168.1.10", destination: "192.168.1.1", protocol: "TCP", size: 512 },
  { id: 2, time: "09:00:02", source: "192.168.1.12", destination: "192.168.1.1", protocol: "UDP", size: 256 },
  { id: 3, time: "09:00:03", source: "192.168.1.15", destination: "8.8.8.8", protocol: "DNS", size: 128 },
  { id: 4, time: "09:00:04", source: "192.168.1.10", destination: "142.250.0.1", protocol: "TCP", size: 1024 },
  { id: 5, time: "09:00:05", source: "192.168.1.12", destination: "192.168.1.255", protocol: "UDP", size: 384 },
  { id: 6, time: "09:00:06", source: "192.168.1.20", destination: "192.168.1.1", protocol: "ICMP", size: 64 }
];

function renderPacketAnalyzer(filter = "") {
  const workspace = document.getElementById("module-message");
  if (!workspace) return;

  const searchTerm = filter.toLowerCase();

  const filteredPackets = samplePacketRecords.filter(packet =>
    packet.protocol.toLowerCase().includes(searchTerm) ||
    packet.source.toLowerCase().includes(searchTerm) ||
    packet.destination.toLowerCase().includes(searchTerm)
  );

  const rows = filteredPackets.map(packet => `
    <tr>
      <td>${packet.id}</td>
      <td>${packet.time}</td>
      <td>${packet.source}</td>
      <td>${packet.destination}</td>
      <td>${packet.protocol}</td>
      <td>${packet.size} B</td>
    </tr>
  `).join("");

  workspace.innerHTML = `
    <h2>Packet Analyzer</h2>
    <p>Sample data only — live capture is not connected.</p>

    <input
      id="packet-search-box"
      type="text"
      placeholder="Search TCP, UDP, IP address..."
      value="${filter}"
      style="padding:10px; width:100%; max-width:400px; margin:12px 0;"
    >

    <p>Packets shown: ${filteredPackets.length}</p>

    <div style="overflow-x:auto;">
      <table style="width:100%; border-collapse:collapse;">
        <thead>
          <tr>
            <th>ID</th>
            <th>Time</th>
            <th>Source</th>
            <th>Destination</th>
            <th>Protocol</th>
            <th>Size</th>
          </tr>
        </thead>
        <tbody>
          ${rows || '<tr><td colspan="6">No matching packets found.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;

  document.getElementById("packet-search-box")
    .addEventListener("input", event => {
      const cursorPosition = event.target.selectionStart;
      const currentValue = event.target.value;
      renderPacketAnalyzer(currentValue);

      const newInput = document.getElementById("packet-search-box");
      newInput.focus();
      newInput.setSelectionRange(cursorPosition, cursorPosition);
    });
}

// Connect the Packet Analyzer to the sidebar
document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => {
    if (button.dataset.page === "Packet Analyzer") {
      renderPacketAnalyzer();
    }
  });
});


/* MODULE 7: Packet filters and packet details */

// Add protocol filter buttons to the Packet Analyzer
function addPacketFilters() {
  const workspace = document.getElementById("module-message");

  if (!workspace || !workspace.innerText.includes("Packet Analyzer")) {
    return;
  }

  if (document.getElementById("protocol-filters")) return;

  const searchBox = document.getElementById("packet-search-box");
  if (!searchBox) return;

  const filters = document.createElement("div");
  filters.id = "protocol-filters";
  filters.style.cssText =
    "display:flex;flex-wrap:wrap;gap:8px;margin:12px 0;";

  ["ALL", "TCP", "UDP", "DNS", "ICMP"].forEach(protocol => {
    const button = document.createElement("button");
    button.textContent = protocol;
    button.style.cssText =
      "padding:8px 14px;border:0;border-radius:6px;" +
      "background:#d7263d;color:white;cursor:pointer;";

    button.addEventListener("click", () => {
      renderPacketAnalyzer(protocol === "ALL" ? "" : protocol);
      addPacketFilters();
    });

    filters.appendChild(button);
  });

  searchBox.insertAdjacentElement("afterend", filters);
}

// Show packet details when a packet row is clicked
document.addEventListener("click", event => {
  const row = event.target.closest("#module-message tbody tr");

  if (!row || row.cells.length !== 6) return;

  const packetId = Number(row.cells[0].textContent);
  const packet = samplePacketRecords.find(item => item.id === packetId);

  if (!packet) return;

  let details = document.getElementById("packet-details");

  if (!details) {
    details = document.createElement("div");
    details.id = "packet-details";
    details.style.cssText =
      "margin-top:16px;padding:16px;border:1px solid #d7263d;" +
      "border-radius:8px;";
    document.getElementById("module-message").appendChild(details);
  }

  details.innerHTML = `
    <h3>Packet Details #${packet.id}</h3>
    <p><strong>Time:</strong> ${packet.time}</p>
    <p><strong>Source:</strong> ${packet.source}</p>
    <p><strong>Destination:</strong> ${packet.destination}</p>
    <p><strong>Protocol:</strong> ${packet.protocol}</p>
    <p><strong>Size:</strong> ${packet.size} bytes</p>
    <p>Sample data only — not a live captured packet.</p>
  `;
});

// Watch for Packet Analyzer workspace changes
const packetWorkspaceObserver = new MutationObserver(() => {
  addPacketFilters();
});

const packetWorkspace = document.getElementById("module-message");

if (packetWorkspace) {
  packetWorkspaceObserver.observe(packetWorkspace, {
    childList: true,
    subtree: true
  });
}


/* MODULE 8: Traffic Analysis */

let trafficTick = 0;

function renderTrafficAnalysis() {
  const workspace = document.getElementById("module-message");
  if (!workspace) return;

  workspace.innerHTML = `
    <h2>Traffic Analysis</h2>
    <p>Simulated traffic data — not live network measurements.</p>

    <div style="display:flex;flex-wrap:wrap;gap:12px;margin:16px 0;">
      <div class="card" style="flex:1;min-width:140px;padding:16px;">
        <h3>Traffic Rate</h3>
        <p id="traffic-rate">240 KB/s</p>
      </div>
      <div class="card" style="flex:1;min-width:140px;padding:16px;">
        <h3>Total Packets</h3>
        <p id="traffic-packets">1284</p>
      </div>
      <div class="card" style="flex:1;min-width:140px;padding:16px;">
        <h3>Active Protocols</h3>
        <p>4</p>
      </div>
    </div>

    <div style="padding:16px;margin:16px 0;border:1px solid #383838;border-radius:10px;">
      <h3>Traffic Activity</h3>
      <p>Recent simulated traffic rate</p>
      <canvas id="traffic-activity-chart" height="110"></canvas>
    </div>

    <div style="padding:16px;margin:16px 0;border:1px solid #383838;border-radius:10px;">
      <h3>Protocol Distribution</h3>
      <div id="protocol-distribution"></div>
    </div>

    <button id="traffic-demo-toggle" class="primary-button">
      Start Traffic Demo
    </button>
  `;

  const protocolCounts = {
    TCP: 45,
    UDP: 30,
    DNS: 15,
    ICMP: 10
  };

  const distribution = document.getElementById("protocol-distribution");

  Object.entries(protocolCounts).forEach(([protocol, percentage]) => {
    const item = document.createElement("div");
    item.style.margin = "12px 0";

    const label = document.createElement("p");
    label.textContent = `${protocol}: ${percentage}%`;

    const track = document.createElement("div");
    track.style.cssText =
      "height:10px;background:#333;border-radius:6px;overflow:hidden;";

    const bar = document.createElement("div");
    bar.style.cssText =
      `height:100%;width:${percentage}%;background:#e63946;border-radius:6px;`;

    track.appendChild(bar);
    item.append(label, track);
    distribution.appendChild(item);
  });

  const canvas = document.getElementById("traffic-activity-chart");
  const ctx = canvas.getContext("2d");
  const values = [42, 58, 51, 78, 66, 92, 71, 86, 63, 74];

  drawChart();
  window.addEventListener("resize", drawChart);

function drawChart() {
  const canvas = document.getElementById("traffic-activity-chart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const width = Math.max(canvas.clientWidth || 500, 300);
  const height = 250;
  const ratio = window.devicePixelRatio || 1;

  canvas.width = width * ratio;
  canvas.height = height * ratio;
  canvas.style.width = "100%";
  canvas.style.height = height + "px";

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const left = 46;
  const right = width - 18;
  const top = 18;
  const bottom = height - 40;
  const chartWidth = right - left;
  const chartHeight = bottom - top;

  const background = ctx.createLinearGradient(0, top, 0, bottom);
  background.addColorStop(0, "rgba(255, 70, 110, 0.10)");
  background.addColorStop(1, "rgba(255, 70, 110, 0.02)");
  ctx.fillStyle = background;
  ctx.fillRect(left, top, chartWidth, chartHeight);

  ctx.font = "11px sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";

  for (let i = 0; i <= 4; i++) {
    const y = top + (chartHeight / 4) * i;

    ctx.beginPath();
    ctx.strokeStyle = "rgba(180, 190, 210, 0.15)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 5]);
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#aab2c5";
    ctx.fillText(String(100 - i * 25), left - 10, y);
  }

  const points = values.map((value, index) => ({
    x: left + (index / Math.max(values.length - 1, 1)) * chartWidth,
    y: bottom - (value / 100) * chartHeight
  }));

  ctx.beginPath();
  ctx.moveTo(points[0].x, bottom);

  points.forEach(point => {
    ctx.lineTo(point.x, point.y);
  });

  ctx.lineTo(points[points.length - 1].x, bottom);
  ctx.closePath();

  const areaGradient = ctx.createLinearGradient(0, top, 0, bottom);
  areaGradient.addColorStop(0, "rgba(255, 80, 110, 0.42)");
  areaGradient.addColorStop(1, "rgba(255, 80, 110, 0.02)");
  ctx.fillStyle = areaGradient;
  ctx.fill();

  function traceLine() {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    for (let i = 1; i < points.length; i++) {
      const previous = points[i - 1];
      const current = points[i];
      const midX = (previous.x + current.x) / 2;
      const midY = (previous.y + current.y) / 2;

      ctx.quadraticCurveTo(previous.x, previous.y, midX, midY);
    }

    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  }

  traceLine();
  ctx.strokeStyle = "rgba(255, 88, 120, 0.35)";
  ctx.lineWidth = 10;
  ctx.shadowColor = "#ff3158";
  ctx.shadowBlur = 18;
  ctx.stroke();

  traceLine();
  ctx.strokeStyle = "#ff5c7a";
  ctx.lineWidth = 3;
  ctx.shadowBlur = 8;
  ctx.stroke();
  ctx.shadowBlur = 0;

  points.forEach((point, index) => {
    ctx.beginPath();
    ctx.arc(point.x, point.y, index === points.length - 1 ? 5.5 : 4, 0, Math.PI * 2);
    ctx.fillStyle = index === points.length - 1 ? "#fff2f7" : "#ff526f";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(point.x, point.y, index === points.length - 1 ? 2.2 : 1.7, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  });

  ctx.fillStyle = "#aab2c5";
  ctx.font = "12px sans-serif";
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillText("OLDER", left, height - 12);

  ctx.textAlign = "center";
  ctx.fillText("TRAFFIC ACTIVITY", width / 2, height - 12);

  ctx.textAlign = "right";
  ctx.fillText("RECENT", right, height - 12);
}

  updateTrafficAnalysisChart = () => {
    trafficTick++;

    values.shift();
    values.push(25 + Math.floor(Math.random() * 70));

    const rate = 100 + Math.floor(Math.random() * 400);
    const packetCount = 1284 + trafficTick * 5;

    const rateElement = document.getElementById("traffic-rate");
    const packetCountElement = document.getElementById("traffic-packets");
    if (!rateElement || !packetCountElement) return;

    rateElement.textContent = rate + " KB/s";
    packetCountElement.textContent = packetCount;
    drawChart();
  };

  const demoButton = document.getElementById("traffic-demo-toggle");

  demoButton.addEventListener("click", () => {
    if (isMonitoring) {
      stopDemo();
    } else {
      startDemo();
    }
  });
}

// Open the module when its sidebar option is clicked
document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => {
    if (button.dataset.page === "Traffic Analysis") {
      renderTrafficAnalysis();
    }
    if (button.dataset.page === "Threat Detection") {
    renderThreatDetection();
  }
  });
});


function renderThreatDetection() {
  const workspace = document.querySelector(".main-content");

  if (!workspace) {
    alert("Main content section not found.");
    return;
  }

  const alerts = [
    {
      id: 1,
      title: "Repeated Connection Attempts",
      description: "Simulated repeated connection attempts from one source.",
      severity: "High",
      status: "Active"
    },
    {
      id: 2,
      title: "Unusual Traffic Volume",
      description: "Simulated traffic volume above the normal baseline.",
      severity: "Medium",
      status: "Active"
    },
    {
      id: 3,
      title: "Unrecognized Protocol",
      description: "A sample packet uses an unexpected protocol.",
      severity: "Low",
      status: "Active"
    }
  ];

  workspace.innerHTML = `
    <section class="threat-dashboard">
      <h2>Threat Detection</h2>
      <p>Review simulated security alerts and their status.</p>
      <p id="threat-summary">3 active alerts</p>
      <div id="threat-alert-list"></div>
    </section>
  `;

  const list = workspace.querySelector("#threat-alert-list");
  const summary = workspace.querySelector("#threat-summary");

  function drawAlerts() {
    list.innerHTML = alerts.map(alertItem => `
      <article style="
        background:#151515;
        border:1px solid #333;
        border-left:4px solid ${
          alertItem.severity === "High" ? "#ff3434" :
          alertItem.severity === "Medium" ? "#ffad33" : "#36c98f"
        };
        padding:16px;
        margin:12px 0;
        border-radius:8px;
      ">
        <h3>${alertItem.title}</h3>
        <p>${alertItem.description}</p>
        <p>Severity: <strong>${alertItem.severity}</strong></p>
        <p>Status: <strong>${alertItem.status}</strong></p>
        ${
          alertItem.status === "Active"
            ? `<button data-resolve="${alertItem.id}">Mark Resolved</button>`
            : `<span>✓ Resolved</span>`
        }
      </article>
    `).join("");

    const activeCount = alerts.filter(
      item => item.status === "Active"
    ).length;

    summary.textContent = `${activeCount} active alerts`;
  }

  list.addEventListener("click", event => {
    const button = event.target.closest("[data-resolve]");
    if (!button) return;

    const id = Number(button.dataset.resolve);
    const alertItem = alerts.find(item => item.id === id);

    if (alertItem) {
      alertItem.status = "Resolved";
      drawAlerts();
    }
  });

  drawAlerts();
}


function renderThreatDetection() {
  const workspace = document.querySelector("#module-message");

  if (!workspace) {
    alert("Open Threat Detection from the sidebar first.");
    return;
  }

  const incidents = [
    {
      id: "NS-1042",
      title: "Repeated Connection Attempts",
      source: "192.0.2.45",
      protocol: "TCP",
      severity: "Critical",
      category: "Intrusion Attempt",
      time: "22:04:18",
      status: "Active"
    },
    {
      id: "NS-1041",
      title: "Unusual Traffic Volume",
      source: "198.51.100.24",
      protocol: "UDP",
      severity: "High",
      category: "Traffic Anomaly",
      time: "22:02:51",
      status: "Active"
    },
    {
      id: "NS-1040",
      title: "Unexpected DNS Requests",
      source: "203.0.113.18",
      protocol: "DNS",
      severity: "Medium",
      category: "DNS Anomaly",
      time: "21:59:36",
      status: "Active"
    },
    {
      id: "NS-1039",
      title: "Unusual ICMP Activity",
      source: "192.0.2.87",
      protocol: "ICMP",
      severity: "Low",
      category: "Protocol Anomaly",
      time: "21:55:12",
      status: "Resolved"
    },
    {
      id: "NS-1038",
      title: "Repeated SYN Requests",
      source: "198.51.100.67",
      protocol: "TCP",
      severity: "High",
      category: "Connection Anomaly",
      time: "21:48:03",
      status: "Active"
    }
  ];

  let selectedSeverity = "All";
  let selectedStatus = "All";
  let searchText = "";

  const severityColor = {
    Critical: "#ff3b4f",
    High: "#ff813d",
    Medium: "#f5bd4f",
    Low: "#36c98f"
  };

  workspace.innerHTML = `
    <style>
      .nsoc {
        color: #e8eaf2;
        font-family: inherit;
        padding: 8px 2px 24px;
      }
      .nsoc * { box-sizing: border-box; }
      .nsoc .muted { color: #9298ab; }
      .nsoc .eyebrow {
        color: #ff6674;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 2px;
      }
      .nsoc .hero {
        display:flex; justify-content:space-between;
        align-items:center; flex-wrap:wrap; gap:16px;
        padding:24px; border:1px solid #34303d;
        border-radius:16px;
        background: radial-gradient(ellipse at top right,
          #42202b 0%, #1b1b27 48%, #15151d 100%);
        margin-bottom:18px;
      }
      .nsoc h2 { font-size:26px; margin:8px 0; }
      .nsoc h3 { font-size:15px; margin:0; }
      .nsoc p { line-height:1.5; }
      .nsoc .status-pill {
        display:inline-flex; align-items:center; gap:8px;
        border:1px solid #315b4b; background:#142c25;
        color:#70e5ae; padding:9px 12px;
        border-radius:30px; font-size:12px; font-weight:700;
      }
      .nsoc .pulse {
        width:8px; height:8px; border-radius:50%;
        background:#42dfa0;
      }
      .nsoc .metrics {
        display:grid;
        grid-template-columns:repeat(4,minmax(0,1fr));
        gap:12px; margin-bottom:18px;
      }
      .nsoc .card {
        min-width:0; padding:17px;
        border:1px solid #302f3a; border-radius:13px;
        background:linear-gradient(145deg,#1c1c27,#15151d);
      }
      .nsoc .metric-top {
        display:flex; justify-content:space-between;
        gap:8px; align-items:center;
        font-size:12px; color:#a7aabd;
      }
      .nsoc .metric-number {
        font-size:29px; font-weight:800;
        margin:13px 0 5px;
      }
      .nsoc .metric-note { font-size:11px; color:#9298ab; }
      .nsoc .layout {
        display:grid; grid-template-columns:minmax(0,1.7fr)
        minmax(240px,1fr); gap:16px; margin-bottom:18px;
      }
      .nsoc .panel {
        min-width:0; border:1px solid #302f3a;
        border-radius:14px; background:#181820;
        padding:18px; margin-bottom:0;
      }
      .nsoc .panel-head {
        display:flex; justify-content:space-between;
        align-items:center; gap:12px; flex-wrap:wrap;
        margin-bottom:18px;
      }
      .nsoc .bars {
        height:150px; display:flex; align-items:flex-end;
        gap:10px; padding:10px 4px 0;
        border-bottom:1px solid #393743;
        background:repeating-linear-gradient(
          to bottom, transparent 0, transparent 36px,
          #2c2a35 37px, transparent 38px);
      }
      .nsoc .bar-group {
        flex:1; height:100%; display:flex;
        flex-direction:column; justify-content:flex-end;
        align-items:center; gap:8px; min-width:0;
      }
      .nsoc .bar {
        width:min(32px,80%); min-height:5px;
        border-radius:5px 5px 0 0;
        background:linear-gradient(to top,#c5223d,#ff6376);
      }
      .nsoc .bar-label { font-size:10px; color:#9b9caf; }
      .nsoc .severity-list {
        display:grid; gap:15px;
      }
      .nsoc .severity-row {
        display:grid; grid-template-columns:75px 1fr 22px;
        align-items:center; gap:10px; font-size:12px;
      }
      .nsoc .track {
        height:7px; border-radius:8px; background:#30303b;
        overflow:hidden;
      }
      .nsoc .fill { height:100%; border-radius:8px; }
      .nsoc .filters {
        display:flex; flex-wrap:wrap; gap:8px;
        margin-bottom:14px;
      }
      .nsoc input, .nsoc select {
        background:#111119; color:#e8eaf2;
        border:1px solid #393744; border-radius:8px;
        padding:10px 12px; min-width:0;
      }
      .nsoc input { flex:1; min-width:170px; }
      .nsoc button {
        color:#dddfea; background:#25232e;
        border:1px solid #403b49; border-radius:8px;
        padding:9px 12px; cursor:pointer;
        transition:background .2s,border-color .2s;
      }
      .nsoc button:hover {
        background:#40202b; border-color:#ff5367;
      }
      .nsoc button.active {
        background:#551c2a; border-color:#ff5367;
        color:#fff;
      }
      .nsoc .table-wrap { overflow-x:auto; }
      .nsoc table { width:100%; border-collapse:collapse;
        min-width:720px; text-align:left; }
      .nsoc th {
        color:#969bad; font-size:11px;
        text-transform:uppercase; letter-spacing:.7px;
        padding:13px 10px; border-bottom:1px solid #34323d;
      }
      .nsoc td {
        padding:14px 10px; font-size:12px;
        border-bottom:1px solid #292833;
      }
      .nsoc tbody tr:hover { background:#20202b; }
      .nsoc .badge {
        display:inline-block; padding:5px 8px;
        border-radius:5px; font-size:10px;
        font-weight:800; white-space:nowrap;
      }
      .nsoc .id { color:#ff8996; font-weight:700; }
      .nsoc .resolve {
        background:#16372b; border-color:#2d634b;
        color:#75e7b1; white-space:nowrap;
      }
      .nsoc .empty {
        padding:28px; text-align:center; color:#9b9caf;
      }
      .nsoc .footnote { font-size:11px; color:#999daf; margin-top:14px; }
      @media(max-width:800px) {
        .nsoc .metrics { grid-template-columns:repeat(2,minmax(0,1fr)); }
        .nsoc .layout { grid-template-columns:1fr; }
      }
      @media(max-width:430px) {
        .nsoc .hero { padding:17px; }
        .nsoc h2 { font-size:22px; }
        .nsoc .metrics { gap:8px; }
        .nsoc .card { padding:12px; }
        .nsoc .metric-number { font-size:24px; }
      }
    </style>

    <div class="nsoc">
      <div class="hero">
        <div>
          <div class="eyebrow">NETSENTINEL / SECURITY OPERATIONS</div>
          <h2>Threat Intelligence Center</h2>
          <p class="muted" style="margin:0">
            Security incidents, anomaly monitoring and response management.
          </p>
        </div>
        <div class="status-pill">
          <span class="pulse"></span> DEMO MONITORING
        </div>
      </div>

      <div class="metrics">
        <div class="card">
          <div class="metric-top"><span>Active incidents</span><span>◉</span></div>
          <div class="metric-number" id="ns-active">—</div>
          <div class="metric-note">Awaiting investigation</div>
        </div>
        <div class="card">
          <div class="metric-top"><span>Critical alerts</span><span>▲</span></div>
          <div class="metric-number" style="color:#ff5367" id="ns-critical">—</div>
          <div class="metric-note">Highest severity</div>
        </div>
        <div class="card">
          <div class="metric-top"><span>High severity</span><span>◆</span></div>
          <div class="metric-number" style="color:#ff985c" id="ns-high">—</div>
          <div class="metric-note">Priority investigation</div>
        </div>
        <div class="card">
          <div class="metric-top"><span>Resolved</span><span>✓</span></div>
          <div class="metric-number" style="color:#53dca0" id="ns-resolved">—</div>
          <div class="metric-note">Marked resolved in demo</div>
        </div>
      </div>

      <div class="layout">
        <section class="panel">
          <div class="panel-head">
            <h3>Incident Activity</h3>
            <span class="muted" style="font-size:11px">Illustrative 7-point trend</span>
          </div>
          <div class="bars" aria-label="Illustrative incident activity chart">
            ${[30,48,36,70,51,88,64].map((height,i)=>`
              <div class="bar-group">
                <div class="bar" style="height:${height}%"></div>
                <span class="bar-label">${["16","17","18","19","20","21","22"][i]}h</span>
              </div>
            `).join("")}
          </div>
          <p class="footnote">Illustrative values, not live telemetry.</p>
        </section>

        <section class="panel">
          <div class="panel-head"><h3>Severity Breakdown</h3></div>
          <div id="ns-severity" class="severity-list"></div>
          <p class="footnote">Counts update when demo incidents are resolved.</p>
        </section>
      </div>

      <section class="panel">
        <div class="panel-head">
          <div>
            <h3>Security Incidents</h3>
            <p class="muted" style="font-size:12px;margin:6px 0 0">
              Review sample detections and manage their status.
            </p>
          </div>
          <button id="ns-reset">Reset demo</button>
        </div>

        <div class="filters">
          <input id="ns-search" placeholder="Search incident, ID, IP or protocol..." aria-label="Search incidents">
          <select id="ns-severity-filter" aria-label="Filter by severity">
            <option>All</option><option>Critical</option>
            <option>High</option><option>Medium</option><option>Low</option>
          </select>
          <select id="ns-status-filter" aria-label="Filter by status">
            <option>All</option><option>Active</option><option>Resolved</option>
          </select>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Incident</th><th>Detection</th><th>Source IP</th>
                <th>Protocol</th><th>Severity</th><th>Status / Action</th>
              </tr>
            </thead>
            <tbody id="ns-incident-rows"></tbody>
          </table>
        </div>
        <p class="footnote">
          Demo records use documentation-only IP ranges. No live attack has been detected.
        </p>
      </section>
    </div>
  `;

  const initialIncidents = incidents.map(item => ({...item}));

  const rows = workspace.querySelector("#ns-incident-rows");
  const search = workspace.querySelector("#ns-search");
  const severityFilter = workspace.querySelector("#ns-severity-filter");
  const statusFilter = workspace.querySelector("#ns-status-filter");

  function updateDashboard() {
    const active = incidents.filter(item => item.status === "Active");

    workspace.querySelector("#ns-active").textContent = active.length;
    workspace.querySelector("#ns-critical").textContent =
      active.filter(item => item.severity === "Critical").length;
    workspace.querySelector("#ns-high").textContent =
      active.filter(item => item.severity === "High").length;
    workspace.querySelector("#ns-resolved").textContent =
      incidents.filter(item => item.status === "Resolved").length;

    const levels = ["Critical", "High", "Medium", "Low"];
    const counts = levels.map(level =>
      incidents.filter(item => item.severity === level && item.status === "Active").length
    );
    const max = Math.max(1, ...counts);

    workspace.querySelector("#ns-severity").innerHTML =
      levels.map((level,i) => `
        <div class="severity-row">
          <span>${level}</span>
          <div class="track">
            <div class="fill" style="width:${counts[i]/max*100}%;background:${severityColor[level]}"></div>
          </div>
          <strong>${counts[i]}</strong>
        </div>
      `).join("");

    renderRows();
  }

  function renderRows() {
    const query = search.value.trim().toLowerCase();

    const filtered = incidents.filter(item => {
      const matchesSearch = [
        item.id, item.title, item.source, item.protocol,
        item.category, item.severity, item.status
      ].some(value => value.toLowerCase().includes(query));

      return matchesSearch &&
        (selectedSeverity === "All" || item.severity === selectedSeverity) &&
        (selectedStatus === "All" || item.status === selectedStatus);
    });

    rows.innerHTML = filtered.length ? filtered.map(item => `
      <tr>
        <td><span class="id">${item.id}</span><br>
          <span class="muted">${item.time}</span></td>
        <td><strong>${item.title}</strong><br>
          <span class="muted">${item.category}</span></td>
        <td>${item.source}</td>
        <td>${item.protocol}</td>
        <td>
          <span class="badge" style="color:${severityColor[item.severity]};background:${severityColor[item.severity]}18;border:1px solid ${severityColor[item.severity]}55">
            ${item.severity.toUpperCase()}
          </span>
        </td>
        <td>
          ${item.status === "Active"
            ? `<button class="resolve" data-resolve="${item.id}">✓ Resolve</button>`
            : `<span style="color:#53dca0">✓ Resolved</span>`}
        </td>
      </tr>
    `).join("") : `<tr><td colspan="6" class="empty">No incidents match your filters.</td></tr>`;
  }

  updateThreatDetection = incident => {
    if (!workspace.isConnected || workspace.querySelector("#ns-incident-rows") !== rows) {
      return false;
    }

    incidents.unshift(incident);
    updateDashboard();
    return true;
  };

  pendingTrafficIncidents.splice(0).forEach(incident => {
    updateThreatDetection(incident);
  });

  search.addEventListener("input", renderRows);

  severityFilter.addEventListener("change", () => {
    selectedSeverity = severityFilter.value;
    renderRows();
  });

  statusFilter.addEventListener("change", () => {
    selectedStatus = statusFilter.value;
    renderRows();
  });

  rows.addEventListener("click", event => {
    const button = event.target.closest("[data-resolve]");
    if (!button) return;

    const incident = incidents.find(item => item.id === button.dataset.resolve);
    if (incident && incident.status === "Active") {
      incident.status = "Resolved";
      updateDashboard();
    }
  });

  workspace.querySelector("#ns-reset").addEventListener("click", () => {
    incidents.splice(0, incidents.length,
      ...initialIncidents.map(item => ({...item})));
    search.value = "";
    severityFilter.value = "All";
    statusFilter.value = "All";
    selectedSeverity = "All";
    selectedStatus = "All";
    updateDashboard();
  });

  updateDashboard();
}


/* =========================================
   NETSENTINEL - SHARED DATA STORE
   ========================================= */

(function () {
  if (window.NetSentinelStore) return;

  const existingPackets =
    typeof samplePacketRecords !== "undefined" &&
    Array.isArray(samplePacketRecords)
      ? samplePacketRecords
      : [];

  const initialIncidents = [
    {
      id: "NS-1042",
      title: "Repeated Connection Attempts",
      source: "192.0.2.45",
      protocol: "TCP",
      severity: "Critical",
      category: "Intrusion Attempt",
      time: "22:04:18",
      status: "Active"
    },
    {
      id: "NS-1041",
      title: "Unusual Traffic Volume",
      source: "198.51.100.24",
      protocol: "UDP",
      severity: "High",
      category: "Traffic Anomaly",
      time: "22:02:51",
      status: "Active"
    },
    {
      id: "NS-1040",
      title: "Unexpected DNS Requests",
      source: "203.0.113.18",
      protocol: "DNS",
      severity: "Medium",
      category: "DNS Anomaly",
      time: "21:59:36",
      status: "Active"
    },
    {
      id: "NS-1039",
      title: "Unusual ICMP Activity",
      source: "192.0.2.87",
      protocol: "ICMP",
      severity: "Low",
      category: "Protocol Anomaly",
      time: "21:55:12",
      status: "Resolved"
    },
    {
      id: "NS-1038",
      title: "Repeated SYN Requests",
      source: "198.51.100.67",
      protocol: "TCP",
      severity: "High",
      category: "Connection Anomaly",
      time: "21:48:03",
      status: "Active"
    }
  ];

  const clone = items => items.map(item => ({ ...item }));

  const store = {
    packets: existingPackets.slice(),
    incidents: clone(initialIncidents),
    initialIncidents: clone(initialIncidents),

    addPacket(packet) {
      this.packets.push({
        ...packet,
        recordedAt: new Date().toISOString()
      });
    },

    addIncident(incident) {
      const id = incident.id || (
        "NS-" + Date.now().toString().slice(-8)
      );

      const existing = this.incidents.find(
        item => item.id === id
      );

      if (existing) return existing;

      const record = {
        title: "Unusual Network Activity",
        source: "Unknown",
        protocol: "Unknown",
        severity: "Medium",
        category: "Traffic Anomaly",
        time: new Date().toLocaleTimeString(),
        status: "Active",
        ...incident,
        id
      };

      this.incidents.unshift(record);
      return record;
    },

    resolveIncident(id) {
      const incident = this.incidents.find(
        item => String(item.id) === String(id)
      );

      if (!incident) return false;

      incident.status = "Resolved";
      return true;
    },

    resetIncidents() {
      this.incidents.splice(
        0,
        this.incidents.length,
        ...clone(this.initialIncidents)
      );
    },

    getPacketSummary() {
      const protocols = {};

      this.packets.forEach(packet => {
        const protocol = String(
          packet.protocol || packet.Protocol || "Other"
        ).toUpperCase();

        protocols[protocol] = (protocols[protocol] || 0) + 1;
      });

      return {
        totalPackets: this.packets.length,
        protocols,
        activeIncidents: this.incidents.filter(
          item => item.status === "Active"
        ).length,
        resolvedIncidents: this.incidents.filter(
          item => item.status === "Resolved"
        ).length
      };
    }
  };

  window.NetSentinelStore = store;

  console.log("NetSentinel shared data store ready.");
})();

