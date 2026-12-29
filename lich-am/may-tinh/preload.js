// Cầu nối giống LichAmApp của bản Android, nên trang lịch chạy y nguyên. Không có listen: máy tính chưa đặt lịch bằng giọng nói.
const { contextBridge, ipcRenderer } = require('electron');
const g = ten => (...a) => { ipcRenderer.send('cau', ten, ...a); };
const o = { may: true, canNotify: () => true, askNotify() {}, tick() {}, xong() {} };
for (const t of ['remind', 'hen', 'loi', 'nen', 'test', 'openSettings', 'copy', 'capNhat', 'daChay', 'taiApk']) o[t] = g(t);
contextBridge.exposeInMainWorld('LichAmApp', o);
