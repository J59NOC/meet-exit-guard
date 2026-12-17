import { readFile } from "node:fs/promises";
import { expect, type Locator, type Page } from "@playwright/test";

declare global {
  interface Window {
    calls: { leave: number; end: number; precursors: number };
    originalListeners: number;
  }
}
interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
const [script, css, suppliedHtml]: [string, string, string] = await Promise.all([
  readFile(new URL("../dist/extension/content.js", import.meta.url), "utf8"),
  readFile(new URL("../dist/extension/content.css", import.meta.url), "utf8"),
  readFile(new URL("./fixtures/meet-dialog-disabled.html", import.meta.url), "utf8"),
]);
const fixture = (
  leave = "終了せずに自分だけ退出",
  end = "通話を終了して全員を退出させる",
  role = "dialog",
): string =>
  `<div role="${role}" aria-label="Meet"><div><button aria-label="${leave}">${leave}</button><button aria-label="${end}">${end}</button></div></div>`;

const setup = async (page: Page, html = fixture()): Promise<void> => {
  // Load the extension first, as document_start does, then Google's delegated listeners.
  await page.addInitScript({ content: script });
  await page.goto("about:blank");
  await page.evaluate(
    ({ html: markup, css: stylesheet }) => {
      document.head.innerHTML = "";
      const style = document.createElement("style");
      style.textContent = stylesheet;
      document.head.append(style);
      document.body.innerHTML = markup;
      globalThis.window.calls = { leave: 0, end: 0, precursors: 0 };
      document.addEventListener("click", (event) => {
        if (!(event.target instanceof Element)) {
          return;
        }
        const action = event.target.closest("button")?.getAttribute("data-meet-guard-action");
        if (action === "end" || action === "leave") {
          globalThis.window.calls[action] += 1;
        }
      });
      for (const type of ["mousedown", "mouseup", "pointerdown", "pointerup"]) {
        document.addEventListener(type, (event) => {
          if (
            event.target instanceof Element &&
            event.target.closest('[data-meet-guard-action="end"]')
          ) {
            globalThis.window.calls.precursors += 1;
          }
        });
      }
    },
    { html, css },
  );
  await expect(page.locator('[data-meet-guard-action="end"]')).toHaveCount(1);
};
const endButton = (page: Page): Locator => page.locator('[data-meet-guard-action="end"]');
const leaveButton = (page: Page): Locator => page.locator('[data-meet-guard-action="leave"]');
const confirmation = (page: Page): Locator => page.locator("[data-meet-guard-confirm]");
const confirmButton = (page: Page): Locator =>
  confirmation(page).getByRole("button", { name: "全員の会議を終了する", exact: true });
const cancelButton = (page: Page): Locator =>
  confirmation(page).getByRole("button", { name: "キャンセル" });
const calls = async (page: Page, expected: Partial<Window["calls"]>): Promise<void> => {
  expect(await page.evaluate(() => globalThis.window.calls)).toMatchObject(expected);
};
const boundingBoxOf = async (locator: Locator): Promise<Box> => {
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error(`Expected a visible element: ${String(locator)}`);
  }
  return box;
};

export {
  boundingBoxOf,
  calls,
  cancelButton,
  confirmation,
  confirmButton,
  endButton,
  fixture,
  leaveButton,
  setup,
  suppliedHtml,
};
