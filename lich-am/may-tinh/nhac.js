// Lời nhắc, cùng quy tắc với Remind.java. s = {list, hour, timed, chu, done}; hien(khoa, tên, mô tả) bật thông báo.
const TRE = 15 * 60000;
const luc = (d, them, gio) => { const u = new Date(d * 864e5); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate() + them, gio).getTime(); };
const chu = (s, k, vi) => typeof s.chu?.[k] === 'string' ? s.chu[k] : vi;
/** tuDong: đến giờ thì bật; không thì trang vừa giao danh sách mới. */
function chay(s, tuDong, hien, now = Date.now()) {
  const cu = new Set(s.done || []), xong = new Set(), gio = Number.isInteger(s.hour) ? s.hour : 8;
  for (const e of s.list || []) {
    const [d, ten, mo] = e, n = Math.max(1, e[3] || 1), hen = luc(d, -n, gio), dau = luc(d, 0, 0);
    if (now >= luc(d, n === 1 ? 1 : 1 - n, 0) || now < hen) continue;
    const k = `${d}|${ten}${n === 1 ? '' : '|' + n}`;
    if (!cu.has(k) && (now < dau || tuDong)) hien(k, ten, (n > 1 ? chu(s, 'con', 'Còn %d ngày, ').replace('%d', n) : now < dau ? chu(s, 'mai', 'Ngày mai, ') : chu(s, 'nay', 'Hôm nay, ')) + mo);
    xong.add(k);
  }
  for (const [hen, dau, ten, mo] of s.timed || []) {
    if (now >= dau + TRE) continue;
    const k = `${dau}|${ten}`;
    if (cu.has(k)) { xong.add(k); continue; }
    if (now < hen || !tuDong) continue;
    hien(k, ten, mo); xong.add(k);
  }
  s.done = [...xong];
}
module.exports = { chay };
