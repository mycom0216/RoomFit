/** 모든 길이는 cm입니다. 90도 회전 시 가로·세로를 교환하고 축 정렬 사각형으로 계산합니다. */
export const presets = [
  { kind: "bed", name: "더블 침대", w: 140, h: 200, color: "#c1c3e8" },
  { kind: "sofa", name: "2인 소파", w: 160, h: 85, color: "#90bba9" },
  { kind: "desk", name: "책상", w: 120, h: 60, color: "#d4af85" },
  { kind: "wardrobe", name: "옷장", w: 160, h: 60, color: "#c5bbb1" },
  { kind: "table", name: "원형 테이블", w: 80, h: 80, color: "#e0c195" },
  { kind: "chair", name: "의자", w: 55, h: 55, color: "#cbb8d9" },
  { kind: "shelf", name: "책장", w: 90, h: 35, color: "#a5b9c5" },
  { kind: "plant", name: "화분", w: 40, h: 40, color: "#83b98b" },
];
export const clone = (value) => JSON.parse(JSON.stringify(value));
export const bounds = (item) => ({
  x: item.x,
  y: item.y,
  w: item.rotation % 180 ? item.h : item.w,
  h: item.rotation % 180 ? item.w : item.h,
});
/** 테두리가 닿기만 하는 배치는 겹침이 아닙니다. 원형 물체도 외접 사각형으로 보수적으로 판정합니다. */
// 두 가구의 x 방향 구간과 y 방향 구간이 모두 겹쳐야 실제 면적이 겹칩니다.
// 한 축만 겹치거나 모서리만 맞닿는 배치와 실제로 겹치는 배치를 따로 확인하세요.
export function overlaps(a, b) {
  a = bounds(a);
  b = bounds(b);
  return (
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
  );
}
export function outside(item, room) {
  const b = bounds(item);
  return b.x < 0 || b.y < 0 || b.x + b.w > room.w || b.y + b.h > room.h;
}
/** 수직 띠별 y구간을 합쳐 겹친 면적을 한 번만 셉니다. 방 밖의 면적은 잘라냅니다. */
export function occupiedArea(items, room) {
  const rects = items
    .map(bounds)
    .map((b) => ({
      x1: Math.max(0, b.x),
      y1: Math.max(0, b.y),
      x2: Math.min(room.w, b.x + b.w),
      y2: Math.min(room.h, b.y + b.h),
    }))
    .filter((b) => b.x2 > b.x1 && b.y2 > b.y1);
  // 가구 외곽의 좌우 경계 사이에서는 포함되는 y구간이 일정하다. 그 경계들만 잘라 계산하면 모든 단위 칸을 훑을 필요가 없다.
  const xs = [...new Set(rects.flatMap((b) => [b.x1, b.x2]))].sort(
    (a, b) => a - b,
  );
  let area = 0;
  for (let i = 1; i < xs.length; i++) {
    const spans = rects
      .filter((b) => b.x1 < xs[i] && b.x2 > xs[i - 1])
      .map((b) => [b.y1, b.y2])
      .sort((a, b) => a[0] - b[0]);
    // 각 띠에서 정렬된 y구간을 병합한다. 겹치는 가구의 면적을 두 번 세지 않기 위한 단계다.
    let length = 0,
      start = null,
      end = null;
    for (const [a, b] of spans) {
      if (start === null) {
        start = a;
        end = b;
      } else if (a <= end) end = Math.max(end, b);
      else {
        length += end - start;
        start = a;
        end = b;
      }
    }
    if (start !== null) length += end - start;
    area += (xs[i] - xs[i - 1]) * length;
  }
  return area;
}
/** JSON 가져오기는 허용 필드만 새 객체에 복사해 프로토타입과 임의 속성이 상태에 섞이지 않게 합니다. */
export function validate(raw) {
  const number = (v, min, max) =>
    typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
  if (
    !raw ||
    raw.version !== 1 ||
    !raw.room ||
    !number(raw.room.w, 180, 1200) ||
    !number(raw.room.h, 180, 1200) ||
    !Array.isArray(raw.items) ||
    raw.items.length > 80
  )
    throw new Error("RoomFit 배치 파일 형식이 올바르지 않습니다.");
  const ids = new Set();
  const items = raw.items.map((item) => {
    if (
      !item ||
      typeof item.id !== "string" ||
      item.id.length > 80 ||
      ids.has(item.id) ||
      !presets.some((p) => p.kind === item.kind) ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      item.name.length > 40 ||
      !number(item.w, 10, 600) ||
      !number(item.h, 10, 600) ||
      !number(item.x, -600, 1800) ||
      !number(item.y, -600, 1800) ||
      ![0, 90, 180, 270].includes(item.rotation) ||
      !/^#[0-9a-f]{6}$/i.test(item.color)
    )
      throw new Error("가구 정보가 올바르지 않습니다.");
    // 배치에서 ID는 선택·이동의 기준이다. 중복을 거절해야 한 가구를 고쳤을 때 다른 가구에 적용되지 않는다.
    ids.add(item.id);
    return {
      id: item.id,
      kind: item.kind,
      name: item.name.trim(),
      w: item.w,
      h: item.h,
      x: item.x,
      y: item.y,
      rotation: item.rotation,
      color: item.color,
    };
  });
  return {
    version: 1,
    room: {
      w: raw.room.w,
      h: raw.room.h,
      name:
        typeof raw.room.name === "string"
          ? raw.room.name.slice(0, 40)
          : "나의 방",
    },
    items,
  };
}
export function example() {
  return {
    version: 1,
    room: { name: "나의 첫 번째 방", w: 420, h: 360 },
    items: [
      { ...presets[0], id: "bed-1", x: 25, y: 25, rotation: 0 },
      { ...presets[3], id: "wardrobe-1", x: 235, y: 15, rotation: 0 },
      { ...presets[2], id: "desk-1", x: 275, y: 230, rotation: 0 },
      { ...presets[5], id: "chair-1", x: 310, y: 295, rotation: 0 },
      { ...presets[7], id: "plant-1", x: 205, y: 290, rotation: 0 },
    ],
  };
}
