"""같은 원고에서 한국어 MD와 DOCX를 만듭니다. 성능·사용자 성과를 추정하지 않습니다."""
from pathlib import Path
import json, math
from PIL import Image, ImageDraw, ImageFont
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from reportlab.pdfgen.canvas import Canvas
ROOT=Path(__file__).resolve().parents[1]; OUT=ROOT/'docs'; OUT.mkdir(exist_ok=True)
DATE='2026년 12월 2일'; DEADLINE='2026년 12월 30일'
def F(size):return ImageFont.truetype('C:/Windows/Fonts/malgun.ttf',size)
# 노드 상자와 연결선을 입력으로 받아 문서에서 다시 쓸 동일한 도식 이미지를 그린다.
def diagram(name,title,boxes,edges,size=(1800,1050)):
 im=Image.new('RGB',size,'#f5f8f6');d=ImageDraw.Draw(im);d.text((65,45),title,font=F(40),fill='#243f31')
 for start,end,label in edges:
  d.line([start,end],fill='#9eb6a6',width=4);ang=math.atan2(end[1]-start[1],end[0]-start[0]);d.polygon([end,(end[0]-17*math.cos(ang-.5),end[1]-17*math.sin(ang-.5)),(end[0]-17*math.cos(ang+.5),end[1]-17*math.sin(ang+.5))],fill='#6e957c')
  if label:d.text(((start[0]+end[0])/2+12,(start[1]+end[1])/2-35),label,font=F(20),fill='#627b6c')
 for x,y,w,h,heading,lines in boxes:
  d.rounded_rectangle((x,y,x+w,y+h),radius=18,fill='white',outline='#cfddd3',width=2);d.text((x+22,y+18),heading,font=F(28),fill='#355c44')
  for i,line in enumerate(lines):d.text((x+22,y+75+i*34),line,font=F(22),fill='#738779')
 d.text((65,size[1]-53),'RoomFit v1.0  |  '+DATE+'  |  실제 구현 기준',font=F(20),fill='#7d9384');im.save(OUT/f'{name}.png')
 c=Canvas(str(OUT/f'{name}.pdf'),pagesize=(900,size[1]/2));c.drawImage(str(OUT/f'{name}.png'),0,0,width=900,height=size[1]/2);c.showPage();c.save()
diagram('ERD','RoomFit 논리 데이터 관계도',[
 (70,180,440,240,'Layout 배치 문서',['version = 1','room 객체 1개','items 배열 0~80개']),
 (680,150,470,270,'Room 방',['name 공간 이름 최대 40자','w / h 180~1200cm','방 치수는 전체 배치의 경계']),
 (680,560,470,310,'Furniture 가구',['id 문서 내 고유 식별자','kind / name / color','x / y / w / h cm','rotation 0 / 90 / 180 / 270']),
 (1290,560,440,310,'Preset 기본 가구',['kind 종류 고유 키','name / w / h / color','8개 상수 프리셋','추가 시 가구 객체로 복사'])],
 [((510,270),(680,270),'1 : 1'),((510,360),(680,650),'1 : N'),((1290,700),(1150,700),'종류 참조')])
diagram('순서도','가구 배치와 저장 처리 흐름',[
 (70,170,490,200,'앱 시작과 배치 복구',['localStorage JSON 검증','실패하면 예시 배치로 시작']),
 (650,170,490,200,'방과 가구 입력',['방 치수와 가구 종류 선택','숫자·범위·형식 검증']),
 (1230,170,490,200,'배치 조작',['포인터 좌표를 cm로 변환','드래그·90도 회전·치수 수정']),
 (1230,570,490,230,'검사와 화면 갱신',['외곽 겹침과 방 경계 검사','겹친 면적은 중복 합산 안 함','충돌은 경고로 표시']),
 (650,570,490,230,'이력과 자동 저장',['변경 전 상태 최대 80개 보관','localStorage 저장 실패 안내','Ctrl+Z 및 다시 실행']),
 (70,570,490,230,'사용자 내보내기',['JSON 파일 저장과 검증 복원','1600px PNG 이미지 저장','파일 열기 실패 시 기존 배치 유지'])],
 [((560,270),(650,270),''),((1140,270),(1230,270),''),((1475,370),(1475,570),''),((1230,685),(1140,685),''),((650,685),(560,685),'')])
diagram('시스템아키텍처','RoomFit 실행 구조',[
 (80,230,490,320,'브라우저 애플리케이션',['HTML / CSS / JavaScript','SVG 평면도와 포인터 이벤트','반응형 UI · 키보드 조작']),
 (680,230,490,320,'순수 계산 모델',['회전 외곽 · 겹침 · 방 경계','수직 띠 합집합 면적 계산','JSON 스키마 수동 검증']),
 (1280,180,440,260,'저장과 내보내기',['브라우저 localStorage','JSON 파일 · PNG 파일','외부 서비스 전송 없음']),
 (1280,580,440,260,'Node.js 24 정적 서버',['public 파일 GET / HEAD','보안 헤더 · 경로 제한','DB와 인증 API 없음'])],
 [((570,390),(680,390),'모델 호출'),((1170,310),(1280,310),'사용자 파일'),((1280,690),(570,510),'정적 HTTP')])

def section(title,paragraphs=(),table=None,image=None):return dict(title=title,paragraphs=list(paragraphs),table=table,image=image)
docs={}
def doc(name,intro,pages):docs[name]=dict(intro=intro,pages=pages)
reqs=[
 ['FR01','방 설정','이름 40자, 가로·세로 180~1200cm','roomForm'],
 ['FR02','가구 추가','8개 종류, 최대 80개','catalog'],
 ['FR03','가구 편집','이름·가로·세로·X·Y 수정','itemForm'],
 ['FR04','배치 조작','드래그, 격자 맞춤, 방향키 이동','board'],
 ['FR05','회전과 복제','90도 회전, 복제, 삭제','inspector'],
 ['FR06','충돌 검사','외접 사각형 겹침, 방 밖 경고','model.js'],
 ['FR07','면적 계산','방 면적과 가구 합집합 제외 면적','occupiedArea'],
 ['FR08','작업 이력','실행 취소·다시 실행, 최대 80개','history / future'],
 ['FR09','자동 저장','localStorage 저장과 초기 복원','persist / validate'],
 ['FR10','파일 교환','JSON 내보내기·검증 가져오기','importFile'],
 ['FR11','이미지 출력','가로 1600px PNG 다운로드','exportPng'],
 ['FR12','반응형','390 / 768 / 1024 / 1440px 검사','style.css']]
schedule=[
 ['주제·범위·초기 구현','2026-12-02','2026-12-02','완료','소스·첫 버전'],
 ['초기 테스트와 제출 문서','2026-12-02','2026-12-02','완료','자동 10개·브라우저·문서'],
 ['다른 PC와 브라우저 확인','2026-12-03','2026-12-04','예정','설치·호환 점검'],
 ['사용성 점검과 개선 항목 선정','2026-12-07','2026-12-09','예정','실제 사용 피드백 필요'],
 ['선정 개선 구현','2026-12-10','2026-12-14','예정','우선순위 합의 후 반영'],
 ['회귀 테스트와 입력 경계 보강','2026-12-15','2026-12-18','예정','변경 영향별 테스트'],
 ['문서와 발표자료 최종 개정','2026-12-21','2026-12-24','예정','현재 기능과 문서 대조'],
 ['제출본 동결과 전체 검증','2026-12-28','2026-12-29','예정','ZIP·원격 일치·발표 연습'],
 ['최종 제출','2026-12-30','2026-12-30','예정','사용자 제출 확인']]
doc('요구사항분석서','RoomFit은 방의 실제 치수에 가구를 배치해 구매·이사 전 공간을 검토하는 웹 애플리케이션이다. 2026년 12월 2일에 첫 실행 버전과 초기 테스트를 완료했으며 최종 제출 기한은 12월 30일이다.',[
 [section('프로젝트 개요',['대상은 원룸 거주자, 이사를 준비하는 사용자, 가구 구매 전 치수를 비교하려는 사용자다. 외부 계정이나 유료 지도 없이 브라우저에서 평면 배치를 편집한다.','핵심 목표는 치수 기반 배치와 검토다. 실제 통행 가능성이나 가구 구매 적합성을 자동 보증하지 않는다. 높이·문·창문·벽 두께·비정형 공간은 현재 계산 대상에 포함하지 않는다.']),section('목차',['1 프로젝트 개요와 목차','2 문제 분석과 사용자 흐름','3 요구사항 범위','4 품질 기준과 완료 기준'])],
 [section('문제 분석과 사용자 흐름',['사용자는 가구 크기를 각각 확인해도 방 안에서 함께 배치했을 때의 겹침을 머릿속으로 계산해야 한다. RoomFit은 방과 가구를 같은 cm 좌표계에 표시해 이 비교를 지원한다.','대표 흐름은 방 치수 입력 → 가구 추가 → 위치와 회전 조정 → 겹침·방 밖 경고 확인 → 배치 JSON 및 PNG 저장이다. 방문 조사나 실사용 설문을 수행하지 않았으므로 불편의 빈도나 시간 절감 효과를 수치로 제시하지 않는다.']),section('사용자와 데이터',['일반 사용자가 편집과 저장을 모두 수행한다. 인증·관리자·다중 사용자 역할은 없다. 기본 방과 가구는 예시 데이터이며 실제 주거 공간 측정값이 아니다.','배치는 현재 브라우저의 localStorage에 보관한다. 다른 기기에서 이어 작업하려면 JSON을 내보내 가져온다. 개인 배치가 서버 DB에 저장되는 구조는 아니다.'])],
 [section('기능 요구사항',table=(['ID','기능','범위','구현 위치'],reqs[:6])),section('저장과 출력 요구사항',table=(['ID','기능','범위','구현 위치'],reqs[6:]))],
 [section('품질 기준과 완료 기준',['모델·서버 자동 테스트 10개와 실제 Chrome 편집·저장·파일 교환 검사를 초기 수용 증빙으로 사용한다. 정상 데이터, 경계 접촉, 겹침, 회전, 잘못된 JSON, 저장 복원, 반응형 폭을 점검한다.','완료 기준은 앱 실행, 문서와 소스 일치, 테스트 재현, Office/PDF 무결성, Git 원격 일치다. 성능 목표 수치나 사용성 개선율은 측정 전 작성하지 않는다.']),section('제외와 후속 범위',['생성형 AI, 3D 렌더링, 실제 가구 상품 연동, 실시간 공동 편집, 비정형 평면도, 문 열림 및 통행 폭 자동 판정은 구현하지 않았다. 추가 기능은 12월 7~9일 점검에서 우선순위를 정한다.'])]])
doc('요구사항명세서','분석서의 FR01~FR12를 입력 조건, 처리 규칙, 수용 기준으로 구체화한다. 초기 구현 기준 버전은 1.0.0이다.',[
 [section('방과 가구 입력 규칙',table=(['대상','허용 값','실패 처리'],[['방 크기','각 180~1200cm, 유한 수치','변경하지 않고 안내'],['가구 크기','각 10~600cm','변경하지 않고 안내'],['위치','각 -600~1800cm','입력 거부 또는 경고'],['회전','0 / 90 / 180 / 270도','파일 거부'],['가구 수','0~80개, ID 중복 불가','추가·가져오기 거부'],['문자','가구명 1~40자, 색 #RRGGBB','허용 형식만 복사']])),section('구현 경계',['화면 숫자 입력은 정수 단위로 제시한다. JSON 모델은 범위 안의 유한 소수도 허용하므로 부동소수 정밀도는 일반적인 JavaScript Number를 따른다. 좌표 원점은 방의 왼쪽 위, X는 오른쪽, Y는 아래 방향이다.'])],
 [section('조작과 계산 규칙',['드래그는 화면 좌표를 SVG 좌표로 역변환한다. 기본 10cm 격자를 적용하고 방 경계 안으로 제한한다. 가구가 방보다 크면 0 위치에 놓고 방 밖 경고를 표시한다.','방향키는 1cm, Shift와 함께 누르면 10cm를 이동한다. 수동 좌표 편집으로 방 밖 배치를 허용하되 경고한다. 90·270도에서 외곽 가로와 세로를 교환한다.','두 외곽 사각형의 내부가 겹치면 충돌이다. 테두리만 닿으면 충돌이 아니다. 원형 테이블과 화분도 외접 사각형을 사용하므로 실제 원보다 보수적인 결과가 나올 수 있다.','빈 평면 면적은 방 면적에서 가구 외곽 사각형 합집합 면적을 뺀다. 방 밖 면적을 제외하고 가구끼리 겹친 부분은 한 번만 계산한다. 1m²는 10000cm²로 표시한다.']),section('이력과 상태',['변경 전 스냅샷을 최대 80개 유지한다. 새 작업을 수행하면 다시 실행 이력을 비운다. 드래그 중 상태는 포인터 종료 때 한 작업으로 저장하고 취소 이벤트가 오면 시작 상태로 되돌린다. 이력은 새로고침 시 유지되지 않는다.'])],
 [section('저장과 파일 계약',['저장 키는 roomfit.layout.v1이다. 가져오기 파일은 256KB 이하이며 schema version=1, 방 범위, 가구 개수, ID 중복, 종류·색·회전 등을 검증한다. 허용하지 않은 필드는 복사하지 않는다. 실패하면 기존 배치를 유지한다.','PNG는 도면을 SVG로 직렬화한 뒤 Canvas로 변환해 가로 1600px로 내보낸다. 파일에는 현재 도면과 치수선이 포함되며 전체 편집 화면은 포함되지 않는다.','localStorage 실패는 저장 실패 메시지와 JSON 저장 안내를 표시한다. 자동 클라우드 동기화·백업은 제공하지 않는다.']),section('추적 가능한 수용 조건',table=(['요구사항','확인 조건','증빙'],[['FR04~07','회전·접촉·중첩·경계 면적 정확','test/model.test.js'],['FR08~11','취소·복원·드래그·JSON·PNG','evidence/browser-check.json'],['FR12','4개 화면 폭에서 가로 넘침 없음','desktop.png / mobile.png'],['서버','정적 공개 경계와 메서드 제한','test/server.test.js']]))]])
doc('개발일정표','12월 30일 제출을 위한 일정이다. 12월 2일 이후 항목은 계획이며 실제 완료를 뜻하지 않는다. 후속 범위와 일정은 사용성 점검 결과에 따라 조정한다.',[
 [section('전체 일정',table=(['작업','시작','종료','상태','산출물'],schedule)),section('일정 관리 원칙',['개발 담당은 단일 작업자를 기준으로 계획했다. 작성자의 학교·성명·경력은 제공되지 않아 임의로 기재하지 않는다. 완료·예정 상태를 구분하고 변경 이력은 Git에 남긴다.'])],
 [section('마일스톤과 제출 점검',['초기 버전은 12월 2일에 동작과 테스트를 확보한다. 12월 18일까지 선정 개선과 회귀 검증을 마무리하는 것이 계획이다. 12월 24일까지 문서·발표를 개정하고 29일에 제출본을 동결한다.','12월 30일 제출은 사용자가 수행하는 최종 행위이며 자동 제출이나 예약 작업을 생성하지 않는다. 이 일정표는 향후 자동 작업 약속이 아니다.']),section('지연 시 우선순위',['핵심 편집·파일 저장·정합성 오류를 먼저 해결한다. 추가 시각 효과나 새 기능은 제출 안정성이 확보된 뒤 반영한다. 브라우저 호환성 문제가 발생하면 지원 범위와 재현 조건을 기록한다.'])]])
doc('데이터정의서','RoomFit은 DB 테이블 대신 하나의 JSON 배치를 저장한다. ERD는 논리 객체 관계를 표현하며 관계형 DB가 구현되었다는 의미가 아니다.',[
 [section('논리 객체와 관계',['Layout은 version, room, items를 가진다. Room은 한 개이며 Furniture는 0~80개다. Preset은 코드에 고정된 8개 기본 가구이고 추가할 때 Furniture로 복사된다. kind는 허용 종류 검사로 검증한다.','고유성은 가져올 때 가구 ID 집합으로 확인한다. 앱에서 새 가구를 만들 때는 crypto.randomUUID를 사용한다. SQL, 서버 계정, 세션, 사진 업로드 테이블은 없다.'],image='ERD.png')],
 [section('배치와 방 필드',table=(['객체·필드','형식','필수','정의'],[['Layout.version','number','예','현재 1만 허용'],['Layout.room','object','예','방 객체 1개'],['Layout.items','array','예','최대 80개'],['Room.name','string','아니오','최대 40자, 없으면 나의 방'],['Room.w','number','예','180~1200cm'],['Room.h','number','예','180~1200cm']])),section('가구 필드',table=(['필드','형식','범위','정의'],[['id','string','최대 80자·중복 불가','문서 내부 식별자'],['kind','string','프리셋 8종','가구 종류'],['name','string','1~40자','화면 표시 이름'],['w / h','number','10~600','회전 전 치수 cm'],['x / y','number','-600~1800','회전 후 외곽의 좌측 상단'],['rotation','number','0·90·180·270','시계 방향 회전'],['color','string','#RRGGBB','가구 채움 색상']]))],
 [section('프리셋과 저장 정책',['종류는 bed, sofa, desk, wardrobe, table, chair, shelf, plant다. 각 프리셋은 kind, name, w, h, color를 포함한다. 원형 물체의 실제 윤곽과 계산 외곽을 구분한다.','localStorage에는 현재 Layout만 저장한다. 선택 ID, pointer drag 상태, 이력은 메모리 전용이다. 파일에는 개인 계정·토큰·서버 경로가 들어가지 않는다.','JSON 가져오기는 새 정상 객체를 구성하는 방식이다. 입력 객체의 임의 속성이나 프로토타입을 상태에 병합하지 않는다. 버전이 다르면 자동 추측 변환하지 않고 파일 오류로 처리한다.']),section('예시 JSON',['{"version":1,"room":{"name":"나의 방","w":420,"h":360},"items":[]}','빈 가구 배열도 정상 배치다. 초기 예시 가구는 사용자가 수정할 수 있는 데모 값이며 실측 공간 데이터로 제시하지 않는다.'])]])
doc('순서도','초기 복구부터 사용자 편집, 검사, 저장까지 실제 구현된 처리 경로를 정리한다.',[
 [section('핵심 처리 흐름',image='순서도.png'),section('입력 오류 분기',['정상 JSON이면 새 배치로 교체하고 이전 상태를 실행 취소 이력에 저장한다. 파일 파싱·버전·형식 검증에 실패하면 기존 배치를 유지하고 안내한다. 저장 실패와 내보내기 실패는 성공으로 표시하지 않는다.'])],
 [section('드래그 처리 상세',['포인터 누름 → 가구 선택 및 시작 스냅샷 → 화면 좌표 역변환 → 격자 맞춤 및 방 경계 제한 → 도면과 경고 갱신 → 포인터 종료 시 한 작업으로 이력·저장 처리한다.','포인터 취소 시 시작 스냅샷으로 복원한다. 클릭만 하고 이동하지 않으면 불필요한 작업 이력을 만들지 않는다.']),section('실행 취소와 다시 실행',['실행 취소는 현재 상태를 future로 보내고 history의 마지막 상태를 복원한다. 다시 실행은 반대로 동작한다. 새 편집은 future를 비워 잘못된 분기로 다시 실행하지 않도록 한다.'])]])
doc('포트폴리오','RoomFit의 구현 내용과 검증 증빙을 설명한다. 개발자의 개인 신상·경력·사용자 반응은 확인되지 않았으므로 작성하지 않는다.',[
 [section('프로젝트 소개',['방과 가구를 같은 실제 치수 좌표계로 다루는 생활 편의 웹 도구다. HTML, CSS, JavaScript, SVG와 Node.js 24 기본 모듈로 구현했다. 실행 시 npm 의존성 설치가 필요하지 않다.','가구 추가·선택·이동·회전·복제·삭제, 치수 수정, 겹침·방 밖 경고, 합집합 면적 계산, 자동 저장, JSON 교환, PNG 출력을 제공한다.'],image='../evidence/desktop.png')],
 [section('설계와 구현 포인트',['SVG 좌표 역변환으로 화면 크기가 달라도 동일한 cm 좌표를 편집한다. 회전 후 계산 외곽을 명확히 하여 90도 회전 시 경계·겹침·면적 계산의 기준을 통일했다.','가구별 면적을 단순히 더하면 중첩 면적이 중복 차감된다. 수직 띠마다 y구간 합집합을 계산해 중복을 제거하고 방 밖 영역을 잘라냈다.','외부 JSON은 허용 필드만 새 객체에 복사하고, ID·종류·회전·색·범위·크기를 검사한다. 저장 실패를 안내하며 개인 배치를 외부 서버로 전송하지 않는다.']),section('실제 검증 결과',['Node.js 자동 테스트 10개를 통과했다. 실제 Chrome에서 가구 추가, 회전, 복제, 취소·재실행, 이름과 좌표 수정, 새로고침 복원, 드래그 격자 맞춤, JSON 왕복, 잘못된 파일 거부, PNG 1600px 출력과 4개 반응형 폭을 확인했다.','이는 정해진 시나리오의 기능 검사다. 실제 사용자 만족도, 성능 백분위, 공간 활용 개선율, 구매 실패 감소율을 측정하지 않았다.'])],
 [section('모바일 화면',image='../evidence/mobile.png'),section('제한과 후속 개선',['현재는 직사각형 방과 축 정렬 외곽만 계산한다. 3D, 문 여닫이, 통행 폭, 다중 방, AI, 로그인·동기화는 구현하지 않았다. 후속 기능은 실제 사용 점검 후 정한다.'])]])
doc('프로젝트기획서','생활 편의 프로젝트 RoomFit의 목적과 구현 범위, 제출 계획을 정리한다.',[
 [section('개발 목표',['가구 구매·이사 전 실제 치수의 배치를 빠르게 비교하는 브라우저 도구를 만든다. 개발 범위는 사용자 입력 기반 2D 배치와 저장이다. 수집한 실내 사진이나 실제 주소 데이터가 없어도 사용할 수 있다.']),section('시스템 아키텍처',image='시스템아키텍처.png')],
 [section('기술 선택과 범위',['SVG는 가구마다 DOM 접근과 좌표 변환을 제공한다. 순수 모델 모듈은 브라우저 없이 Node 테스트로 계산을 검증한다. 정적 서버는 파일 공개 범위와 메서드만 제한한다.','개인정보 계정과 DB를 도입하지 않아 초기 실행을 단순화했다. 다기기 동기화가 필요해지면 인증·저장소 설계를 별도로 수행해야 한다.']),section('성공 기준',['실행·편집·저장·가져오기·이미지 출력이 동작하고, 잘못된 입력과 경계 조건을 검증하며, 소스와 제출 문서가 일치해야 한다. 최종 제출 목표는 2026년 12월 30일이다.'])]])
doc('테스트결과서','2026년 12월 2일 로컬 환경에서 수행한 초기 자동 테스트와 실제 브라우저 검사 결과다.',[
 [section('환경과 결과',['Node.js 24.22.3, Windows, Chrome headless 환경에서 실행했다. 자동 테스트는 10개 통과, 실패 0개다. 브라우저 검사도 통과했으며 콘솔 페이지 오류와 가로 넘침은 관찰되지 않았다.'],table=(['검사','관찰 결과','증빙'],[['회전·겹침·방 경계','기준 경계값 통과','test/model.test.js'],['합집합 면적','중복 제거·영역 자르기 통과','test/model.test.js'],['가져오기 검증','NaN·잘못된 값·중복 거부','test/model.test.js'],['HTTP','헤더·경로·메서드 제한 통과','test/server.test.js'],['UI와 파일','편집·복원·JSON·PNG 통과','browser-check.json'],['반응형','390·768·1024·1440px 통과','desktop.png / mobile.png']])),section('재현 방법',['Node.js 24에서 npm test로 자동 검사를 실행한다. npm start 후 브라우저를 열어 조작할 수 있다. tools/browser-check.cjs는 Playwright와 Chrome이 있는 검증 환경에서 별도 실행한다. 앱 실행에 Playwright 설치가 필요한 것은 아니다.'])],
 [section('검사 중 수정한 사항',['브라우저 검증 스크립트가 SVG 노드에 HTMLElement 전용 innerText API를 사용해 실패했다. textContent 조회로 수정한 뒤 전체 브라우저 시나리오를 재실행해 통과했다. 제품 기능 오류로 분류하지 않는다.']),section('미수행 항목',['다른 OS·Safari·Firefox 실기동, 실제 터치 기기, 스크린리더 종합 점검, 대규모 무작위 배치, 장시간 사용, 실제 사용자의 만족도 조사는 수행하지 않았다. 시험하지 않은 환경까지 통과한 것으로 표현하지 않는다.'])]])
doc('프로젝트결과보고서','2026년 12월 2일 기준 첫 버전의 구현 결과다. 12월 30일 최종 제출까지의 후속 계획과 현재 결과를 구분한다.',[
 [section('완료 내용',['RoomFit 브라우저 앱과 Node 정적 서버, 순수 계산 모델, 자동 테스트와 Chrome 검증 도구를 작성했다. 요구사항·일정·데이터·흐름·기획·포트폴리오·테스트·결과 문서와 발표자료를 제공한다.']),section('검증 증빙',['자동 테스트 10개 통과와 실제 Chrome 검증을 기록했다. 초기 예시 배치의 방 면적은 4.2×3.6=15.12m²이며 이는 사용자가 변경할 수 있는 데모 값이다. 이 수치는 서비스 성능이나 사용자 성과가 아니다.']),section('배포와 제출',['저장소 URL과 최종 커밋·CI는 실행 이후 별도 검증 기록에서 확인한다. 문서 작성 시점에 미확인인 GitHub 반영을 완료 성과로 앞서 기재하지 않는다.'])],
 [section('남은 작업과 일정',['12월 3~4일 다른 PC와 브라우저 확인, 7~9일 사용성 점검, 10~18일 선정 개선 및 회귀 테스트, 21~24일 최종 문서 개정, 28~29일 제출본 동결을 계획한다. 실제 수행 결과에 따라 일정표를 갱신해야 한다.']),section('배운 점과 개선 방향',['정합성 기준을 먼저 고정하면 렌더링과 테스트를 분리할 수 있다. 실제 치수와 화면 픽셀을 혼합하지 않는 것이 반응형 편집의 핵심이다. 향후 비정형 방이나 통행 폭을 추가할 때는 현재 사각형 모델의 가정을 먼저 재검토해야 한다.'])]])

def style_doc(d):
 for zoom in d.settings.element.iter(qn('w:zoom')):zoom.set(qn('w:percent'),'100')
 # 번들 기본 템플릿에 있는 제목 아래 테두리를 제거해 검정 제목만 유지합니다.
 for container in [d.styles.element,d.element]:
  for border in list(container.iter(qn('w:pBdr'))):border.getparent().remove(border)
 sec=d.sections[0];sec.page_width=Inches(8.27);sec.page_height=Inches(11.69);sec.top_margin=sec.bottom_margin=Inches(.7);sec.left_margin=sec.right_margin=Inches(.72)
 for name in ['Normal','Title','Heading 1','Heading 2']:
  s=d.styles[name];s.font.name='맑은 고딕';s.font.color.rgb=RGBColor(0,0,0);s._element.get_or_add_rPr().rFonts.set(qn('w:eastAsia'),'맑은 고딕')
 d.styles['Normal'].font.size=Pt(10);d.styles['Normal'].paragraph_format.line_spacing=1.35;d.styles['Normal'].paragraph_format.space_after=Pt(7)
 d.styles['Title'].font.size=Pt(24);d.styles['Heading 1'].font.size=Pt(16);d.styles['Heading 1'].paragraph_format.space_before=Pt(13)
 header=sec.header.paragraphs[0];header.text='RoomFit  |  가구 배치 시뮬레이터';header.style='Normal';header.runs[0].font.size=Pt(8)
 footer=sec.footer.paragraphs[0];footer.alignment=2;footer.add_run(DATE+'  |  ');field=OxmlElement('w:fldSimple');field.set(qn('w:instr'),'PAGE');footer._p.append(field)

for name,body in docs.items():
 d=Document();style_doc(d);d.add_paragraph('RoomFit '+name,style='Title');d.add_paragraph('버전 1.0.0  |  '+DATE+'  |  최종 제출 목표 '+DEADLINE);d.add_paragraph(body['intro']);md=['# RoomFit '+name,'',DATE+' · 버전 1.0.0','',body['intro'],'']
 for page_index,sections in enumerate(body['pages']):
  if page_index:d.add_page_break()
  for s in sections:
   d.add_heading(s['title'],level=1);md+=['## '+s['title'],'']
   for p in s['paragraphs']:d.add_paragraph(p);md += [p,'']
   if s['image']:
    image=OUT/s['image'];im=Image.open(image);ratio=im.height/im.width;max_h=4.6 if image.name=='mobile.png' else 4.3;width=min(6.7,max_h/ratio);p=d.add_paragraph();p.alignment=1;p.add_run().add_picture(str(image),width=Inches(width));md+=['![설계 또는 실제 실행 화면]('+s['image']+')','']
   if s['table']:
    headers,rows=s['table'];t=d.add_table(rows=1, cols=len(headers));t.style='Table Grid';t.autofit=False
    for i,title in enumerate(headers):t.rows[0].cells[i].text=title
    rep=OxmlElement('w:tblHeader');t.rows[0]._tr.get_or_add_trPr().append(rep)
    for row in rows:
     cells=t.add_row().cells
     for i,value in enumerate(row):cells[i].text=str(value)
    for ri,row in enumerate(t.rows):
     for cell in row.cells:
      for p in cell.paragraphs:
       p.paragraph_format.space_after=Pt(4);p.paragraph_format.space_before=Pt(4);p.paragraph_format.line_spacing=1.15
       for r in p.runs:r.font.size=Pt(8.5);r.font.bold=ri==0
      if ri==0:
       shade=OxmlElement('w:shd');shade.set(qn('w:val'),'clear');shade.set(qn('w:fill'),'EAF0ED');cell._tc.get_or_add_tcPr().append(shade)
    md+=['| '+' | '.join(headers)+' |','|'+'|'.join(['---']*len(headers))+'|']+['| '+' | '.join(str(v) for v in row)+' |' for row in rows]+['']
 d.save(OUT/f'{name}.docx');(OUT/f'{name}.md').write_text('\n'.join(md),'utf-8')
(ROOT/'design-data.json').write_text(json.dumps({'requirements':reqs,'schedule':schedule,'docs':list(docs)},ensure_ascii=False,indent=2),'utf-8')
print('한국어 문서 9종 MD DOCX 및 도식 3종 PNG PDF 생성')
