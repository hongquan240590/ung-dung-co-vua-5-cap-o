#!/bin/bash
# Đóng gói APK. Cần (Ubuntu): apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java
# THU=1 android/build.sh: bản dùng thử cho người quen (Lịch Nhà), ra out-thu/lich-nha.apk; phần khác biệt nằm ở ../thu.
# Khoá ký nằm ở android/licham.keystore và android/keystore.pass: KHÔNG đưa lên GitHub.
set -euo pipefail
cd "$(dirname "$0")"; unset JAVA_TOOL_OPTIONS
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
O=out; TEN=lich-am; ANH=../photo.jpg; TRANG=../index.html; MF=AndroidManifest.xml; SRC=src; RES=(-S res)
[ -z "${THU:-}" ] || { O=out-thu; TEN=lich-nha; ANH=../thu/nen.jpg; }
rm -rf $O; mkdir -p $O/{gen,cls,assets/www/fonts}
if [ -n "${THU:-}" ]; then
  python3 ../thu/trang.py ../index.html $O/trang.html; TRANG=$O/trang.html; RES=(--auto-add-overlay -S ../thu/res -S res)
  SRC=$O/src; mkdir -p $SRC/vn/lichnha/app; cp src/vn/quan/licham/*.java $SRC/vn/lichnha/app/; sed -i 's/vn\.quan\.licham/vn.lichnha.app/g' $SRC/vn/lichnha/app/*.java
  MF=$O/AndroidManifest.xml; sed -E 's/vn\.quan\.licham/vn.lichnha.app/; s/(versionName="[0-9.]+)"/\1-thu"/' AndroidManifest.xml > $MF
fi
# CHUNG=1: bản cài không mang ảnh riêng, để được trên mạng; máy đã có ảnh riêng thì giữ ảnh cũ
[ -z "${CHUNG:-}" ] || ANH=../thu/nen.jpg
[ -f $ANH ] || { echo 'Thiếu lich-am/photo.jpg (ảnh nền, không đưa lên GitHub vì kho công khai)'; exit 1; }
python3 - $TRANG $O <<'PY'
import re, sys
s = open(sys.argv[1]).read()
s, n = re.subn(r'<link rel="stylesheet" href="https://fonts[^>]+>', '<link rel="stylesheet" href="fonts.css">', s); assert n == 1
open(sys.argv[2] + '/assets/www/index.html', 'w').write(s)
PY
F=../../android/fonts; cp $F/fonts.css ../lunar.js ../voice.js $O/assets/www/; cp $ANH $O/assets/www/photo.jpg; [ $ANH = ../photo.jpg ] || touch $O/assets/www/chung; cp $F/*.woff2 $F/OFL-*.txt $O/assets/www/fonts/
aapt package -f -m -J $O/gen -M $MF "${RES[@]}" -A $O/assets -I "$JAR" -F $O/a.apk
javac -nowarn --release 8 -Xlint:-options -cp "$JAR" -d $O/cls $(find $SRC $O/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=23 --output=$O/classes.dex $O/cls
(cd $O && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 $O/a.apk $O/b.apk
[ -f licham.keystore ] || { (umask 077; openssl rand -hex 16 > keystore.pass); keytool -genkeypair -keystore licham.keystore -storetype PKCS12 -storepass:file keystore.pass -alias licham -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Lich am"; }
apksigner sign --ks licham.keystore --ks-pass file:keystore.pass --out $O/$TEN.apk $O/b.apk
apksigner verify --verbose $O/$TEN.apk | head -5
ls -l $O/$TEN.apk
