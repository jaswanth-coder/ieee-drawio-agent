/**
 * Runs in the page's MAIN world on https://app.diagrams.net so it can
 * load generated .drawio XML directly into the live editable mxGraph canvas.
 */
(function () {
  const MSG_SOURCE = "IEEE_DRAWIO_AGENT_EXT";
  const RESP_SOURCE = "IEEE_DRAWIO_AGENT_BRIDGE";

  function findEditorUi() {
    if (window.App && window.App.main && window.App.main.editor) {
      return window.App.main;
    }
    if (window.editorUi && window.editorUi.editor) {
      return window.editorUi;
    }
    return null;
  }

  function importXmlViaEditorUi(ui, xmlText) {
    const doc = window.mxUtils.parseXml(xmlText);
    const modelNode = doc.querySelector("mxGraphModel") || doc.documentElement;
    if (!modelNode) {
      throw new Error("Could not find mxGraphModel in generated XML.");
    }
    if (typeof ui.editor.setGraphXml === "function") {
      ui.editor.setGraphXml(modelNode);
      if (ui.editor.graph && typeof ui.editor.graph.fit === "function") {
        ui.editor.graph.fit(undefined, undefined, 24);
        ui.editor.graph.center(true, true, 0.5, 0.5);
      }
      return true;
    }
    return false;
  }

  function importXmlViaSyntheticDrop(xmlText) {
    const target =
      document.querySelector(".geDiagramContainer") ||
      document.querySelector("svg")?.parentElement ||
      document.body;
    if (!target) return false;

    const file = new File([xmlText], "ieee-system-model.drawio", {
      type: "application/xml",
    });
    const dt = new DataTransfer();
    dt.items.add(file);

    const dropEvent = new DragEvent("drop", {
      bubbles: true,
      cancelable: true,
      dataTransfer: dt,
    });
    target.dispatchEvent(dropEvent);
    return true;
  }

  function readCurrentXml() {
    const ui = findEditorUi();
    if (ui && ui.editor && typeof ui.editor.getGraphXml === "function" && window.mxUtils) {
      return window.mxUtils.getXml(ui.editor.getGraphXml());
    }
    return "";
  }

  window.addEventListener("message", (event) => {
    if (event.source !== window || !event.data || event.data.source !== MSG_SOURCE) return;
    const { requestId, action, xml } = event.data;

    try {
      if (action === "LOAD_XML") {
        const ui = findEditorUi();
        let loaded = false;
        let method = "drop";
        if (ui && window.mxUtils) {
          loaded = importXmlViaEditorUi(ui, xml);
          method = "editorUi";
        }
        if (!loaded) {
          loaded = importXmlViaSyntheticDrop(xml);
          method = "drop";
        }
        window.postMessage(
          { source: RESP_SOURCE, requestId, ok: loaded, method },
          "*"
        );
      } else if (action === "GET_XML") {
        window.postMessage(
          { source: RESP_SOURCE, requestId, ok: true, xml: readCurrentXml() },
          "*"
        );
      }
    } catch (err) {
      window.postMessage(
        {
          source: RESP_SOURCE,
          requestId,
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        },
        "*"
      );
    }
  });
})();
