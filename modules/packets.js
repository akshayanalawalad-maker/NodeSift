import { NetSentinelStore } from "./data-store.js";

export const analyzerPackets = [
  { id: 1, time: "09:00:01", source: "192.168.1.10", destination: "192.168.1.1", protocol: "TCP", size: 512 },
  { id: 2, time: "09:00:02", source: "192.168.1.12", destination: "192.168.1.1", protocol: "UDP", size: 256 },
  { id: 3, time: "09:00:03", source: "192.168.1.15", destination: "8.8.8.8", protocol: "DNS", size: 128 },
  { id: 4, time: "09:00:04", source: "192.168.1.10", destination: "142.250.0.1", protocol: "TCP", size: 1024 },
  { id: 5, time: "09:00:05", source: "192.168.1.12", destination: "192.168.1.255", protocol: "UDP", size: 384 },
  { id: 6, time: "09:00:06", source: "192.168.1.20", destination: "192.168.1.1", protocol: "ICMP", size: 64 }
];

let refreshDashboardPackets = null;
let refreshActiveAnalyzer = null;

const demoPacketRecords = [
  { protocol: "TCP", source: "192.168.1.10", destination: "192.168.1.1", size: 512 },
  { protocol: "UDP", source: "192.168.1.12", destination: "192.168.1.1", size: 256 },
  { protocol: "DNS", source: "192.168.1.15", destination: "8.8.8.8", size: 128 },
  { protocol: "TCP", source: "192.168.1.10", destination: "142.250.0.1", size: 1024 },
  { protocol: "UDP", source: "192.168.1.12", destination: "192.168.1.255", size: 384 },
  { protocol: "ICMP", source: "192.168.1.20", destination: "192.168.1.1", size: 64 }
];

async function saveDemoPackets() {
  let savedCount = 0;

  for (const packet of demoPacketRecords) {
    try {
      const response = await fetch("/api/packets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          protocol: packet.protocol,
          source: packet.source,
          destination: packet.destination,
          size: packet.size
        })
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        console.error("Packet save failed:", errorBody);
        return;
      }

      savedCount += 1;
    } catch (error) {
      console.error("Backend connection error:", error);
      alert("Could not connect to Flask. Check that the server is running.");
      return;
    }
  }

  try {
    const response = await fetch("/api/packets");
    const packets = response.ok ? await response.json() : [];

    NetSentinelStore.packets = Array.isArray(packets)
      ? packets.map((packet, index) => ({
          id: packet.id ?? index + 1,
          time: packet.recorded_at ? new Date(packet.recorded_at).toLocaleTimeString("en-GB") : "N/A",
          source: packet.source || "N/A",
          destination: packet.destination || "N/A",
          protocol: String(packet.protocol || "UNKNOWN").toUpperCase(),
          size: Number(packet.size ?? 0),
          recordedAt: packet.recorded_at || new Date().toISOString()
        }))
      : [];
  } catch (error) {
    console.error("Failed to refresh packet list after save:", error);
  }

  alert(`${savedCount} of ${demoPacketRecords.length} demo packets saved.`);
  refreshPacketViews();
}

export function initializePacketTable() {
  const table = document.getElementById("packet-table");
  const message = document.getElementById("table-message");
  const search = document.getElementById("packet-search");

  function render(query = "") {
    const filtered = NetSentinelStore.packets.filter(packet =>
      packet.protocol.toLowerCase().includes(query.trim().toLowerCase())
    );

    table.replaceChildren();
    message.textContent = filtered.length
      ? `${filtered.length} sample record(s) shown.`
      : "No matching sample records found.";

    filtered.forEach(packet => {
      const row = document.createElement("tr");
      [packet.time, packet.source, packet.destination, packet.protocol, `${packet.size} bytes`]
        .forEach((value, index) => {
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

  refreshDashboardPackets = () => render(search.value);
  search.addEventListener("input", () => render(search.value));
  render();
}

export function refreshPacketViews() {
  refreshDashboardPackets?.();
  refreshActiveAnalyzer?.();
}

NetSentinelStore.subscribe(type => {
  if (type === "packet-added") refreshPacketViews();
});

export function renderPacketAnalyzer(workspace, initialFilter = "") {
  let searchTerm = initialFilter;
  let selectedPacketId = null;
  let selectedPacketIds = new Set();
  let selectAllFiltered = false;
  let selectedProtocol = "ALL";
  let sortBy = "newest";
  let sizeFilter = "ALL";
  let currentPage = 1;
  let packetsPerPage = 10;

  async function loadFromServer() {
    try {
      const response = await fetch("/api/packets");
      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      const packets = await response.json();
      if (!Array.isArray(packets) || packets.length === 0) return;

      NetSentinelStore.packets = packets.map((packet, index) => ({
        id: packet.id ?? index + 1,
        time: packet.recorded_at ? new Date(packet.recorded_at).toLocaleTimeString("en-GB") : "N/A",
        source: packet.source || "N/A",
        destination: packet.destination || "N/A",
        protocol: String(packet.protocol || "UNKNOWN").toUpperCase(),
        size: Number(packet.size ?? 0),
        recordedAt: packet.recorded_at || new Date().toISOString()
      }));
      render();
    } catch (error) {
      console.warn("Live packet data unavailable; keeping sample packet view:", error);
    }
  }

  function render() {
    const query = searchTerm.trim().toLowerCase();
    const filtered = NetSentinelStore.packets.filter(packet => {
      const matchesSearch = [
        String(packet.id),
        String(packet.protocol),
        String(packet.source),
        String(packet.destination),
        String(packet.size)
      ].some(value => value.toLowerCase().includes(query));

      const matchesProtocol =
        selectedProtocol === "ALL" ||
        String(packet.protocol).toUpperCase() === selectedProtocol;

      const matchesSize =
        sizeFilter === "ALL" ||
        (sizeFilter === "LARGE" && Number(packet.size) >= 1000) ||
        (sizeFilter === "SMALL" && Number(packet.size) < 200);

      return matchesSearch && matchesProtocol && matchesSize;
    });

    filtered.sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return Number(a.id) - Number(b.id);

        case "size-asc":
          return Number(a.size) - Number(b.size);

        case "size-desc":
          return Number(b.size) - Number(a.size);

        case "protocol":
          return String(a.protocol).localeCompare(String(b.protocol));

        case "newest":
        default:
          return Number(b.id) - Number(a.id);
      }
    });

    const totalPages = Math.max(
      1,
      Math.ceil(filtered.length / packetsPerPage)
    );

    currentPage = Math.min(currentPage, totalPages);

    const startIndex = (currentPage - 1) * packetsPerPage;

    const pagePackets = filtered.slice(
      startIndex,
      startIndex + packetsPerPage
    );

    const totalPackets = filtered.length;

    const totalBytes = filtered.reduce(
      (sum, packet) => sum + (Number(packet.size) || 0),
      0
    );
    const averagePacketSize = totalPackets > 0
  ? Math.round(totalBytes / totalPackets)
  : 0;

    const uniqueSources = new Set(
      filtered
        .map(packet => packet.source)
        .filter(source => source && source !== "N/A")
    ).size;

    const protocolCounts = filtered.reduce((counts, packet) => {
      const protocol = String(packet.protocol || "UNKNOWN").toUpperCase();
      counts[protocol] = (counts[protocol] || 0) + 1;
      return counts;
    }, {});

    const protocolSummary = Object.entries(protocolCounts)
      .map(([protocol, count]) => `${protocol}: ${count}`)
      .join(" · ") || "No packets";

    workspace.innerHTML = `
      <h2>Packet Analyzer</h2>
      <p>Loading packet data from the NetSentinel backend…</p>
      <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin:12px 0;">
        <input id="packet-search-box" type="search" placeholder="Search packet ID, protocol, IP, or size..." aria-label="Search packets">
        <button id="save-demo-packets" type="button">Save Demo Packets</button>
        <button id="export-packets-csv" type="button">Export CSV</button>
        <button id="export-selected-csv" type="button">Export Selected CSV</button>
        <span id="selected-packet-count">0 selected</span>
        <button id="clear-packet-selection" type="button">
          Clear Selection
        </button>
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin:12px 0;">
        <div id="protocol-filters" class="packet-filters"></div>
        <div id="size-filters" style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" data-size-filter="ALL">All Sizes</button>
          <button type="button" data-size-filter="LARGE">Large (≥ 1000 B)</button>
          <button type="button" data-size-filter="SMALL">Small (&lt; 200 B)</button>
        </div>

        <label for="packet-sort">Sort by:</label>
        <select id="packet-sort">
          <option value="newest">Newest ID first</option>
          <option value="oldest">Oldest ID first</option>
          <option value="size-asc">Smallest packet first</option>
          <option value="size-desc">Largest packet first</option>
          <option value="protocol">Protocol A–Z</option>
        </select>
      </div>
      <div class="packet-stats" style="display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:12px; margin:16px 0;">
        <div class="packet-detail-card">
          <h3>Total Packets</h3>
          <p>${totalPackets}</p>
        </div>

        <div class="packet-detail-card">
          <h3>Total Data Size</h3>
          <p>${totalBytes.toLocaleString()} bytes</p>
        </div>

        <div class="packet-detail-card">
          <h3>Average Packet Size</h3>
          <p>${averagePacketSize.toLocaleString()} bytes</p>
        </div>

        <div class="packet-detail-card">
          <h3>Unique Sources</h3>
          <p>${uniqueSources}</p>
        </div>

        <div class="packet-detail-card">
          <h3>Protocol Breakdown</h3>
          <p>${protocolSummary}</p>
        </div>
      </div>
      <div class="table-wrapper"><table><thead><tr>
        <th><input type="checkbox" id="select-all-packets" aria-label="Select all filtered packets"></th>
        <th>ID</th><th>Time</th><th>Source</th><th>Destination</th><th>Protocol</th><th>Size</th>
      </tr></thead><tbody>
        ${filtered.length ? pagePackets.map(packet => {
          const isSelected = String(packet.id) === String(selectedPacketId);
          return `
          <tr data-packet-id="${packet.id}" class="packet-row${isSelected ? ' selected' : ''}">
            <td>
              <input type="checkbox" class="packet-select"
                data-select-id="${packet.id}"
                aria-label="Select packet ${packet.id}"
                ${selectedPacketIds.has(String(packet.id)) ? "checked" : ""}>
            </td>
            <td>${packet.id}</td><td>${packet.time}</td>
            <td>${packet.source}</td><td>${packet.destination}</td><td>${packet.protocol}</td>
            <td>${packet.size} B <button type="button" class="copy-packet-details" data-packet-id="${packet.id}" aria-label="Copy details for packet ${packet.id}">Copy</button></td>
          </tr>`;
        }).join("") : '<tr><td colspan="7">No matching packets found.</td></tr>'}
      </tbody></table></div>
      <div id="packet-pagination" style="display:flex; gap:10px; align-items:center; justify-content:center; margin:16px 0;">
        <label for="packets-per-page">Rows:</label>
        <select id="packets-per-page">
          <option value="10">10</option>
          <option value="25">25</option>
          <option value="50">50</option>
        </select>
        <button id="previous-page" type="button">Previous</button>
        <span id="page-info"></span>
        <button id="next-page" type="button">Next</button>
      </div>
      <div id="packet-details"></div>
    `;

    const pageInfo = workspace.querySelector("#page-info");
    const previousButton = workspace.querySelector("#previous-page");
    const nextButton = workspace.querySelector("#next-page");

    const firstVisible = filtered.length
      ? startIndex + 1
      : 0;

    const lastVisible = Math.min(
      startIndex + packetsPerPage,
      filtered.length
    );

    pageInfo.textContent =
      `Showing ${firstVisible}–${lastVisible} of ${filtered.length} packets · Page ${currentPage}/${totalPages}`;

    previousButton.disabled = currentPage === 1;
    nextButton.disabled = currentPage === totalPages;

    previousButton.addEventListener("click", () => {
      if (currentPage > 1) {
        currentPage--;
        render();
      }
    });

    nextButton.addEventListener("click", () => {
      if (currentPage < totalPages) {
        currentPage++;
        render();
      }
    });

    const pageSizeSelect = workspace.querySelector("#packets-per-page");

    pageSizeSelect.value = String(packetsPerPage);

    pageSizeSelect.addEventListener("change", () => {
      packetsPerPage = Number(pageSizeSelect.value);
      currentPage = 1;
      render();
    });

    const search = workspace.querySelector("#packet-search-box");
    search.value = searchTerm;
    search.addEventListener("input", () => {
      searchTerm = search.value;
      currentPage = 1;
      render();
      const nextSearch = workspace.querySelector("#packet-search-box");
      nextSearch.focus();
      nextSearch.setSelectionRange(searchTerm.length, searchTerm.length);
    });

    const filters = workspace.querySelector("#protocol-filters");
    ["ALL", "TCP", "UDP", "DNS", "ICMP"].forEach(protocol => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = protocol;
      button.addEventListener("click", () => {
        selectedProtocol = protocol;
        currentPage = 1;
        render();
      });
      filters.appendChild(button);
    });

    workspace.querySelectorAll("[data-size-filter]").forEach(button => {
      button.addEventListener("click", () => {
        sizeFilter = button.dataset.sizeFilter;
        currentPage = 1;
        render();
      });
    });

    const sortSelect = workspace.querySelector("#packet-sort");
    sortSelect.value = sortBy;

    sortSelect.addEventListener("change", () => {
      sortBy = sortSelect.value;
      currentPage = 1;
      render();
    });

    const saveButton = workspace.querySelector("#save-demo-packets");
    if (saveButton) {
      saveButton.addEventListener("click", async () => {
        saveButton.disabled = true;
        saveButton.textContent = "Saving...";
        await saveDemoPackets();
        saveButton.disabled = false;
        saveButton.textContent = "Save Demo Packets";
      });
    }

    const exportButton = workspace.querySelector("#export-packets-csv");

    exportButton.addEventListener("click", () => {
      if (filtered.length === 0) {
        alert("No packets to export.");
        return;
      }

      const headers = [
        "ID",
        "Time",
        "Source",
        "Destination",
        "Protocol",
        "Size (bytes)"
      ];

      const escapeCSV = value =>
        `"${String(value ?? "").replace(/"/g, '""')}"`;

      const rows = filtered.map(packet => [
        packet.id,
        packet.time,
        packet.source,
        packet.destination,
        packet.protocol,
        packet.size
      ]);

      const csv = [
        headers,
        ...rows
      ].map(row => row.map(escapeCSV).join(",")).join("\r\n");

      const blob = new Blob(["\uFEFF", csv], {
        type: "text/csv;charset=utf-8;"
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "nodesift-packets.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    });

    const exportSelectedButton = workspace.querySelector("#export-selected-csv");

    exportSelectedButton.addEventListener("click", () => {
      const selectedPackets = filtered.filter(packet =>
        selectedPacketIds.has(String(packet.id))
      );

      if (selectedPackets.length === 0) {
        alert("Select at least one packet to export.");
        return;
      }

      const headers = [
        "ID", "Time", "Source", "Destination", "Protocol", "Size (bytes)"
      ];

      const escapeCSV = value =>
        `"${String(value ?? "").replace(/"/g, '""')}"`;

      const rows = selectedPackets.map(packet => [
        packet.id,
        packet.time,
        packet.source,
        packet.destination,
        packet.protocol,
        packet.size
      ]);

      const csv = [headers, ...rows]
        .map(row => row.map(escapeCSV).join(","))
        .join("\r\n");

      const blob = new Blob(["\uFEFF", csv], {
        type: "text/csv;charset=utf-8;"
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "nodesift-selected-packets.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);

      alert(`${selectedPackets.length} selected packet(s) exported.`);
    });

    const selectAllCheckbox = workspace.querySelector("#select-all-packets");

    if (selectAllCheckbox) {
      selectAllCheckbox.checked =
        filtered.length > 0 &&
        filtered.every(packet =>
          selectedPacketIds.has(String(packet.id))
        );

      selectAllCheckbox.indeterminate =
        filtered.some(packet =>
          selectedPacketIds.has(String(packet.id))
        ) && !selectAllCheckbox.checked;

      selectAllCheckbox.addEventListener("change", () => {
        filtered.forEach(packet => {
          const id = String(packet.id);

          if (selectAllCheckbox.checked) {
            selectedPacketIds.add(id);
          } else {
            selectedPacketIds.delete(id);
          }
        });

        render();
      });
    }

    workspace.querySelectorAll(".packet-select").forEach(checkbox => {
      checkbox.addEventListener("change", () => {
        const id = checkbox.dataset.selectId;

        if (checkbox.checked) {
          selectedPacketIds.add(id);
        } else {
          selectedPacketIds.delete(id);
        }

        render();
      });
    });

    workspace.querySelectorAll(".copy-packet-details").forEach(button => {
      button.addEventListener("click", async () => {
        const packet = filtered.find(
          item => String(item.id) === button.dataset.packetId
        );
        if (!packet) return;

        const packetDetails = [
          `Packet ID: ${packet.id}`,
          `Time: ${packet.time}`,
          `Source: ${packet.source}`,
          `Destination: ${packet.destination}`,
          `Protocol: ${packet.protocol}`,
          `Size: ${packet.size} B`
        ].join("\n");

        try {
          await navigator.clipboard.writeText(packetDetails);
          alert("Packet details copied!");
        } catch {
          alert("Copy failed. Please select and copy the packet details manually.");
        }
      });
    });

    const selectionCount = workspace.querySelector(
      "#selected-packet-count"
    );

    if (selectionCount) {
      selectionCount.textContent =
        `${selectedPacketIds.size} selected`;
    }

    const clearSelectionButton = workspace.querySelector(
      "#clear-packet-selection"
    );

    if (clearSelectionButton) {
      clearSelectionButton.addEventListener("click", () => {
        selectedPacketIds.clear();
        render();
      });
    }

    if (selectedPacketId !== null) {
      const packet = NetSentinelStore.packets.find(
        item => String(item.id) === selectedPacketId
      );

      if (packet && filtered.includes(packet)) {
        const details = workspace.querySelector("#packet-details");

        details.innerHTML = `
          <div class="packet-detail-card">
            <h3>Packet Details #${packet.id}</h3>

            <p><strong>Packet ID:</strong> ${packet.id}</p>
            <p><strong>Time:</strong> ${packet.time}</p>

            <p>
              <strong>Protocol:</strong>
              <span class="protocol">${packet.protocol}</span>
            </p>

            <p>
              <strong>Source IP:</strong>
              <span id="packet-source-ip"></span>
              <button type="button" id="copy-source-ip">Copy Source</button>
            </p>

            <p>
              <strong>Destination IP:</strong>
              <span id="packet-destination-ip"></span>
              <button type="button" id="copy-destination-ip">Copy Destination</button>
            </p>

            <p><strong>Packet Size:</strong> ${Number(packet.size).toLocaleString()} bytes</p>

            <p>
              <strong>Data Size:</strong>
              ${(Number(packet.size) / 1024).toFixed(2)} KB
            </p>
          </div>
        `;

        details.querySelector("#packet-source-ip").textContent = packet.source;
        details.querySelector("#packet-destination-ip").textContent = packet.destination;

        details.querySelector("#copy-source-ip").addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(String(packet.source));
            alert("Source IP copied!");
          } catch {
            alert("Copy failed. Please select and copy the IP manually.");
          }
        });

        details.querySelector("#copy-destination-ip").addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(String(packet.destination));
            alert("Destination IP copied!");
          } catch {
            alert("Copy failed. Please select and copy the IP manually.");
          }
        });
      }
    }
  }

  workspace.onclick = event => {
    if (event.target.closest("input, button, select, label")) {
      return;
    }

    const row = event.target.closest("[data-packet-id]");
    if (!row) return;
    selectedPacketId = row.dataset.packetId;
    render();
  };

  refreshActiveAnalyzer = () => {
    if (workspace.dataset.page === "Packet Analyzer" && document.activeElement?.id !== "packet-search-box") {
      render();
    }
  };

  loadFromServer();
  render();
}