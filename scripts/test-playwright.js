import { chromium } from "playwright";

async function main() {
  console.log("Launching Chromium browser via local playwright...");
  const browser = await chromium.launch({ headless: true });
  console.log("Chromium version:", browser.version());
  await browser.close();
}

main().catch(console.error);
