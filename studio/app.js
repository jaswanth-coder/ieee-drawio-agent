const drawioFrame = document.getElementById("drawioFrame");
const statusPill = document.getElementById("statusPill");
const promptInput = document.getElementById("promptInput");
const themeSelect = document.getElementById("themeSelect");
const columnSelect = document.getElementById("columnSelect");
const generateBtn = document.getElementById("generateBtn");
const refineSection = document.getElementById("refineSection");
const refineInput = document.getElementById("refineInput");
const refineBtn = document.getElementById("refineBtn");
const critiqueBtn = document.getElementById("critiqueBtn");
const downloadXmlBtn = document.getElementById("downloadXmlBtn");
const traceList = document.getElementById("traceList");
const metricsBadge = document.getElementById("metricsBadge");
const criticSection = document.getElementById("criticSection");
const criticScore = document.getElementById("criticScore");
const criticList = document.getElementById("criticList");
const apiKeyInput = document.getElementById("apiKeyInput");
const modelSelect = document.getElementById("modelSelect");
const saveSettingsBtn = document.getElementById("saveSettingsBtn");

let drawioReady = false;
let currentIr = null;
let currentXml = "";
let pendingXmlToLoad = null;
let pendingExportResolve = null;

// Restore saved settings
apiKeyInput.value = localStorage.getItem("ieee_gemini_key") || "";
modelSelect.value = localStorage.getItem("ieee_gemini_model") || "gemini-2.5-flash";

saveSettingsBtn.addEventListener("click", () => {
  localStorage.setItem("ieee_gemini_key", apiKeyInput.value.trim());
  localStorage.setItem("ieee_gemini_model", modelSelect.value);
  saveSettingsBtn.textContent = "Saved!";
  setTimeout(() => (saveSettingsBtn.textContent = "Save Settings"), 1200);
});

// Preset chips
document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    promptInput.value = chip.dataset.prompt || "";
    promptInput.focus();
  });
});

// Check backend health
async function checkHealth() {
  try {
    const res = await fetch("/api/health");
    const data = await res.json();
    const hasKey = data.hasServerGeminiKey || Boolean(apiKeyInput.value.trim());
    statusPill.textContent = hasKey ? "Gemini Ready" : "Demo + Key Ready";
    statusPill.classList.add("ready");
  } catch {
    statusPill.textContent = "Server Offline";
  }
}
checkHealth();

// ── Official draw.io Embed postMessage Protocol ──────────────────────────────
function postToDrawio(msg) {
  if (!drawioFrame.contentWindow) return;
  drawioFrame.contentWindow.postMessage(JSON.stringify(msg), "*");
}

function loadXmlIntoDrawio(xml) {
  currentXml = xml;
  if (!drawioReady) {
    pendingXmlToLoad = xml;
    return;
  }
  postToDrawio({
    action: "load",
    autosave: 1,
    xml,
  });
}

window.addEventListener("message", (event) => {
  if (typeof event.data !== "string" || !event.data.startsWith("{")) return;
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
        defaultFonts: ["Times New Roman", "Arial", "Helvetica"],
        mathEnabled: true,
        compressXml: false,
      },
    });
  } else if (msg.event === "init") {
    drawioReady = true;
    if (pendingXmlToLoad) {
      loadXmlIntoDrawio(pendingXmlToLoad);
      pendingXmlToLoad = null;
    } else {
      // Load an empty clean white page so draw.io exits the splash spinner
      postToDrawio({
        action: "load",
        autosave: 1,
        xml: `<mxfile><diagram name="IEEE System Model"><mxGraphModel math="1" grid="1" gridSize="10" page="1" pageWidth="840" pageHeight="480"><root><mxCell id="0"/><mxCell id="1" parent="0"/></root></mxGraphModel></diagram></mxfile>`,
      });
    }
  } else if (msg.event === "autosave" || msg.event === "save") {
    if (msg.xml) {
      currentXml = msg.xml;
    }
  } else if (msg.event === "export") {
    if (pendingExportResolve && msg.data) {
      pendingExportResolve(msg.data);
      pendingExportResolve = null;
    }
  }
});

function requestPngExportFromDrawio() {
  return new Promise((resolve, reject) => {
    if (!drawioReady) {
      reject(new Error("draw.io editor is not ready yet."));
      return;
    }
    pendingExportResolve = resolve;
    postToDrawio({
      action: "export",
      format: "png",
      scale: 2,
      border: 16,
      background: "#ffffff",
    });
    setTimeout(() => {
      if (pendingExportResolve) {
        pendingExportResolve = null;
        reject(new Error("Timed out waiting for PNG export from draw.io."));
      }
    }, 10000);
  });
}

// ── UI Rendering Helpers ─────────────────────────────────────────────────────
function renderTrace(steps) {
  traceList.innerHTML = "";
  for (const s of steps) {
    const li = document.createElement("li");
    li.className = "trace-item";
    const badge = document.createElement("span");
    badge.className = `trace-stage ${s.stage}`;
    badge.textContent = s.stage;
    const text = document.createElement("span");
    text.textContent = s.message;
    li.appendChild(badge);
    li.appendChild(text);
    traceList.appendChild(li);
  }
}

function applyGenerationResult(data) {
  currentIr = data.ir;
  renderTrace(data.steps || []);
  metricsBadge.textContent = `${data.layout.nodeCount} nodes · ${data.layout.edgeCount} edges · ${data.layout.width}×${data.layout.height}`;
  refineSection.classList.remove("hidden");
  loadXmlIntoDrawio(data.xml);
}

// ── Generate Handler ─────────────────────────────────────────────────────────
generateBtn.addEventListener("click", async () => {
  const prompt = promptInput.value.trim();
  if (!prompt) {
    promptInput.focus();
    return;
  }

  generateBtn.disabled = true;
  generateBtn.textContent = "Agent designing IEEE diagram…";
  criticSection.classList.add("hidden");
  renderTrace([{ stage: "planner", message: "Starting IEEE diagram agent pipeline..." }]);

  try {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        theme: themeSelect.value,
        columnMode: columnSelect.value,
        apiKey: apiKeyInput.value.trim() || undefined,
        model: modelSelect.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Generation failed");
    applyGenerationResult(data);
  } catch (err) {
    renderTrace([{ stage: "error", message: err.message || String(err) }]);
  } finally {
    generateBtn.disabled = false;
    generateBtn.textContent = "Generate IEEE Diagram";
  }
});

// ── Refine Handler ───────────────────────────────────────────────────────────
refineBtn.addEventListener("click", async () => {
  const instruction = refineInput.value.trim();
  if (!instruction || !currentIr) return;

  refineBtn.disabled = true;
  refineBtn.textContent = "Refining…";

  try {
    const res = await fetch("/api/refine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        currentIr,
        instruction,
        userXmlContext: currentXml,
        theme: themeSelect.value,
        columnMode: columnSelect.value,
        apiKey: apiKeyInput.value.trim() || undefined,
        model: modelSelect.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Refinement failed");
    refineInput.value = "";
    applyGenerationResult(data);
  } catch (err) {
    renderTrace([{ stage: "error", message: err.message || String(err) }]);
  } finally {
    refineBtn.disabled = false;
    refineBtn.textContent = "Refine";
  }
});

// ── Vision Critic Handler ────────────────────────────────────────────────────
critiqueBtn.addEventListener("click", async () => {
  if (!currentIr) return;
  critiqueBtn.disabled = true;
  critiqueBtn.textContent = "Exporting PNG…";

  try {
    const pngBase64 = await requestPngExportFromDrawio();
    critiqueBtn.textContent = "Reviewing…";
    const res = await fetch("/api/critique", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        currentIr,
        pngBase64,
        apiKey: apiKeyInput.value.trim() || undefined,
        model: modelSelect.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Critique failed");

    criticSection.classList.remove("hidden");
    criticScore.textContent = `Score: ${data.score}/10`;
    criticList.innerHTML = "";
    for (const item of data.feedback || []) {
      const li = document.createElement("li");
      li.className = "trace-item";
      li.textContent = `• ${item}`;
      criticList.appendChild(li);
    }

    if (data.improved) {
      applyGenerationResult(data.improved);
    }
  } catch (err) {
    criticSection.classList.remove("hidden");
    criticScore.textContent = "Error";
    criticList.innerHTML = `<li class="trace-item">${err.message || String(err)}</li>`;
  } finally {
    critiqueBtn.disabled = false;
    critiqueBtn.textContent = "Vision Critique (PNG)";
  }
});

// ── Download .drawio File ────────────────────────────────────────────────────
downloadXmlBtn.addEventListener("click", () => {
  if (!currentXml) return;
  const blob = new Blob([currentXml], { type: "application/xml" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(currentIr?.title || "ieee-diagram").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.drawio`;
  a.click();
  URL.revokeObjectURL(url);
});
