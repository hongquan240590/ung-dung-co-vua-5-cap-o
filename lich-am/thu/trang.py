"""Từ index.html làm ra trang của bản dùng thử: không tên riêng, không kết nối ra ngoài. python3 trang.py vào ra"""
import re, sys
s = open(sys.argv[1]).read()
def r(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a); s = s.replace(a, b)
r('<title>Lịch âm của Quân</title>', '<title>Lịch Nhà</title>\n<meta http-equiv="Content-Security-Policy" content="connect-src \'none\'">')
s, n = re.subn(r'<meta name="claude:search"[^>]*>\n', '', s); assert n == 1
r('>Lịch âm</p><p id="aver">', '>Lịch Nhà</p><p id="aver">')
r('giờ Việt Nam.</p></div>', 'giờ Việt Nam.</p><p class="note">Theo thuật toán của Hồ Ngọc Đức.</p><p class="note">Đây là bản dùng thử. Lịch chỉ lưu trên máy này.</p></div>')
v = re.search(r"VER='([\d.]+)'", s)[1]; r(f"VER='{v}'", f"VER='{v} dùng thử'")
r("Version ')+VER", "Version ')+(cfg.lang==='en'?VER.replace('dùng thử','trial'):VER)", 2)
# bỏ mục kết nối
r("'folk','noi','bk'", "'folk','bk'")
r("noi=o&&o.u&&o.k&&o.m?o:null", "noi=null"); r("if(app?.nen){", "if(false){", 2)
r('Cài đặt thông báo, kết nối Claude, sao lưu', 'Cài đặt thông báo, giao diện, sao lưu', 2); r('Notifications, Claude and backup settings', 'Notifications, display and backup settings')
r('Việc đã có và việc Claude thêm không đổi theo mục này.', 'Việc đã có không đổi theo mục này.', 2); r('Existing tasks and tasks added by Claude are not affected.', 'Existing tasks are not affected.')
r("'Lịch âm tính cho các năm", "'Theo thuật toán của Hồ Ngọc Đức.':'Uses the algorithm by Ho Ngoc Duc.',\n'Đây là bản dùng thử. Lịch chỉ lưu trên máy này.':'This is a trial version. Your calendar stays on this phone.',\n'Lịch âm tính cho các năm")
s = s.replace('Claude', 'hộp thư')
r("g.by==='claude'", "g.by==='khac'"); r('window.claude?.hot', 'undefined')
# cách xưng hô
s = re.sub(r"(['`])Quân (?!đội)", r'\1Bạn ', s); s = re.sub(r'Quân (?!đội)(?=thử|chọn|ghi|xem)', 'Bạn ', s)
assert not re.search(r'Quân(?! đội)|[Cc]laude', s), re.findall(r'.{0,30}(?:Quân(?! đội)|[Cc]laude).{0,20}', s)
open(sys.argv[2], 'w').write(s)
