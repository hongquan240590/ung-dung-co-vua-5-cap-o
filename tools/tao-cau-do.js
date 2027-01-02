// Tạo kho câu đố cho phần Học cờ: node tools/tao-cau-do.js [số giây]  → puzzles.js
// Máy tự đấu ở cấp thấp để ra thế cờ giống người mới chơi, rồi lọc thế có đáp án rõ ràng.
// Mọi câu đều được lật màu để người giải cầm quân trắng.
const fs = require('fs'), path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const ENGINE = fs.readFileSync(path.join(__dirname, '../engine.js'), 'utf8');
const Chess = new Function(ENGINE + ';return Chess')();
const PER = 20, GOOD = 80, GAP = 200, MATE = 29000;
const from = m => m & 127, to = m => m >> 7 & 127, taken = m => m >> 20 & 7, promo = m => m >> 14 & 7;
const W = [0, 1, 3, 3, 5, 9, 100];

function flip(fen) {
  const f = fen.split(' '), sw = s => s.replace(/[a-z]/gi, c => c < 'a' ? c.toLowerCase() : c.toUpperCase());
  const cr = sw(f[2]), ep = f[3] === '-' ? '-' : f[3][0] + (9 - f[3][1]);
  return [sw(f[0].split('/').reverse().join('/')), f[1] === 'w' ? 'b' : 'w', f[2] === '-' ? '-' : [...'KQkq'].filter(c => cr.includes(c)).join(''), ep, '0 1'].join(' ');
}

function examine(C, fen) {
  C.load(fen);
  const men = C.B.reduce((n, p) => n + (p ? 1 : 0), 0);
  if (C.B.filter(p => p === 5).length > 1 || C.B.filter(p => p === 13).length > 1 || men < 6) return null;
  const quick = C.search(1e9, 3); if (!quick.move) return null;
  const L = C.legal();
  // Chiếu hết trong 1 nước
  const mates = L.filter(m => { C.make(m); const r = C.status() === 'mate'; C.unmake(); return r; });
  if (mates.length) return mates.length === 1 && !promo(mates[0]) ? { t: 'mate1', fen, ok: mates.map(C.uci), men } : null;
  const before = Math.abs(C.evaluate()); if (before > 1200 && quick.score < MATE) return null;
  const score = d => { const o = new Map(); for (const m of C.legal()) { C.make(m); const s = C.status(); o.set(m, s ? 0 : -C.search(1e9, d).score); C.unmake(); } return o; };
  // Chiếu hết trong 2 nước: chỉ một nước đầu đúng
  if (quick.score > MATE) {
    const win = L.filter(m => { C.make(m); const R = C.legal(); const r = R.length && R.every(k => { C.make(k); const x = C.legal().some(q => { C.make(q); const y = C.status() === 'mate'; C.unmake(); return y; }); C.unmake(); return x; }); C.unmake(); return r; });
    if (win.length !== 1 || promo(win[0])) return null;
    C.make(win[0]); const reply = C.search(1e9, 4).move, n = C.legal().length, chk = C.inCheck(), r = C.uci(reply); C.unmake();
    return n > 4 ? null : { t: 'mate2', fen, ok: [C.uci(win[0])], line: [r], men: men + (chk ? 0 : 20) };
  }
  if (quick.score < -MATE || C.inCheck() || promo(quick.move)) return null;
  const q = quick.move, V = C.B[from(q)] & 7, sc = C.evaluate();
  const isCap = taken(q) >= 2;
  if (!isCap && taken(q)) return null;
  // sàng nhanh trước khi chấm điểm từng nước
  const S = score(4), best = Math.max(...S.values()), ok = [...S].filter(e => e[1] >= best - GOOD).map(e => e[0]);
  if (best > MATE || [...S].some(e => e[1] < best - GOOD && e[1] > best - GAP)) return null;
  if (ok.length === S.size) return null;
  const same = ok.every(m => to(m) === to(ok[0]) && !promo(m)), t = to(ok[0]);
  if (isCap && same && ok.every(m => taken(m) >= 2)) {
    const val = W[taken(ok[0])];
    const re = ok.map(m => { C.make(m); const r = C.legal().some(k => to(k) === t); C.unmake(); return r; });
    const tempt = L.filter(m => taken(m) && to(m) !== t).length;
    if (re.every(x => !x)) return { t: 'free', fen, ok: ok.map(C.uci), men: men - tempt * 3 + 12 };
    if (re.every(x => x) && ok.every(m => W[C.B[from(m)] & 7] + 1 < val)) return { t: 'trade', fen, ok: ok.map(C.uci), men };
    return null;
  }
  if (isCap) return null;
  // Bắt đôi
  if (ok.length === 1 && !taken(ok[0])) {
    const m = ok[0], f = C.B[from(m)] & 7; if (f === 6) return null;
    C.make(m); const r = C.search(1e9, 5).move, r2 = C.uci(r);
    C.make(r); const c = C.search(1e9, 5).move, hit = from(c) === t && taken(c) && W[taken(c)] >= 3, c2 = C.uci(c); C.unmake(); C.unmake();
    // các quân bị nhắm: cho trắng đi tiếp hai lần
    const g = (C.make(m), C.fen()); C.unmake(); const a = g.split(' '); a[1] = 'w'; a[3] = '-';
    C.load(a.join(' ')); const aim = C.legal().filter(k => from(k) === t && taken(k)).map(k => { const v = W[taken(k)], s = to(k); let d = false; if (v < 100) { C.make(k); d = C.legal().some(z => to(z) === s); C.unmake(); } return [s, v, d]; });
    C.load(fen); C.make(m); const ks = C.inCheck() ? C.king : -1; let direct = false;
    if (ks >= 0) { // vua phải bị chính quân này chiếu, không tính chiếu mở
      const keep = C.B.slice(); for (let s = 0; s < 120; s++) if (C.B[s] && C.B[s] < 8 && s !== t) C.B[s] = 0;
      direct = C.attacked(ks, 0); C.B.set(keep);
    }
    C.unmake();
    const T = aim.filter(([, v, d]) => v < 100 && v >= 3 && (v > W[f] || !d)).map(e => C.name(e[0])); if (direct) T.push(C.name(ks));
    const uniq = [...new Set(T)];
    if (hit && r2 && uniq.length >= 2 && uniq.includes(C.name(to(c))) ) return { t: 'fork', fen, ok: [C.uci(m)], line: [r2, c2], aim: uniq, men: men - (f === 2 ? 4 : 0) };
  }
  // Cứu quân đang bị đe doạ
  if (ok.length <= 7 && ok.every(m => !taken(m))) {
    const a = fen.split(' '); a[1] = 'b'; a[3] = '-'; C.load(a.join(' '));
    const th = C.search(1e9, 4), x = th.move, v = W[taken(x)], s = to(x), low = W[C.B[from(x)] & 7];
    const cost = th.score + (-sc); C.load(fen);
    const val = sc; if (!x || v < 3 || v > 9 || th.score < 250 - val || th.score > MATE) return null;
    const gain = th.score - (-val); if (gain < 250 || best < val - 150) return null;
    // các nước đúng phải thật sự làm mất mối đe doạ, và nước thường phải mất quân
    if (!ok.some(m => from(m) === s)) return null;
    return { t: 'save', fen, ok: ok.map(C.uci), aim: [C.name(s)], men: men - ok.length };
  }
  return null;
}

if (!isMainThread) {
  const C = Chess(), stop = Date.now() + workerData * 1000, seen = new Set(), out = [];
  while (Date.now() < stop) {
    C.load(); let n = 0;
    while (!C.status() && n++ < 110 && Date.now() < stop) {
      const r = C.play(1 + (Math.random() < .5)); C.make(r.move);
      if (n < 8 || C.status()) continue;
      const g = C.fen(), fen = C.side ? flip(g) : g.split(' ').slice(0, 4).join(' ') + ' 0 1', key = fen.split(' ')[0];
      if (!seen.has(key)) { seen.add(key); const p = examine(C, fen); if (p) out.push(p); }
      C.load(g);
    }
  }
  parentPort.postMessage(out);
} else {
  const secs = +process.argv[2] || 60, N = require('os').cpus().length, all = []; let left = N;
  for (let i = 0; i < N; i++) new Worker(__filename, { workerData: secs }).on('message', o => {
    all.push(...o); if (--left) return;
    const res = {};
    for (const t of ['free', 'trade', 'save', 'mate1', 'fork', 'mate2']) {
      const L = all.filter(p => p.t === t), by = {};
      // rải đều theo loại quân phải đi, rồi xếp từ ít quân đến nhiều quân
      for (const p of L.sort(() => Math.random() - .5)) { const C = Chess; const k = pieceAt(p.fen, p.ok[0].slice(0, 2)); (by[k] = by[k] || []).push(p); }
      for (const k in by) by[k].sort((a, b) => a.men - b.men); 
      const take = []; while (take.length < PER && Object.values(by).some(x => x.length)) for (const k in by) { const b = by[k]; if (b.length && take.length < PER) take.push(b.splice(b.length * Math.random() * .6 | 0, 1)[0]); }
      console.log(t, L.length, '→', take.length);
      res[t] = take.sort((a, b) => a.men - b.men).map(({ fen, ok, line, aim }) => ({ fen: fen.split(' ').slice(0, 4).join(' '), ok, ...(line && { line }), ...(aim && { aim }) }));
    }
    fs.writeFileSync(path.join(__dirname, '../puzzles.js'), '// Tạo bằng: node tools/tao-cau-do.js. Trắng đi; ok = các nước đúng, line = diễn biến tiếp, aim = ô cần chú ý.\nconst PUZZLES = {\n' + Object.entries(res).map(([k, v]) => `${k}: [\n${v.map(p => JSON.stringify(p)).join(',\n')}\n]`).join(',\n') + '\n};\n');
  });
}
function pieceAt(fen, sq) { const r = fen.split(' ')[0].split('/')[8 - sq[1]]; let x = 0; for (const c of r) { if (c > '0' && c < '9') x += +c; else { if (x === sq.charCodeAt(0) - 97) return c; x++; } } }
