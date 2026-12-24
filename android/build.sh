#!/bin/bash
# Đóng gói APK. Cần (Ubuntu): apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java
# Khoá ký nằm ở android/covua.keystore và android/keystore.pass: KHÔNG đưa lên GitHub.
set -euo pipefail
cd "$(dirname "$0")"; unset JAVA_TOOL_OPTIONS
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf out; mkdir -p out/{gen,cls,assets/www/fonts}
node ../build.js
python3 - <<'PY'
import re
s = open('../index.html').read()
s, n = re.subn(r'<link rel="stylesheet" href="https://fonts[^>]+>', '<link rel="stylesheet" href="fonts.css">', s); assert n == 1
open('out/assets/www/index.html', 'w').write(s)
PY
cp fonts/fonts.css out/assets/www/; cp fonts/*.woff2 fonts/OFL-*.txt out/assets/www/fonts/
aapt package -f -m -J out/gen -M AndroidManifest.xml -S res -A out/assets -I "$JAR" -F out/a.apk
javac -nowarn --release 8 -Xlint:-options -cp "$JAR" -d out/cls $(find src out/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=23 --output=out/classes.dex out/cls
(cd out && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 out/a.apk out/b.apk
[ -f covua.keystore ] || { (umask 077; openssl rand -hex 16 > keystore.pass); keytool -genkeypair -keystore covua.keystore -storetype PKCS12 -storepass:file keystore.pass -alias covua -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Co vua nam cap do"; }
apksigner sign --ks covua.keystore --ks-pass file:keystore.pass --out out/co-vua.apk out/b.apk
apksigner verify --verbose out/co-vua.apk | head -5
ls -l out/co-vua.apk
