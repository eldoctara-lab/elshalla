#!/bin/bash
set -e
SDK=${SDK:-/tmp/sdk}
BT=$SDK/android-14
AJAR=$SDK/android-34/android.jar
cd "$(dirname "$0")"
rm -rf build; mkdir -p build/gen build/classes build/dex
echo "[1/6] aapt2 compile"
"$BT/aapt2" compile --dir res -o build/res.zip
echo "[2/6] aapt2 link"
"$BT/aapt2" link -o build/base.apk -I "$AJAR" --manifest AndroidManifest.xml -R build/res.zip -A assets --java build/gen --auto-add-overlay
echo "[3/6] javac (ecj)"
java -jar "$SDK/ecj.jar" -source 1.8 -target 1.8 -encoding UTF-8 -nowarn -bootclasspath "$AJAR" -classpath "$AJAR:$(ls libs/*.jar | tr '\n' ':')" \
  -d build/classes $(find src build/gen -name '*.java')
echo "[4/6] d8"
"$BT/d8" --lib "$AJAR" --min-api 21 --output build/dex $(find build/classes -name '*.class') $(ls libs/*.jar)
echo "[5/6] package"
cp build/base.apk build/app.apk
(cd build/dex && zip -q -X ../app.apk classes*.dex)
"$BT/zipalign" -f 4 build/app.apk build/aligned.apk
echo "[6/6] sign"
if [ ! -f keystore.jks ]; then
  keytool -genkeypair -keystore keystore.jks -alias wassalha -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass wassalha2026 -keypass wassalha2026 -dname "CN=Wassalha, O=Dr Mohamed Hamada, C=EG" >/dev/null 2>&1
fi
"$BT/apksigner" sign --ks keystore.jks --ks-pass pass:wassalha2026 --key-pass pass:wassalha2026 \
  --v1-signing-enabled true --v2-signing-enabled true --out build/Wassalha.apk build/aligned.apk
"$BT/apksigner" verify --print-certs build/Wassalha.apk | head -4
ls -la build/Wassalha.apk
