/** 경계와 회전, 중복 면적, 비정상 파일을 검사합니다. 실제 가구의 적합성을 보증하는 검사는 아닙니다. */
import test from "node:test";
import assert from "node:assert/strict";
import {
  bounds,
  overlaps,
  outside,
  occupiedArea,
  validate,
  example,
} from "../public/model.js";
const a = {
  id: "a",
  kind: "desk",
  name: "책상",
  x: 0,
  y: 0,
  w: 100,
  h: 50,
  rotation: 0,
  color: "#aabbcc",
};
test("회전 90도는 외곽 가로·세로를 교환한다", () =>
  assert.deepEqual(bounds({ ...a, rotation: 90 }), {
    x: 0,
    y: 0,
    w: 50,
    h: 100,
  }));
test("테두리 접촉은 겹침이 아니고 1cm 침범은 겹침이다", () => {
  assert.equal(overlaps(a, { ...a, x: 100 }), false);
  assert.equal(overlaps(a, { ...a, x: 99 }), true);
});
test("회전 후 방 경계와 정확한 접촉을 구분한다", () => {
  assert.equal(outside(a, { w: 100, h: 50 }), false);
  assert.equal(outside({ ...a, rotation: 90 }, { w: 100, h: 50 }), true);
  assert.equal(outside({ ...a, x: -1 }, { w: 100, h: 50 }), true);
});
// 합집합 면적 검증이다. 두 가구의 면적을 단순 합산하는 구현이면 이 사례에서 실패한다.
test("중첩된 두 가구 면적은 한 번만 센다", () =>
  assert.equal(occupiedArea([a, { ...a, x: 50 }], { w: 200, h: 200 }), 7500));
test("방 밖 면적을 제외하고 빈 방은 0이다", () => {
  assert.equal(occupiedArea([{ ...a, x: -50 }], { w: 100, h: 100 }), 2500);
  assert.equal(occupiedArea([], { w: 100, h: 100 }), 0);
});
test("예시 배치를 검증해 복제한다", () => {
  const input = example(),
    output = validate(input);
  assert.deepEqual(output, input);
  assert.notEqual(output, input);
});
test("NaN·음수 크기·중복 ID·허용되지 않은 회전 거부", () => {
  for (const patch of [
    { w: NaN },
    { w: -1 },
    { rotation: 45 },
    { color: "url(javascript:1)" },
  ])
    assert.throws(() =>
      validate({
        version: 1,
        room: { w: 300, h: 300 },
        items: [{ ...a, ...patch }],
      }),
    );
  assert.throws(() =>
    validate({ version: 1, room: { w: 300, h: 300 }, items: [a, a] }),
  );
});
test("가져오기는 임의 필드를 상태로 복사하지 않는다", () => {
  const input = {
    version: 1,
    room: { w: 300, h: 300 },
    items: [{ ...a, evil: "x" }],
    evil: "x",
  };
  assert.equal(validate(input).evil, undefined);
  assert.equal(validate(input).items[0].evil, undefined);
});
test("최대 가구 수와 방 크기 및 좌표 한계를 검증한다", () => {
  assert.throws(() =>
    validate({ version: 1, room: { w: 179, h: 300 }, items: [] }),
  );
  assert.throws(() =>
    validate({
      version: 1,
      room: { w: 300, h: 300 },
      items: [{ ...a, x: Infinity }],
    }),
  );
  assert.throws(() =>
    validate({
      ...example(),
      items: Array.from({ length: 81 }, (_, i) => ({ ...a, id: String(i) })),
    }),
  );
});
