// ---- Học cờ: câu đố theo chủ đề, mỗi câu tối đa ba sao ----
const T = Chess(); // bàn cờ riêng cho phần học và phần nhắc đi hớ, không đụng tới ván đang chơi
const HKEY = 'covua.hoc.v1', GOAL = 5;
const TOPICS = [
  ['free', 'Ăn quân miễn phí', 4, 'Tìm quân đen không có ai bảo vệ rồi ăn nó', ['Nhìn từng quân đen và hỏi: “Nếu mình ăn, có quân nào ăn lại không?”', 'Không có ai ăn lại nghĩa là quân đó miễn phí.', 'Nhớ giá quân: tốt 1, mã 3, tượng 3, xe 5, hậu 9.']],
  ['trade', 'Đổi quân có lời', 2, 'Dùng quân rẻ hơn để ăn quân đắt hơn', ['Giá quân: tốt 1, mã 3, tượng 3, xe 5, hậu 9.', 'Quân đen có bảo vệ vẫn nên ăn, nếu quân của bạn rẻ hơn.', 'Ví dụ: mất mã (3) để lấy xe (5) là lời 2 điểm.']],
  ['save', 'Cứu quân', 5, 'Một quân trắng đang bị đe doạ. Hãy cứu nó', ['Trước khi đi, luôn hỏi: “Quân đen đang định ăn gì?”', 'Có ba cách cứu: chạy đi, chặn đường, hoặc cho quân khác bảo vệ.', 'Chạy thì phải chạy đến ô an toàn nhé.']],
  ['mate1', 'Chiếu hết trong 1 nước', 6, 'Tìm nước chiếu hết ngay', ['Thử hết các nước chiếu vua đen.', 'Chiếu hết là khi vua không chạy được, không ai chặn được và không ai ăn được quân đang chiếu.', 'Nhìn xem vua đen còn ô nào để chạy.']],
  ['fork', 'Bắt đôi', 2, 'Tìm nước tấn công hai quân cùng lúc', ['Một quân đánh hai quân cùng lúc thì bên kia chỉ cứu được một.', 'Mã bắt đôi giỏi nhất, nhất là vừa chiếu vua vừa đánh quân khác.', 'Nhớ kiểm tra: ô bạn nhảy tới có bị ăn không?']],
  ['mate2', 'Chiếu hết trong 2 nước', 5, 'Đi một nước, đợi đen trả lời, rồi chiếu hết', ['Nhìn các nước chiếu vua trước.', 'Với mỗi nước, đoán xem đen phải đi đâu.', 'Có khi nước đúng không phải nước chiếu, mà là nước chặn đường chạy của vua.']]];
const low = p => NAME[p & 7].toLowerCase();
let H = { stars: {}, day: '', done: 0, streak: 0 };
try { const d = JSON.parse(localStorage.getItem(HKEY)); if (d && d.stars) Object.assign(H, d); } catch {}
const keep = () => { try { localStorage.setItem(HKEY, JSON.stringify(H)); } catch {} };
const dayOf = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const today = () => H.day === dayOf() ? H.done : 0;
const streak = () => H.day === dayOf() || H.day === dayOf(-1) ? H.streak : 0;
const got = (t, i) => H.stars[t]?.[PUZZLES[t][i].fen] || 0;
const starRow = n => `<span class="stars" role="img" aria-label="${n} trên 3 sao">${[1, 2, 3].map(k => `<svg viewBox="0 0 24 24" class="${k <= n ? 'on' : ''}"><path d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.6 6.8-.8z"/></svg>`).join('')}</span>`;

let Z = null, hq = 0; // câu đang làm; hq đổi thì mọi việc hẹn giờ cũ bị bỏ
const pz = $('pz'), zc = [], zlayer = layer.cloneNode(false); zlayer.removeAttribute('id'); zlayer.setAttribute('class', 'arrow');
for (let i = 0; i < 64; i++) { const b = document.createElement('button'); b.type = 'button'; pz.append(b); zc.push(b); }
pz.append(zlayer);
let zp = [], zfocus = 52;
const zs = i => (i >> 3) * 16 + (i & 7), zi = s => (s >> 4) * 8 + (s & 7);
const zplace = (el, s) => { el.style.transform = `translate(${(s & 7) * 100}%,${(s >> 4) * 100}%)`; };
function zsync(m) { // m: nước vừa đi, để quân trượt; không có thì bày lại cả bàn
  if (!m) { zp.forEach(e => e.el.remove()); zp = []; }
  else {
    const f = m & 127, t = m >> 7 & 127, e = zp.find(k => k.s === f);
    zp = zp.filter(k => k === e || k.s !== t && T.B[k.s] === k.p || (k.el.remove(), false)); // quân bị ăn biến mất
    e.s = t; e.p = T.B[t]; e.el.innerHTML = svg(e.p); zplace(e.el, t);
  }
  for (let s = 0; s < 120; s++) if (!(s & 0x88) && T.B[s] && !zp.some(k => k.s === s)) { const el = document.createElement('div'); el.className = 'pc'; el.innerHTML = svg(T.B[s]); zplace(el, s); pz.append(el); zp.push({ s, p: T.B[s], el }); }
}
function zpaint() {
  const L = Z.sel >= 0 && Z.wait ? T.legal().filter(m => (m & 127) === Z.sel) : [], chk = T.inCheck() ? T.king : -1;
  zc.forEach((b, i) => {
    const s = zs(i), p = T.B[s], m = L.find(k => (k >> 7 & 127) === s), c = [];
    if ((i & 7) + (i >> 3) & 1) c.push('d');
    if (Z.last && (s === (Z.last & 127) || s === (Z.last >> 7 & 127))) c.push('last');
    if (s === Z.sel) c.push('sel'); if (s === chk) c.push('chk'); if (Z.glow.includes(s)) c.push('glow');
    if (m) c.push('to', ...(m >> 20 ? ['cap'] : [])); if (Z.wait && p && p < 8) c.push('mine');
    b.className = c.join(' '); b.tabIndex = i === zfocus ? 0 : -1;
    b.innerHTML = (i & 7 ? '' : `<em class="r">${8 - (i >> 3)}</em>`) + (i < 56 ? '' : `<em class="f">${'abcdefgh'[i & 7]}</em>`);
    b.setAttribute('aria-label', T.name(s) + (p ? `, ${NAME[p & 7]} ${p & 8 ? 'đen' : 'trắng'}` : ', trống') + (m ? ', đi được' : ''));
  });
  zlayer.innerHTML = Z.arrow ? arrowSvg([Z.arrow & 7, Z.arrow >> 4 & 7], [Z.arrow >> 7 & 7, Z.arrow >> 11 & 7], Z.red ? '#b3261e' : '#26437a') : '';
}
const say = (t, k = '') => { $('pz-say').textContent = t; $('pz-say').className = k; };
const sqOf = n => (8 - n[1]) * 16 + n.charCodeAt(0) - 97;
const later = (ms, f) => { const q = hq; setTimeout(() => { if (q === hq) f(); }, ms); };

function home() {
  hq++; Z = null; $('hoc-home').hidden = false; $('hoc-play').hidden = true;
  const n = today(), s = streak();
  $('daily').innerHTML = `<h2>${n >= GOAL ? 'Hôm nay xong rồi, giỏi lắm!' : 'Bài hôm nay'}</h2><p>${n >= GOAL ? 'Bạn có thể làm thêm, hoặc chơi một ván với máy.' : `${GOAL} câu đố ngắn, đã làm ${n}.`}${s > 1 ? ` Bạn đã học ${s} ngày liền.` : ''}</p><div class="pips" aria-hidden="true">${[...Array(GOAL)].map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div><button class="main" id="daily-go">${n >= GOAL ? 'Làm thêm' : n ? 'Làm tiếp' : 'Bắt đầu'}</button>`;
  $('daily-go').onclick = () => mix();
  $('topics').innerHTML = TOPICS.map(([t, name, pc, what]) => { const P = PUZZLES[t], d = P.filter((_, i) => got(t, i)).length, st = P.reduce((a, _, i) => a + got(t, i), 0);
    return `<button data-t="${t}">${svg(pc)}<span><b>${name}</b><small>${d} trên ${P.length} câu, ${st} sao</small><progress max="${P.length}" value="${d}"></progress></span></button>`; }).join('');
}
$('topics').onclick = e => { const b = e.target.closest('button'); if (!b) return; const t = b.dataset.t, n = PUZZLES[t].findIndex((_, i) => !got(t, i)), weak = PUZZLES[t].findIndex((_, i) => got(t, i) < 3); open(t, Math.max(0, n >= 0 ? n : weak), false); };
// Bài trộn: lấy câu kế tiếp của chủ đề đang làm ít nhất, ưu tiên chủ đề dễ
function mix() {
  const c = TOPICS.map(([t], k) => [t, PUZZLES[t].findIndex((_, i) => !got(t, i)), PUZZLES[t].filter((_, i) => got(t, i)).length + k * 3]).filter(x => x[1] >= 0);
  if (c.length) { const same = c.length > 1 && Z ? c.filter(x => x[0] !== Z.t) : c; same.sort((a, b) => a[2] - b[2]); return open(same[0][0], same[0][1], true); }
  const all = TOPICS.flatMap(([t]) => PUZZLES[t].map((_, i) => [t, i])).sort((a, b) => got(...a) - got(...b) || Math.random() - .5); open(all[0][0], all[0][1], true);
}
function open(t, i, mixed) {
  const first = !PUZZLES[t].some((_, k) => got(t, k)) && !(H.tips || (H.tips = [])).includes(t);
  Z = { t, i, mixed, p: PUZZLES[t][i], miss: 0, help: 0, moves: [] };
  $('hoc-home').hidden = true; $('hoc-play').hidden = false;
  reset(); scrollTo(0, 0);
  if (first) { H.tips.push(t); keep(); tips(); }
}
function tips() { const x = TOPICS.find(k => k[0] === Z.t); $('tip-h').textContent = x[1]; $('tip-l').innerHTML = x[4].map(s => `<li>${s}</li>`).join(''); $('tip').showModal(); }
function reset() { // về lại thế đang cần giải (bước hai của câu hai nước vẫn giữ)
  hq++; T.load(Z.p.fen + ' 0 1'); let m = 0; for (const u of Z.moves) { m = T.legal().find(k => T.uci(k) === u); T.make(m); }
  Object.assign(Z, { sel: -1, glow: [], last: m, arrow: 0, red: false, wait: true, done: false });
  const x = TOPICS.find(k => k[0] === Z.t);
  $('pz-t').textContent = x[1]; $('pz-n').textContent = Z.mixed ? `Hôm nay ${today()}/${GOAL}` : `Câu ${Z.i + 1}/${PUZZLES[Z.t].length}`;
  say(Z.moves.length ? 'Tốt lắm! Giờ chiếu hết đi nào' : x[3]); zsync(); zpaint(); ztools();
}
function ztools() {
  $('pz-stars').innerHTML = Z.done ? starRow(Z.won) : '';
  $('pz-hint').hidden = $('pz-tip').hidden = Z.done; $('pz-hint').disabled = !Z.wait; $('pz-hint').textContent = Z.help ? 'Chỉ nước đi' : 'Gợi ý';
  $('pz-again').hidden = Z.wait || Z.done; $('pz-next').hidden = !Z.done;
}
const answers = () => Z.moves.length ? T.legal().filter(m => { T.make(m); const r = T.status() === 'mate'; T.unmake(); return r; }) : T.legal().filter(m => Z.p.ok.includes(T.uci(m)));
function zgo(f, t) {
  const m = T.legal().filter(k => (k & 127) === f && (k >> 7 & 127) === t).sort((a, b) => (b >> 14 & 7) - (a >> 14 & 7))[0]; if (!m) return false;
  const u = T.uci(m), good = answers().some(k => T.uci(k) === u); Z.wait = false; Z.sel = -1; Z.glow = []; Z.arrow = 0; Z.last = m;
  const capd = m >> 20 & 7, man = T.B[f] & 7; T.make(m); zsync(m); zpaint();
  if (good) right(m, man, capd); else wrong(m, man);
  ztools(); return true;
}
function wrong(m, man) {
  Z.miss++; knock('move'); const st = T.status();
  let why = { free: 'Còn một quân đen không có ai bảo vệ.', trade: 'Còn một nước ăn quân có lời hơn.', save: 'Quân đang bị đe doạ vẫn chưa an toàn.', mate1: T.inCheck() ? 'Có chiếu, nhưng đen vẫn thoát được.' : 'Nước này chưa chiếu vua.', fork: 'Nước này chưa đánh được hai quân cùng lúc.', mate2: Z.moves.length ? 'Chưa chiếu hết. Nhìn lại ô chạy của vua nhé.' : 'Đen vẫn thoát được.' }[Z.t];
  say(`Chưa đúng. ${why}`, 'no'); if (st) return;
  later(450, () => { // cho thấy đen sẽ trả lời thế nào
    const r = T.search(120, 6), k = r.move, c = k >> 20 & 7, chk = T.inCheck();
    if (c > 1 || chk && /mate/.test(Z.t)) { Z.arrow = k; Z.red = true; zpaint(); }
    if (c > 1) say(`Chưa đúng. Đi vậy thì ${low(T.B[k & 127])} đen ăn mất ${NAME[c].toLowerCase()} của bạn.`, 'no');
    else if (chk && /mate/.test(Z.t)) say(`Chưa đúng. Đen thoát được bằng ${low(T.B[k & 127])}, xem mũi tên.`, 'no');
  });
}
function right(m, man, capd) {
  const t = Z.t;
  if (t === 'mate2' && !Z.moves.length) {
    knock('move'); say('Đúng rồi! Xem đen trả lời nhé', 'yes'); Z.moves = [T.uci(m), Z.p.line[0]];
    return later(900, () => { const k = T.legal().find(x => T.uci(x) === Z.p.line[0]); T.make(k); zsync(k); knock('move'); Object.assign(Z, { last: k, wait: true }); say('Giờ chiếu hết đi nào', 'yes'); zpaint(); ztools(); });
  }
  const txt = { free: () => `Đúng rồi! Không ai ăn lại được, bạn lời ${WORTH[capd]} điểm.`, trade: () => `Đúng rồi! ${NAME[man]} giá ${WORTH[man]} đổi lấy ${NAME[capd].toLowerCase()} giá ${WORTH[capd]}, bạn lời ${WORTH[capd] - WORTH[man]} điểm.`,
    save: () => 'Đúng rồi! Quân của bạn an toàn.', mate1: () => 'Chiếu hết! Vua đen hết đường chạy.', mate2: () => 'Chiếu hết! Bạn đã tính trước hai nước.',
    fork: () => `Đúng rồi! ${NAME[man]} đánh cùng lúc ${Z.p.aim.map(a => low(T.B[sqOf(a)])).join(' và ')}.` }[t]();
  say(txt, 'yes'); knock('end');
  if (t === 'fork') { Z.glow = Z.p.aim.map(sqOf); zpaint(); Z.p.line.forEach((u, i) => later(1700 + i * 1100, () => { const k = T.legal().find(x => T.uci(x) === u), c = k >> 20 & 7; T.make(k); zsync(k); Z.last = k; Z.glow = []; zpaint(); knock(c ? 'cap' : 'move'); if (i) say(`${txt} Đen chỉ cứu được một, bạn ăn ${NAME[c].toLowerCase()}.`, 'yes'); })); }
  Z.won = Math.max(1, 3 - Z.miss - Z.help); Z.done = true;
  const S = H.stars[t] || (H.stars[t] = {}), d = dayOf(); S[Z.p.fen] = Math.max(S[Z.p.fen] || 0, Z.won);
  if (H.day !== d) { H.streak = streak() + 1; H.day = d; H.done = 0; } H.done++; keep();
  if (Z.mixed) $('pz-n').textContent = `Hôm nay ${today()}/${GOAL}`;
}
$('pz-hint').onclick = () => { const m = answers()[0]; if (!m || !Z.wait) return; Z.help++; Z.sel = -1;
  if (Z.help === 1) { const save = Z.t === 'save'; Z.glow = [save ? sqOf(Z.p.aim[0]) : m & 127]; say(save ? 'Quân được khoanh đang bị đe doạ' : `Thử đi ${low(T.B[m & 127])} được khoanh xem`); } else { Z.glow = []; Z.arrow = m; Z.red = false; say('Đi theo mũi tên nhé'); } zpaint(); ztools(); };
$('pz-again').onclick = reset; $('pz-tip').onclick = tips; $('tip-ok').onclick = () => $('tip').close();
$('pz-next').onclick = () => { if (Z.mixed) return today() === GOAL ? home() : mix(); const P = PUZZLES[Z.t], n = P.findIndex((_, i) => i > Z.i && !got(Z.t, i)); const k = n >= 0 ? n : P.findIndex((_, i) => !got(Z.t, i)); if (k >= 0) open(Z.t, k, false); else if (Z.i + 1 < P.length) open(Z.t, Z.i + 1, false); else home(); };
$('pz-back').onclick = home;

// Chạm chọn rồi chạm ô đến, hoặc kéo thả
let zd = null, zh = false;
const ztap = s => { if (!Z?.wait) return; if (Z.sel >= 0 && s !== Z.sel && zgo(Z.sel, s)) return; const p = T.B[s]; Z.sel = p && p < 8 && s !== Z.sel ? s : -1; zpaint(); };
pz.addEventListener('pointerdown', e => {
  zh = false; const b = e.target.closest('#pz>button'); if (!b || e.button || zd || !Z?.wait) return;
  zfocus = zc.indexOf(b); const s = zs(zfocus), p = T.B[s]; zh = true;
  if (Z.sel >= 0 && s !== Z.sel && zgo(Z.sel, s)) return;
  if (!p || p > 7) { Z.sel = -1; return zpaint(); }
  zd = { s, was: Z.sel === s, x: e.clientX, y: e.clientY, id: e.pointerId, el: zp.find(k => k.s === s).el, on: false }; Z.sel = s; zpaint();
});
addEventListener('pointermove', e => {
  if (!zd || e.pointerId !== zd.id || !zd.on && Math.hypot(e.clientX - zd.x, e.clientY - zd.y) < 6) return;
  zd.on = true; zd.el.classList.add('drag'); const r = pz.getBoundingClientRect(), w = r.width / 8; zd.el.style.transform = `translate(${e.clientX - r.left - w / 2}px,${e.clientY - r.top - w / 2}px)`;
});
const zdrop = (e, ok) => {
  if (!zd || e.pointerId !== zd.id) return; const d = zd; zd = null; d.el.classList.remove('drag'); zplace(d.el, d.s);
  if (!Z?.wait) return; if (!d.on) { if (d.was) { Z.sel = -1; zpaint(); } return; }
  const r = pz.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8);
  if (ok && x >= 0 && y >= 0 && x < 8 && y < 8) zgo(d.s, y * 16 + x);
};
addEventListener('pointerup', e => zdrop(e, true)); addEventListener('pointercancel', e => zdrop(e, false));
pz.addEventListener('click', e => { if (zh && e.detail) { zh = false; return; } const b = e.target.closest('#pz>button'); if (b) ztap(zs(zc.indexOf(b))); });
pz.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key], n = zfocus + d; if (!d) return; e.preventDefault(); if (n < 0 || n > 63 || Math.abs(d) === 1 && n >> 3 !== zfocus >> 3) return; zc[zfocus].tabIndex = -1; zfocus = n; zc[n].tabIndex = 0; zc[n].focus(); });

const learn = on => { $('hoc').hidden = !on; $('choi').hidden = on; if (on) home(); else { hq++; Z = null; draw(true); } scrollTo(0, 0); };
$('learn').onclick = () => learn(true); $('hoc-x').onclick = () => learn(false);
// Nút quay lại của Android: câu đố → danh sách bài → bàn cờ
window.coVuaBack = () => { if ($('hoc').hidden) return false; if (Z) home(); else learn(false); return true; };

// ---- Nhắc khi sắp đi hớ (chỉ khi chơi với máy) ----
function blunder(m) {
  T.replay([...S.moves, m]); if (T.status()) return '';
  const r = T.search(90), k = r.move, c = k >> 20 & 7, mate = r.score > 29000;
  if (c < 2 && !mate) return '';
  const who = low(T.B[k & 127]), sq = T.name(k >> 7 & 127);
  T.replay(S.moves); const b = T.search(90).score; if (cap(b) + cap(r.score) < 200) return '';
  return mate && c < 2 ? 'Đi nước này thì máy sẽ chiếu hết được vua của bạn.' : `Đi nước này thì ${who} của máy ăn được ${NAME[c].toLowerCase()} ở ô ${sq}.`;
}
let held = 0;
function submit(m) {
  const w = S.mode === 'ai' && pref.coach ? blunder(m) : ''; if (!w) return commit(m);
  held = m; sel = -1; paint(); $('warn-p').textContent = w; $('warn').showModal();
}
$('w-back').onclick = () => $('warn').close();
$('w-go').onclick = () => { $('warn').close(); const m = held; held = 0; if (m && mine() && legal.includes(m)) commit(m); };
$('coach').onclick = () => { pref.coach = !pref.coach; store(); info(); };
