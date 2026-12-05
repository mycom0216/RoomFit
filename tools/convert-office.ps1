# PDF 변환은 Word 또는 PowerPoint가 설치된 Windows 환경에서 수행하는 문서 제작 단계다.
# 설치된 Word와 PowerPoint에서 원본 Office 파일을 PDF로 내보냅니다.
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$records=@()
$word=New-Object -ComObject Word.Application
$word.Visible=$false;$word.DisplayAlerts=0
try {foreach($file in Get-ChildItem -LiteralPath (Join-Path $root 'docs') -Filter '*.docx'){
 $document=$word.Documents.Open($file.FullName,$false,$true)
 try{$document.ExportAsFixedFormat([IO.Path]::ChangeExtension($file.FullName,'.pdf'),17);$records+=@{file=$file.Name;pages=$document.ComputeStatistics(2);renderer='Microsoft Word'}}finally{$document.Close(0)}
}}finally{$word.Quit();[void][Runtime.InteropServices.Marshal]::ReleaseComObject($word)}
$ppt=New-Object -ComObject PowerPoint.Application
try{$deck=$ppt.Presentations.Open((Join-Path $root 'docs\발표자료.pptx'),-1,0,0);try{$deck.SaveAs((Join-Path $root 'docs\발표자료.pdf'),32);$records+=@{file='발표자료.pptx';pages=$deck.Slides.Count;renderer='Microsoft PowerPoint'}}finally{$deck.Close()}}finally{$ppt.Quit();[void][Runtime.InteropServices.Marshal]::ReleaseComObject($ppt)}
$records|ConvertTo-Json -Depth 4|Set-Content (Join-Path $root 'evidence\office-render.json') -Encoding utf8
'DOCX 9종과 발표자료 PDF 변환 완료'
