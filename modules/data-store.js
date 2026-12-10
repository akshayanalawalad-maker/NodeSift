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
const listeners = new Set();

function normalizeIncident(item) {
  return {
    ...item,
    dbId: item.id,
    id: item.display_id || `NS-${String(item.id).padStart(4, "0")}`,
    title: item.title || "Untitled incident",
    source: item.source || "Unknown",
    protocol: item.protocol || "Unknown",
    severity: item.severity || "Low",
    category: item.category || "General",
    time: item.created_at
      ? new Date(item.created_at).toLocaleTimeString("en-GB")
      : "--:--:--",
    status: item.status || "Active"
  };
}

export const NetSentinelStore = {
  packets: [],
  incidents: clone(initialIncidents),
  initialIncidents: clone(initialIncidents),
  traffic: {
    packetCount: 1284,
    bandwidth: 2.4,
    level: 90,
    history: []
  },

  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  publish(type, detail) {
    listeners.forEach(listener => listener(type, detail, this));
  },

  async addPacket(packet) {
    const response = await fetch("/api/packets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        protocol: packet.protocol,
        source: packet.source,
        destination: packet.destination,
        size: packet.size
      })
    });
    if (!response.ok) {
      throw new Error(`Packet request failed: ${response.status}`);
    }

    const savedPacket = await response.json();
    const record = normalizePacket({
      ...packet,
      ...savedPacket,
      time: packet.time,
      size: savedPacket.size ?? packet.size
    }, this.packets.length + 1);
    this.packets.push(record);
    this.publish("packet-added", record);
    return record;
  },

  addTrafficSample(sample) {
    this.traffic.packetCount = sample.packetCount;
    this.traffic.bandwidth = sample.bandwidth;
    this.traffic.level = sample.level;
    this.traffic.history.push(sample.level);
    if (this.traffic.history.length > 30) this.traffic.history.shift();
    this.publish("traffic-updated", sample);
  },

  async addIncident(incident) {
    const response = await fetch("/api/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(incident)
    });
    if (!response.ok) {
      throw new Error(`Incident request failed: ${response.status}`);
    }

    const record = normalizeIncident(await response.json());
    this.incidents.unshift(record);
    this.publish("incident-added", record);
    return record;
  },

  async resolveIncident(id) {
    const dbId = Number(id);
    if (!Number.isSafeInteger(dbId) || dbId <= 0) return false;

    const incident = this.incidents.find(item => Number(item.dbId) === dbId);
    if (!incident || incident.status !== "Active") return false;

    let resolvedStatus;
    try {
      const response = await fetch(`/api/incidents/${dbId}/resolve`, { method: "PATCH" });
      if (!response.ok) {
        throw new Error(`Resolve request failed: ${response.status}`);
      }
      const result = await response.json();
      if (result.status !== "Resolved") {
        throw new Error("Resolve request returned an unexpected status");
      }
      resolvedStatus = result.status;
    } catch (error) {
      console.error("Resolve error:", error);
      return false;
    }

    incident.status = resolvedStatus;
    this.publish("incident-updated", incident);
    return true;
  },

  resetIncidents() {
    this.incidents.splice(
      0,
      this.incidents.length,
      ...clone(this.initialIncidents)
    );
    this.publish("incidents-reset", this.incidents);
  },

  getPacketSummary() {
    const protocols = {};
    this.packets.forEach(packet => {
      const protocol = String(packet.protocol || packet.Protocol || "Other").toUpperCase();
      protocols[protocol] = (protocols[protocol] || 0) + 1;
    });

    return {
      totalPackets: this.packets.length,
      protocols,
      packetCount: this.traffic.packetCount,
      bandwidth: this.traffic.bandwidth,
      trafficLevel: this.traffic.level,
      activeIncidents: this.incidents.filter(item => item.status === "Active").length,
      resolvedIncidents: this.incidents.filter(item => item.status === "Resolved").length
    };
  }
};

function normalizePacket(packet, fallbackId = 1) {
  return {
    id: packet.id ?? fallbackId,
    time: packet.time ||
      (packet.recorded_at ? new Date(packet.recorded_at).toLocaleTimeString("en-GB") : "N/A"),
    source: packet.source || "N/A",
    destination: packet.destination || "N/A",
    protocol: String(packet.protocol || "UNKNOWN").toUpperCase(),
    size: Number(packet.size ?? 0),
    recordedAt: packet.recorded_at || new Date().toISOString()
  };
}

export async function hydrateNetSentinelStoreFromServer() {
  try {
    const response = await fetch("/api/packets");
    if (!response.ok) {
      throw new Error(`Packets request failed: ${response.status}`);
    }

    const remotePackets = await response.json();
    if (!Array.isArray(remotePackets) || remotePackets.length === 0) {
      return false;
    }

    NetSentinelStore.packets = remotePackets.map((packet, index) => normalizePacket(packet, index + 1));
    // Notify dashboard and other modules that server data has loaded
    NetSentinelStore.publish("packets-loaded", NetSentinelStore.packets);
    return true;
  } catch (error) {
    console.warn("Using sample packet data because the Flask backend is unavailable:", error);
    return false;
  }
}

export async function hydrateIncidentsFromServer() {
  try {
    const response = await fetch("/api/incidents");
    if (!response.ok) {
      throw new Error(`Incidents request failed: ${response.status}`);
    }

    const remoteIncidents = await response.json();
    if (!Array.isArray(remoteIncidents)) {
      return false;
    }

    NetSentinelStore.incidents.splice(
      0,
      NetSentinelStore.incidents.length,
      ...remoteIncidents.map(normalizeIncident)
    );

    NetSentinelStore.publish("incidents-reset", NetSentinelStore.incidents);
    return true;
  } catch (error) {
    console.warn("Using sample incident data because the Flask backend is unavailable:", error);
    return false;
  }
}

export function initializeNetSentinelStore(packets = []) {
  if (NetSentinelStore.packets.length === 0) {
    NetSentinelStore.packets.push(...packets.map(packet => normalizePacket(packet, packet.id ?? 1)));
  }

  hydrateNetSentinelStoreFromServer();
  hydrateIncidentsFromServer();
}

window.NetSentinelStore = NetSentinelStore;