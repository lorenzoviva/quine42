# T743: starts one command detached, its output in lab/out/t743/<name>.log, its pid in <name>.pid: a round lasts longer than a shell in the
# background may. To stop a generation between two steps: put "tetto": 0 in universes/.generation/<universe>.json.
#   powershell -File lab/banco/prova-nuovi/avvia.ps1 <name> "<command line>"
param([string]$Name, [string]$Line)
$root = (Resolve-Path "$PSScriptRoot/../../..").Path
$out = "$root/lab/out/t743"
New-Item -ItemType Directory -Force $out | Out-Null
$env:ANTHROPIC_API_KEY = $null
$p = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', "$Line >> `"$out/$Name.log`" 2>&1" -WorkingDirectory $root -WindowStyle Hidden -PassThru
$p.Id | Out-File -Encoding ascii "$out/$Name.pid"
"$Name -> $($p.Id)"
