// Cập nhật giao diện, cùng cách với CapNhat.java: tin có chữ ký của khoá ký app, bản mới không tự báo chạy được thì quay về bản trước.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const APP = 'vn.quan.licham', GOC = 'https://hop-thu-lich-7k2q9x.netlify.app/cap-nhat/', TEP = ['index.html', 'lunar.js', 'voice.js'];
const LOI = 1; // tăng khi giao diện mới cần phần máy tính mới (trường "may" trong tin)
class CapNhat {
  constructor({ kho, dir, so, khoa, tai }) { Object.assign(this, { kho, dir, so, khoa, tai }); }
  get s() { return this.kho.d.capnhat ??= {}; }
  dangDung() { return Math.max(this.so, this.s.dung || 0); }
  thuMuc(n) { return path.join(this.dir, 'web', String(n)); }
  khoiDong() {
    const s = this.s; if (!s.dung) return;
    if (s.dung <= this.so) { delete s.dung; delete s.truoc; delete s.cho; this.kho.ghi(); fs.rmSync(path.join(this.dir, 'web'), { recursive: true, force: true }); return; }
    if (s.cho === undefined) return;
    if (++s.cho > 2) this.quayVe(); else this.kho.ghi();
  }
  dangCho() { return this.s.cho !== undefined; }
  daChay() {
    if (!this.dangCho()) return; delete this.s.cho; delete this.s.truoc; this.kho.ghi();
    for (const x of fs.readdirSync(path.join(this.dir, 'web'))) if (x !== String(this.s.dung)) fs.rmSync(path.join(this.dir, 'web', x), { recursive: true, force: true });
  }
  quayVe() { const s = this.s; s.xau = s.dung; s.dung = s.truoc || 0; delete s.truoc; delete s.cho; this.kho.ghi(); }
  tep(ten) { if (!this.s.dung || !TEP.includes(ten)) return null; const f = path.join(this.thuMuc(this.s.dung), ten); return fs.existsSync(f) ? f : null; }
  async hoi() {
    const b = await this.tai(`${GOC}${APP}.tin?${Math.floor(Date.now() / 6e4)}`), n = b.indexOf(10);
    if (n < 0 || !crypto.verify('sha256', b.subarray(n + 1), this.khoa, Buffer.from(b.subarray(0, n).toString(), 'base64'))) throw Error('sai chữ ký');
    const o = JSON.parse(b.subarray(n + 1)); if (o.app !== APP || !Number.isInteger(o.so)) throw Error('tin của app khác'); return o;
  }
  moi(o) { return o.so > this.dangDung() && o.so !== this.s.xau; }
  async kiem() { const o = await this.hoi(); return this.moi(o) ? { k: (o.may || 1) > LOI ? 'cai' : 'co', so: o.so, ver: o.ver, ghi: o.ghi, apk: '' } : { k: 'moi' }; }
  async nhan() {
    const o = await this.hoi(); if (!this.moi(o) || (o.may || 1) > LOI) return false;
    if (!/^[\w.-]+$/.test(o.tep)) throw Error('tên tệp lạ');
    const b = await this.tai(GOC + o.tep); if (crypto.createHash('sha256').update(b).digest('hex') !== o.bam) throw Error('tệp không khớp');
    const g = JSON.parse(b), d = this.thuMuc(o.so); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
    for (const t of TEP) { if (typeof g[t] !== 'string') throw Error('thiếu tệp'); fs.writeFileSync(path.join(d, t), g[t], { flush: true }); }
    const s = this.s; s.truoc = this.dangCho() ? 0 : s.dung || 0; s.dung = o.so; s.cho = 0; this.kho.ghi(); return true;
  }
}
module.exports = { CapNhat, GOC };
