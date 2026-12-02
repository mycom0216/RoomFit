# 자격 증명은 메모리에만 두고 사용자 지정 계정에 신규 비공개 저장소를 생성·검증합니다.
param([switch]$Create,[string]$Sha)
$ErrorActionPreference='Stop';$env:GIT_TERMINAL_PROMPT='0';$env:GCM_INTERACTIVE='never'
$credential=@{};$lines=(@('protocol=https','host=github.com','') -join "`n")|git credential fill 2>$null
foreach($line in $lines){$pair=$line -split '=',2;if($pair.Count -eq 2){$credential[$pair[0]]=$pair[1]}}
if(-not $credential.password){throw 'GitHub 인증이 없습니다.'}
try{
 $headers=@{Authorization="Bearer $($credential.password)";Accept='application/vnd.github+json';'X-GitHub-Api-Version'='2022-11-28';'User-Agent'='RoomFit'}
 $profile=Invoke-RestMethod https://api.github.com/user -Headers $headers
 if($profile.login -ne 'mycom0216'){throw '사용자가 지정한 GitHub 계정과 인증 계정이 다릅니다.'}
 if($Create){
  $name='RoomFit';$exists=$false
  try{$found=Invoke-RestMethod "https://api.github.com/repos/mycom0216/$name" -Headers $headers;$exists=$true}catch{if([int]$_.Exception.Response.StatusCode -ne 404){throw}}
  if($exists){$name='RoomFit-'+(Get-Date -Format 'yyyyMMdd-HHmmss')}
  $body=@{name=$name;private=$true;description='실제 치수 기반의 2D 가구 배치 시뮬레이터와 한국어 제출 문서';auto_init=$false}|ConvertTo-Json
  $repo=Invoke-RestMethod https://api.github.com/user/repos -Method Post -Headers $headers -ContentType 'application/json' -Body ([Text.Encoding]::UTF8.GetBytes($body))
  @{url=$repo.html_url;clone_url=$repo.clone_url;full_name=$repo.full_name;private=$repo.private}|ConvertTo-Json|Set-Content evidence/remote.json -Encoding utf8
  Write-Output ('신규 저장소: '+$repo.html_url)
 }else{
  $remote=Get-Content evidence/remote.json -Raw|ConvertFrom-Json
  $runs=Invoke-RestMethod "https://api.github.com/repos/$($remote.full_name)/actions/runs?per_page=10" -Headers $headers
  $run=$runs.workflow_runs|Where-Object {$_.head_sha -eq $Sha}|Select-Object -First 1
  $record=@{sha=$Sha;status=if($run){$run.status}else{'not-found'};conclusion=$run.conclusion;url=$run.html_url}
  $record|ConvertTo-Json|Set-Content evidence/ci-status-local.json -Encoding utf8
  $record|ConvertTo-Json
 }
}finally{$credential.Clear();$headers=$null;$lines=$null}
