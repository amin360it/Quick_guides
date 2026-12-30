$files = @(
 'build/newguides/gd-game-development-p1.js',
 'build/newguides/gd-free-fire-online-p1.js',
 'build/newguides/gd-game-servers-p4.js',
 'build/newguides/gd-game-studio-p1.js',
 'build/newguides/gd-game-studio-p2.js',
 'build/newguides/gd-gta-online-p1.js',
 'build/newguides/gd-multiplayer-games-p1.js',
 'build/newguides/gd-single-player-games-p1.js'
)
foreach($f in $files){
  if(!(Test-Path $f)) { Write-Output "MISS $f"; continue }
  $b = [System.IO.File]::ReadAllBytes($f)
  $bom = ($b.Length -ge 3 -and $b[0] -eq 0xEF -and $b[1] -eq 0xBB -and $b[2] -eq 0xBF)
  $txt = [System.Text.Encoding]::UTF8.GetString($b)
  $bad = [regex]::Matches($txt,'\$\{').Count
  $bt = [regex]::Matches($txt,'(?<!\\)`').Count
  Write-Output ("$f`tBOM=$bom`tDOLLARBRACE=$bad`tBACKTICKS=$bt`tLEN=$($b.Length)")
}
