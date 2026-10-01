import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";
import { zipSync } from "fflate";

const projectRoot = new URL("../", import.meta.url);
const files: Record<string, Uint8Array> = {};
for (const name of ["manifest.json", "content.js", "content.css"]) {
  files[name] = readFileSync(new URL(`dist/extension/${name}`, projectRoot));
}
const manifest: unknown = JSON.parse(
  readFileSync(new URL("dist/extension/manifest.json", projectRoot), "utf8"),
);
if (
  typeof manifest !== "object" ||
  manifest === null ||
  !("version" in manifest) ||
  typeof manifest.version !== "string" ||
  !/^\d+\.\d+\.\d+(?:\.\d+)?$/u.test(manifest.version)
) {
  throw new Error("Invalid extension version.");
}
const filename = `meet-exit-guard-${manifest.version}.zip`;
writeFileSync(new URL(`dist/${filename}`, projectRoot), zipSync(files, { level: 9 }));
process.stdout.write(`Packaged: dist/${filename} (extension files only)\n`);
