// Kho lịch: một tài liệu {id: {k: 'e'|'j', v, t, by} hoặc {k, t, x: 1} (đã xóa)}. Mục nào có t mới hơn thì thắng.
import { getStore } from '@netlify/blobs';
import { timingSafeEqual, createHash } from 'node:crypto';
import { sach } from './khuon.mjs';

const h = s => createHash('sha256').update(String(s)).digest();
export const dung = key => { const k = globalThis.Netlify?.env.get('LICH_KEY') ?? process.env.LICH_KEY; return !!k && k.length >= 32 && timingSafeEqual(h(key), h(k)); };

const kho = () => getStore({ name: 'lich', consistency: 'strong' });
export async function doc() { return (await kho().get('tat-ca', { type: 'json' })) ?? {}; }

const GIU = 400 * 864e5; // dấu "đã xóa" giữ hơn một năm rồi mới bỏ
/** Đọc, sửa, ghi có kiểm tra phiên bản: hai nơi ghi cùng lúc thì nơi sau làm lại trên bản mới nhất. */
export async function sua(f) {
  for (let i = 0; i < 8; i++) {
    const cu = await kho().getWithMetadata('tat-ca', { type: 'json' }), ds = cu?.data ?? {}, truoc = JSON.stringify(ds), kq = f(ds);
    for (const id in ds) if (ds[id].x && ds[id].t < Date.now() - GIU) delete ds[id];
    if (JSON.stringify(ds) === truoc) return { ds, kq };
    if (Object.keys(ds).length > 5000) throw new Error('Hộp thư đã đầy.');
    const r = await kho().setJSON('tat-ca', ds, cu ? { onlyIfMatch: cu.etag } : { onlyIfNew: true });
    if (r.modified) return { ds, kq };
    await new Promise(r => setTimeout(r, 40 * (i + 1) * (1 + Math.random())));
  }
  throw new Error('Hộp thư đang bận, hãy thử lại.');
}
/** Trộn phần điện thoại gửi lên. */
export function tron(ds, moi) {
  const tran = Date.now() + 864e5; // đồng hồ điện thoại chạy sai quá một ngày thì không cho lấn át mãi
  for (const [id, m] of Object.entries(moi)) {
    if (!/^[\w-]{4,40}$/.test(id) || !m || (m.k !== 'e' && m.k !== 'j') || !Number.isSafeInteger(m.t) || m.t < 1) continue;
    const t = Math.min(m.t, tran); if (Object.hasOwn(ds, id) && ds[id].t >= t) continue;
    if (m.x) { ds[id] = { k: m.k, t, x: 1 }; continue; }
    const v = sach(m.k, m.v); if (v) ds[id] = { k: m.k, v, t };
  }
}
