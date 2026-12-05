/** 화면 입력은 모델을 거쳐 검증하고, 사용자 이름은 textContent로만 표시합니다. */
import {
  presets,
  clone,
  bounds,
  overlaps,
  outside,
  occupiedArea,
  validate,
  example,
} from "./model.js";
const $ = (id) => document.getElementById(id),
  NS = "http://www.w3.org/2000/svg";
let state = example(),
  selected = null,
  history = [],
  future = [],
  drag = null,
  timer;
const storageKey = "roomfit.layout.v1";
function toast(message) {
  $("toast").textContent = message;
  $("toast").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").hidden = true), 3500);
}
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    state = validate(JSON.parse(saved));
    $("sampleTag").hidden = true;
  }
} catch {
  toast("저장된 배치를 읽지 못해 예시 배치를 열었습니다.");
}
const svg = (tag, attrs = {}, label) => {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (label !== undefined) node.textContent = label;
  return node;
};
// 레이아웃은 서버로 보내지 않고 브라우저 저장소에 쓴다. 저장이 차단된 경우에도 파일로 내보낼 수 있다.
function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    $("saveStatus").textContent =
      "이 브라우저에 자동 저장했어요 · " +
      new Date().toLocaleTimeString("ko-KR");
  } catch {
    $("saveStatus").textContent =
      "브라우저 저장 실패 · 배치 저장으로 JSON 파일을 내려받으세요.";
    toast("브라우저 저장 공간을 사용할 수 없습니다.");
  }
}
// 상태를 수정하기 전에 깊은 복사본을 보관한다. 되돌린 뒤 새 편집을 시작하면 기존 다시 실행 기록을 버린다.
function checkpoint() {
  history.push(clone(state));
  if (history.length > 80) history.shift();
  future = [];
  $("sampleTag").hidden = true;
}
function change(fn) {
  checkpoint();
  fn();
  persist();
  render();
}
function current() {
  return state.items.find((item) => item.id === selected);
}
/** 가구의 외곽은 계산 기준이고 안쪽 선은 종류를 구분하는 평면 일러스트입니다. */
function drawFurniture(item, mini = false) {
  const group = svg("g"),
    w = item.w,
    h = item.h,
    color = item.color;
  const rect = (x, y, width, height, fill, rx = 4, stroke = "#ffffffaa") => {
    // Decorative insets are designed for preset sizes; small custom sizes can
    // leave no room for a detail. Never render a negative or out-of-bounds rect.
    width = Math.min(width, w - x);
    height = Math.min(height, h - y);
    if (width <= 0 || height <= 0) return;
    group.append(
      svg("rect", {
        x,
        y,
        width,
        height,
        rx,
        fill,
        stroke,
        "stroke-width": 1.3,
      }),
    );
  };
  if (item.kind === "table" || item.kind === "plant") {
    group.append(
      svg("ellipse", {
        cx: w / 2,
        cy: h / 2,
        rx: w / 2,
        ry: h / 2,
        fill: color,
        stroke: "#ffffffb0",
        "stroke-width": 2,
      }),
    );
    if (item.kind === "plant") {
      for (const [x, y, r] of [
        [0.35, 0.35, 0.22],
        [0.65, 0.35, 0.2],
        [0.5, 0.65, 0.25],
      ])
        group.append(
          svg("circle", {
            cx: w * x,
            cy: h * y,
            r: Math.min(w, h) * r,
            fill: "#649b70",
          }),
        );
    }
  } else {
    rect(0, 0, w, h, color, 5);
    if (item.kind === "bed") {
      rect(7, 8, w - 14, h - 16, "#ffffff33");
      rect(12, 14, w / 2 - 17, 30, "#eeeef8");
      rect(w / 2 + 5, 14, w / 2 - 17, 30, "#eeeef8");
      rect(7, 65, w - 14, h - 73, "#ffffff22");
    } else if (item.kind === "sofa") {
      rect(9, 9, w - 18, 16, "#ffffff55");
      rect(10, 30, w / 2 - 13, h - 40, "#ffffff22");
      rect(w / 2 + 3, 30, w / 2 - 13, h - 40, "#ffffff22");
    } else if (item.kind === "wardrobe") {
      rect(5, 5, w / 2 - 8, h - 10, "#ffffff22");
      rect(w / 2 + 3, 5, w / 2 - 8, h - 10, "#ffffff22");
    } else if (item.kind === "desk") {
      rect(5, 5, w - 10, h - 10, "#ffffff22");
      rect(w * 0.62, 8, w * 0.23, h * 0.4, "#56695b");
    } else if (item.kind === "chair") {
      rect(5, 5, w - 10, 10, "#ffffff66");
      rect(8, 20, w - 16, h - 28, "#ffffff33");
    } else if (item.kind === "shelf") {
      for (let x = w / 3; x < w; x += w / 3)
        group.append(
          svg("line", { x1: x, y1: 3, x2: x, y2: h - 3, stroke: "#ffffff77" }),
        );
    }
  }
  if (!mini) {
    group.append(
      svg(
        "text",
        {
          x: w / 2,
          y: h / 2 + 8,
          "text-anchor": "middle",
          "font-size": Math.min(13, (w / Math.max(item.name.length, 1)) * 1.5),
          fill: "#34453d",
          "font-family": "Malgun Gothic, sans-serif",
          "pointer-events": "none",
        },
        item.name,
      ),
    );
  }
  return group;
}
for (const preset of presets) {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", preset.name + " 추가");
  const icon = svg("svg", {
    viewBox: `-8 -8 ${preset.w + 16} ${preset.h + 16}`,
    "aria-hidden": "true",
  });
  icon.append(drawFurniture(preset, true));
  const name = document.createElement("strong");
  name.textContent = preset.name;
  const size = document.createElement("small");
  size.textContent = `${preset.w} × ${preset.h} cm`;
  button.append(icon, name, size);
  button.onclick = () => {
    if (state.items.length >= 80)
      return toast("가구는 최대 80개까지 배치할 수 있어요.");
    change(() => {
      const item = {
        ...preset,
        id: crypto.randomUUID(),
        x: Math.round((state.room.w - preset.w) / 20) * 10,
        y: Math.round((state.room.h - preset.h) / 20) * 10,
        rotation: 0,
      };
      state.items.push(item);
      selected = item.id;
    });
  };
  $("catalog").append(button);
}
// SVG의 좌표는 CSS 픽셀이 아니라 viewBox의 방 좌표다. 배치 모델의 cm 값을 그대로 그릴 수 있다.
function render() {
  const board = $("board"),
    pad = 40;
  board.replaceChildren();
  board.setAttribute(
    "viewBox",
    `${-pad} ${-pad} ${state.room.w + pad * 2} ${state.room.h + pad * 2}`,
  );
  const defs = svg("defs"),
    pattern = svg("pattern", {
      id: "grid",
      width: 10,
      height: 10,
      patternUnits: "userSpaceOnUse",
    });
  pattern.append(
    svg("path", {
      d: "M 10 0 L 0 0 0 10",
      fill: "none",
      stroke: "#e1e8e0",
      "stroke-width": 0.5,
    }),
  );
  defs.append(pattern);
  board.append(defs);
  board.append(
    svg("rect", {
      x: 0,
      y: 0,
      width: state.room.w,
      height: state.room.h,
      fill: "#fafcf9",
      stroke: "#5e7565",
      "stroke-width": 4,
    }),
  );
  board.append(
    svg("rect", {
      x: 0,
      y: 0,
      width: state.room.w,
      height: state.room.h,
      fill: "url(#grid)",
    }),
  );
  board.append(
    svg(
      "text",
      {
        x: state.room.w / 2,
        y: -16,
        fill: "#82968a",
        "text-anchor": "middle",
        "font-size": 12,
        "font-family": "sans-serif",
      },
      `${state.room.w} cm`,
    ),
  );
  board.append(
    svg(
      "text",
      {
        x: -20,
        y: state.room.h / 2,
        fill: "#82968a",
        "text-anchor": "middle",
        "font-size": 12,
        transform: `rotate(-90 -20 ${state.room.h / 2})`,
        "font-family": "sans-serif",
      },
      `${state.room.h} cm`,
    ),
  );
  const warnings = [],
    bad = new Set();
  for (let i = 0; i < state.items.length; i++) {
    const a = state.items[i];
    if (outside(a, state.room)) {
      warnings.push(a.name + "이(가) 방 밖에 있어요.");
      bad.add(a.id);
    }
    for (let j = i + 1; j < state.items.length; j++)
      if (overlaps(a, state.items[j])) {
        warnings.push(a.name + " · " + state.items[j].name + " 겹침");
        bad.add(a.id);
        bad.add(state.items[j].id);
      }
  }
  for (const item of state.items) {
    const b = bounds(item),
      g = svg("g", {
        "data-id": item.id,
        class: "furniture",
        tabindex: 0,
        role: "button",
        "aria-label": `${item.name}, ${item.w} × ${item.h} cm`,
        transform: `translate(${item.x} ${item.y})`,
      });
    g.append(
      svg("rect", {
        class: "outer",
        x: -2,
        y: -2,
        width: b.w + 4,
        height: b.h + 4,
        rx: 6,
        fill: "none",
        stroke: bad.has(item.id)
          ? "#c46c58"
          : selected === item.id
            ? "#3c7256"
            : "transparent",
        "stroke-width": selected === item.id ? 2.8 : 2,
        "stroke-dasharray": bad.has(item.id) ? "5 3" : "none",
      }),
    );
    const art = drawFurniture(item);
    // SVG가 원점 기준으로 회전하면 도형 일부가 음수 좌표로 이동한다. 각도별 평행 이동을 함께 줘 외곽의 왼쪽 위를 가구 위치에 맞춘다.
    const transform = {
      0: "",
      90: `translate(${item.h} 0) rotate(90)`,
      180: `translate(${item.w} ${item.h}) rotate(180)`,
      270: `translate(0 ${item.w}) rotate(270)`,
    }[item.rotation];
    art.setAttribute("transform", transform);
    g.append(art);
    board.append(g);
  }
  $("roomTitle").textContent = state.room.name;
  $("roomSize").textContent = `${state.room.w} × ${state.room.h} cm`;
  $("roomName").value = state.room.name;
  $("roomW").value = state.room.w;
  $("roomH").value = state.room.h;
  $("floorArea").textContent =
    ((state.room.w * state.room.h) / 10000).toFixed(2) + " m²";
  $("freeArea").textContent =
    (
      (state.room.w * state.room.h - occupiedArea(state.items, state.room)) /
      10000
    ).toFixed(2) + " m²";
  $("itemCount").textContent = state.items.length + " 개";
  $("warningTitle").textContent = warnings.length
    ? `${warnings.length}곳을 다시 확인해 주세요`
    : "서로 겹치는 가구가 없어요";
  $("warnings").textContent = warnings.length
    ? warnings.slice(0, 4).join(" / ") +
      (warnings.length > 4 ? " 외 " + (warnings.length - 4) + "건" : "")
    : "가구의 외곽 사각형을 기준으로 확인했어요.";
  $("warnings").parentElement.classList.toggle(
    "has-warning",
    warnings.length > 0,
  );
  $("undo").disabled = !history.length;
  $("redo").disabled = !future.length;
  const item = current();
  $("itemForm").hidden = !item;
  $("noSelection").hidden = !!item;
  if (item) {
    for (const [field, key] of [
      ["itemName", "name"],
      ["itemW", "w"],
      ["itemH", "h"],
      ["itemX", "x"],
      ["itemY", "y"],
    ])
      $(field).value = item[key];
    $("rotation").textContent =
      `현재 회전 ${item.rotation}° · 원형 가구도 외접 사각형으로 검사합니다.`;
  }
}
/** 화면 픽셀을 SVG의 실제 cm 좌표로 역변환해 반응형 크기에서도 같은 위치로 끌 수 있습니다. */
function point(event) {
  const p = $("board").createSVGPoint();
  p.x = event.clientX;
  p.y = event.clientY;
  return p.matrixTransform($("board").getScreenCTM().inverse());
}
$("board").addEventListener("pointerdown", (e) => {
  const g = e.target.closest("[data-id]");
  if (!g) {
    selected = null;
    render();
    return;
  }
  selected = g.dataset.id;
  const p = point(e),
    item = current();
  drag = {
    pointer: e.pointerId,
    start: clone(state),
    offsetX: p.x - item.x,
    offsetY: p.y - item.y,
    moved: false,
  };
  $("board").setPointerCapture(e.pointerId);
  render();
  e.preventDefault();
});
$("board").addEventListener("pointermove", (e) => {
  if (!drag || drag.pointer !== e.pointerId) return;
  const item = current();
  if (!item) return;
  const p = point(e),
    step = $("snap").checked ? 10 : 1,
    b = bounds(item);
  item.x = Math.max(
    0,
    Math.min(
      Math.max(0, state.room.w - b.w),
      Math.round((p.x - drag.offsetX) / step) * step,
    ),
  );
  item.y = Math.max(
    0,
    Math.min(
      Math.max(0, state.room.h - b.h),
      Math.round((p.y - drag.offsetY) / step) * step,
    ),
  );
  drag.moved = true;
  render();
});
// 이동 중에는 화면만 갱신하고, 손을 뗄 때 한 번만 저장한다. 되돌리기 한 번으로 전체 끌기 동작을 취소할 수 있다.
function finishDrag() {
  if (drag?.moved && JSON.stringify(drag.start) !== JSON.stringify(state)) {
    history.push(drag.start);
    if (history.length > 80) history.shift();
    future = [];
    $("sampleTag").hidden = true;
    persist();
  }
  drag = null;
  render();
}
$("board").addEventListener("pointerup", finishDrag);
// 터치 제스처가 취소된 경우에는 저장하지 않고 포인터를 누르기 전 배치를 복구한다.
$("board").addEventListener("pointercancel", () => {
  if (drag) state = drag.start;
  drag = null;
  render();
});
$("board").addEventListener("keydown", (e) => {
  const g = e.target.closest("[data-id]");
  if (g && ["Enter", " "].includes(e.key)) {
    e.preventDefault();
    selected = g.dataset.id;
    render();
    $("itemName").focus();
  }
});
$("roomForm").onsubmit = (e) => {
  e.preventDefault();
  try {
    const next = validate({
      ...state,
      room: {
        name: $("roomName").value.trim() || "나의 방",
        w: Number($("roomW").value),
        h: Number($("roomH").value),
      },
    });
    change(() => (state = next));
  } catch (e) {
    toast(e.message);
  }
};
$("itemForm").onsubmit = (e) => {
  e.preventDefault();
  const item = current();
  if (!item) return;
  try {
    const next = clone(state),
      row = next.items.find((i) => i.id === selected);
    Object.assign(row, {
      name: $("itemName").value.trim(),
      w: Number($("itemW").value),
      h: Number($("itemH").value),
      x: Number($("itemX").value),
      y: Number($("itemY").value),
    });
    const valid = validate(next);
    change(() => (state = valid));
  } catch (e) {
    toast(e.message);
  }
};
$("rotate").onclick = () => {
  if (current())
    change(() => (current().rotation = (current().rotation + 90) % 360));
};
$("duplicate").onclick = () => {
  if (current() && state.items.length < 80)
    change(() => {
      const copy = {
        ...current(),
        id: crypto.randomUUID(),
        x: Math.min(1800, current().x + 20),
        y: Math.min(1800, current().y + 20),
      };
      state.items.push(copy);
      selected = copy.id;
    });
  else toast("가구는 최대 80개까지 추가할 수 있어요.");
};
function remove() {
  if (current())
    change(() => {
      state.items = state.items.filter((i) => i.id !== selected);
      selected = null;
    });
}
$("delete").onclick = remove;
$("deselect").onclick = () => {
  selected = null;
  render();
};
$("clear").onclick = () => {
  if (state.items.length)
    change(() => {
      state.items = [];
      selected = null;
    });
};
$("undo").onclick = () => {
  if (history.length) {
    future.push(clone(state));
    state = history.pop();
    selected = null;
    persist();
    render();
  }
};
$("redo").onclick = () => {
  if (future.length) {
    history.push(clone(state));
    state = future.pop();
    selected = null;
    persist();
    render();
  }
};
document.addEventListener("keydown", (e) => {
  if (e.target.closest("input,textarea,select")) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    $(e.shiftKey ? "redo" : "undo").click();
    return;
  }
  if (!current()) return;
  if (e.key === "Delete" || e.key === "Backspace") {
    e.preventDefault();
    remove();
  } else if (
    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
  ) {
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    change(() => {
      const item = current();
      item.x = Math.min(
        1800,
        Math.max(
          -600,
          item.x + ({ ArrowLeft: -step, ArrowRight: step }[e.key] || 0),
        ),
      );
      item.y = Math.min(
        1800,
        Math.max(
          -600,
          item.y + ({ ArrowUp: -step, ArrowDown: step }[e.key] || 0),
        ),
      );
    });
  }
});
function download(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
$("exportJson").onclick = () => {
  download(
    new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
    "RoomFit-배치.json",
  );
  toast("배치 파일을 저장했어요.");
};
$("importButton").onclick = () => $("importFile").click();
$("importFile").onchange = async (e) => {
  const file = e.target.files[0];
  try {
    if (!file) return;
    if (file.size > 256000)
      throw new Error("배치 파일은 256KB 이하여야 합니다.");
    const next = validate(JSON.parse(await file.text()));
    change(() => {
      state = next;
      selected = null;
    });
    toast("배치 파일을 열었어요. 실행 취소로 되돌릴 수 있어요.");
  } catch (e) {
    toast("파일 열기 실패: " + e.message);
  } finally {
    e.target.value = "";
  }
};
$("exportPng").onclick = async () => {
  const button = $("exportPng");
  button.disabled = true;
  try {
    const source = $("board").cloneNode(true);
    source.setAttribute("width", "1600");
    source.setAttribute(
      "height",
      String(Math.round((1600 * (state.room.h + 80)) / (state.room.w + 80))),
    );
    const content = new XMLSerializer().serializeToString(source);
    const url = URL.createObjectURL(
      new Blob([content], { type: "image/svg+xml;charset=utf-8" }),
    );
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 1600;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      context.fillStyle = "#f5f7f6";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0);
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
      if (!blob) throw new Error();
      download(blob, "RoomFit-평면배치.png");
      toast("평면 배치 이미지를 저장했어요.");
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    toast("이미지 저장을 완료하지 못했습니다. 배치 파일로 저장해 주세요.");
  } finally {
    button.disabled = false;
  }
};
render();
