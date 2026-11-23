import { readFile, writeFile } from "node:fs/promises";
import process from "node:process";
import { zip } from "fflate";

const projectRoot = new URL("../", import.meta.url);
const files: Record<string, Uint8Array> = Object.fromEntries(
  await Promise.all(
    ["manifest.json", "content.js", "content.css"].map(
      async (name) =>
        [name, await readFile(new URL(`dist/extension/${name}`, projectRoot))] as const,
    ),
  ),
);
const manifest: unknown = JSON.parse(
  await readFile(new URL("dist/extension/manifest.json", projectRoot), "utf8"),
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
const archive: Uint8Array = await new Promise((resolveArchive, rejectArchive) => {
  zip(files, { level: 9 }, (error, data) => {
    if (error) {
      rejectArchive(error);
      return;
    }
    resolveArchive(data);
  });
});
const filename = `meet-exit-guard-${manifest.version}.zip`;
await writeFile(new URL(`dist/${filename}`, projectRoot), archive);
process.stdout.write(`Packaged: dist/${filename} (extension files only)\n`);
