/** 편집 가능한 테마·레이아웃·발표 노트를 갖춘 한국어 PowerPoint입니다. */
const pptxgen = require("pptxgenjs"),
  path = require("node:path"),
  fs = require("node:fs");
const {
  applyTheme,
} = require("C:/Users/LMS/.agents/skills/synced/22183a6c-b226-4307-b392-cd37ed793c64_862f80cf-4d30-4b7f-ad3d-e241b78746c9/pptx/scripts/apply_theme.js");
const root = path.resolve(__dirname, ".."),
  p = new pptxgen();
p.layout = "LAYOUT_WIDE";
p.author = "";
p.title = "RoomFit 프로젝트 발표자료";
p.subject = "실제 치수 기반 가구 배치 시뮬레이터";
p.lang = "ko-KR";
const theme = {
  name: "RoomFit Forest",
  headFontFace: "맑은 고딕",
  bodyFontFace: "맑은 고딕",
  colors: {
    dk1: "263E30",
    lt1: "FFFFFF",
    dk2: "7C8D82",
    lt2: "F2F6F3",
    accent1: "426E52",
    accent2: "8EAE96",
    accent3: "C3B4D8",
    accent4: "C78068",
    accent5: "B5CFBE",
    accent6: "D6B88F",
    hlink: "426E52",
    folHlink: "7C8D82",
  },
};
p.theme = {
  headFontFace: theme.headFontFace,
  bodyFontFace: theme.bodyFontFace,
  lang: "ko-KR",
};
const C = p.SchemeColor;
p.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background2 },
  objects: [
    {
      placeholder: {
        options: {
          name: "title",
          type: "title",
          x: 0.65,
          y: 0.45,
          w: 12,
          h: 0.7,
          fontSize: 30,
          bold: true,
          color: C.text1,
          margin: 0,
        },
      },
    },
    {
      text: {
        text: "RoomFit   /   가구 배치 시뮬레이터   /   2026년 12월 2일",
        options: {
          x: 0.65,
          y: 7.12,
          w: 11,
          h: 0.2,
          fontSize: 10,
          color: C.text2,
          margin: 0,
          isTextBox: true,
        },
      },
    },
  ],
  slideNumber: {
    x: 12.1,
    y: 7.08,
    w: 0.6,
    h: 0.3,
    fontSize: 11,
    color: C.text2,
  },
});
const seen = new Set();
// 공통 배경과 서식을 슬라이드 진입점에서 적용해 각 본문 슬라이드가 테마를 중복 정의하지 않게 한다.
function slide(title, section = "프로젝트") {
  if (!seen.has(section)) {
    p.addSection({ title: section });
    seen.add(section);
  }
  const s = p.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(title, { placeholder: "title" });
  return s;
}
function text(s, t, x, y, w, h, size = 23, color = C.text1) {
  s.addText(t, {
    x,
    y,
    w,
    h,
    fontSize: size,
    color,
    margin: 0,
    isTextBox: true,
    breakLine: false,
    valign: "top",
  });
}
function image(s, file, x = 0.7, y = 1.4, w = 11.9, h = 5.4) {
  const source = path.join(root, file),
    b = fs.readFileSync(source),
    iw = b.readUInt32BE(16),
    ih = b.readUInt32BE(20),
    scale = Math.min(w / iw, h / ih);
  s.addImage({
    path: source,
    x: x + (w - iw * scale) / 2,
    y: y + (h - ih * scale) / 2,
    w: iw * scale,
    h: ih * scale,
    objectName: path.basename(file),
  });
}
function cards(s, list) {
  list.forEach(([title, body], i) => {
    const x = 0.7 + i * 4.12;
    s.addShape(p.ShapeType.rect, {
      x,
      y: 1.75,
      w: 3.85,
      h: 3.9,
      fill: { color: C.background1 },
      line: { color: C.background1 },
      objectName: title,
    });
    text(s, title, x + 0.25, 2, 3.35, 0.65, 25, C.accent1);
    text(s, body, x + 0.25, 2.95, 3.35, 2.2, 21);
  });
}
(async () => {
  let s = slide("RoomFit  가구를 사기 전에 먼저 놓아보세요");
  text(
    s,
    "실제 치수 기반의 2D 가구 배치 시뮬레이터",
    0.85,
    1.65,
    11.6,
    0.8,
    29,
    C.accent1,
  );
  text(
    s,
    "방 치수 입력 · 가구 배치 · 겹침 확인 · 파일 저장",
    0.85,
    2.9,
    11.6,
    0.7,
    24,
  );
  text(
    s,
    "첫 버전 구현과 초기 검증 완료\n최종 제출 목표 2026년 12월 30일",
    0.85,
    4.6,
    11.6,
    1.3,
    25,
  );
  s.addNotes(
    "현재 완료된 첫 버전을 설명합니다. 실제 사용자 성과나 AI 기능을 구현한 것으로 주장하지 않습니다.",
  );
  s = slide("생활 속 치수 비교를 화면에서 확인합니다");
  cards(s, [
    ["문제", "가구별 크기를 알아도\n함께 놓았을 때의\n겹침을 비교하기 어려움"],
    ["해결", "같은 cm 좌표계에\n방과 가구를 표시하고\n직접 이동·회전"],
    ["결과물", "배치 JSON 파일\n평면 배치 PNG\n현재 브라우저 자동 저장"],
  ]);
  s.addNotes(
    "시간 절감이나 구매 실패 감소를 실제 측정하지 않았습니다. 치수 검토를 지원하는 기능을 제공합니다.",
  );
  s = slide("핵심 편집 기능을 하나의 화면에 배치했습니다");
  image(s, "evidence/desktop.png");
  s.addNotes(
    "실제 Chrome 실행 화면입니다. 왼쪽 라이브러리, 가운데 평면도, 오른쪽 속성 편집을 연결했습니다. 초기 배치는 예시 값입니다.",
  );
  s = slide("등록부터 내보내기까지 동작합니다");
  cards(s, [
    ["공간과 가구", "방 크기 180~1200cm\n가구 종류 8개\n최대 가구 80개"],
    ["조작과 검사", "드래그·90도 회전\n복제·삭제·치수 변경\n겹침·방 밖 경고"],
    ["보관과 복원", "취소·다시 실행\nJSON 검증 가져오기\n1600px PNG 출력"],
  ]);
  s.addNotes(
    "가구 크기는 10~600cm입니다. 원형 가구도 계산은 외접 사각형으로 처리합니다.",
  );
  s = slide("계산과 화면을 분리한 구조입니다", "설계");
  image(s, "docs/시스템아키텍처.png");
  s.addNotes(
    "Node 서버는 정적 파일만 제공합니다. 개인 배치를 서버로 전송하지 않으며 DB와 로그인은 없습니다. 순수 모델은 Node 단위 테스트로 검사합니다.",
  );
  s = slide("JSON 배치의 계약을 명확하게 정했습니다", "설계");
  image(s, "docs/ERD.png");
  s.addNotes(
    "ERD는 논리 객체 관계도입니다. 실제 관계형 DB를 구현한 것으로 설명하지 않습니다. Layout, Room, Furniture와 코드 상수 Preset을 구분합니다.",
  );
  s = slide("입력 검증부터 이력과 저장까지 연결합니다", "설계");
  image(s, "docs/순서도.png");
  s.addNotes(
    "가져오기 실패는 기존 배치를 유지합니다. 드래그는 포인터 종료 시 한 작업으로 이력에 남기며 취소 시 시작 상태를 복구합니다.",
  );
  s = slide("면적을 단순 합산하지 않습니다", "설계");
  text(
    s,
    "중첩된 가구 면적을 두 번 빼면 빈 공간이 작게 계산됩니다.",
    0.85,
    1.6,
    11.6,
    1,
    25,
  );
  text(
    s,
    "가구 외곽을 방 경계로 자르기\nX축 경계로 수직 띠 나누기\n각 띠의 Y 구간 합집합 계산\n띠 면적을 더해 중복 제거",
    1.1,
    3,
    11.1,
    2.9,
    27,
    C.accent1,
  );
  s.addNotes(
    "회전 후 사각형의 외곽을 공통 기준으로 사용합니다. 면적은 m²로 변환하며 통행 가능한 면적을 뜻하지 않습니다.",
  );
  s = slide("실제 브라우저에서 모바일 화면도 확인했습니다", "검증");
  image(s, "evidence/mobile.png", 0.8, 1.4, 4.1, 5.5);
  text(
    s,
    "390 · 768 · 1024 · 1440px\n\n가로 넘침 없음\n\n브라우저 페이지 오류 없음",
    5.5,
    2.1,
    6.5,
    3.6,
    27,
  );
  s.addNotes(
    "현재 자동화는 Windows Chrome headless입니다. 실제 터치 기기와 Safari·Firefox까지 검사한 것은 아닙니다.",
  );
  s = slide("측정한 테스트 결과만 기록합니다", "검증");
  cards(s, [
    [
      "자동 테스트",
      "10개 통과 / 실패 0\n\n회전·경계·겹침·면적\n파일 검증·HTTP",
    ],
    [
      "브라우저",
      "실제 포인터 드래그\n수정·취소·저장 복원\nJSON 왕복·잘못된 파일\nPNG 파일 다운로드",
    ],
    [
      "검증 범위",
      "정해진 기능 시나리오\n\n사용자 조사 미수행\n부하 성능 미측정",
    ],
  ]);
  s.addNotes(
    "순수 계산과 파일 입력 경계를 중심으로 자동 검사했습니다. 기능 검사 통과를 생산성이나 사용자 만족도 성과로 바꾸어 쓰지 않습니다.",
  );
  s = slide("12월 30일까지 단계적으로 마무리합니다", "제출");
  text(
    s,
    "12월 2일     첫 버전 · 초기 검증 · 문서\n12월 3~9일   호환성과 사용성 점검 예정\n12월 10~18일 선정 개선과 회귀 검사 예정\n12월 21~29일 문서 개정과 제출본 동결 예정\n12월 30일    최종 제출 목표",
    0.9,
    1.7,
    11.5,
    4.8,
    25,
  );
  s.addNotes(
    "기준일 이후 일정은 계획이며 자동 작업 예약을 뜻하지 않습니다. 첫 버전과 문서는 현재 제공하고 추후 실제 결과로 일정표를 갱신해야 합니다.",
  );
  s = slide("확장 전에 현재 모델의 한계를 확인합니다", "제출");
  text(
    s,
    "직사각형 방과 90도 회전 기준\n문 여닫이·높이·통행 폭은 계산하지 않음\n원형 가구는 외접 사각형으로 검사\n3D·AI·계정 동기화는 미구현",
    0.9,
    1.7,
    11.5,
    3.6,
    27,
  );
  text(
    s,
    "소스 · 테스트 · 한국어 문서 · 발표자료 · 실행 화면을 함께 제공합니다.",
    0.9,
    6.1,
    11.5,
    0.6,
    19,
    C.accent1,
  );
  s.addNotes(
    "기능을 확장할 때는 평면 계산 모델의 가정을 먼저 재검토해야 합니다. 발표는 방 크기 수정, 가구 추가·회전, 경고 확인, JSON 및 PNG 저장 순서로 시연합니다.",
  );
  const target = path.join(root, "docs/발표자료.pptx");
  await p.writeFile({ fileName: target });
  await applyTheme(target, theme);
  console.log("한국어 발표자료 12장 생성");
})();
