(function () {
  if (document.getElementById("ieee-agent-toggle")) return;

  const MSG_SOURCE = "IEEE_DRAWIO_AGENT_EXT";
  const RESP_SOURCE = "IEEE_DRAWIO_AGENT_BRIDGE";
  let backendUrl = "http://localhost:3456";
  let currentIr = null;

  function callBridge(action, payload = {}) {
    return new Promise((resolve, reject) => {
      const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const onMsg = (event) => {
        if (
          event.source !== window ||
          !event.data ||
          event.data.source !== RESP_SOURCE ||
          event.data.requestId !== requestId
        ) {
          return;
        }
        window.removeEventListener("message", onMsg);
        if (event.data.ok) resolve(event.data);
        else reject(new Error(event.data.error || "Bridge action failed"));
      };
      window.addEventListener("message", onMsg);
      window.postMessage({ source: MSG_SOURCE, requestId, action, ...payload }, "*");
      setTimeout(() => {
        window.removeEventListener("message", onMsg);
        reject(new Error("Timed out talking to draw.io page bridge."));
      }, 5000);
    });
  }

  // Toggle button
  const toggleBtn = document.createElement("button");
  toggleBtn.id = "ieee-agent-toggle";
  toggleBtn.textContent = "IEEE Diagram Agent";
  document.body.appendChild(toggleBtn);

  // Floating drawer
  const drawer = document.createElement("div");
  drawer.id = "ieee-agent-drawer";
  drawer.className = "ieee-hidden";
  drawer.innerHTML = `
    <div class="ieee-hdr">
      <h2>IEEE Diagram Agent</h2>
      <button class="ieee-close" id="ieee-close-btn" title="Close">&times;</button>
    </div>
    <div class="ieee-body">
      <div>
        <label class="ieee-label">Backend Server URL</label>
        <input id="ieee-backend" class="ieee-input" value="http://localhost:3456" />
      </div>
      <div>
        <label class="ieee-label">Gemini API Key (optional if in .env)</label>
        <input id="ieee-apikey" class="ieee-input" type="password" placeholder="AIza..." />
      </div>
      <div>
        <label class="ieee-label">System Model Prompt</label>
        <textarea id="ieee-prompt" class="ieee-textarea" placeholder="Describe your IEEE system model (e.g., 6G RIS wireless system with MEC server, base station, UE, and CSI feedback)..."></textarea>
      </div>
      <div class="ieee-grid">
        <div>
          <label class="ieee-label">Theme</label>
          <select id="ieee-theme" class="ieee-select">
            <option value="ieee-blue-slate">Blue-Slate</option>
            <option value="ieee-classic">Classic Navy</option>
            <option value="ieee-okabe-ito">Okabe-Ito</option>
            <option value="ieee-monochrome">Monochrome B&amp;W</option>
          </select>
        </div>
        <div>
          <label class="ieee-label">Column</label>
          <select id="ieee-col" class="ieee-select">
            <option value="double-column">Double-Col</option>
            <option value="single-column">Single-Col</option>
          </select>
        </div>
      </div>
      <button id="ieee-gen-btn" class="ieee-btn">Generate onto draw.io Canvas</button>
      <div id="ieee-refine-wrap" style="display:none;">
        <label class="ieee-label">Refine Current Diagram</label>
        <input id="ieee-refine-input" class="ieee-input" placeholder="e.g. Switch to monochrome B&amp;W..." />
        <button id="ieee-refine-btn" class="ieee-btn ieee-btn-sec" style="width:100%;margin-top:6px;">Apply Refinement</button>
      </div>
      <div class="ieee-log" id="ieee-log">Ready. Make sure the local IEEE Agent server is running (<code>npm start</code>).</div>
    </div>
  `;
  document.body.appendChild(drawer);

  const logEl = drawer.querySelector("#ieee-log");
  const backendEl = drawer.querySelector("#ieee-backend");
  const apiKeyEl = drawer.querySelector("#ieee-apikey");
  const promptEl = drawer.querySelector("#ieee-prompt");
  const themeEl = drawer.querySelector("#ieee-theme");
  const colEl = drawer.querySelector("#ieee-col");
  const genBtn = drawer.querySelector("#ieee-gen-btn");
  const refineWrap = drawer.querySelector("#ieee-refine-wrap");
  const refineInput = drawer.querySelector("#ieee-refine-input");
  const refineBtn = drawer.querySelector("#ieee-refine-btn");

  const setLog = (lines) => {
    logEl.innerHTML = lines.map((l) => `<div>• ${l}</div>`).join("");
  };

  toggleBtn.addEventListener("click", () => drawer.classList.toggle("ieee-hidden"));
  drawer.querySelector("#ieee-close-btn").addEventListener("click", () => drawer.classList.add("ieee-hidden"));

  genBtn.addEventListener("click", async () => {
    const prompt = promptEl.value.trim();
    if (!prompt) return;
    backendUrl = backendEl.value.trim().replace(/\/+$/, "");
    genBtn.disabled = true;
    setLog(["Contacting IEEE Agent backend..."]);

    try {
      const res = await fetch(`${backendUrl}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          theme: themeEl.value,
          columnMode: colEl.value,
          apiKey: apiKeyEl.value.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");

      currentIr = data.ir;
      const bridgeRes = await callBridge("LOAD_XML", { xml: data.xml });
      refineWrap.style.display = "block";
      setLog([
        ...(data.steps || []).map((s) => `[${s.stage}] ${s.message}`),
        `Loaded into app.diagrams.net (${bridgeRes.method}).`,
      ]);
    } catch (err) {
      setLog([`Error: ${err.message || err}`]);
    } finally {
      genBtn.disabled = false;
    }
  });

  refineBtn.addEventListener("click", async () => {
    const instruction = refineInput.value.trim();
    if (!instruction || !currentIr) return;
    backendUrl = backendEl.value.trim().replace(/\/+$/, "");
    refineBtn.disabled = true;
    setLog(["Reading live canvas & refining..."]);

    try {
      let liveXml = "";
      try {
        const xmlRes = await callBridge("GET_XML");
        liveXml = xmlRes.xml || "";
      } catch {
        // Optional
      }
      const res = await fetch(`${backendUrl}/api/refine`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentIr,
          instruction,
          userXmlContext: liveXml,
          theme: themeEl.value,
          columnMode: colEl.value,
          apiKey: apiKeyEl.value.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Refinement failed");

      currentIr = data.ir;
      await callBridge("LOAD_XML", { xml: data.xml });
      refineInput.value = "";
      setLog((data.steps || []).map((s) => `[${s.stage}] ${s.message}`));
    } catch (err) {
      setLog([`Error: ${err.message || err}`]);
    } finally {
      refineBtn.disabled = false;
    }
  });
})();
