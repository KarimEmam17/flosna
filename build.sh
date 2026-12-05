#!/bin/bash
# Builds Flosna without Gradle, using the Android tools from Ubuntu/Debian packages:
#   sudo apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk-headless
# Signing: set FLOSNA_KEYSTORE / FLOSNA_KS_PASS to use your own key. Otherwise a local debug key is
# created in ~/.flosna/debug.keystore (never commit a keystore).
set -e
cd "$(dirname "$0")"
SDK=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
rm -rf build && mkdir -p build/gen build/classes
aapt package -f -M AndroidManifest.xml -S res -A assets -I "$SDK" -J build/gen -F build/unsigned.apk
javac -nowarn --release 8 -cp "$SDK" -d build/classes $(find src build/gen -name '*.java') 2>&1 | grep -v "^warning\|^Note" || true
dalvik-exchange --dex --min-sdk-version=24 --output=build/classes.dex build/classes
(cd build && aapt add unsigned.apk classes.dex >/dev/null)
zipalign -f 4 build/unsigned.apk build/aligned.apk
KS=${FLOSNA_KEYSTORE:-$HOME/.flosna/debug.keystore}
PASS=${FLOSNA_KS_PASS:-flosna-debug}
if [ ! -f "$KS" ]; then
  mkdir -p "$(dirname "$KS")"
  keytool -genkeypair -keystore "$KS" -storepass "$PASS" -keypass "$PASS" -alias flosna -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Flosna local build" >/dev/null 2>&1
fi
apksigner sign --ks "$KS" --ks-pass pass:"$PASS" --key-pass pass:"$PASS" --out build/Flosna.apk build/aligned.apk
apksigner verify build/Flosna.apk && echo "BUILD_OK -> build/Flosna.apk"
