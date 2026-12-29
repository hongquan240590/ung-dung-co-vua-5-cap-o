"""Gom giao diện của hai ứng dụng thành bản cập nhật có chữ ký, để vào hop-thu/public/cap-nhat.
Chạy sau android/build.sh và THU=1 android/build.sh:
  python3 android/phat-hanh.py "Ghi chú tiếng Việt" "English note" [--apk]
--apk: bản này cần phần Android mới (đã tăng CapNhat.LOI); kèm tệp cài. Bản chính phải đóng gói bằng CHUNG=1 để không lộ ảnh riêng."""
import base64, hashlib, json, os, re, shutil, subprocess, sys, tempfile, zipfile
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '../hop-thu/public/cap-nhat')
vi, en = sys.argv[1:3]; apk = '--apk' in sys.argv
so = int(re.search(r'versionCode="(\d+)"', open(f'{H}/AndroidManifest.xml').read())[1])
loi = int(re.search(r'LOI = (\d+)', open(f'{H}/src/vn/quan/licham/CapNhat.java').read())[1])
may = int(re.search(r'LOI = (\d+)', open(f'{H}/../may-tinh/capnhat.js').read())[1])  # bản máy tính dùng chung tệp của bản chính
shutil.rmtree(R, ignore_errors=True); os.makedirs(R)
with tempfile.TemporaryDirectory() as t:
    pem = f'{t}/k.pem'
    subprocess.run(['openssl', 'pkcs12', '-in', f'{H}/licham.keystore', '-passin', f'file:{H}/keystore.pass', '-nocerts', '-nodes', '-out', pem], check=True, stderr=subprocess.DEVNULL)
    for app, goc in (('vn.quan.licham', 'out/lich-am.apk'), ('vn.lichnha.app', 'out-thu/lich-nha.apk')):
        z = zipfile.ZipFile(f'{H}/{goc}'); f = {n: z.read('assets/www/' + n).decode() for n in ('index.html', 'lunar.js', 'voice.js')}
        ver = re.search(r"VER='([\d.]+)", f['index.html'])[1]; goi = json.dumps(f, ensure_ascii=False).encode()
        assert not re.search(r'/mcp/[0-9a-f]{20}', goi.decode()), 'lộ liên kết hộp thư'
        tep = f'{app}-{so}.goi'; open(f'{R}/{tep}', 'wb').write(goi)
        tin = dict(app=app, so=so, loi=loi, may=may, ver=ver, ghi=dict(vi=vi, en=en), tep=tep, bam=hashlib.sha256(goi).hexdigest())
        if apk:
            assert 'assets/www/chung' in z.namelist(), f'{goc} còn ảnh riêng, đóng gói lại bằng CHUNG=1'
            tin['apk'] = f'{app}-{so}.apk'; shutil.copy(f'{H}/{goc}', f"{R}/{tin['apk']}")
        b = json.dumps(tin, ensure_ascii=False).encode()
        k = subprocess.run(['openssl', 'dgst', '-sha256', '-sign', pem], input=b, stdout=subprocess.PIPE, check=True).stdout
        open(f'{R}/{app}.tin', 'wb').write(base64.b64encode(k) + b'\n' + b); print(app, so, ver, len(goi))
