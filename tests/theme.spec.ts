import { expect, type Page, test } from "@playwright/test";
import { confirmation, endButton, fixture, leaveButton, setup } from "./helpers.js";

const DarkSurface = "rgb(40, 40, 40)";
const LightSurface = "rgb(255, 255, 255)";
const surfaceFixture = (background: string): string =>
  fixture().replace('role="dialog"', `role="dialog" style="background: ${background}"`);
const expectTheme = async (page: Page, theme: string): Promise<void> => {
  await expect(endButton(page)).toHaveAttribute("data-meet-guard-theme", theme);
  await expect(leaveButton(page)).toHaveAttribute("data-meet-guard-theme", theme);
};

for (const background of [DarkSurface, "oklch(0.28 0 0)"]) {
  test(`dark surface gets dark buttons and confirmation on a light OS: ${background}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await setup(page, surfaceFixture(background));
    await expectTheme(page, "dark");
    await expect(endButton(page)).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(endButton(page)).toHaveCSS("color", "rgb(242, 184, 181)");
    await expect(leaveButton(page)).toHaveCSS("background-color", "rgb(168, 199, 250)");
    await endButton(page).click();
    await expect(confirmation(page).locator("dialog")).toHaveCSS("background-color", DarkSurface);
  });
}

test("light surface keeps light colors on a dark OS", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await setup(page, surfaceFixture(LightSurface));
  await expectTheme(page, "light");
  await expect(endButton(page)).toHaveCSS("background-color", LightSurface);
  await expect(leaveButton(page)).toHaveCSS("background-color", "rgb(11, 87, 208)");
  await endButton(page).click();
  await expect(confirmation(page).locator("dialog")).toHaveCSS("background-color", LightSurface);
});

test("unpainted surface falls back to its text color", async ({ page }) => {
  await setup(page, `<div style="color: white">${fixture()}</div>`);
  await expectTheme(page, "dark");
});

test("theme follows appearance changes while the dialog is open", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await setup(page, surfaceFixture(LightSurface));
  await test.step("inline style change", async () => {
    await expectTheme(page, "light");
    await page.locator('[role="dialog"]').evaluate((surface, background) => {
      surface.setAttribute("style", `background: ${background}`);
    }, DarkSurface);
    await expectTheme(page, "dark");
  });
  await test.step("media query change without a DOM mutation", async () => {
    await page.locator('[role="dialog"]').evaluate((surface) => {
      surface.setAttribute("style", "color-scheme: light dark; background: Canvas");
    });
    await expectTheme(page, "light");
    await page.emulateMedia({ colorScheme: "dark" });
    await expectTheme(page, "dark");
  });
});
