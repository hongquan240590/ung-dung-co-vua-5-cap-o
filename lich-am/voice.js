// Hiểu câu nói tiếng Việt về ngày tháng. hieu(câu, {today, evs}) trả về một trong:
// {act:'go', j, name}  mở ngày j        {act:'month', m, y}  mở tháng
// {act:'add', name, t, d, m, ok}  điền sẵn sự kiện (ok=false: chưa nghe ra ngày)
// null: không hiểu
const hieu = (() => {
  const L = Lunar;
  const DV = { 'một': 1, 'mốt': 1, 'hai': 2, 'ba': 3, 'bốn': 4, 'tư': 4, 'năm': 5, 'lăm': 5, 'nhăm': 5, 'sáu': 6, 'bảy': 7, 'bẩy': 7, 'tám': 8, 'chín': 9, 'mười': 10 };
  const dv = 'một|mốt|hai|ba|bốn|tư|lăm|nhăm|sáu|bảy|bẩy|tám|chín';
  // Không nhận "mười năm" là 15: "tháng mười năm 2027" là tháng 10
  const N = `(?:\\d{1,3}|(?:hai|ba) mươi(?: (?:${dv}))?|mười(?: (?:${dv}))?|một|hai|ba|bốn|tư|năm|sáu|bảy|bẩy|tám|chín)`;
  const num = s => {
    if (/^\d+$/.test(s)) return +s;
    const w = s.split(' ');
    if (w[1] === 'mươi') return DV[w[0]] * 10 + (DV[w[2]] || 0);
    return w[0] === 'mười' ? 10 + (DV[w[1]] || 0) : DV[s];
  };
  const E = '(?= |$)', B = '(?:^|(?<= ))';
  const re = s => new RegExp(B + s + E);
  const lun = j => { const s = L.fromJd(j); return L.toLunar(s.d, s.m, s.y); };
  const jd = s => L.jd(s.d, s.m, s.y);
  const dim = (m, y) => new Date(Date.UTC(y, m, 0)).getUTCDate();

  // [mẫu, tên, ngày, tháng, âm lịch?]; "tết" đứng cuối vì ngắn nhất
  const LE = [
    ['tết (?:dương(?: lịch)?|tây)', 'Tết Dương lịch', 1, 1], ['(?:tết )?trung thu', 'Tết Trung thu', 15, 8, 1], ['(?:tết )?đoan ngọ|giết sâu bọ', 'Tết Đoan Ngọ', 5, 5, 1],
    ['(?:tết )?hàn thực', 'Tết Hàn thực', 3, 3, 1], ['(?:tết )?trùng cửu', 'Tết Trùng cửu', 9, 9, 1], ['giỗ tổ(?: hùng vương)?', 'Giỗ Tổ Hùng Vương', 10, 3, 1],
    ['vu lan', 'Lễ Vu Lan', 15, 7, 1], ['phật đản', 'Lễ Phật đản', 15, 4, 1], ['thất tịch', 'Lễ Thất tịch', 7, 7, 1], ['(?:ông )?công ông táo|ông táo', 'Ông Công ông Táo', 23, 12, 1],
    ['giao thừa', 'Giao thừa', 30, 12, 1], ['quốc khánh', 'Quốc khánh', 2, 9], ['giáng sinh|noel|nô en', 'Lễ Giáng sinh', 25, 12], ['giải phóng (?:miền nam|thống nhất)', 'Ngày Giải phóng miền Nam', 30, 4],
    ['quốc tế lao động', 'Quốc tế Lao động', 1, 5], ['quốc tế phụ nữ', 'Quốc tế Phụ nữ', 8, 3], ['phụ nữ việt nam', 'Ngày Phụ nữ Việt Nam', 20, 10], ['quốc tế thiếu nhi', 'Quốc tế Thiếu nhi', 1, 6],
    ['nhà giáo(?: việt nam)?', 'Ngày Nhà giáo Việt Nam', 20, 11], ['thương binh(?: liệt s[ĩỹ])?', 'Ngày Thương binh, Liệt sĩ', 27, 7], ['văn hóa việt nam', 'Ngày Văn hóa Việt Nam', 24, 11],
    ['(?:lễ )?tình nhân', 'Lễ Tình nhân', 14, 2], ['doanh nhân(?: việt nam)?', 'Ngày Doanh nhân Việt Nam', 13, 10],
    ['tết(?: (?:nguyên đán|âm(?: lịch)?|ta|cổ truyền))?', 'Mồng một Tết', 1, 1, 1]
  ];

  // Ngày cố định trong năm y; ngày 30 của tháng thiếu thì lùi về ngày cuối tháng
  function fix(d, m, y, am, leap) {
    if (y < 1901 || y > 2100) return null;
    if (!am) { const n = dim(m, y); return d > n && !(m === 2 && d === 29) ? null : L.jd(Math.min(d, n), m, y); }
    const n = L.monthLen(m, y, leap); return n ? jd(L.toSolar(Math.min(d, n), m, y, leap)) : null;
  }
  // Có năm thì lấy đúng năm, không thì lấy lần kế tiếp từ hôm nay
  function when(d, m, y, am, leap, today) {
    if (y) return fix(d, m, y, am, leap);
    const y0 = L.fromJd(today).y;
    for (let k = y0 - 1; k < y0 + (leap ? 40 : 9); k++) { const j = fix(d, m, k, am, leap); if (j !== null && j >= today) return j; }
    return null;
  }

  function tidy(s) {
    return s.normalize('NFC').toLowerCase().replace(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4})/g, '$1 tháng $2 năm $3').replace(/(\d{1,2})\s*[\/\-]\s*(\d{1,2})/g, '$1 tháng $2')
      .replace(/[.,?!;:"“”]/g, ' ').replace(/mùng/g, 'mồng').replace(/tháng riêng/g, 'tháng giêng').replace(/thứ 2(?= |$)/g, 'thứ hai').replace(/thứ 3(?= |$)/g, 'thứ ba').replace(/thứ 4(?= |$)/g, 'thứ tư').replace(/thứ 5(?= |$)/g, 'thứ năm').replace(/thứ 6(?= |$)/g, 'thứ sáu').replace(/thứ 7(?= |$)/g, 'thứ bảy').replace(/\s+/g, ' ').trim();
  }

  // Tìm ngày trong câu. Trả về {j, d, m, am, name, i} với i là vị trí bắt đầu cụm ngày
  function find(s, today, hint) {
    const now = L.fromJd(today), nl = lun(today);
    let y = 0, k = s.match(re('năm (\\d{4})'));
    if (k) y = +k[1]; else if (re('(?:năm (?:sau|tới)|sang năm)').test(s)) y = now.y + 1; else if (re('năm nay').test(s)) y = now.y; else if (re('năm (?:ngoái|trước)').test(s)) y = now.y - 1;
    // "sang âm", "bao nhiêu âm": âm là đích cần đổi, ngày trong câu là dương; và ngược lại
    const T = '(?:(?:sang|ra|bao nhiêu|mấy|nhiêu|ngày nào|ngày mấy)(?: lịch| ngày)?|ngày) ';
    const toAm = re(T + 'âm(?: lịch)?').test(s), toDuong = re(T + 'dương(?: lịch)?').test(s);
    let am = toAm ? false : toDuong ? true : re('âm(?: lịch)?').test(s) ? true : re('dương(?: lịch)?').test(s) ? false : null;
    const leap = re('nhuận').test(s);
    const out = (j, i, d, m, a, name) => j === null ? null : { j, i, d, m, am: a, name };
    // ngày D tháng M
    const MO = `(${N}|giêng|chạp|này|sau|tới)`;
    k = s.match(new RegExp(`${B}(?:(?:vào )?(?:ngày )?(rằm|(?:mồng )?${N}))(?: tây| ta)? tháng ${MO}${E}`));
    if (k) {
      const ram = k[1] === 'rằm', mong = /^mồng/.test(k[1]), d = ram ? 15 : num(k[1].replace('mồng ', '')), w = k[2];
      if (/^(này|sau|tới)$/.test(w)) {
        const a = am ?? (ram || mong), nx = w !== 'này';
        if (a) { let s0 = today - nl.d + 1; if (nx) s0 += nl.len; const l = lun(s0); if (d > 30) return null; return out(s0 + Math.min(d, l.len) - 1, k.index, d, l.m, true); }
        let m = now.m + (nx ? 1 : 0), yy = now.y; if (m > 12) { m = 1; yy++; } return out(fix(d, m, yy, false), k.index, d, m, false);
      }
      const m = w === 'giêng' ? 1 : w === 'chạp' ? 12 : num(w), quen = ['8/3', '2/9', '1/5', '1/6', '3/2', '7/5'].includes(d + '/' + m);
      const a = am ?? (/giêng|chạp/.test(w) || ram || leap || (mong && !quen) || (hint ?? false));
      if (d < 1 || m < 1 || m > 12 || d > (a ? 30 : 31)) return null;
      return out(when(d, m, y, a, a && leap, today), k.index, d, m, a);
    }
    for (const [p, name, d, m, a] of LE) { k = s.match(re(`(?:ngày |lễ )?(?:${p})`)); if (k) return out(when(d, m, y, !!a, false, today), k.index, d, m, !!a, name); }
    // thứ trong tuần (xét trước để "thứ bảy tuần sau" không thành bảy tuần)
    k = s.match(re('(chủ nhật|thứ (?:hai|ba|tư|năm|sáu|bảy))(?: (tuần (?:sau|tới|này)|này|tới))?'));
    if (k) {
      const w = ['thứ hai', 'thứ ba', 'thứ tư', 'thứ năm', 'thứ sáu', 'thứ bảy', 'chủ nhật'].indexOf(k[1]), mon = today - today % 7;
      let j = mon + w; if (/tuần (sau|tới)/.test(k[2])) j += 7; else if (k[2] !== 'tuần này' && j < today) j += 7;
      return near(j - today, k.index);
    }
    // ngày tương đối
    k = s.match(re(`(${N}) (ngày|hôm|tuần) (nữa|sau|tới|trước)`));
    const rel = k ? [num(k[1]) * (k[2] === 'tuần' ? 7 : 1) * (k[3] === 'trước' ? -1 : 1), k.index] : null;
    if (rel) return near(rel[0], rel[1]);
    for (const [p, n] of [['hôm nay|bữa nay|nay', 0], ['(?:ngày|hôm|sáng|chiều|tối) mai|mai', 1], ['ngày (?:kia|mốt)', 2], ['hôm qua', -1], ['hôm kia', -2]]) {
      k = s.match(re(`(?:${p})`)); if (k) return near(n, k.index);
    }
    // rằm, mồng một, ngày 20 (không nói tháng): lần kế tiếp
    k = s.match(new RegExp(`${B}(?:ngày )?(rằm|mồng ${N})${E}`)) || s.match(new RegExp(`${B}ngày (${N})${E}`));
    if (k) {
      const d = k[1] === 'rằm' ? 15 : num(k[1].replace('mồng ', '')), a = am ?? /rằm|mồng/.test(k[1]);
      if (d < 1 || d > (a ? 30 : 31)) return null;
      for (let j = today; j < today + 70; j++) if ((a ? lun(j) : L.fromJd(j)).d === d) { const x = a ? lun(j) : L.fromJd(j); return out(j, k.index, d, x.m, a); }
    }
    return null;
    function near(n, i) { const j = today + n, a = am ?? hint ?? false, x = a ? lun(j) : L.fromJd(j); return out(j, i, x.d, x.m, a); }
  }

  return function (text, { today, evs = [] }) {
    const s = tidy(text); if (!s) return null;
    const add = s.match(/^(?:(?:hãy|giúp tôi|cho tôi) )*(?:thêm|tạo|ghi(?: lại| nhớ)?|lưu(?: lại)?|đặt|nhắc)(?= |$)/);
    if (add) {
      const rest = s.slice(add[0].length).trim().replace(/^(?:(?:cho )?(?:tôi|mình|anh|em)|giúp|nhắc|lịch(?! sử)|sự kiện|ngày(?= (?:giỗ|sinh nhật|cưới|kỷ niệm|kỉ niệm))|là|về) /, '').replace(/^(?:sự kiện|lịch|ngày(?= (?:giỗ|sinh nhật|cưới|kỷ niệm|kỉ niệm))) /, '');
      const gio = /^(?:đám )?giỗ(?! tổ)/.test(rest), f = find(rest, today, gio ? true : undefined);
      let name = f ? (f.i ? rest.slice(0, f.i) : rest.replace(/^.*?(?:năm \d{4}|âm lịch|dương lịch|âm|dương|tháng \S+|mai|nay)(?= |$)/, '')) : rest;
      name = name.replace(/ (?:âm lịch|dương lịch|âm|dương)$/, '').trim().replace(/(?:^| )(?:vào|là|ngày|lúc|cho|của tôi)$/g, '').replace(/(?:^| )(?:vào|là)$/, '').replace(/^(?:là|cho|có) /, '').trim();
      // lấy lại chữ hoa như lúc nói (tên riêng)
      const src = text.normalize('NFC').replace(/[.,?!;:"“”]/g, ' ').replace(/\s+/g, ' '), at = src.toLowerCase().indexOf(name);
      if (at >= 0) name = src.slice(at, at + name.length);
      name = name && name[0].toUpperCase() + name.slice(1);
      return { act: 'add', name: name.slice(0, 60), t: f ? (f.am ? 'am' : 'duong') : 'am', d: f?.d, m: f?.m, ok: !!f };
    }
    // sự kiện của người dùng, tên dài xét trước
    for (const e of [...evs].sort((a, b) => b.name.length - a.name.length)) {
      const n = tidy(e.name); if (n && (' ' + s + ' ').includes(' ' + n + ' ')) return { act: 'go', j: when(e.d, e.m, 0, e.t === 'am', false, today), name: e.name };
    }
    const k = s.match(new RegExp(`${B}(?:lịch )?tháng (${N}|giêng|chạp|này|sau|tới)${E}`));
    const f = find(s, today); if (f) return { act: 'go', j: f.j, name: f.name };
    if (k && !new RegExp(`(?:ngày|rằm|mồng|${N}) (?:lịch )?tháng`).test(s)) { // chỉ nói tháng
      const t = L.fromJd(today), w = k[1], ym = s.match(/năm (\d{4})/), am = /giêng|chạp/.test(w) || /(^| )âm( |$)/.test(s);
      let y = ym ? +ym[1] : /năm (sau|tới)|sang năm/.test(s) ? t.y + 1 : t.y;
      if (y < 1901 || y > 2100) return null;
      if (w === 'này') return { act: 'month', m: t.m, y: t.y };
      if (w === 'sau' || w === 'tới') return { act: 'month', m: t.m % 12 + 1, y: t.y + (t.m === 12) };
      const m = w === 'giêng' ? 1 : w === 'chạp' ? 12 : num(w); if (m < 1 || m > 12) return null;
      if (am) { const j = when(1, m, ym || y > t.y ? y : 0, true, false, today - 29); return j === null ? null : { act: 'month', ...(({ m, y }) => ({ m, y }))(L.fromJd(j)) }; }
      return { act: 'month', m, y };
    }
    return null;
  };
})();
if (typeof module !== 'undefined') module.exports = hieu;
