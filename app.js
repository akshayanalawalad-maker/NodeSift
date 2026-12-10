
import "./modules/module-styles.js";

import {
  analyzerPackets,
  initializePacketTable,
  renderPacketAnalyzer
} from "./modules/packets.js";

import { initializeDashboard } from "./modules/dashboard.js";
import { renderTrafficAnalysis } from "./modules/traffic-analysis.js";
import {
  addTrafficIncident,
  renderThreatDetection
} from "./modules/threat-detection.js";
import { renderReports } from "./modules/reports.js";
import { initializeSettings, renderSettings } from "./modules/settings.js";
import { initializeMonitoring } from "./modules/monitoring.js";
import { initializeNavigation } from "./modules/navigation.js";
import {
  initializeNetSentinelStore,
  NetSentinelStore
} from "./modules/data-store.js";

async function startNodeSift() {
  initializeSettings();

  try {
    // Check authentication before loading dashboard modules
    const response = await fetch("/api/auth/status", {
      credentials: "same-origin"
    });

    if (!response.ok) {
      throw new Error("Could not verify login session.");
    }

    const status = await response.json();

    if (!status.authenticated) {
      return;
    }

    document.body.classList.add("logged-in");

    // Initialize dashboard only after successful authentication
    initializeNetSentinelStore(analyzerPackets);
    initializeDashboard();
    initializePacketTable();

    const monitoring = initializeMonitoring(sample => {
      NetSentinelStore.addTrafficSample(sample);

      NetSentinelStore.addPacket(sample.packet).catch(error => {
        console.error("Could not save demo packet:", error);
      });

      if (sample.spike) {
        addTrafficIncident(sample);
      }
    });

    initializeNavigation({
      isMonitoring: monitoring.isRunning,
      renderers: {
        "Packet Analyzer": workspace =>
          renderPacketAnalyzer(workspace),

        "Traffic Analysis": (workspace, isMonitoring) =>
          renderTrafficAnalysis(
            workspace,
            isMonitoring,
            monitoring.toggle
          ),

        "Threat Detection": workspace =>
          renderThreatDetection(workspace),

        Reports: workspace =>
          renderReports(workspace),

        Settings: workspace =>
        renderSettings(workspace, status)
      }
    });

  } catch (error) {
    console.error("NodeSift initialization failed:", error);
  }
}

startNodeSift();
