// node may-tinh/test/thu.js: quy tắc nhắc và cập nhật của bản máy tính
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
process.env.TZ = 'Asia/Ho_Chi_Minh';
const { chay } = require('../nhac'), { CapNhat } = require('../capnhat');
const T = (h, m = 0, d = 29) => new Date(2026, 11, d, h, m).getTime(), D = Date.UTC(2026, 11, 29) / 864e5;
const di = (s, tu, now) => { const o = []; chay(s, tu, (k, t, m) => o.push(t + ': ' + m), now); return o; };
let s = { list: [[D + 1, 'Giỗ', 'x'], [D + 3, 'Sinh nhật', 'y', 3], [D + 2, 'Cũ', 'z', 3]], hour: 8 };
assert.deepEqual(di(s, true, T(7, 59)), []); assert.deepEqual(di(s, true, T(8)), ['Giỗ: Ngày mai, x', 'Sinh nhật: Còn 3 ngày, y']); assert.deepEqual(di(s, true, T(9)), []);
s = { list: [[D, 'Giỗ', 'x']], hour: 8 }; assert.deepEqual(di(s, false, T(9)), []); assert.deepEqual(di(s, true, T(9)), []);
s = { list: [[D, 'Giỗ', 'x']], hour: 8, chu: { nay: 'Today, ' } }; assert.deepEqual(di(s, true, T(9)), ['Giỗ: Today, x']); assert.deepEqual(di(s, true, T(0, 0, 30)), []);
s = { timed: [[T(9), T(9, 30), 'Họp', '9:30'], [T(7), T(7, 30), 'Muộn', '']] };
assert.deepEqual(di(s, false, T(9)), []); assert.deepEqual(di(s, true, T(8, 59)), []); assert.deepEqual(di(s, true, T(9)), ['Họp: 9:30']); assert.deepEqual(di(s, true, T(9, 1)), []); assert.deepEqual(di(s, true, T(9, 46)), []); assert.deepEqual(s.done, []);
(async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }), net = {}, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cn-')), kho = { d: {}, ghi() {} };
  const c = new CapNhat({ kho, dir, so: 21, khoa: publicKey, tai: async u => { const b = net[u.split('/').pop().split('?')[0]]; if (!b) throw Error('404'); return b; } });
  const ra = (so, them = {}) => { const g = Buffer.from(JSON.stringify({ 'index.html': 'trang ' + so, 'lunar.js': '', 'voice.js': '' })); net['g' + so] = g; const b = Buffer.from(JSON.stringify({ app: 'vn.quan.licham', so, loi: 9, may: 1, ver: '2.' + so, tep: 'g' + so, bam: crypto.createHash('sha256').update(g).digest('hex'), ...them })); net['vn.quan.licham.tin'] = Buffer.concat([Buffer.from(crypto.sign('sha256', b, privateKey).toString('base64') + '\n'), b]); };
  const doc = () => { const f = c.tep('index.html'); return f && fs.readFileSync(f, 'utf8'); };
  ra(21); assert.equal((await c.kiem()).k, 'moi'); ra(22); assert.equal((await c.kiem()).k, 'co'); assert.ok(await c.nhan()); assert.equal(doc(), 'trang 22'); assert.ok(c.dangCho()); c.daChay(); for (let i = 0; i < 5; i++) c.khoiDong(); assert.equal(doc(), 'trang 22');
  ra(23); assert.ok(await c.nhan()); c.khoiDong(); c.khoiDong(); assert.equal(doc(), 'trang 23'); c.khoiDong(); assert.equal(doc(), 'trang 22'); assert.equal((await c.kiem()).k, 'moi'); ra(20); assert.equal((await c.kiem()).k, 'moi');
  ra(24, { may: 2 }); assert.equal((await c.kiem()).k, 'cai'); assert.equal(await c.nhan(), false);
  ra(24); net.g24 = Buffer.from('{}'); await assert.rejects(c.nhan(), /không khớp/); ra(24, { app: 'khac' }); await assert.rejects(c.nhan(), /app khác/); ra(24, { tep: '../x' }); await assert.rejects(c.nhan(), /tên tệp/);
  ra(24); const t = net['vn.quan.licham.tin']; t[t.length - 2] ^= 1; await assert.rejects(c.nhan(), /chữ ký/); assert.equal(doc(), 'trang 22');
  c.so = 25; c.khoiDong(); assert.equal(doc(), null); fs.rmSync(dir, { recursive: true });
  // tin thật của bản chính phải khớp khoá đi kèm
  const R = path.join(__dirname, '../../hop-thu/public/cap-nhat'), K = path.join(__dirname, '../out/app/khoa.pem');
  if (fs.existsSync(R) && fs.existsSync(K)) { const b = fs.readFileSync(R + '/vn.quan.licham.tin'), n = b.indexOf(10); assert.ok(crypto.verify('sha256', b.subarray(n + 1), fs.readFileSync(K), Buffer.from(b.subarray(0, n).toString(), 'base64'))); console.log('khớp khoá thật'); }
  console.log('ĐẠT nhắc và cập nhật');
})().catch(e => { console.log('HỎNG', e); process.exit(1); });
