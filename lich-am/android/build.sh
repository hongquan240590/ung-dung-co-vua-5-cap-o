#!/bin/bash
# Đóng gói APK. Cần (Ubuntu): apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java
# Khoá ký nằm ở android/licham.keystore và android/keystore.pass: KHÔNG đưa lên GitHub.
set -euo pipefail
cd "$(dirname "$0")"; unset JAVA_TOOL_OPTIONS
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf out; mkdir -p out/{gen,cls,assets/www/fonts}
[ -f ../photo.jpg ] || { echo 'Thiếu lich-am/photo.jpg (ảnh nền, không đưa lên GitHub vì kho công khai)'; exit 1; }
python3 - <<'PY'
import re
s = open('../index.html').read()
s, n = re.subn(r'<link rel="stylesheet" href="https://fonts[^>]+>', '<link rel="stylesheet" href="fonts.css">', s); assert n == 1
open('out/assets/www/index.html', 'w').write(s)
PY
F=../../android/fonts; cp $F/fonts.css ../lunar.js ../voice.js ../photo.jpg out/assets/www/; cp $F/*.woff2 $F/OFL-*.txt out/assets/www/fonts/
aapt package -f -m -J out/gen -M AndroidManifest.xml -S res -A out/assets -I "$JAR" -F out/a.apk
javac -nowarn --release 8 -Xlint:-options -cp "$JAR" -d out/cls $(find src out/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=23 --output=out/classes.dex out/cls
(cd out && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 out/a.apk out/b.apk
[ -f licham.keystore ] || { (umask 077; openssl rand -hex 16 > keystore.pass); keytool -genkeypair -keystore licham.keystore -storetype PKCS12 -storepass:file keystore.pass -alias licham -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Lich am"; }
apksigner sign --ks licham.keystore --ks-pass file:keystore.pass --out out/lich-am.apk out/b.apk
apksigner verify --verbose out/lich-am.apk | head -5
ls -l out/lich-am.apk
