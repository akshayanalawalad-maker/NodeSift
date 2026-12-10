export function initializeMonitoring(onTrafficSample) {
  let running = false;
  let timer = null;
  let packetCount = 1284;
  let previousLevel = 90;
  let lastIncidentTime = 0;
  const INCIDENT_COOLDOWN_MS = 30000;
  const dashboardBars = Array.from(document.querySelectorAll(".chart-bars .bar"));
  const trafficValues = dashboardBars.map(bar => Number.parseFloat(bar.style.height) || 50);

  const updateUI = () => {
    const monitorButton = document.getElementById("monitor-button");
    const status = document.getElementById("monitor-status");
    const dot = document.querySelector(".live-label .status-dot");
    const trafficButton = document.getElementById("traffic-demo-toggle");
    if (monitorButton) monitorButton.textContent = running ? "Stop Demo" : "Start Demo";
    if (status) status.textContent = running ? "Demo running" : "Demo stopped";
    if (dot) dot.style.background = running ? "#7cdca5" : "#f0ad4e";
    if (trafficButton) trafficButton.textContent = running ? "Stop Traffic Demo" : "Start Traffic Demo";
  };

  function start() {
    if (running) return;
    running = true;
    document.querySelector(".traffic-panel .subtle-badge")?.replaceChildren("LIVE DEMO");
    dashboardBars.at(-1)?.classList.add("is-current");
    updateUI();

    timer = window.setInterval(() => {
      packetCount += Math.floor(Math.random() * 12) + 1;
      const bandwidth = 1.2 + Math.random() * 4.8;
      const level = 18 + Math.floor(Math.random() * 78);
      const rate = document.getElementById("bandwidth");

      // Bandwidth is simulated. Packet count is updated from the Flask database.
      if (rate) {
        rate.textContent = `${bandwidth.toFixed(1)} MB/s`;
      }

      trafficValues.shift();
      trafficValues.push(level);
      dashboardBars.forEach((bar, index) => {
        bar.style.height = `${trafficValues[index]}%`;
      });

      const crossedThreshold = previousLevel < 80 && level >= 80;
      const now = Date.now();

      const spike =
        crossedThreshold &&
        (lastIncidentTime === 0 ||
         now - lastIncidentTime >= INCIDENT_COOLDOWN_MS);

      if (spike) {
        lastIncidentTime = now;
      }

      onTrafficSample({
        level,
        bandwidth,
        packetCount,
        spike,
        packet: {
          id: `SIM-${packetCount}`,
          time: new Date().toLocaleTimeString("en-GB"),
          source: `192.0.2.${10 + packetCount % 20}`,
          destination: `198.51.100.${20 + packetCount % 20}`,
          protocol: ["TCP", "UDP", "DNS", "ICMP"][packetCount % 4],
          size: 64 + packetCount % 1400
        }
      });
      previousLevel = level;
    }, 1500);
  }

  function stop() {
    running = false;
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
    document.querySelector(".traffic-panel .subtle-badge")?.replaceChildren("DEMO DATA");
    dashboardBars.at(-1)?.classList.remove("is-current");
    updateUI();
  }

  const toggle = () => running ? stop() : start();
  document.getElementById("monitor-button")?.addEventListener("click", toggle);
  updateUI();

  return { toggle, isRunning: () => running };
}