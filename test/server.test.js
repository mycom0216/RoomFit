import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server.js";
// 실제 HTTP 요청으로 화면과 소스 노출 경계, 허용된 메서드를 함께 확인한다.
test("HTTP 정적 파일·보안 헤더·소스 비공개·메서드 제한", async () => {
  const server = createApp();
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const page = await fetch(base);
    assert.equal(page.status, 200);
    assert((await page.text()).includes("RoomFit"));
    assert.equal(page.headers.get("x-content-type-options"), "nosniff");
    assert.equal((await fetch(base + "/model.js")).status, 200);
    assert.equal((await fetch(base + "/server.js")).status, 404);
    assert.equal((await fetch(base + "/%2e%2e%2fpackage.json")).status, 404);
    assert.equal((await fetch(base, { method: "POST" })).status, 405);
    assert.equal(
      (await fetch(base + "/style.css", { method: "HEAD" })).status,
      200,
    );
  } finally {
    await new Promise((r) => server.close(r));
  }
});
