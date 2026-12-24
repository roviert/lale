import { mkdir } from "node:fs/promises";

import { chromium } from "@playwright/test";

const baseUrl = process.env.PREVIEW_URL ?? "http://127.0.0.1:3100";
const outputDir = ".artifacts";
await mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({ channel: "msedge" });
const errors = [];

async function capture(name, options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(`[${name}] console: ${message.text()}`);
    }
  });
  page.on("pageerror", (error) => errors.push(`[${name}] pageerror: ${error.message}`));
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    height: document.documentElement.scrollHeight,
  }));
  console.log(name, JSON.stringify(metrics));
  await page.screenshot({ path: `${outputDir}/${name}-fold.png` });
  await page.screenshot({ path: `${outputDir}/${name}-full.png`, fullPage: true });
  await context.close();
}

await capture("desktop-light", {
  viewport: { width: 1440, height: 1000 },
  colorScheme: "light",
  locale: "ru-RU",
});
await capture("mobile-light", {
  viewport: { width: 360, height: 800 },
  colorScheme: "light",
  locale: "ru-RU",
  isMobile: true,
  deviceScaleFactor: 2,
});
await capture("desktop-dark", {
  viewport: { width: 1440, height: 1000 },
  colorScheme: "dark",
  locale: "ru-RU",
});

await browser.close();
console.log("ERRORS", JSON.stringify(errors, null, 2));
