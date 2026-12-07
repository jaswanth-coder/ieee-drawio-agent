import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

function buildViewerHtml(xml: string, width: number, height: number): string {
  const config = JSON.stringify({
    highlight: "#0000ff",
    nav: false,
    resize: true,
    lightbox: false,
    xml,
  });

  const escapedAttr = config
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    @page { size: ${width}px ${height}px; margin: 0; }
    html, body {
      margin: 0;
      padding: 0;
      width: ${width}px;
      height: ${height}px;
      background: #ffffff;
      overflow: hidden;
    }
    .mxgraph {
      width: ${width}px;
      height: ${height}px;
    }
  </style>
</head>
<body>
  <div class="mxgraph" style="max-width:100%;" data-mxgraph="${escapedAttr}"></div>
  <script src="https://viewer.diagrams.net/js/viewer-static.min.js"></script>
</body>
</html>`;
}

async function exportDrawioToPdf(drawioPath: string, pdfPath: string) {
  const xml = fs.readFileSync(drawioPath, "utf8");
  const wMatch = xml.match(/pageWidth="([0-9.]+)"/);
  const hMatch = xml.match(/pageHeight="([0-9.]+)"/);
  const width = Math.ceil(Number(wMatch?.[1] || 1200));
  const height = Math.ceil(Number(hMatch?.[1] || 700));
  const html = buildViewerHtml(xml, width, height);

  const server = http.createServer((_req, res) => {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 0;

  fs.mkdirSync(path.dirname(pdfPath), { recursive: true });

  try {
    await execFileAsync("google-chrome", [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--no-pdf-header-footer",
      "--virtual-time-budget=12000",
      `--window-size=${width},${height}`,
      `--print-to-pdf=${pdfPath}`,
      `http://127.0.0.1:${port}/`,
    ]);
  } finally {
    server.close();
  }
}

const args = process.argv.slice(2);
if (args.length === 0) {
  const showcaseDir = path.resolve("showcase");
  const files = fs
    .readdirSync(showcaseDir)
    .filter((f) => f.endsWith(".drawio"))
    .sort();
  for (const file of files) {
    const inPath = path.join(showcaseDir, file);
    const outPath = path.join(showcaseDir, file.replace(/\.drawio$/, ".pdf"));
    await exportDrawioToPdf(inPath, outPath);
    const bytes = fs.statSync(outPath).size;
    console.log(`Exported ${path.relative(process.cwd(), outPath)} (${(bytes / 1024).toFixed(1)} KB)`);
  }
} else {
  const inPath = path.resolve(args[0]);
  const outPath = path.resolve(args[1] || inPath.replace(/\.drawio$/, ".pdf"));
  await exportDrawioToPdf(inPath, outPath);
  const bytes = fs.statSync(outPath).size;
  console.log(`Exported ${path.relative(process.cwd(), outPath)} (${(bytes / 1024).toFixed(1)} KB)`);
}
