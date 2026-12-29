// Lịch âm trên máy tính: mở đúng cuốn lịch của bản Android trong một cửa sổ, thu xuống khay để còn nhắc lịch.
const { app, BrowserWindow, Tray, Menu, Notification, ipcMain, protocol, net, shell, clipboard, nativeImage } = require('electron');
const fs = require('fs'), path = require('path');
const { chay } = require('./nhac'), { CapNhat } = require('./capnhat');
// Cùng địa chỉ trang với bản Android nên hộp thư nhận luôn, không phải mở thêm cửa
const HOST = 'appassets.androidplatform.net', TRANG = `https://${HOST}/index.html`, WWW = path.join(__dirname, 'www');
const LOAI = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', jpg: 'image/jpeg', woff2: 'font/woff2' };
app.setAppUserModelId('vn.quan.licham');
if (!app.requestSingleInstanceLock()) app.quit(); else {
const kho = {
  f: path.join(app.getPath('userData'), 'may-tinh.json'), d: {},
  doc() { try { this.d = JSON.parse(fs.readFileSync(this.f, 'utf8')) || {}; } catch { this.d = {}; } },
  ghi() { fs.mkdirSync(path.dirname(this.f), { recursive: true }); fs.writeFileSync(this.f + '.tam', JSON.stringify(this.d), { flush: true }); fs.renameSync(this.f + '.tam', this.f); },
};
kho.doc(); const s = kho.d.nhac ??= {};
let win, tray, thoat = false, canh, dangTai = false, lanCuoi = 0; const giu = new Map();
const tai = async u => { const r = await net.fetch(u, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(20000) }); if (r.status !== 200) throw Error('mã ' + r.status); const b = Buffer.from(await r.arrayBuffer()); if (b.length > 3 << 20) throw Error('quá lớn'); return b; };
const cn = new CapNhat({ kho, dir: app.getPath('userData'), so: require('./so.json').so, khoa: fs.readFileSync(path.join(__dirname, 'khoa.pem')), tai });
const icon = path.join(__dirname, 'icon.png');
const js = (fn, a = '') => win && !win.isDestroyed() && win.webContents.executeJavaScript(`window.${fn}&&${fn}(${a}),0`).catch(() => {});

function hien(khoa, ten, mo) {
  const n = new Notification({ title: ten, body: mo, icon }); giu.set(khoa, n);
  n.on('click', moLen); n.on('close', () => giu.delete(khoa)); n.show();
}
const nhac = tuDong => { const cu = JSON.stringify(s.done); chay(s, tuDong, hien); if (JSON.stringify(s.done) !== cu) kho.ghi(); };
function moLen() { if (!win) taoCuaSo(true); else { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } }

function moTrang() { win.loadURL(TRANG); clearTimeout(canh); if (cn.dangCho()) canh = setTimeout(() => { if (cn.dangCho()) { cn.quayVe(); moTrang(); } }, 12000); }
async function capNhat(nhan) {
  if (dangTai) return; dangTai = true; let r = { k: 'loi' };
  try { if (!nhan) r = await cn.kiem(); else if (await cn.nhan()) { r = null; moTrang(); } else r = { k: 'moi' }; } catch (x) { console.warn('Chưa cập nhật được:', x.message); }
  dangTai = false; if (r) js('coBanMoi', JSON.stringify(r));
}
const dongBo = () => { lanCuoi = Date.now(); js('dongBo'); };

const viec = {
  remind(l, h) { s.list = JSON.parse(l); s.hour = h; kho.ghi(); nhac(false); },
  hen(l) { s.timed = JSON.parse(l); kho.ghi(); nhac(false); },
  loi(j) { s.chu = JSON.parse(j); kho.ghi(); },
  nen() {}, copy(t) { clipboard.writeText(String(t)); },
  test() { hien('thu', chu('ten', 'Lịch âm'), chu('thu', 'Thông báo đang hoạt động.')); },
  openSettings() { if (process.platform === 'win32') shell.openExternal('ms-settings:notifications'); },
  capNhat(n) { capNhat(!!n); }, daChay() { cn.daChay(); }, taiApk() {},
};
const chu = (k, vi) => s.chu?.[k] || vi;
ipcMain.on('cau', (e, ten, ...a) => {
  if (e.senderFrame !== win?.webContents.mainFrame || !e.senderFrame.url.startsWith(`https://${HOST}/`) || !Object.hasOwn(viec, ten)) return;
  try { viec[ten](...a); } catch (x) { console.error(ten, x.message); }
});

function taoCuaSo(hienRa) {
  const k = kho.d.cua || {};
  win = new BrowserWindow({ width: k.width || 1200, height: k.height || 800, x: k.x, y: k.y, minWidth: 360, minHeight: 560, show: false, title: 'Lịch âm', icon, backgroundColor: '#d97757', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false } });
  const w = win.webContents;
  w.setWindowOpenHandler(() => ({ action: 'deny' })); w.on('will-navigate', e => e.preventDefault());
  w.session.setPermissionRequestHandler((_, __, cb) => cb(false));
  w.on('context-menu', (_, p) => { if (p.isEditable || p.selectionText) Menu.buildFromTemplate([...p.isEditable ? [{ role: 'cut', label: 'Cắt' }] : [], { role: 'copy', label: 'Sao chép' }, ...p.isEditable ? [{ role: 'paste', label: 'Dán' }, { role: 'selectAll', label: 'Chọn tất cả' }] : []]).popup({ window: win }); });
  w.on('render-process-gone', () => { if (!thoat) moTrang(); });
  win.on('page-title-updated', e => e.preventDefault());
  win.on('focus', () => { if (Date.now() - lanCuoi > 15000) dongBo(); });
  const nho = () => { if (!win.isMinimized() && !win.isMaximized()) { kho.d.cua = win.getBounds(); } kho.d.to = win.isMaximized(); kho.ghi(); };
  win.on('close', e => { nho(); if (thoat) return; e.preventDefault(); win.hide(); if (!kho.d.daBao) { kho.d.daBao = true; kho.ghi(); hien('khay', 'Lịch âm vẫn đang chạy', 'Để nhắc lịch đúng giờ. Muốn tắt hẳn, bấm chuột phải vào biểu tượng ở góc phải thanh tác vụ, chọn Thoát.'); } });
  win.on('closed', () => { win = null; });
  if (hienRa) win.once('ready-to-show', () => { if (kho.d.to) win.maximize(); win.show(); });
  moTrang();
}

/** Mở cùng máy tính thì thu sẵn xuống khay. */
const CUNG = { path: process.execPath, args: ['--an'] };
const moCung = b => app.setLoginItemSettings({ ...CUNG, openAtLogin: b });
function taoKhay() {
  tray = new Tray(nativeImage.createFromPath(icon).resize({ width: 32, height: 32 })); tray.setToolTip('Lịch âm'); tray.on('click', moLen);
  const m = () => tray.setContextMenu(Menu.buildFromTemplate([{ label: 'Mở Lịch âm', click: moLen },
    { label: 'Mở cùng máy tính', type: 'checkbox', checked: app.getLoginItemSettings(CUNG).openAtLogin, click: i => { moCung(i.checked); m(); } },
    { type: 'separator' }, { label: 'Thoát', click: () => { thoat = true; app.quit(); } }])); m();
}
/** Windows chỉ hiện thông báo khi lối tắt trong Start mang đúng mã ứng dụng. */
function loiTat() {
  const l = path.join(app.getPath('appData'), 'Microsoft/Windows/Start Menu/Programs/Lịch âm.lnk');
  if (fs.existsSync(l)) shell.writeShortcutLink(l, 'update', { target: process.execPath, appUserModelId: 'vn.quan.licham' });
}

app.on('second-instance', moLen); app.on('before-quit', () => { thoat = true; }); app.on('window-all-closed', () => {});
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('https', async r => {
    const u = new URL(r.url); if (u.host !== HOST) return net.fetch(r, { bypassCustomProtocolHandlers: true });
    const ten = decodeURIComponent(u.pathname.slice(1)), f = cn.tep(ten) || path.join(WWW, ten);
    if (!/^[\w./-]+$/.test(ten) || ten.includes('..')) return new Response('', { status: 404 });
    try { return new Response(await fs.promises.readFile(f), { headers: { 'Content-Type': LOAI[ten.split('.').pop()] || 'application/octet-stream', 'Cache-Control': 'no-store' } }); } catch { return new Response('', { status: 404 }); }
  });
  if (app.isPackaged && process.platform === 'win32') { try { loiTat(); } catch (x) { console.warn(x.message); } if (!kho.d.daCai) { kho.d.daCai = true; moCung(true); kho.ghi(); } }
  cn.khoiDong(); taoKhay(); taoCuaSo(!process.argv.includes('--an'));
  setInterval(() => nhac(true), 20000); setTimeout(() => nhac(true), 5000);
  // Hộp thư: đang xem thì 5 phút một lần, thu xuống khay thì 30 phút
  setInterval(() => { if (Date.now() - lanCuoi > (win?.isVisible() ? 5 : 30) * 6e4 - 5000) dongBo(); }, 60000);
});
}
