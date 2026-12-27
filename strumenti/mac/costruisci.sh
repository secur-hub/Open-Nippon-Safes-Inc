#!/bin/bash
# Costruisce il programma per Mac e il suo installer:   bash strumenti/mac/costruisci.sh
# Gira solo su un Mac, con gli strumenti di Xcode e ffmpeg. Di solito lo fa GitHub: .github/workflows/mac.yml
# Risultato in "mac-prova" (fuori dal deposito): "Nippon Safes Inc.app" e NipponSafes.pkg
set -euo pipefail
QUI="$(cd "$(dirname "$0")" && pwd)"; BASE="$(cd "$QUI/../.." && pwd)"; FUORI="$BASE/mac-prova"; RADICE="$FUORI/radice"
APP="$RADICE/Nippon Safes Inc.app"; MINIMO=13.0       # il menu usa misure che WebKit conosce da Safari 16
# il numero della versione e' quello del gioco: quante righe ha la cronistoria
N=$(awk '/const versioni = \(\) => \[/{s=1;next} s&&/^ *\[[0-9]+, tr\(/{n++} s&&/^ *\], giorno/{print n;exit}' "$BASE/gioco/schermo.js"); [ "$N" -gt 0 ]
rm -rf "$FUORI"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

echo "== programma, versione $N"
for a in arm64 x86_64; do swiftc -O -swift-version 5 -target "$a-apple-macos$MINIMO" -o "$FUORI/programma-$a" "$QUI/NipponSafes.swift" -framework Cocoa -framework WebKit; done
lipo -create -output "$APP/Contents/MacOS/NipponSafes" "$FUORI/programma-arm64" "$FUORI/programma-x86_64"
sed -e "s/@VERSIONE@/$N/g" -e "s/@MINIMO@/$MINIMO/g" "$QUI/Info.plist" > "$APP/Contents/Info.plist"; plutil -lint "$APP/Contents/Info.plist"
for l in it en fr de; do mkdir -p "$APP/Contents/Resources/$l.lproj"; done
I="$FUORI/icona.iconset"; mkdir "$I"
for d in 16 32 128 256 512; do sips -z $d $d "$QUI/icona.png" --out "$I/icon_${d}x$d.png" >/dev/null; sips -z $((d*2)) $((d*2)) "$QUI/icona.png" --out "$I/icon_${d}x$d@2x.png" >/dev/null; done
iconutil -c icns -o "$APP/Contents/Resources/icona.icns" "$I"

echo "== gioco"
# pagine per i motori di ricerca, immagini per le condivisioni, prove e musiche scartate restano fuori
G="$APP/Contents/Resources/gioco"
rsync -a --exclude=/prove --exclude=/condividi --exclude=/scopri --exclude=/privacy --exclude=/en --exclude=/fr --exclude=/de --exclude=/robots.txt --exclude=/sitemap.xml --exclude=/Gioca.cmd \
  --exclude=/audio/rifatta_action.ogg --exclude=/audio/rifatta_donnasing.ogg --exclude=/audio/rifatta_karasing.ogg "$BASE/gioco/" "$G/"
cp "$BASE/LICENZA-ORIGINALE.txt" "$APP/Contents/Resources/"
# WebKit legge gli Ogg solo da macOS 15.4: nel programma i suoni sono AAC, e NipponSafes.swift li da' al gioco quando chiede i .ogg
PRIMA=$(find "$G" -name '*.ogg' | wc -l | tr -d ' ')
find "$G" -name '*.ogg' -print0 | xargs -0 -n 20 -P "$(sysctl -n hw.ncpu)" bash -c 'for f; do ffmpeg -nostdin -v error -i "$f" -vn -map_metadata -1 -c:a aac_at -aac_at_mode vbr -q:a "$(case "$f" in */voci/*) echo 8;; *) echo 5;; esac)" "${f%.ogg}.m4a" && rm "$f" || exit 255; done' _
DOPO=$(find "$G" -name '*.m4a' | wc -l | tr -d ' '); echo "suoni convertiti: $DOPO su $PRIMA; musiche ed effetti $(du -sh "$G/audio" | cut -f1), voci $(du -sh "$G/voci" | cut -f1)"; [ "$PRIMA" = "$DOPO" ]

echo "== firma e installer"
# firma "di casa", senza certificato: basta ai Mac con chip Apple per avviarlo, ma macOS chiede conferma alla prima apertura dell'installer
xattr -cr "$APP"; codesign --force --sign - --timestamp=none "$APP"; codesign --verify --strict "$APP"
pkgbuild --analyze --root "$RADICE" "$FUORI/parti.plist" >/dev/null
plutil -replace 0.BundleIsRelocatable -bool NO "$FUORI/parti.plist"      # altrimenti, trovando un'altra copia, aggiornerebbe quella
pkgbuild --root "$RADICE" --component-plist "$FUORI/parti.plist" --identifier app.nipponsafes.gioco --version "$N" --install-location /Applications "$FUORI/gioco.pkg"
cp -R "$QUI/installer" "$FUORI/installer"; cp "$BASE/LICENZA-ORIGINALE.txt" "$FUORI/installer/"
sed -i '' -e "s/@VERSIONE@/$N/g" -e "s/@MINIMO@/$MINIMO/g" "$FUORI/installer/distribuzione.xml"
# nome sempre uguale: il sito punta a releases/latest/download/NipponSafes.pkg
productbuild --distribution "$FUORI/installer/distribuzione.xml" --resources "$FUORI/installer" --package-path "$FUORI" "$FUORI/NipponSafes.pkg"
du -sh "$APP" "$FUORI/NipponSafes.pkg"; shasum -a 256 "$FUORI/NipponSafes.pkg"
