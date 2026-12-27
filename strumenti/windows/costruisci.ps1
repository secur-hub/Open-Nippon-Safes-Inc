# Costruisce il programma per Windows e il suo setup:   powershell -ExecutionPolicy Bypass -File strumenti\windows\costruisci.ps1 [-SoloProgramma]
# Servono, nella cartella "attrezzi" (fuori dal deposito):
#   attrezzi\webview2   il pacchetto NuGet Microsoft.Web.WebView2 scompattato (https://www.nuget.org/packages/Microsoft.Web.WebView2)
#   attrezzi\inno       Inno Setup 7 (https://jrsoftware.org), anche in versione portatile
# Il compilatore C# e' quello che Windows ha gia'. Risultato in "windows-prova": NipponSafes\ (programma) e il setup.
param([switch]$SoloProgramma)
$ErrorActionPreference = 'Stop'
$qui = $PSScriptRoot; $base = (Resolve-Path "$qui\..\..").Path; $wv = "$base\attrezzi\webview2"; $fuori = "$base\windows-prova\NipponSafes"
New-Item -ItemType Directory -Force $fuori | Out-Null
Copy-Item "$wv\lib\net462\Microsoft.Web.WebView2.Core.dll", "$wv\lib\net462\Microsoft.Web.WebView2.WinForms.dll" $fuori
foreach ($a in 'win-x64', 'win-x86', 'win-arm64') {
    New-Item -ItemType Directory -Force "$fuori\runtimes\$a\native" | Out-Null
    Copy-Item "$wv\runtimes\$a\native\WebView2Loader.dll" "$fuori\runtimes\$a\native"
}
Copy-Item "$wv\LICENSE.txt" "$fuori\WebView2-LICENSE.txt"
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /optimize+ /target:winexe /platform:anycpu /codepage:65001 "/out:$fuori\NipponSafes.exe" "/win32icon:$qui\icona.ico" "/win32manifest:$qui\app.manifest" "/r:$fuori\Microsoft.Web.WebView2.Core.dll" "/r:$fuori\Microsoft.Web.WebView2.WinForms.dll" "$qui\NipponSafes.cs"
if ($LASTEXITCODE) { throw 'il programma non si compila' }
if ($SoloProgramma) { return }
# il numero della versione e' quello del gioco: quante righe ha la cronistoria
$righe = Get-Content "$base\gioco\schermo.js" -Encoding UTF8; $da = ($righe | Select-String 'const versioni = \(\) => \[').LineNumber
$n = 0; foreach ($r in $righe[$da..($righe.Count - 1)]) { if ($r -match '^\s*\[\d+, tr\(') { $n++ } elseif ($r -match '^\s*\], giorno') { break } }
# l'antivirus a volte tiene fermo il file appena nato ("EndUpdateResource failed"): si riprova
foreach ($giro in 1..3) { & "$base\attrezzi\inno\ISCC.exe" /Qp "/DVERSIONE=$n" "/DBASE=$base" "$qui\setup.iss"; if (-not $LASTEXITCODE) { break }; Start-Sleep 3 }
if ($LASTEXITCODE) { throw 'il setup non si costruisce' }
