// Lịch âm Việt Nam, múi giờ UTC+7, theo thuật toán thiên văn của Hồ Ngọc Đức.
// Chính xác cho 1900–2100; trước 1968 lịch in thời đó dùng UTC+8 nên có vài ngày khác.
const Lunar = (() => {
  const TZ = 7, INT = Math.floor, PI = Math.PI, sin = Math.sin;
  const CAN = ['Giáp','Ất','Bính','Đinh','Mậu','Kỷ','Canh','Tân','Nhâm','Quý'];
  const CHI = ['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'];
  const TIET = ['Xuân phân','Thanh minh','Cốc vũ','Lập hạ','Tiểu mãn','Mang chủng','Hạ chí','Tiểu thử','Đại thử','Lập thu','Xử thử','Bạch lộ','Thu phân','Hàn lộ','Sương giáng','Lập đông','Tiểu tuyết','Đại tuyết','Đông chí','Tiểu hàn','Đại hàn','Lập xuân','Vũ thủy','Kinh trập'];
  const SAO = ['Thanh Long','Minh Đường','Thiên Hình','Chu Tước','Kim Quỹ','Kim Đường','Bạch Hổ','Ngọc Đường','Thiên Lao','Nguyên Vũ','Tư Mệnh','Câu Trần'];
  const TRUC = ['Kiến','Trừ','Mãn','Bình','Định','Chấp','Phá','Nguy','Thành','Thu','Khai','Bế'];
  const NAPAM = ['Hải Trung Kim','Lư Trung Hỏa','Đại Lâm Mộc','Lộ Bàng Thổ','Kiếm Phong Kim','Sơn Đầu Hỏa','Giản Hạ Thủy','Thành Đầu Thổ','Bạch Lạp Kim','Dương Liễu Mộc','Tuyền Trung Thủy','Ốc Thượng Thổ','Tích Lịch Hỏa','Tùng Bách Mộc','Trường Lưu Thủy','Sa Trung Kim','Sơn Hạ Hỏa','Bình Địa Mộc','Bích Thượng Thổ','Kim Bạch Kim','Phú Đăng Hỏa','Thiên Hà Thủy','Đại Trạch Thổ','Thoa Xuyến Kim','Tang Đố Mộc','Đại Khê Thủy','Sa Trung Thổ','Thiên Thượng Hỏa','Thạch Lựu Mộc','Đại Hải Thủy'];

  // Ngày Julius ở giữa trưa <-> ngày dương lịch Gregory
  const jd = (d, m, y) => Math.round(Date.UTC(y, m - 1, d) / 864e5) + 2440588;
  const fromJd = j => { const t = new Date((j - 2440588) * 864e5); return { d: t.getUTCDate(), m: t.getUTCMonth() + 1, y: t.getUTCFullYear() }; };

  function newMoon(k) {
    const T = k / 1236.85, T2 = T * T, T3 = T2 * T, r = PI / 180;
    let J = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3 + 0.00033 * sin((166.56 + 132.87 * T - 0.009173 * T2) * r);
    const M = (359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3) * r;
    const N = (306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3) * r;
    const F = (21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3) * r;
    const C = (0.1734 - 0.000393 * T) * sin(M) + 0.0021 * sin(2 * M) - 0.4068 * sin(N) + 0.0161 * sin(2 * N) - 0.0004 * sin(3 * N) + 0.0104 * sin(2 * F) - 0.0051 * sin(M + N) - 0.0074 * sin(M - N) + 0.0004 * sin(2 * F + M) - 0.0004 * sin(2 * F - M) - 0.0006 * sin(2 * F + N) + 0.0010 * sin(2 * F - N) + 0.0005 * sin(2 * N + M);
    const dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2;
    return J + C - dt;
  }
  const memo = {};
  const nmDay = k => memo[k] ??= INT(newMoon(k) + 0.5 + TZ / 24);
  // Chỉ số tuần trăng chứa ngày j (ước lượng rồi chỉnh, để không lệch một tháng ở sát ngày sóc)
  function moonOf(j) {
    let k = INT((j - 2415021.076998695) / 29.530588853);
    while (nmDay(k + 1) <= j) k++;
    while (nmDay(k) > j) k--;
    return k;
  }
  // Kinh độ mặt trời (độ) lúc 0 giờ Việt Nam của ngày j
  function sunLon(j) {
    const T = (j - 0.5 - TZ / 24 - 2451545) / 36525, T2 = T * T, r = PI / 180;
    const M = (357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2) * r;
    let L = 280.46645 + 36000.76983 * T + 0.0003032 * T2 + (1.9146 - 0.004817 * T - 0.000014 * T2) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.00029 * sin(3 * M);
    L -= 0.00569 + 0.00478 * sin((125.04 - 1934.136 * T) * r);
    return ((L % 360) + 360) % 360;
  }
  const trungKhi = j => INT(sunLon(j) / 30);
  function month11(y) {
    const k = moonOf(jd(31, 12, y)), n = nmDay(k);
    return trungKhi(n) >= 9 ? nmDay(k - 1) : n;
  }
  function leapOffset(a11) {
    const k = moonOf(a11); let last, i = 1, arc = trungKhi(nmDay(k + i));
    do { last = arc; i++; arc = trungKhi(nmDay(k + i)); } while (arc !== last && i < 14);
    return i - 1;
  }
  function toLunar(d, m, y) {
    const j = jd(d, m, y), k = moonOf(j), s = nmDay(k);
    let a = month11(y), b = a, ly;
    if (a >= s) { ly = y; a = month11(y - 1); } else { ly = y + 1; b = month11(y + 1); }
    const diff = INT((s - a) / 29); let lm = diff + 11, leap = false;
    if (b - a > 365) { const o = leapOffset(a); if (diff >= o) { lm = diff + 10; leap = diff === o; } }
    if (lm > 12) lm -= 12;
    if (lm >= 11 && diff < 4) ly--;
    return { d: j - s + 1, m: lm, y: ly, leap, jd: j, len: nmDay(k + 1) - s };
  }
  // Tháng nhuận của năm âm y (0 nếu không có)
  function leapMonth(y) {
    for (const [a, b] of [[month11(y - 1), month11(y)], [month11(y), month11(y + 1)]]) {
      if (b - a <= 365) continue;
      const o = leapOffset(a); let m = o - 2; if (m <= 0) m += 12;
      const s = fromJd(nmDay(moonOf(a) + o)), l = toLunar(s.d, s.m, s.y);
      if (l.y === y && l.leap) return l.m;
    }
    return 0;
  }
  // Mồng một của tháng âm; null nếu năm đó không nhuận tháng ấy
  function monthStart(m, y, leap) {
    const a = m < 11 ? month11(y - 1) : month11(y), b = m < 11 ? month11(y) : month11(y + 1);
    let o = (m + 1) % 12;
    if (b - a > 365) {
      const lo = leapOffset(a); let lm = lo - 2; if (lm <= 0) lm += 12;
      if (leap && lm !== m) return null;
      if (leap || o >= lo) o++;
    } else if (leap) return null;
    return nmDay(moonOf(a) + o);
  }
  const monthLen = (m, y, leap) => { const s = monthStart(m, y, leap); return s === null ? 0 : nmDay(moonOf(s) + 1) - s; };
  function toSolar(d, m, y, leap = false) {
    const s = monthStart(m, y, leap);
    return s === null || d < 1 || d > monthLen(m, y, leap) ? null : fromJd(s + d - 1);
  }

  const canChi = (c, h) => CAN[c] + ' ' + CHI[h];
  const yearName = y => canChi((y + 6) % 10, (y + 8) % 12);
  function info(d, m, y) {
    const l = toLunar(d, m, y), j = l.jd, dc = (j + 9) % 10, dh = (j + 1) % 12;
    const end = sunLon(j + 1), t = INT(end / 15), t0 = INT(sunLon(j) / 15);
    const sao = (dh - ((l.m - 1) % 6) * 2 + 12) % 12;
    const tietMonth = (INT(((end - 315 + 360) % 360) / 30) + 2) % 12;
    let s60 = dh; while (s60 % 10 !== dc) s60 += 12;
    // Giờ hoàng đạo: cùng vòng 12 sao, khởi từ chi của ngày
    const start = ((dh % 6) * 2 + 8) % 12;
    const hours = CHI.map((c, i) => ({ chi: c, from: (i * 2 + 23) % 24, to: (i * 2 + 1) % 24, good: [0, 1, 4, 5, 7, 10].includes((i - start + 12) % 12) }));
    return { ...l, day: canChi(dc, dh), month: canChi((l.y * 12 + l.m + 3) % 10, (l.m + 1) % 12), year: yearName(l.y),
      sao: SAO[sao], good: [0, 1, 4, 5, 7, 10].includes(sao), truc: TRUC[(dh - tietMonth + 12) % 12],
      napam: NAPAM[INT(s60 / 2)], xung: CHI[(dh + 6) % 12], tiet: TIET[t], tietStart: t !== t0, hours };
  }
  return { jd, fromJd, toLunar, toSolar, leapMonth, monthLen, yearName, info, sunLon };
})();
if (typeof module !== 'undefined') module.exports = Lunar;
