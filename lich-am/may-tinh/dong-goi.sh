#!/bin/bash
# Đóng gói bản Windows: may-tinh/out/Cai-Lich-am.exe. Chạy sau android/build.sh.
# Cần: makensis (apt install nsis), npm i resedit, và bản Electron cho Windows tải từ github.com/electron/electron (đối chiếu SHASUMS256.txt).
#   ELECTRON=[electron-...-win32-x64.zip] NODE_PATH=[node_modules có resedit] may-tinh/dong-goi.sh
set -euo pipefail; cd "$(dirname "$0")"
rm -rf out; mkdir -p out/app out/win; SO=$(grep -oP 'versionCode="\K\d+' ../android/AndroidManifest.xml); VER=$(grep -oP 'versionName="\K[\d.]+' ../android/AndroidManifest.xml)
cp main.js preload.js nhac.js capnhat.js out/app/; sed "s/\"version\": \"[^\"]*\"/\"version\": \"$VER\"/" package.json > out/app/package.json; echo "{\"so\":$SO}" > out/app/so.json
cp -r ../android/out/assets/www out/app/www; grep -q "VER='$VER'" out/app/www/index.html || { echo 'Chạy android/build.sh trước'; exit 1; }
keytool -exportcert -rfc -keystore ../android/licham.keystore -storepass:file ../android/keystore.pass -alias licham 2>/dev/null | openssl x509 -pubkey -noout > out/app/khoa.pem
python3 - <<'PY'
from PIL import Image, ImageDraw
f = Image.open('../android/res/drawable-xxxhdpi/icon_fg.png').convert('RGBA'); n = f.width; b = Image.new('RGBA', f.size, '#d97757'); b.alpha_composite(f)
c = n // 6; b = b.crop((c, c, n - c, n - c)).resize((1024, 1024), Image.LANCZOS); m = Image.new('L', b.size); ImageDraw.Draw(m).rounded_rectangle((0, 0, 1023, 1023), 230, fill=255); b.putalpha(m)
b.resize((256, 256), Image.LANCZOS).save('out/app/icon.png'); b.resize((256, 256), Image.LANCZOS).save('out/icon.ico', sizes=[(x, x) for x in (16, 24, 32, 48, 64, 128, 256)])
PY
[ -n "${ELECTRON:-}" ] || exit 0
unzip -qo "$ELECTRON" -d out/win; rm out/win/resources/default_app.asar; find out/win/locales -name '*.pak' ! -name vi.pak ! -name en-US.pak -delete
mv out/win/electron.exe "out/win/LichAm.exe"; cp -r out/app out/win/resources/app
VER=$VER node - <<'JS'
const { NtExecutable, NtExecutableResource, Resource, Data } = require('resedit'), fs = require('fs'), v = process.env.VER;
const x = NtExecutable.from(fs.readFileSync('out/win/LichAm.exe')), r = NtExecutableResource.from(x);
const g = Resource.IconGroupEntry.fromEntries(r.entries)[0]; Resource.IconGroupEntry.replaceIconsForResource(r.entries, g.id, g.lang, Data.IconFile.from(fs.readFileSync('out/icon.ico')).icons.map(i => i.data));
const i = Resource.VersionInfo.fromEntries(r.entries)[0], [a, b, c = 0] = v.split('.').map(Number); i.setFileVersion(a, b, c, 0, 1033); i.setProductVersion(a, b, c, 0, 1033);
i.setStringValues({ lang: 1033, codepage: 1200 }, { ProductName: 'Lịch âm', FileDescription: 'Lịch âm', CompanyName: 'Hongquansoftware', OriginalFilename: 'LichAm.exe', InternalName: 'LichAm', LegalCopyright: '' }); i.outputToResourceEntries(r.entries);
r.outputResource(x); fs.writeFileSync('out/win/LichAm.exe', Buffer.from(x.generate()));
JS
makensis -V2 -DVER="$VER" cai-dat.nsi; ls -l out/Cai-Lich-am.exe
