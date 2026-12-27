#!/bin/bash
# Installa NipponSafes.pkg, apre il gioco due volte e controlla suoni, immagini, schermo intero e salvataggi:   bash strumenti/mac/prova.sh NipponSafes.pkg cartella-esiti
# Pensato per i Mac usa e getta di GitHub: su un Mac dove si gioca toccherebbe la copia installata e aggiungerebbe una partita di prova.
set -euo pipefail
QUI="$(cd "$(dirname "$0")" && pwd)"; PKG="$1"; mkdir -p "$2"; E="$(cd "$2" && pwd)"; sw_vers; uname -m
sudo installer -pkg "$PKG" -target /
APP="/Applications/Nippon Safes Inc.app"; codesign --verify --strict "$APP"; lipo -archs "$APP/Contents/MacOS/NipponSafes"; du -sh "$APP"
esito=0
for giro in 1 2; do
  mkdir -p "$E/$giro"; cp "$QUI/prova.js" "$E/$giro/"
  NIPPON_PROVA="$E/$giro" "$APP/Contents/MacOS/NipponSafes" > "$E/$giro/registro.txt" 2>&1 || { echo "giro $giro: il programma e' uscito con errore $?"; esito=1; }
  cat "$E/$giro/esito.json" || { esito=1; tail -40 "$E/$giro/registro.txt"; }; echo
  grep -q '"bene":true' "$E/$giro/esito.json" || esito=1
  sleep 2
done
grep -q '"ritrovato":true' "$E/2/esito.json" || { echo "i salvataggi non sono rimasti"; esito=1; }
exit $esito
