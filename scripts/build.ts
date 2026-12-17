import { spawn } from "node:child_process";
import { once } from "node:events";
import { copyFile, mkdir, realpath, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import tsconfig from "../tsconfig.json" with { type: "json" };

const projectRoot: string = await realpath(fileURLToPath(new URL("../", import.meta.url)));
const outputRoot = resolve(projectRoot, "dist");

// A missing output directory has nothing to redirect, so it resolves to itself.
const resolvedOutputRoot: string = await realpath(outputRoot).catch((error: unknown) => {
  if (error instanceof Error && "code" in error && error.code === "ENOENT") {
    return outputRoot;
  }
  throw error;
});
// Only remove the generated directory in this checkout; reject redirected output paths.
if (relative(projectRoot, outputRoot) !== "dist" || resolvedOutputRoot !== outputRoot) {
  throw new Error("Build output must be the dist directory inside this repository.");
}
await rm(outputRoot, { recursive: true, force: true });

const require = createRequire(import.meta.url);
const compiler = join(dirname(require.resolve("typescript/package.json")), "bin", "tsc");
const typeCheck = spawn(
  process.execPath,
  [compiler, "--noEmit", "--project", join(projectRoot, "tsconfig.json")],
  {
    cwd: projectRoot,
    stdio: "inherit",
  },
);
const [exitCode, signal]: unknown[] = await once(typeCheck, "close");
if (exitCode !== 0) {
  throw new Error(`Type check failed (exit code: ${String(exitCode)}, signal: ${String(signal)}).`);
}

await build({
  absWorkingDir: projectRoot,
  entryPoints: ["src/extension/content.ts", "src/demo/demo.ts"],
  outbase: "src",
  outdir: outputRoot,
  // 分割したモジュールを、content script と通常の script タグで読み込める単一ファイルにする。
  bundle: true,
  // 実行時の import とグローバル変数の公開を避ける。
  format: "iife",
  platform: "browser",
  // esbuild は tsconfig の target を出力に反映しないため、明示的に渡す。
  target: tsconfig.compilerOptions.target,
});

const assets = [
  ["extension/manifest.json", "extension/manifest.json"],
  ["extension/content.css", "extension/content.css"],
  ["demo/index.html", "demo/index.html"],
] as const;
await Promise.all(
  assets.map(async ([source, destination]) => {
    const output = join(outputRoot, destination);
    await mkdir(dirname(output), { recursive: true });
    await copyFile(join(projectRoot, "src", source), output);
  }),
);
process.stdout.write(
  "Built: dist/extension (load in Chrome/Edge), dist/demo/index.html (local demo)\n",
);
