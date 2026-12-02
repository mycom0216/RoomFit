"""Office ZIP/XML/관계와 PDF 읽기·렌더링 및 슬라이드 도형 경계를 검사합니다."""
from pathlib import Path
import json,zipfile,posixpath,xml.etree.ElementTree as ET
from PIL import Image,ImageDraw,ImageFont
from pypdf import PdfReader
import pypdfium2 as pdfium
from pptx import Presentation
from openpyxl import load_workbook
root=Path(__file__).resolve().parents[1];out=root/'evidence/rendered';out.mkdir(parents=True,exist_ok=True)
report={'office':[],'pdf':[],'issues':[]};font=ImageFont.truetype('C:/Windows/Fonts/malgun.ttf',18)
for file in list((root/'docs').glob('*.docx'))+list((root/'docs').glob('*.pptx'))+list((root/'docs').glob('*.xlsx')):
 with zipfile.ZipFile(file)as z:
  names=set(z.namelist());assert z.testzip()is None
  for name in names:
   if name.endswith(('.xml','.rels')):ET.fromstring(z.read(name))
   if name.endswith('.rels'):
    parent=posixpath.dirname(posixpath.dirname(name))
    for rel in ET.fromstring(z.read(name)):
     if rel.get('TargetMode')=='External':continue
     target=rel.get('Target','').replace('\\','/');full=target.lstrip('/')if target.startswith('/')else posixpath.normpath(posixpath.join(parent,target));assert full in names,(file,full)
 report['office'].append({'file':file.name,'zip_xml_relationships_ok':True})
deck=Presentation(root/'docs/발표자료.pptx');assert len(deck.slides)==12
for i,slide in enumerate(deck.slides):
 assert slide.notes_slide.notes_text_frame.text.strip()
 for shape in slide.shapes:
  assert shape.left>=0 and shape.top>=0 and shape.left+shape.width<=deck.slide_width+10000 and shape.top+shape.height<=deck.slide_height+10000,(i,shape.name)
book=load_workbook(root/'docs/개발일정표.xlsx',data_only=False);sheet=book['개발일정'];assert sheet['D5'].value=='=C5-B5+1';assert sheet.max_row>=17
cached=load_workbook(root/'docs/개발일정표.xlsx',data_only=True)['개발일정'];assert cached['D5'].value==1;assert cached['D7'].value==2
for file in sorted((root/'docs').glob('*.pdf')):
 reader=PdfReader(file);assert len(reader.pages)>0;pdf=pdfium.PdfDocument(str(file));thumbs=[];target=out/file.stem;target.mkdir(exist_ok=True)
 for i,page in enumerate(pdf):
  image=page.render(scale=1.5).to_pil().convert('RGB');image.save(target/f'page-{i+1}.png');thumb=image.copy();thumb.thumbnail((520,700));thumbs.append(thumb)
  assert '\ufffd' not in (reader.pages[i].extract_text()or''),file
 columns=3 if file.stem=='발표자료' else 2;w=columns*550;h=((len(thumbs)+columns-1)//columns)*740;contact=Image.new('RGB',(w,h),'#e6ece8');draw=ImageDraw.Draw(contact)
 for i,thumb in enumerate(thumbs):
  x=(i%columns)*550;y=(i//columns)*740;draw.text((x+12,y+10),f'{file.stem} {i+1}',font=font,fill='#284331');contact.paste(thumb,(x+15,y+37))
 contact.save(out/f'{file.stem}-검토.png');report['pdf'].append({'file':file.name,'pages':len(reader.pages),'rendered':True})
report.update({'slide_count':12,'slide_bounds_ok':True,'speaker_notes_ok':True,'xlsx_formulas_and_cached_values_ok':True})
(root/'evidence/artifact-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),'utf-8');print(json.dumps({'office_files':len(report['office']),'pdf_files':len(report['pdf']),'pdf_pages':sum(x['pages']for x in report['pdf']),'issues':report['issues']}))
