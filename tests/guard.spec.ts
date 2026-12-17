import { expect, test } from "@playwright/test";
import {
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
} from "./helpers.js";

const NonEmptyAttribute: RegExp = /.+/u;

test("supplied disabled Meet HTML: swap DOM and visual positions without enabling end", async ({
  page,
}) => {
  await setup(page, suppliedHtml);
  await expect(endButton(page)).toBeDisabled();
  const order = await page
    .locator("[data-meet-guard-actions] > button")
    .evaluateAll((buttons) =>
      buttons.map((button) => button.getAttribute("data-meet-guard-action")),
    );
  expect(order).toEqual(["end", "leave"]);
  const endBox = await boundingBoxOf(endButton(page));
  const leaveBox = await boundingBoxOf(leaveButton(page));
  expect(endBox.x + endBox.width).toBeLessThan(leaveBox.x);
  await leaveButton(page).click();
  await expect(confirmation(page)).toHaveCount(0);
  await calls(page, { leave: 1, end: 0 });
});

test("mouse end is blocked until checkbox and explicit confirmation; replay happens once", async ({
  page,
}) => {
  await setup(page);
  await test.step("end click opens a confirmation without ending", async () => {
    await endButton(page).click();
    await expect(confirmation(page)).toHaveCount(1);
    await calls(page, { end: 0, precursors: 0 });
    await expect(confirmButton(page)).toBeDisabled();
    await expect(cancelButton(page)).toBeFocused();
  });
  await test.step("checkbox and explicit confirmation replay the end click", async () => {
    await confirmation(page).getByRole("checkbox").check();
    await confirmButton(page).click();
    await calls(page, { end: 1 });
    await expect(confirmation(page)).toHaveCount(0);
  });
  await test.step("the next end click is guarded again", async () => {
    await endButton(page).click();
    await calls(page, { end: 1 });
    await expect(confirmButton(page)).toBeDisabled();
  });
});

test("cancel, Escape, and unchecked confirmation never end the meeting", async ({ page }) => {
  await setup(page);
  await test.step("cancel closes and restores focus", async () => {
    await endButton(page).click();
    await cancelButton(page).click();
    await expect(endButton(page)).toBeFocused();
  });
  await test.step("Escape closes", async () => {
    await endButton(page).click();
    await page.keyboard.press("Escape");
    await expect(confirmation(page)).toHaveCount(0);
  });
  await test.step("unchecking disables the confirmation again", async () => {
    await endButton(page).click();
    await confirmation(page).getByRole("checkbox").check();
    await confirmation(page).getByRole("checkbox").uncheck();
    await expect(confirmButton(page)).toBeDisabled();
  });
  await calls(page, { end: 0 });
});

for (const key of ["Enter", "Space"]) {
  test(`keyboard ${key} also requires confirmation and traps focus`, async ({ page }) => {
    await setup(page);
    await endButton(page).focus();
    await page.keyboard.press(key);
    await expect(confirmation(page)).toHaveCount(1);
    await calls(page, { end: 0 });
    await page.keyboard.press("Tab");
    await expect(confirmation(page).getByRole("checkbox")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(cancelButton(page)).toBeFocused();
  });
}

test("touch end opens a confirmation even when synthetic click is suppressed", async ({ page }) => {
  await setup(page);
  await endButton(page).dispatchEvent("touchstart");
  await endButton(page).dispatchEvent("touchend");
  await expect(confirmation(page)).toHaveCount(1);
  await calls(page, { end: 0 });
});

test("dynamic dialog replacement is guarded and retains original node listeners", async ({
  page,
}) => {
  await setup(page);
  await page.evaluate((html) => {
    document.body.innerHTML = html;
    globalThis.window.originalListeners = 0;
    const button = document.querySelector('button[aria-label="通話を終了して全員を退出させる"]');
    if (!button) {
      throw new Error("Expected the original end button.");
    }
    button.addEventListener("click", () => {
      globalThis.window.originalListeners += 1;
    });
  }, fixture());
  await expect(endButton(page)).toHaveAttribute("data-meet-guard-action", "end");
  await endButton(page).click();
  await confirmation(page).getByRole("checkbox").check();
  await confirmButton(page).click();
  expect(await page.evaluate(() => globalThis.window.originalListeners)).toBe(1);
});

for (const mutation of ["remove", "disable", "aria-disable", "rename", "hide"]) {
  test(`pending approval becomes invalid when target changes: ${mutation}`, async ({ page }) => {
    await setup(page);
    await endButton(page).click();
    await endButton(page).evaluate((button, change) => {
      if (change === "remove") {
        button.remove();
      } else if (change === "disable" && button instanceof HTMLButtonElement) {
        button.disabled = true;
      } else if (change === "aria-disable") {
        button.setAttribute("aria-disabled", "true");
      } else if (change === "rename") {
        button.setAttribute("aria-label", "別の操作");
      } else if (change === "hide" && button instanceof HTMLElement) {
        button.hidden = true;
      }
    }, mutation);
    await expect(confirmation(page)).toHaveCount(0);
    await calls(page, { end: 0 });
  });
}

test("English menu buttons are swapped and receive English confirmation", async ({ page }) => {
  await setup(page, fixture("Just leave", "End the call for everyone", "menu"));
  await endButton(page).click();
  await expect(confirmation(page).getByRole("heading")).toHaveText("End the meeting for everyone?");
  await confirmation(page).getByRole("checkbox").check();
  await confirmation(page).getByRole("button", { name: "End for everyone", exact: true }).click();
  await calls(page, { end: 1 });
});

test("unrelated buttons outside Meet dialogs are untouched", async ({ page }) => {
  await setup(page, `${fixture()}<button id="outside">会議を終了</button>`);
  await page.locator("#outside").click();
  await expect(confirmation(page)).toHaveCount(0);
  await expect(page.locator("#outside")).not.toHaveAttribute(
    "data-meet-guard-action",
    NonEmptyAttribute,
  );
});

test("guard intercepts immediately, before mutation scan has identified buttons", async ({
  page,
}) => {
  await setup(page);
  await page.evaluate((html) => {
    document.body.innerHTML = html;
    const [, button] = document.querySelectorAll("button");
    if (!button) {
      throw new Error("Expected an end button immediately after insertion.");
    }
    button.click();
  }, fixture());
  await expect(confirmation(page)).toHaveCount(1);
  await calls(page, { end: 0 });
});

test("mobile stacks end above the highlighted leave button without overflow", async ({ page }) => {
  const mobileWidth = 360;
  await page.setViewportSize({ width: mobileWidth, height: 740 });
  await setup(page);
  const endBox = await boundingBoxOf(endButton(page));
  const leaveBox = await boundingBoxOf(leaveButton(page));
  expect(endBox.y + endBox.height).toBeLessThan(leaveBox.y);
  expect(leaveBox.x + leaveBox.width).toBeLessThanOrEqual(mobileWidth);
  await endButton(page).click();
  await expect(confirmation(page).getByRole("checkbox")).toBeVisible();
});

test("ultra-small mobile 320px: prevents horizontal overflow and stacks confirmation actions", async ({
  page,
}) => {
  const ultraMobileWidth = 320;
  const ultraMobileHeight = 600;
  const minTouchTarget = 44;
  await page.setViewportSize({ width: ultraMobileWidth, height: ultraMobileHeight });
  await setup(page);
  await test.step("exit buttons stack as touch targets without overflow", async () => {
    const endBox = await boundingBoxOf(endButton(page));
    const leaveBox = await boundingBoxOf(leaveButton(page));
    expect(endBox.y + endBox.height).toBeLessThan(leaveBox.y);
    expect(endBox.x + endBox.width).toBeLessThanOrEqual(ultraMobileWidth);
    expect(leaveBox.x + leaveBox.width).toBeLessThanOrEqual(ultraMobileWidth);
    expect(endBox.height).toBeGreaterThanOrEqual(minTouchTarget);
    expect(leaveBox.height).toBeGreaterThanOrEqual(minTouchTarget);
  });
  await test.step("confirmation dialog fits the viewport", async () => {
    await endButton(page).click();
    const dialogLocator = confirmation(page).locator("dialog");
    await expect(dialogLocator).toBeVisible();
    const dialogBox = await boundingBoxOf(dialogLocator);
    expect(dialogBox.x).toBeGreaterThanOrEqual(0);
    expect(dialogBox.x + dialogBox.width).toBeLessThanOrEqual(ultraMobileWidth);
  });
  await test.step("confirmation actions stack within the viewport", async () => {
    const cancelBox = await boundingBoxOf(cancelButton(page));
    const confirmBox = await boundingBoxOf(confirmButton(page));
    expect(cancelBox.y + cancelBox.height).toBeLessThan(confirmBox.y);
    expect(cancelBox.x + cancelBox.width).toBeLessThanOrEqual(ultraMobileWidth);
    expect(confirmBox.x + confirmBox.width).toBeLessThanOrEqual(ultraMobileWidth);
  });
});
