import { NetSentinelStore } from "./data-store.js";

const initialTrafficValues = [42, 58, 51, 78, 66, 92, 71, 86, 63, 74];
let trafficValues = initialTrafficValues.slice();
let redrawChart = null;
let resizeHandler = null;

export function renderTrafficAnalysis(workspace, isMonitoring, toggleMonitoring) {
  const traffic = NetSentinelStore.traffic;
  trafficValues = traffic.history.length ? traffic.history.slice(-10) : initialTrafficValues.slice();
  workspace.innerHTML = `
    <h2>Traffic Analysis</h2>
    <p>Simulated traffic data; not live network measurements.</p>
    <div class="traffic-metrics">
      <article class="stat-card"><p>Traffic Rate</p><h2 id="traffic-rate">${traffic.history.length ? Math.round(traffic.bandwidth * 1000) : 240} KB/s</h2></article>
      <article class="stat-card"><p>Total Packets</p><h2 id="traffic-packets">${traffic.packetCount.toLocaleString("en-IN")}</h2></article>
      <article class="stat-card"><p>Active Protocols</p><h2>4</h2></article>
    </div>
    <section class="panel traffic-analysis-panel">
      <h3>Recent Simulated Traffic</h3>
      <canvas id="traffic-activity-chart" aria-label="Recent simulated traffic activity"></canvas>
    </section>
    <section class="panel protocol-panel">
      <h3>Protocol Distribution</h3>
      <div id="protocol-distribution"></div>
    </section>
    <button id="traffic-demo-toggle" class="primary-button" type="button">
      ${isMonitoring ? "Stop Traffic Demo" : "Start Traffic Demo"}
    </button>
  `;

  const distribution = workspace.querySelector("#protocol-distribution");
  function drawDistribution() {
    const counts = NetSentinelStore.getPacketSummary().protocols;
    const total = Math.max(1, Object.values(counts).reduce((sum, count) => sum + count, 0));
    distribution.innerHTML = Object.entries(counts).map(([protocol, count]) => {
      const percentage = Math.round(count / total * 100);
      return `<div class="protocol-share"><span>${protocol}</span><div><i style="width:${percentage}%"></i></div><strong>${percentage}%</strong></div>`;
    }).join("");
  }

  drawDistribution();

  const canvas = workspace.querySelector("#traffic-activity-chart");
  const drawChart = () => {
    if (!canvas.isConnected) return;
    const width = Math.max(canvas.clientWidth, 300);
    const height = 230;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.height = `${height}px`;
    const context = canvas.getContext("2d");
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    const left = 34;
    const top = 12;
    const chartWidth = width - 48;
    const chartHeight = height - 42;
    context.strokeStyle = "rgba(180,190,210,.18)";
    context.fillStyle = "#aab2c5";
    context.font = "11px sans-serif";
    [0, 25, 50, 75, 100].forEach(value => {
      const y = top + chartHeight * (1 - value / 100);
      context.beginPath();
      context.moveTo(left, y);
      context.lineTo(width - 14, y);
      context.stroke();
      context.fillText(String(value), 4, y + 4);
    });

    context.beginPath();
    trafficValues.forEach((value, index) => {
      const x = left + index / (trafficValues.length - 1) * chartWidth;
      const y = top + chartHeight * (1 - value / 100);
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.strokeStyle = "#ff5c70";
    context.lineWidth = 3;
    context.stroke();
  };

  redrawChart = drawChart;
  drawChart();
  if (resizeHandler) window.removeEventListener("resize", resizeHandler);
  resizeHandler = drawChart;
  window.addEventListener("resize", resizeHandler);
  workspace.querySelector("#traffic-demo-toggle").addEventListener("click", toggleMonitoring);
}

export function receiveTrafficSample(sample) {
  trafficValues = NetSentinelStore.traffic.history.slice(-10);

  const rate = document.getElementById("traffic-rate");
  const packets = document.getElementById("traffic-packets");
  if (rate) rate.textContent = `${Math.round(NetSentinelStore.traffic.bandwidth * 1000)} KB/s`;
  if (packets) packets.textContent = NetSentinelStore.traffic.packetCount.toLocaleString("en-IN");

  const distribution = document.getElementById("protocol-distribution");
  if (distribution) {
    const counts = NetSentinelStore.getPacketSummary().protocols;
    const total = Math.max(1, Object.values(counts).reduce((sum, count) => sum + count, 0));
    distribution.innerHTML = Object.entries(counts).map(([protocol, count]) => {
      const percentage = Math.round(count / total * 100);
      return `<div class="protocol-share"><span>${protocol}</span><div><i style="width:${percentage}%"></i></div><strong>${percentage}%</strong></div>`;
    }).join("");
  }
  redrawChart?.();
}

NetSentinelStore.subscribe((type, sample) => {
  if (type === "traffic-updated") receiveTrafficSample(sample);
});