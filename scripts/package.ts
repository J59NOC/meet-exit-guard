import { readFileSync, writeFileSync } from "node:fs";
import { zipSync } from "fflate";

const projectRoot = new URL("../", import.meta.url);
const files: Record<string, Uint8Array> = {};
for (const name of ["manifest.json", "content.js", "content.css"]) {
  files[name] = readFileSync(new URL(`dist/extension/${name}`, projectRoot));
}
const manifest = JSON.parse(new TextDecoder().decode(files["manifest.json"]!)) as { version: string };
if (!/^\d+\.\d+\.\d+(?:\.\d+)?$/.test(manifest.version)) {
  throw new Error("Invalid extension version.");
}
const filename = `meet-exit-guard-${manifest.version}.zip`;
writeFileSync(new URL(`dist/${filename}`, projectRoot), zipSync(files, { level: 9 }));
console.log(`Packaged: dist/${filename} (extension files only)`);
