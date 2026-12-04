/** 실제 Chrome에서 편집·저장·내보내기·반응형 동작을 검증하고 캡처를 남깁니다. */
const { chromium } = require("playwright");
const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const path = require("node:path");
(async () => {
  const root = path.resolve(__dirname, "..");
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_BIN ||
      (process.platform === "win32"
        ? "C:/Program Files/Google/Chrome/Application/chrome.exe"
        : undefined),
    headless: true,
  });
  try {
    await fs.mkdir(path.join(root, "data"), { recursive: true });
    await fs.mkdir(path.join(root, "evidence"), { recursive: true });
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1100 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto(process.env.ROOMFIT_URL || "http://127.0.0.1:3300");
    await page.locator(".furniture").first().waitFor();
    assert.equal(await page.locator(".furniture").count(), 5);
    await page.screenshot({
      path: path.join(root, "evidence/desktop.png"),
      fullPage: true,
    });
    await page.getByRole("button", { name: "2인 소파 추가" }).click();
    assert.equal(await page.locator(".furniture").count(), 6);
    await page.locator("#rotate").click();
    assert((await page.locator("#rotation").innerText()).includes("90°"));
    await page.locator("#duplicate").click();
    assert.equal(await page.locator(".furniture").count(), 7);
    await page.locator("#undo").click();
    assert.equal(await page.locator(".furniture").count(), 6);
    await page.locator("#redo").click();
    assert.equal(await page.locator(".furniture").count(), 7);
    await page.locator("#undo").click();
    await page.locator('[data-id="bed-1"]').click();
    const originalW = await page.locator("#itemW").inputValue();
    const originalH = await page.locator("#itemH").inputValue();
    await page.locator("#itemW").fill("10");
    await page.locator("#itemH").fill("10");
    await page.locator("#itemForm button[type=submit]").click();
    assert.deepEqual(await page.locator('[data-id="bed-1"] g rect').evaluateAll(
      (rows) => rows.map((row) => [+row.getAttribute("width"), +row.getAttribute("height")]),
    ), [[10, 10]]);
    await page.locator("#itemW").fill(originalW);
    await page.locator("#itemH").fill(originalH);
    await page.locator("#itemName").fill("나의 침대");
    await page.locator("#itemX").fill("0");
    await page.locator("#itemY").fill("0");
    await page.locator("#itemForm button[type=submit]").click();
    await page.reload();
    assert((await page.locator("#board").textContent()).includes("나의 침대"));
    const bed = page.locator('[data-id="bed-1"]');
    const box = await bed.boundingBox();
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 75, box.y + 65, { steps: 8 });
    await page.mouse.up();
    const moved = JSON.parse(
      await page.evaluate(() => localStorage.getItem("roomfit.layout.v1")),
    ).items.find((i) => i.id === "bed-1");
    assert(moved.x > 0 && moved.y > 0);
    assert.equal(moved.x % 10, 0);
    let downloadEvent = page.waitForEvent("download");
    await page.locator("#exportJson").click();
    let download = await downloadEvent;
    await download.saveAs(path.join(root, "data/browser-layout.json"));
    const exported = JSON.parse(
      await fs.readFile(path.join(root, "data/browser-layout.json"), "utf8"),
    );
    assert.equal(exported.items.length, 6);
    downloadEvent = page.waitForEvent("download");
    await page.locator("#exportPng").click();
    download = await downloadEvent;
    const target = path.join(root, "evidence/export-example.png");
    await download.saveAs(target);
    const png = await fs.readFile(target);
    assert.equal(png.subarray(1, 4).toString(), "PNG");
    assert.equal(png.readUInt32BE(16), 1600);
    await page.locator("#clear").click();
    assert.equal(await page.locator(".furniture").count(), 0);
    await page
      .locator("#importFile")
      .setInputFiles(path.join(root, "data/browser-layout.json"));
    await page.waitForFunction(
      () => document.querySelectorAll(".furniture").length === 6,
    );
    await page
      .locator("#importFile")
      .setInputFiles({
        name: "invalid.json",
        mimeType: "application/json",
        buffer: Buffer.from('{"version":99}'),
      });
    await page.waitForFunction(() =>
      document.querySelector("#toast").textContent.includes("파일 열기 실패"),
    );
    assert.equal(await page.locator(".furniture").count(), 6);
    const overflows = [];
    for (const width of [390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 1100 });
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        overflows.push(width);
      if (width === 390)
        await page.screenshot({
          path: path.join(root, "evidence/mobile.png"),
          fullPage: true,
        });
    }
    assert.deepEqual(overflows, []);
    assert.deepEqual(errors, []);
    await fs.writeFile(
      path.join(root, "evidence/browser-check.json"),
      JSON.stringify(
        {
          checked_at: new Date().toISOString(),
          checks: [
            "초기 5개 가구 표시",
            "가구 추가",
            "90도 회전",
            "복제",
            "실행 취소 및 다시 실행",
            "치수·이름 수정",
            "최소 크기 가구도 SVG 오류 없이 표시",
            "새로고침 저장 복구",
            "실제 포인터 드래그와 10cm 맞춤",
            "JSON 저장 및 가져오기",
            "잘못된 JSON 거부",
            "1600px PNG 다운로드",
            "390·768·1024·1440 가로 넘침 없음",
          ],
          page_errors: errors,
          horizontal_overflows: overflows,
          passed: true,
        },
        null,
        2,
      ),
    );
    console.log("브라우저 검사 통과");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
