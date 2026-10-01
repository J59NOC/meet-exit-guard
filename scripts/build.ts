import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, realpathSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const projectRoot = realpathSync(fileURLToPath(new URL("../", import.meta.url)));
const outputRoot = resolve(projectRoot, "dist");

// Only remove the generated directory in this checkout; reject redirected output paths.
if (
  relative(projectRoot, outputRoot) !== "dist" ||
  (existsSync(outputRoot) && realpathSync(outputRoot) !== outputRoot)
) {
  throw new Error("Build output must be the dist directory inside this repository.");
}
rmSync(outputRoot, { recursive: true, force: true });

const require = createRequire(import.meta.url);
const compiler = join(dirname(require.resolve("typescript/package.json")), "bin", "tsc");
execFileSync(
  process.execPath,
  [compiler, "--noEmit", "--project", join(projectRoot, "tsconfig.json")],
  {
    cwd: projectRoot,
    stdio: "inherit",
  },
);

buildSync({
  absWorkingDir: projectRoot,
  entryPoints: ["src/extension/content.ts", "src/demo/demo.ts"],
  outbase: "src",
  outdir: outputRoot,
  // 分割したモジュールを、content script と通常の script タグで読み込める単一ファイルにする。
  bundle: true,
  // 実行時の import とグローバル変数の公開を避ける。
  format: "iife",
  platform: "browser",
  target: "es2025",
});

const assets = [
  ["extension/manifest.json", "extension/manifest.json"],
  ["extension/content.css", "extension/content.css"],
  ["demo/index.html", "demo/index.html"],
] as const;
for (const [source, destination] of assets) {
  const output = join(outputRoot, destination);
  mkdirSync(dirname(output), { recursive: true });
  copyFileSync(join(projectRoot, "src", source), output);
}
process.stdout.write(
  "Built: dist/extension (load in Chrome/Edge), dist/demo/index.html (local demo)\n",
);
