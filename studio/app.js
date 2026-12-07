const drawioFrame = document.getElementById("drawioFrame");
const syncPill = document.getElementById("syncPill");
const reloadBtn = document.getElementById("reloadBtn");
const snapshotBtn = document.getElementById("snapshotBtn");
const pdfBtn = document.getElementById("pdfBtn");
const downloadBtn = document.getElementById("downloadBtn");
const saveBtn = document.getElementById("saveBtn");

let drawioReady = false;
let currentXml = "";
let autosaveTimer = null;
let pendingShowcaseSlug = new URLSearchParams(window.location.search).get("autoExport");

function setStatus(text, tone = "ok") {
  syncPill.textContent = text;
  syncPill.className = `sync-pill ${tone}`;
}

function postToDrawio(msg) {
  if (!drawioFrame?.contentWindow) return;
  drawioFrame.contentWindow.postMessage(JSON.stringify(msg), "*");
}

function loadXmlIntoCanvas(xml) {
  if (!xml || typeof xml !== "string" || !xml.includes("<mx")) return;
  currentXml = xml;
  if (!drawioReady) return;
  postToDrawio({
    action: "load",
    xml,
    autosave: 1,
  });
}

function requestPngSnapshot() {
  if (!drawioReady) return;
  setStatus("Saving preview PNG…", "busy");
  postToDrawio({
    action: "export",
    format: "xmlpng",
    scale: 2,
    border: 16,
    background: "#ffffff",
  });
}

async function fetchWorkspaceAndLoad() {
  setStatus("Loading workspace…", "busy");
  try {
    const res = await fetch("/api/workspace");
    const data = await res.json();
    if (!data.ok || !data.xml) throw new Error(data.error || "Failed to load workspace");
    loadXmlIntoCanvas(data.xml);
    setStatus("Live Synced", "ok");
    if (pendingShowcaseSlug) {
      setTimeout(() => {
        postToDrawio({
          action: "export",
          format: "xmlsvg",
          border: 16,
          background: "#ffffff",
        });
      }, 1500);
    }
  } catch (err) {
    setStatus(`Load failed: ${err.message}`, "err");
  }
}

async function saveXmlToDisk(xml) {
  if (!xml || typeof xml !== "string" || !xml.includes("<mx")) return;
  currentXml = xml;
  setStatus("Saving…", "busy");
  try {
    const res = await fetch("/api/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ xml }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Save failed");
    setStatus("Saved to disk", "ok");
  } catch (err) {
    setStatus(`Save error: ${err.message}`, "err");
  }
}

async function uploadShowcaseSvg(slug, svgData) {
  setStatus(`Exporting ${slug}.pdf…`, "busy");
  try {
    const res = await fetch("/api/workspace/showcase-svg", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, svgData }),
    });
    if (res.ok) {
      setStatus(`Saved ${slug}.pdf`, "ok");
    } else {
      setStatus("PDF export failed", "err");
    }
  } catch {
    setStatus("PDF export failed", "err");
  }
}

async function uploadSnapshotPng(dataUrl) {
  try {
    const res = await fetch("/api/workspace/snapshot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pngBase64: dataUrl }),
    });
    if (res.ok) {
      setStatus("Preview PNG saved", "ok");
    } else {
      setStatus("Preview save failed", "err");
    }
  } catch {
    setStatus("Preview save failed", "err");
  }
}

// ── Official draw.io Embed postMessage Protocol ──────────────────────────────
window.addEventListener("message", (event) => {
  if (!event.data || typeof event.data !== "string") return;
  let msg;
  try {
    msg = JSON.parse(event.data);
  } catch {
    return;
  }

  if (msg.event === "configure") {
    postToDrawio({
      action: "configure",
      config: {
        defaultFonts: ["Times New Roman", "Arial", "Helvetica", "Courier New"],
        css: ".geStatusAlert { display: none !important; }",
      },
    });
    return;
  }

  if (msg.event === "init") {
    drawioReady = true;
    fetchWorkspaceAndLoad();
    return;
  }

  if (msg.event === "save") {
    if (msg.xml) {
      if (autosaveTimer) clearTimeout(autosaveTimer);
      saveXmlToDisk(msg.xml);
      postToDrawio({
        action: "status",
        message: "Saved to diagrams/workspace.drawio",
        modified: false,
      });
    }
    return;
  }

  if (msg.event === "autosave") {
    if (msg.xml && msg.xml !== currentXml) {
      currentXml = msg.xml;
      if (autosaveTimer) clearTimeout(autosaveTimer);
      autosaveTimer = setTimeout(() => {
        saveXmlToDisk(currentXml);
      }, 400);
    }
    return;
  }

  if (msg.event === "export") {
    if (msg.data && typeof msg.data === "string" && msg.data.startsWith("data:image/svg+xml")) {
      const slug = pendingShowcaseSlug || "workspace";
      pendingShowcaseSlug = null;
      uploadShowcaseSvg(slug, msg.data);
      return;
    }
    if (msg.data && typeof msg.data === "string" && msg.data.startsWith("data:image/png")) {
      uploadSnapshotPng(msg.data);
    }
  }
});

// ── Server-Sent Events (Instant Push when AI edits diagrams/workspace.drawio) ─
function connectLiveEvents() {
  const es = new EventSource("/api/workspace/events");
  es.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.type === "workspace-updated" && msg.xml && msg.xml !== currentXml) {
        loadXmlIntoCanvas(msg.xml);
        setStatus("Updated from AI / Disk", "ok");
      } else if (msg.type === "export-showcase" && msg.slug && drawioReady) {
        pendingShowcaseSlug = msg.slug;
        setStatus(`Exporting ${msg.slug}.pdf…`, "busy");
        postToDrawio({
          action: "export",
          format: "xmlsvg",
          border: 16,
          background: "#ffffff",
        });
      }
    } catch {
      // ignore malformed event
    }
  };
  es.onerror = () => {
    setStatus("Reconnecting…", "busy");
  };
}
connectLiveEvents();

// ── Topbar Controls ──────────────────────────────────────────────────────────
reloadBtn.addEventListener("click", () => {
  fetchWorkspaceAndLoad();
});

saveBtn.addEventListener("click", () => {
  if (currentXml) {
    saveXmlToDisk(currentXml);
    postToDrawio({
      action: "status",
      message: "Saved to diagrams/workspace.drawio",
      modified: false,
    });
  }
});

snapshotBtn.addEventListener("click", () => {
  requestPngSnapshot();
});

pdfBtn.addEventListener("click", () => {
  if (!drawioReady) return;
  const slug = prompt("Save vector PDF to showcase/<name>.pdf:", "diagram") || "";
  if (!slug.trim()) return;
  pendingShowcaseSlug = slug.trim();
  setStatus(`Exporting ${pendingShowcaseSlug}.pdf…`, "busy");
  postToDrawio({
    action: "export",
    format: "xmlsvg",
    border: 16,
    background: "#ffffff",
  });
});

downloadBtn.addEventListener("click", () => {
  if (!currentXml) return;
  const blob = new Blob([currentXml], { type: "application/xml" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "workspace.drawio";
  a.click();
  URL.revokeObjectURL(url);
});
