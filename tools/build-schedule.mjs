/** 개발 일정의 완료와 예정 상태를 구분하고 달력 기간을 수식으로 계산합니다. */
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Workbook, SpreadsheetFile } from "@oai/artifact-tool";
const input = JSON.parse(
  await fs.readFile(new URL("../design-data.json", import.meta.url), "utf8"),
);
const wb = Workbook.create();
const s = wb.worksheets.add("개발일정");
s.showGridLines = false;
s.getRange("A1:F1").merge();
s.getRange("A1").values = [["RoomFit 개발 일정표"]];
s.getRange("A2:F2").merge();
s.getRange("A2").values = [
  ["기준일 2026-12-02 · 제출 목표 2026-12-30 · 이후 항목은 계획"],
];
s.getRange("A4:F4").values = [
  ["작업", "시작일", "종료일", "달력 일수", "상태", "산출물"],
];
// 엑셀은 날짜를 일련번호로 저장한다. 일정의 날짜 표시와 정렬이 문자열 비교에 의존하지 않게 변환한다.
const serial = (date) =>
  (Date.parse(date + "T00:00:00Z") - Date.UTC(1899, 11, 30)) / 86400000;
const rows = input.schedule.map(([name, start, end, status, result]) => [
  name,
  serial(start),
  serial(end),
  null,
  status,
  result,
]);
s.getRange(`A5:F${4 + rows.length}`).values = rows;
for (let i = 0; i < rows.length; i++)
  s.getRange(`D${i + 5}`).formulas = [[`=C${i + 5}-B${i + 5}+1`]];
s.getRange("A16:F16").merge();
s.getRange("A16").values = [
  ["기간은 주말 포함 달력 일수입니다. 완료는 기준일 실제 작업만 표시합니다."],
];
s.getRange("A17:F17").merge();
s.getRange("A17").values = [
  ["출처: 이 프로젝트의 docs/개발일정표.md · 자동 향후 작업 예약이 아닙니다."],
];
s.getRange("A1:F17").format.font = { name: "맑은 고딕", size: 11 };
s.getRange("A1:F1").format.font = { size: 23, bold: true, color: "#264A37" };
s.getRange("A1:F1").format.rowHeight = 42;
s.getRange("A2:F2").format.rowHeight = 30;
s.getRange("A4:F4").format = {
  fill: "#365C45",
  font: { bold: true, color: "#FFFFFF" },
  rowHeight: 32,
};
s.getRange("A5:F13").format.rowHeight = 46;
s.getRange("A4:F13").format.wrapText = true;
s.getRange("A4:F13").format.verticalAlignment = "center";
s.getRange("A4:F13").format.borders = {
  preset: "all",
  style: "thin",
  color: "#D9E3DC",
};
for (let i = 5; i <= 13; i++)
  if (i % 2) s.getRange(`A${i}:F${i}`).format.fill = "#F0F5F1";
s.getRange("B5:C13").setNumberFormat("yyyy-mm-dd");
s.getRange("D5:D13").setNumberFormat("0");
s.getRange("A:A").format.columnWidth = 36;
s.getRange("B:C").format.columnWidth = 15;
s.getRange("D:E").format.columnWidth = 13;
s.getRange("F:F").format.columnWidth = 37;
s.getRange("A16:F17").format.rowHeight = 29;
s.freezePanes.freezeRows(4);
wb.recalculate();
const check = await wb.inspect({
  kind: "table",
  range: "개발일정!A4:F13",
  include: "values,formulas",
  tableMaxRows: 12,
  tableMaxCols: 6,
  maxChars: 2000,
});
await fs.writeFile(
  new URL("../evidence/schedule-inspect.json", import.meta.url),
  check.ndjson,
);
const png = await wb.render({
  sheetName: "개발일정",
  range: "A1:F17",
  scale: 1.5,
  format: "png",
});
await fs.writeFile(
  new URL("../evidence/schedule-preview.png", import.meta.url),
  new Uint8Array(await png.arrayBuffer()),
);
const file = await SpreadsheetFile.exportXlsx(wb);
const target = new URL("../docs/개발일정표.xlsx", import.meta.url);
await file.save(fileURLToPath(target));
try {
  await fs.rename(
    fileURLToPath(target) + ".inspect.ndjson",
    fileURLToPath(
      new URL("../evidence/schedule-export-inspect.ndjson", import.meta.url),
    ),
  );
} catch {}
console.log("일정표 XLSX 생성 완료");
