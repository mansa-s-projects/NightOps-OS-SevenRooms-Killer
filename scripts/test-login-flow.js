import { chromium } from "playwright";
import { resolve } from "path";

const screenshotDir = "C:\\Users\\mansa\\.gemini\\antigravity-ide\\brain\\ad8ba23c-6440-45d3-834f-9f5dd387d94f";

async function verifyPageNoErrors(page, venueName) {
  const url = page.url();
  console.log(`Verifying page for ${venueName} at URL: ${url}`);
  
  // Wait for loading to complete
  await page.waitForTimeout(3000);
  
  const bodyHtml = await page.evaluate(() => document.body.innerHTML);
  const hasUnauthorized = bodyHtml.includes("Unauthorized") || 
                          bodyHtml.includes("Access Restricted") || 
                          bodyHtml.includes("not found or inaccessible");
  
  if (hasUnauthorized) {
    const errorText = await page.evaluate(() => {
      const errorEl = document.querySelector(".error-state, .alert, h1, h2");
      return errorEl ? errorEl.textContent : "Unknown error elements";
    });
    throw new Error(`❌ FAILED ${venueName} verification: Page shows unauthorized/error banner! Text: "${errorText.trim()}"`);
  }
  
  console.log(`✓ ${venueName} loaded successfully without errors!`);
  await page.screenshot({ path: resolve(screenshotDir, `${venueName.toLowerCase().replace(/\s+/g, '_')}_command.png`) });
}

async function verifyHeaderMobilePositions(page) {
  console.log("Setting viewport to mobile width: 390x844...");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(1000);

  const hamburger = page.locator(".ch-mobile-toggle").first();
  const titleEl = page.locator(".ch-title").first();

  const hamBox = await hamburger.boundingBox();
  const titleBox = await titleEl.boundingBox();

  console.log("Hamburger Bounding Box:", hamBox);
  console.log("Title Bounding Box:", titleBox);

  if (hamBox && titleBox) {
    const hamRight = hamBox.x + hamBox.width;
    const titleLeft = titleBox.x;
    
    console.log(`Hamburger Right Edge: ${hamRight}px, Title Left Edge: ${titleLeft}px`);
    if (hamRight > titleLeft) {
      throw new Error(`❌ FAILED: Hamburger button intersects/overlaps with title text! Right edge: ${hamRight}px, Title left edge: ${titleLeft}px`);
    } else {
      console.log("✓ SUCCESS: Hamburger button does not intersect/overlap with the title rectangle! Bounding boxes verified.");
    }
  } else {
    console.log("⚠️ Bounding boxes could not be retrieved.");
  }
  
  // Set back to desktop viewport
  await page.setViewportSize({ width: 1280, height: 800 });
}

async function main() {
  console.log("Starting multi-venue switcher, authorization sequence, and mobile header tests...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 }
  });
  const page = await context.newPage();

  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.text().includes("requireUser")) {
      console.log(`[BROWSER LOG] [${msg.type()}] ${msg.text()}`);
    }
  });

  try {
    // 1. Authenticate via Dev Bypass
    console.log("Navigating to login page...");
    await page.goto("http://localhost:3003/auth/login", { waitUntil: "networkidle" });
    const bypassBtn = page.locator("button:has-text('Dev Bypass')");
    await bypassBtn.click();
    await page.waitForURL("**/select-venue", { timeout: 15000 });
    console.log("✓ Logged in. Arrived at selector.");

    // 2. Select ORA
    console.log("Selecting ORA Club Dubai...");
    const oraCard = page.locator("div:has-text('ORA Club Dubai')");
    await oraCard.locator("button:has-text('Enter Venue'), a:has-text('Enter Venue')").first().click();
    await page.waitForURL("**/v/ora/command", { timeout: 15000 });
    await verifyPageNoErrors(page, "ORA Club Dubai");

    // 3. Verify mobile header bounding boxes at 390px
    await verifyHeaderMobilePositions(page);

    // 4. Direct URL to Avenue
    console.log("Navigating directly to Avenue Club command...");
    await page.goto("http://localhost:3003/v/avenue/command", { waitUntil: "networkidle" });
    await verifyPageNoErrors(page, "Avenue Club");

    // 5. Direct URL to Black Tape
    console.log("Navigating directly to Black Tape command...");
    await page.goto("http://localhost:3003/v/black-tape/command", { waitUntil: "networkidle" });
    await verifyPageNoErrors(page, "Black Tape");

    // 6. Test Switching Sequence
    const sequence = ["ora", "avenue", "black-tape", "ora", "avenue", "ora"];
    console.log("Starting switching sequence: ", sequence.join(" -> "));
    
    for (let i = 0; i < sequence.length; i++) {
      const slug = sequence[i];
      const targetUrl = `http://localhost:3003/v/${slug}/command`;
      console.log(`[Switch ${i+1}/${sequence.length}] Going to ${slug}...`);
      await page.goto(targetUrl, { waitUntil: "networkidle" });
      await verifyPageNoErrors(page, `${slug.toUpperCase()}_switch`);
    }

    console.log("\n🎉 ALL TESTS PASSED SUCCESSFULLY! ORA, Avenue, and Black Tape are fully accessible with proper authorization matching the slugs.");

  } catch (err) {
    console.error("❌ Test failed:", err);
  } finally {
    await browser.close();
    console.log("Browser closed.");
  }
}

main().catch(console.error);
