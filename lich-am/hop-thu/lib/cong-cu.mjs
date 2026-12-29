// Các công cụ Claude dùng được trên Lịch âm
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { randomBytes } from 'node:crypto';
import { doc, sua } from './kho.mjs';
import { Lunar as L, sach, MIN, MAX } from './khuon.mjs';

const WD = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'], TH = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const p2 = n => String(n).padStart(2, '0'), gio = m => `${p2(m / 60 | 0)}:${p2(m % 60)}`, phut = s => +s.slice(0, 2) * 60 + +s.slice(3);
const vn = () => new Date(Date.now() + 7 * 36e5), nay = () => L.jd(vn().getUTCDate(), vn().getUTCMonth() + 1, vn().getUTCFullYear());
const iso = j => { const s = L.fromJd(j); return `${s.y}-${p2(s.m)}-${p2(s.d)}`; };
const am = j => { const s = L.fromJd(j), l = L.toLunar(s.d, s.m, s.y); return { ...l, chu: `${l.d}/${l.m}${l.leap ? ' nhuận' : ''} âm, năm ${L.yearName(l.y)}` }; };
const ngay = j => `${WD[(j + 1) % 7]} ${iso(j)} (${am(j).chu})`;
class Loi extends Error {}
const jd = s => { const [y, m, d] = s.split('-').map(Number), j = L.jd(d, m, y); if (iso(j) !== s || j < MIN || j > MAX) throw new Loi(`Ngày ${s} không có thật hoặc ngoài khoảng 1901 đến 2100.`); return j; };
const coSu = (e, j) => { if (e.t === 'duong') { const s = L.fromJd(j); return e.m === s.m && Math.min(e.d, new Date(Date.UTC(s.y, s.m, 0)).getUTCDate()) === s.d; } const l = am(j); return !l.leap && e.m === l.m && Math.min(e.d, l.len) === l.d; };
const toi = e => { for (let j = nay(); j < nay() + 800; j++) if (coSu(e, j)) return j; };
const coViec = (v, j) => (v.days ? j >= v.j && v.days.includes(j % 7) : v.j === j) && !v.x?.includes(j);
const nhac = n => n < 0 ? 'không nhắc' : n === 0 ? 'nhắc đúng giờ' : `nhắc trước ${n} phút`;
const taSu = (id, e) => `[${id}] ${e.name}: ${e.d}/${e.m} ${e.t === 'am' ? 'âm lịch' : 'dương lịch'} hằng năm, lần tới ${ngay(toi(e))}`;
const taViec = (id, v) => `[${id}] ${v.name} (${v.who}): ${gio(v.s)}${v.e === v.s ? '' : '–' + gio(v.e)}, ${v.days ? `${v.days.map(d => TH[d]).join(', ')} hằng tuần từ ${iso(v.j)}${v.x.length ? `, nghỉ ${v.x.map(iso).join(', ')}` : ''}` : ngay(v.j)}, ${nhac(v.lead)}`;
const ta = (id, m) => m.k === 'e' ? taSu(id, m.v) : taViec(id, m.v);
const song = (ds, k) => Object.entries(ds).filter(([, m]) => !m.x && (!k || m.k === k));
const ghi = (ds, id, m) => { ds[id] = { ...m, t: Math.max(Date.now(), (ds[id]?.t ?? 0) + 1), by: 'claude' }; };
const lay = (ds, id) => { if (!Object.hasOwn(ds, id) || ds[id].x) throw new Loi(`Không có mục [${id}]. Gọi xem_lich hoặc tim_muc để lấy mã đúng.`); return ds[id]; };
const chac = (k, v) => { const o = sach(k, v); if (!o) throw new Loi('Dữ liệu chưa hợp lệ, hãy kiểm tra lại tên, ngày và giờ.'); return o; };

const zNgay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe('Ngày dương lịch, dạng YYYY-MM-DD'), zGio = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).describe('Giờ 24h, dạng HH:MM');
const zThu = z.array(z.number().int().min(0).max(6)).min(1).describe('Các ngày lặp hằng tuần: 0 = thứ hai, 1 = thứ ba, ... 5 = thứ bảy, 6 = chủ nhật');
const zNhac = z.number().int().min(-1).max(1440).describe('Nhắc trước bao nhiêu phút; 0 = đúng giờ, 1440 = trước 1 ngày, -1 = không nhắc');
const zMa = z.string().describe('Mã trong ngoặc vuông, lấy từ xem_lich hoặc tim_muc'), zTen = z.string().trim().min(1).max(60), zAi = z.string().trim().min(1).max(20);

export function may() {
  const s = new McpServer({ name: 'lich-am', title: 'Lịch âm', version: '1.0.0' }, { instructions: 'Lịch cá nhân của người dùng trong ứng dụng Lịch âm trên điện thoại. Có hai loại: "Lịch trình" là việc có giờ (họp, lịch học của con), một lần hoặc hằng tuần; "Sự kiện" là ngày lặp lại mỗi năm (giỗ, sinh nhật), theo âm hoặc dương lịch. Giờ Việt Nam. Nếu chưa chắc hôm nay là ngày nào thì gọi xem_lich trước. Thiếu ngày hoặc giờ thì hỏi lại, đừng đoán. Mục mới hiện trên điện thoại khi mở ứng dụng, hoặc khi máy tự cập nhật ngầm.' });
  const them = (ten, title, description, inputSchema, annotations, f) => s.registerTool(ten, { title, description, inputSchema, annotations: { openWorldHint: false, ...annotations } }, async a => {
    try { return { content: [{ type: 'text', text: await f(a) }] }; }
    catch (e) { if (!(e instanceof Loi)) console.error(ten, e.message); return { isError: true, content: [{ type: 'text', text: e instanceof Loi ? e.message : 'Hộp thư lịch đang bận hoặc gặp lỗi. Chưa chắc đã ghi, hãy xem lại lịch rồi thử lại.' }] }; }
  });
  const DOC = { readOnlyHint: true }, THEM = { readOnlyHint: false, destructiveHint: false }, SUA = { readOnlyHint: false, destructiveHint: true };

  them('xem_lich', 'Xem lịch', 'Xem lịch trình và sự kiện theo từng ngày, kèm ngày âm. Không ghi gì thì xem 7 ngày từ hôm nay. Cũng dùng để biết hôm nay là ngày nào.',
    { tu_ngay: zNgay.optional(), so_ngay: z.number().int().min(1).max(62).default(7), cua_ai: z.string().optional().describe('Chỉ xem lịch trình của một người, ví dụ "Bin"; "Tôi" là chủ lịch') }, DOC,
    async ({ tu_ngay, so_ngay, cua_ai }) => {
      const ds = await doc(), a = tu_ngay ? jd(tu_ngay) : nay(), o = [`Hôm nay: ${ngay(nay())}, ${gio(vn().getUTCHours() * 60 + vn().getUTCMinutes())}.`];
      for (let j = a; j < a + so_ngay && j <= MAX; j++) {
        const e = song(ds, 'e').filter(([, m]) => coSu(m.v, j)), v = song(ds, 'j').filter(([, m]) => coViec(m.v, j) && (!cua_ai || m.v.who.toLowerCase() === cua_ai.toLowerCase())).sort((x, y) => x[1].v.s - y[1].v.s);
        if (e.length || v.length || so_ngay < 8) o.push(`${ngay(j)}:${e.length || v.length ? '' : ' không có gì'}`, ...e.map(([id, m]) => `- [${id}] Sự kiện: ${m.v.name}`), ...v.map(([id, m]) => `- [${id}] ${gio(m.v.s)}${m.v.e === m.v.s ? '' : '–' + gio(m.v.e)} ${m.v.name} (${m.v.who})${m.v.days ? ', hằng tuần' : ''}`));
      }
      return o.join('\n') + (o.length < 2 ? '\nKhông có gì trong khoảng này.' : '');
    });
  them('tim_muc', 'Tìm trong lịch', 'Tìm việc hoặc sự kiện theo tên hay tên người, trả về mã và chi tiết đầy đủ. Bỏ trống tu_khoa để liệt kê tất cả.',
    { tu_khoa: z.string().optional() }, DOC,
    async ({ tu_khoa }) => {
      const chuan = x => x.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase(), q = chuan(tu_khoa ?? '').trim(), o = song(await doc()).filter(([, m]) => chuan(`${m.v.name} ${m.v.who ?? ''}`).includes(q));
      return o.length ? `${o.slice(0, 200).map(([id, m]) => ta(id, m)).join('\n')}${o.length > 200 ? `\nCòn ${o.length - 200} mục nữa.` : ''}` : 'Không tìm thấy mục nào.';
    });
  them('them_lich_trinh', 'Thêm lịch trình', 'Thêm một hoặc nhiều việc có giờ: họp, hẹn, lịch học. Việc một lần thì ghi ngay; việc hằng tuần thì ghi thu. Thời khóa biểu thì thêm nhiều mục trong một lần gọi.',
    { viec: z.array(z.object({ ten: zTen, cua_ai: zAi.default('Tôi').describe('"Tôi" là chủ lịch; hoặc tên người, ví dụ "Bin"'), ngay: zNgay.optional().describe('Ngày của việc một lần, hoặc ngày bắt đầu của việc hằng tuần (YYYY-MM-DD)'), thu: zThu.optional(), bat_dau: zGio, ket_thuc: zGio.optional().describe('Bỏ trống nếu không rõ'), nhac_truoc: zNhac.default(30) })).min(1).max(60) }, THEM,
    async ({ viec }) => {
      const moi = viec.map(x => { if (!x.ngay && !x.thu) throw new Loi(`"${x.ten}" chưa có ngày hoặc thứ.`);
        return chac('j', { name: x.ten, who: x.cua_ai, s: phut(x.bat_dau), e: phut(x.ket_thuc ?? x.bat_dau), lead: x.nhac_truoc, j: x.ngay ? jd(x.ngay) : nay(), ...(x.thu ? { days: x.thu, x: [] } : {}) }); });
      const { kq } = await sua(ds => moi.map(v => { const co = song(ds, 'j').find(([, m]) => JSON.stringify({ ...m.v, j: 0 }) === JSON.stringify({ ...v, j: 0 }) && (v.days || m.v.j === v.j)); if (co) return `Đã có sẵn, không thêm lại: ${ta(...co)}`; const id = randomBytes(6).toString('hex'); ghi(ds, id, { k: 'j', v }); return `Đã thêm: ${taViec(id, v)}`; }));
      return kq.join('\n');
    });
  them('them_su_kien', 'Thêm sự kiện hằng năm', 'Thêm ngày lặp lại mỗi năm: giỗ, sinh nhật, kỷ niệm. Giỗ thường tính theo âm lịch; không rõ âm hay dương thì hỏi người dùng. Nhắc trước 1 ngày theo cài đặt trong ứng dụng.',
    { su_kien: z.array(z.object({ ten: zTen, lich: z.enum(['am', 'duong']), ngay: z.number().int().min(1).max(31), thang: z.number().int().min(1).max(12).describe('Tháng Giêng = 1, tháng Chạp = 12') })).min(1).max(60) }, THEM,
    async ({ su_kien }) => {
      const moi = su_kien.map(x => { if (x.lich === 'duong' && x.ngay > [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][x.thang - 1]) throw new Loi(`Tháng ${x.thang} không có ngày ${x.ngay}.`); return chac('e', { name: x.ten, t: x.lich, d: x.ngay, m: x.thang }); });
      const { kq } = await sua(ds => moi.map(v => { const co = song(ds, 'e').find(([, m]) => JSON.stringify(m.v) === JSON.stringify(v)); if (co) return `Đã có sẵn, không thêm lại: ${ta(...co)}`; const id = randomBytes(6).toString('hex'); ghi(ds, id, { k: 'e', v }); return `Đã thêm: ${taSu(id, v)}`; }));
      return kq.join('\n');
    });
  them('sua_lich_trinh', 'Sửa lịch trình', 'Sửa một việc đã có, chỉ ghi phần cần đổi. Việc hằng tuần thì sửa mọi buổi; muốn đổi riêng một buổi thì dùng nghi_buoi cho buổi đó rồi thêm việc một lần.',
    { ma: zMa, ten: zTen.optional(), cua_ai: zAi.optional(), ngay: zNgay.optional(), thu: zThu.optional(), chi_mot_lan: z.boolean().optional().describe('true: đổi việc hằng tuần thành một lần, phải kèm ngay'), bat_dau: zGio.optional(), ket_thuc: zGio.optional(), nhac_truoc: zNhac.optional() }, SUA,
    async a => (await sua(ds => {
      const m = lay(ds, a.ma); if (m.k !== 'j') throw new Loi('Mục này là sự kiện, hãy dùng sua_su_kien.');
      const v = { ...m.v }, dai = (v.e - v.s + 1440) % 1440;
      if (a.ten) v.name = a.ten; if (a.cua_ai) v.who = a.cua_ai; if (a.nhac_truoc !== undefined) v.lead = a.nhac_truoc;
      if (a.bat_dau) { v.s = phut(a.bat_dau); v.e = (v.s + dai) % 1440; } if (a.ket_thuc) v.e = phut(a.ket_thuc);
      if (a.chi_mot_lan) { if (!a.ngay || a.thu) throw new Loi('Đổi thành một lần thì cần ngay và không ghi thu.'); delete v.days; delete v.x; }
      if (a.thu) { if (!v.days && !a.ngay) v.j = Math.min(v.j, nay()); v.days = a.thu; v.x ??= []; } if (a.ngay) v.j = jd(a.ngay);
      const n = chac('j', v); if (JSON.stringify(n) === JSON.stringify(m.v)) return `Không có gì thay đổi: ${taViec(a.ma, n)}`; ghi(ds, a.ma, { k: 'j', v: n }); return `Đã sửa: ${taViec(a.ma, n)}`;
    })).kq);
  them('sua_su_kien', 'Sửa sự kiện', 'Sửa một ngày lặp lại hằng năm, chỉ ghi phần cần đổi.',
    { ma: zMa, ten: zTen.optional(), lich: z.enum(['am', 'duong']).optional(), ngay: z.number().int().min(1).max(31).optional(), thang: z.number().int().min(1).max(12).optional() }, SUA,
    async a => (await sua(ds => {
      const m = lay(ds, a.ma); if (m.k !== 'e') throw new Loi('Mục này là việc trong lịch trình, hãy dùng sua_lich_trinh.');
      const v = chac('e', { name: a.ten ?? m.v.name, t: a.lich ?? m.v.t, d: a.ngay ?? m.v.d, m: a.thang ?? m.v.m }); if (JSON.stringify(v) !== JSON.stringify(m.v)) ghi(ds, a.ma, { k: 'e', v }); return `Đã sửa: ${taSu(a.ma, v)}`;
    })).kq);
  them('nghi_buoi', 'Ghi nghỉ một buổi', 'Cho nghỉ riêng một buổi của việc hằng tuần, các buổi khác giữ nguyên. bo_nghi = true để bỏ ghi nghỉ.',
    { ma: zMa, ngay: zNgay, bo_nghi: z.boolean().default(false) }, THEM,
    async ({ ma, ngay: d, bo_nghi }) => (await sua(ds => {
      const m = lay(ds, ma), j = jd(d); if (m.k !== 'j' || !m.v.days) throw new Loi('Chỉ việc hằng tuần mới ghi nghỉ được.');
      if (j < m.v.j || !m.v.days.includes(j % 7)) throw new Loi(`${ngay(j)} không có buổi ${m.v.name}.`);
      if (m.v.x.includes(j) === bo_nghi) ghi(ds, ma, { k: 'j', v: { ...m.v, x: bo_nghi ? m.v.x.filter(x => x !== j) : [...m.v.x, j] } });
      return `${bo_nghi ? 'Đã bỏ nghỉ' : 'Đã ghi nghỉ'}: ${m.v.name} (${m.v.who}), ${ngay(j)}`;
    })).kq);
  them('xoa_muc', 'Xóa khỏi lịch', 'Xóa hẳn một việc hoặc sự kiện; việc hằng tuần thì xóa mọi buổi. Chỉ xóa khi người dùng yêu cầu rõ; nếu có nhiều mục giống nhau thì hỏi lại trước.',
    { ma: zMa }, SUA, async ({ ma }) => (await sua(ds => { const m = lay(ds, ma), c = ta(ma, m); ghi(ds, ma, { k: m.k, x: 1 }); return `Đã xóa: ${c}`; })).kq);
  them('doi_ngay', 'Đổi âm dương', 'Đổi ngày âm sang dương hoặc ngược lại theo lịch Việt Nam. Dùng khi việc một lần được nói theo ngày âm.',
    { duong: zNgay.optional(), am: z.object({ ngay: z.number().int().min(1).max(30), thang: z.number().int().min(1).max(12), nam: z.number().int().min(1901).max(2100).describe('Năm âm lịch, ví dụ Tết Đinh Mùi là năm 2027'), nhuan: z.boolean().default(false) }).optional() }, DOC,
    async a => { if (a.duong) return ngay(jd(a.duong)); if (!a.am) throw new Loi('Cần ngày dương hoặc ngày âm.'); const r = L.toSolar(a.am.ngay, a.am.thang, a.am.nam, a.am.nhuan); if (!r) throw new Loi('Không có ngày âm này trong năm đó (tháng thiếu hoặc không nhuận).'); return ngay(L.jd(r.d, r.m, r.y)); });
  return s;
}
