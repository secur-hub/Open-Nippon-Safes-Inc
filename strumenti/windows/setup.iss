; Setup del gioco per Windows (Inno Setup 7). Lo chiama costruisci.ps1, che passa VERSIONE (il numero della versione del gioco) e BASE (la cartella del progetto).
; Si installa per il solo utente, senza password di amministratore. Le voci si scelgono: senza, nei dialoghi c'e' il testo.
#define NOME "Nippon Safes Inc."
[Setup]
AppId={{7E0B6C52-3B0D-4B7E-9C55-2F6B1D0A9237}
AppName={#NOME}
AppVersion={#VERSIONE}
AppVerName={cm:NomeIntero}
AppPublisher=Secur Hub
AppPublisherURL=https://nipponsafes.app
AppSupportURL=https://github.com/secur-hub/Open-Nippon-Safes-Inc
AppComments={cm:Avviso}
VersionInfoVersion={#VERSIONE}.0.0.0
VersionInfoDescription=Nippon Safes Inc. (versione modificata, non ufficiale)
PrivilegesRequired=lowest
DefaultDirName={autopf}\Nippon Safes Inc
DisableProgramGroupPage=yes
DisableDirPage=no
MinVersion=10.0.17763
AppMutex=NipponSafesInc_uno_solo
SetupIconFile={#BASE}\strumenti\windows\icona.ico
UninstallDisplayIcon={app}\NipponSafes.exe
WizardStyle=modern
ShowLanguageDialog=auto
OutputDir={#BASE}\windows-prova
; nome sempre uguale: il sito punta a releases/latest/download/NipponSafes-setup.exe
OutputBaseFilename=NipponSafes-setup
Compression=lzma2/max
SolidCompression=no

[Languages]
Name: it; MessagesFile: "compiler:Languages\Italian.isl"
Name: en; MessagesFile: "compiler:Default.isl"
Name: fr; MessagesFile: "compiler:Languages\French.isl"
Name: de; MessagesFile: "compiler:Languages\German.isl"

[CustomMessages]
it.NomeIntero=Nippon Safes Inc. (versione modificata)
en.NomeIntero=Nippon Safes Inc. (modified version)
fr.NomeIntero=Nippon Safes Inc. (version modifiée)
de.NomeIntero=Nippon Safes Inc. (veränderte Version)
it.Avviso=Versione modificata, non ufficiale. Gioco originale © 1992 Dynabyte Software, distribuito gratuitamente.
en.Avviso=Modified, unofficial version. Original game © 1992 Dynabyte Software, distributed free of charge.
fr.Avviso=Version modifiée, non officielle. Jeu original © 1992 Dynabyte Software, distribué gratuitement.
de.Avviso=Veränderte, inoffizielle Version. Originalspiel © 1992 Dynabyte Software, kostenlos verbreitet.
it.Tutto=Gioco completo
en.Tutto=Full game
fr.Tutto=Jeu complet
de.Tutto=Vollständiges Spiel
it.Scelta=Scelgo le voci
en.Scelta=Choose the voices
fr.Scelta=Choisir les voix
de.Scelta=Stimmen auswählen
it.Gioco=Gioco (testi in italiano, inglese, francese e tedesco)
en.Gioco=Game (text in Italian, English, French and German)
fr.Gioco=Jeu (textes en italien, anglais, français et allemand)
de.Gioco=Spiel (Texte auf Italienisch, Englisch, Französisch und Deutsch)
it.VociIt=Voci in italiano
en.VociIt=Italian voices
fr.VociIt=Voix en italien
de.VociIt=Italienische Stimmen
it.VociEn=Voci in inglese
en.VociEn=English voices
fr.VociEn=Voix en anglais
de.VociEn=Englische Stimmen
it.Motore=Installo il componente di Microsoft che mostra il gioco (WebView2)...
en.Motore=Installing the Microsoft component that displays the game (WebView2)...
fr.Motore=Installation du composant Microsoft qui affiche le jeu (WebView2)...
de.Motore=Die Microsoft-Komponente für die Anzeige des Spiels (WebView2) wird installiert...
it.TogliSalvataggi=Cancellare anche le partite salvate?
en.TogliSalvataggi=Do you also want to delete your saved games?
fr.TogliSalvataggi=Supprimer aussi les parties sauvegardées ?
de.TogliSalvataggi=Sollen auch die gespeicherten Spiele gelöscht werden?

[Types]
Name: tutto; Description: "{cm:Tutto}"
Name: scelta; Description: "{cm:Scelta}"; Flags: iscustom

[Components]
Name: gioco; Description: "{cm:Gioco}"; Types: tutto scelta; Flags: fixed
Name: voci_it; Description: "{cm:VociIt}"; Types: tutto
Name: voci_en; Description: "{cm:VociEn}"; Types: tutto

[Tasks]
Name: icona; Description: "{cm:CreateDesktopIcon}"

[InstallDelete]
; aggiornando: via i file della versione di prima, i salvataggi stanno altrove
Type: filesandordirs; Name: "{app}\gioco"

[Files]
Source: "{#BASE}\windows-prova\NipponSafes\*"; DestDir: "{app}"; Excludes: "\gioco"; Flags: ignoreversion recursesubdirs; Components: gioco
Source: "{#BASE}\LICENZA-ORIGINALE.txt"; DestDir: "{app}"; Flags: ignoreversion; Components: gioco
; pagine per i motori di ricerca, immagini per le condivisioni, prove e musiche scartate restano fuori; immagini e suoni sono gia' compressi
Source: "{#BASE}\gioco\*"; DestDir: "{app}\gioco"; Excludes: "*.webp,*.ogg,\voci\it.js,\voci\en.js,\prove,\condividi,\scopri,\privacy,\en,\fr,\de,\robots.txt,\sitemap.xml,\Gioca.cmd"; Flags: ignoreversion recursesubdirs; Components: gioco
Source: "{#BASE}\gioco\*.webp"; DestDir: "{app}\gioco"; Excludes: "\prove,\condividi,\scopri"; Flags: ignoreversion recursesubdirs nocompression; Components: gioco
Source: "{#BASE}\gioco\audio\*.ogg"; DestDir: "{app}\gioco\audio"; Excludes: "\rifatta_action.ogg,\rifatta_donnasing.ogg,\rifatta_karasing.ogg"; Flags: ignoreversion recursesubdirs nocompression; Components: gioco
Source: "{#BASE}\gioco\voci\it.js"; DestDir: "{app}\gioco\voci"; Flags: ignoreversion; Components: voci_it
Source: "{#BASE}\gioco\voci\it\*"; DestDir: "{app}\gioco\voci\it"; Flags: ignoreversion nocompression; Components: voci_it
Source: "{#BASE}\gioco\voci\en.js"; DestDir: "{app}\gioco\voci"; Flags: ignoreversion; Components: voci_en
Source: "{#BASE}\gioco\voci\en\*"; DestDir: "{app}\gioco\voci\en"; Flags: ignoreversion nocompression; Components: voci_en

[Icons]
Name: "{autoprograms}\{#NOME}"; Filename: "{app}\NipponSafes.exe"
Name: "{autodesktop}\{#NOME}"; Filename: "{app}\NipponSafes.exe"; Tasks: icona

[Run]
Filename: "{app}\NipponSafes.exe"; Description: "{cm:LaunchProgram,{#NOME}}"; Flags: nowait postinstall skipifsilent

[Code]
const CHIAVE = 'Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}';
function Motore: Boolean;
var v: String;
begin
  Result := (RegQueryStringValue(HKLM, 'SOFTWARE\WOW6432Node\' + CHIAVE, 'pv', v) or RegQueryStringValue(HKLM, 'SOFTWARE\' + CHIAVE, 'pv', v) or RegQueryStringValue(HKCU, 'Software\' + CHIAVE, 'pv', v)) and (v <> '') and (v <> '0.0.0.0');
end;
{ il motore di Edge manca quasi solo su qualche Windows 10: lo si prende da Microsoft. Se non riesce si va avanti, il programma spiega come fare }
procedure CurStepChanged(passo: TSetupStep);
var r: Integer;
begin
  if (passo <> ssPostInstall) or Motore then exit;
  WizardForm.StatusLabel.Caption := CustomMessage('Motore');
  try
    DownloadTemporaryFile('https://go.microsoft.com/fwlink/p/?LinkId=2124703', 'MicrosoftEdgeWebview2Setup.exe', '', nil);
    Exec(ExpandConstant('{tmp}\MicrosoftEdgeWebview2Setup.exe'), '/silent /install', '', SW_HIDE, ewWaitUntilTerminated, r);
  except
    Log(GetExceptionMessage);
  end;
end;
procedure CurUninstallStepChanged(passo: TUninstallStep);
var d: String;
begin
  d := ExpandConstant('{localappdata}\NipponSafesInc');
  if (passo = usPostUninstall) and DirExists(d) then
    if SuppressibleMsgBox(CustomMessage('TogliSalvataggi'), mbConfirmation, MB_YESNO or MB_DEFBUTTON2, IDNO) = IDYES then DelTree(d, True, True, True);
end;
