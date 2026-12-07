import fs from "node:fs";
import path from "node:path";
import { compileSceneToDrawioXml, CoordinateSceneSchema } from "../src/core/scene.js";

const scenePath = path.resolve(process.argv[2] || "diagrams/workspace.scene.json");
const outPath = path.resolve(process.argv[3] || "diagrams/workspace.drawio");

const raw = fs.readFileSync(scenePath, "utf8");
const parsed = CoordinateSceneSchema.parse(JSON.parse(raw));
const xml = compileSceneToDrawioXml(parsed);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, xml, "utf8");

console.log(
  `Compiled ${path.relative(process.cwd(), scenePath)} -> ${path.relative(process.cwd(), outPath)} ` +
    `(${parsed.groups.length} groups, ${parsed.nodes.length} nodes, ${parsed.arrows.length} arrows, ${parsed.texts.length} texts)`
);
