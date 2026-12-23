#!/bin/bash
# Ubuntu/Debian: apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk
set -euo pipefail
cd "$(dirname "$0")"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
rm -rf build; mkdir -p build/gen build/cls
aapt package -f -m -J build/gen -M AndroidManifest.xml -S res -I "$JAR" -F build/a.apk
javac -Xlint:-options -encoding UTF-8 -source 8 -target 8 -bootclasspath "$JAR" -d build/cls $(find src build/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output=build/classes.dex build/cls
(cd build && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 build/a.apk build/b.apk
# La clave vive solo en tu equipo (firma.jks y firma.properties están en .gitignore).
if [ ! -f firma.jks ] || [ ! -f firma.properties ]; then
  echo "Faltan firma.jks y firma.properties: restáuralos de tu copia." >&2
  echo "Con otra clave no se puede actualizar una app ya instalada." >&2
  exit 1
fi
CLAVE=$(sed -n 's/^CLAVE=//p' firma.properties | tr -d '\r')
export CLAVE
apksigner sign --ks firma.jks --ks-pass env:CLAVE --out Panico.apk build/b.apk
rm -f Panico.apk.idsig
echo "Listo: Panico.apk"
