# Tải phông chữ về android/fonts để app chạy không cần mạng (chỉ cần chạy một lần).
import re, pathlib, urllib.request
D = pathlib.Path(__file__).parent / 'fonts'; D.mkdir(exist_ok=True)
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA})).read()
html = (D.parent.parent / 'ui.html').read_text()
css = get(re.search(r'href="(https://fonts\.googleapis[^"]+)"', html)[1].replace('&amp;', '&')).decode()
out, seen = [], {}
for sub, face in re.findall(r'/\* ([\w-]+) \*/\s*(@font-face \{.*?\})', css, re.S):
    if sub not in ('latin', 'latin-ext', 'vietnamese'): continue
    u = re.search(r'url\((.*?)\)', face)[1]
    if u not in seen:
        seen[u] = re.search(r"family: '(.*?)'", face)[1].replace(' ', '') + '-' + sub + '-' + str(len(seen)) + '.woff2'
        (D / seen[u]).write_bytes(get(u))
    out.append(face.replace(u, 'fonts/' + seen[u]))
(D / 'fonts.css').write_text('\n'.join(out))
for n in ('hankengrotesk', 'sourceserif4'):
    (D / f'OFL-{n}.txt').write_bytes(get(f'https://raw.githubusercontent.com/google/fonts/main/ofl/{n}/OFL.txt'))
