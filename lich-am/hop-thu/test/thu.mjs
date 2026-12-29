// npm test: chạy cả hai cổng với kho giả lập chính thức của Netlify Blobs
import { BlobsServer } from '@netlify/blobs/server';
import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js'; import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const KEY = 'thu'.repeat(12), kho = new BlobsServer({ directory: mkdtempSync(tmpdir() + '/kho-'), token: 't' }), put = kho.put.bind(kho);
let doi = Promise.resolve(); kho.put = r => doi = doi.then(() => put(r)); // bộ giả lập không khóa giữa lúc kiểm tra và lúc ghi, kho thật thì có
const { port } = await kho.start();
process.env.LICH_KEY = KEY; const e = `http://localhost:${port}`;
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: e, uncachedEdgeURL: e, siteID: 's', token: 't', primaryRegion: 'us-east-2' })).toString('base64');
const lich = (await import('../netlify/functions/lich.mjs')).default, mcp = (await import('../netlify/functions/mcp.mjs')).default, { Lunar: L } = await import('../lib/khuon.mjs');
const dt = async (muc, key = KEY) => { const r = await lich(new Request('http://x/lich', { method: 'POST', headers: { authorization: 'Bearer ' + key }, body: JSON.stringify({ muc }) })); return [r.status, await r.json()]; };
const goiMcp = ma => async (u, o) => mcp(new Request(u, o), { params: { ma } });
const c = new Client({ name: 'thu', version: '1' }); await c.connect(new StreamableHTTPClientTransport(new URL('http://x/mcp/' + KEY), { fetch: goiMcp(KEY) }));
const g = async (name, args = {}) => { const r = await c.callTool({ name, arguments: args }); return (r.isError ? 'LỖI ' : '') + r.content[0].text; }, ma = s => s.match(/\[(\w+)\]/)[1];
assert.equal((await dt({}, 'sai'))[0], 401); assert.equal((await dt({}, ''))[0], 401);
assert.equal((await goiMcp('sai')('http://x/mcp/sai', { method: 'POST' })).status, 404); assert.equal((await goiMcp(KEY)('http://x/mcp/x', { method: 'GET' })).status, 405);
assert.equal((await lich(new Request('http://x/lich', { method: 'OPTIONS' }))).status, 204);
console.log((await c.listTools()).tools.map(t => t.name).join(' ')); assert.match(await g('xem_lich'), /Hôm nay: .*không có gì/s);
let r = await g('them_lich_trinh', { viec: [{ ten: 'Học toán', cua_ai: 'Bin', thu: [0, 2], bat_dau: '17:30', ket_thuc: '19:00' }, { ten: 'Họp', ngay: '2027-01-08', bat_dau: '09:00', nhac_truoc: 1440 }] }); console.log(r); const toan = ma(r);
assert.match(await g('them_lich_trinh', { viec: [{ ten: 'Học toán', cua_ai: 'Bin', thu: [2, 0], bat_dau: '17:30', ket_thuc: '19:00' }] }), /Đã có sẵn/);
for (const v of [{ ten: 'A', bat_dau: '09:00' }, { ten: 'A', ngay: '2027-02-30', bat_dau: '09:00' }, { ten: 'A', ngay: '2027-02-01', bat_dau: '25:00' }]) assert.match(await g('them_lich_trinh', { viec: [v] }), /LỖI/);
r = await g('them_su_kien', { su_kien: [{ ten: 'Giỗ ông ngoại', lich: 'am', ngay: 12, thang: 2 }] }); console.log(r); assert.match(r, /2027-03-19|2028/); const gio = ma(r);
assert.match(await g('them_su_kien', { su_kien: [{ ten: 'x', lich: 'duong', ngay: 31, thang: 4 }] }), /LỖI/);
console.log(await g('sua_lich_trinh', { ma: toan, bat_dau: '18:00' })); assert.match(await g('tim_muc', { tu_khoa: 'hoc toan' }), /18:00–19:30/); assert.match(await g('sua_lich_trinh', { ma: gio, ten: 'x' }), /LỖI/);
let [, o] = await dt({}); assert.equal(Object.keys(o.muc).length, 3); const wd = o.muc[toan].v.j; let j = wd + 1; while (j % 7 !== 2) j++; const s = L.fromJd(j), d = `${s.y}-${String(s.m).padStart(2, 0)}-${String(s.d).padStart(2, 0)}`;
assert.match(await g('nghi_buoi', { ma: toan, ngay: d }), /Đã ghi nghỉ/); assert.deepEqual((await dt({}))[1].muc[toan].v.x, [j]); assert.match(await g('nghi_buoi', { ma: toan, ngay: d, bo_nghi: true }), /bỏ nghỉ/); assert.match(await g('nghi_buoi', { ma: toan, ngay: '2027-01-08' }), /LỖI/);
// điện thoại: mục cũ hơn bị bỏ, mới hơn thì thắng, mục hỏng bị bỏ, __proto__ vô hại
[, o] = await dt({ [toan]: { k: 'j', t: 5, x: 1 }, abcd1234: { k: 'e', t: Date.now(), v: { name: 'Sinh nhật mẹ', t: 'duong', d: 5, m: 3 } }, hong1234: { k: 'j', t: Date.now(), v: { name: '' } }, constructor: { k: 'e', t: Date.now(), x: 1 } });
assert.ok(o.muc[toan].v && o.muc.abcd1234 && !o.muc.hong1234); [, o] = await dt({ [toan]: { k: 'j', t: Date.now() + 5000, x: 1 } }); assert.equal(o.muc[toan].x, 1);
assert.match(await g('xoa_muc', { ma: gio }), /Đã xóa/); assert.match(await g('xoa_muc', { ma: gio }), /LỖI/); assert.match(await g('doi_ngay', { am: { ngay: 1, thang: 1, nam: 2027 } }), /2027-02-06/); assert.match(await g('doi_ngay', { duong: '2027-02-06' }), /1\/1 âm/);
// ghi cùng lúc không mất mục nào
await Promise.all(Array.from({ length: 6 }, (_, i) => i % 2 ? dt({ ['song' + i + 'x']: { k: 'e', t: Date.now(), v: { name: 'S' + i, t: 'am', d: 1, m: 1 } } }) : g('them_su_kien', { su_kien: [{ ten: 'S' + i, lich: 'am', ngay: 1, thang: 1 }] })));
r = await g('tim_muc'); for (let i = 0; i < 6; i++) assert.match(r, new RegExp('S' + i)); console.log(r); console.log('ĐẠT'); await kho.stop?.(); process.exit(0);
