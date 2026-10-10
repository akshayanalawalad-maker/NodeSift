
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

const monitorButton = document.getElementById("monitor-button");
const monitorStatus = document.getElementById("monitor-status");
const packetCount = document.getElementById("packet-count");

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
}

function startDemo() {
    if (isMonitoring) return;

    isMonitoring = true;
    updateMonitoringUI();

    demoTimer = setInterval(() => {
        // Fake counter updates for interface testing only.
        demoPacketCount += Math.floor(Math.random() * 12) + 1;

        packetCount.textContent =
            demoPacketCount.toLocaleString("en-IN");
    }, 1500);
}

function stopDemo() {
    isMonitoring = false;

    if (demoTimer !== null) {
        clearInterval(demoTimer);
        demoTimer = null;
    }

    updateMonitoringUI();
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

let trafficUpdateTimer = null;
let trafficTick = 0;

function renderTrafficAnalysis() {
  const workspace = document.getElementById("module-message");
  if (!workspace) return;

  // Stop the previous demo timer when rebuilding this module
  if (trafficUpdateTimer) {
    clearInterval(trafficUpdateTimer);
    trafficUpdateTimer = null;
  }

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

  const demoButton = document.getElementById("traffic-demo-toggle");

  demoButton.addEventListener("click", () => {
    if (trafficUpdateTimer) {
      clearInterval(trafficUpdateTimer);
      trafficUpdateTimer = null;
      demoButton.textContent = "Start Traffic Demo";
      return;
    }

    demoButton.textContent = "Stop Traffic Demo";

    trafficUpdateTimer = setInterval(() => {
      trafficTick++;

      values.shift();
      values.push(25 + Math.floor(Math.random() * 70));

      const rate = 100 + Math.floor(Math.random() * 400);
      const packetCount = 1284 + trafficTick * 5;

      document.getElementById("traffic-rate").textContent = rate + " KB/s";
      document.getElementById("traffic-packets").textContent = packetCount;

     requestAnimationFrame(() => {
    drawChart();
    });
    }, 1500);
  });
}

// Open the module when its sidebar option is clicked
document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => {
    if (button.dataset.page === "Traffic Analysis") {
      renderTrafficAnalysis();
    } else if (trafficUpdateTimer) {
      clearInterval(trafficUpdateTimer);
      trafficUpdateTimer = null;
    }
  });
});
