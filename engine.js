/* Bộ não cờ vua: luật chơi đầy đủ + tìm kiếm alpha-beta.
   Ô cờ theo kiểu 0x88: hàng 0 = hàng ngang 8, cột 0 = cột a.
   Quân: 1..6 = Tốt Mã Tượng Xe Hậu Vua (trắng), cộng 8 = đen. */
function Chess() {
  const P = 1, N = 2, BI = 3, R = 4, Q = 5, KI = 6;
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const CH = '.PNBRQK..pnbrqk';
  const B = new Int8Array(128), K = [116, 4];
  let side = 0, castle = 0, ep = -1, half = 0, full = 1, h1 = 0, h2 = 0, mg = 0, eg = 0, phase = 0, H = [];

  // ---- Bảng giá trị vị trí (trung cuộc / tàn cuộc), nhìn từ phía trắng ----
  const VM = [0, 82, 337, 365, 477, 1025, 0], VE = [0, 94, 281, 297, 512, 936, 0], PH = [0, 0, 1, 1, 2, 4, 0];
  const TM = [0,
    [0,0,0,0,0,0,0,0,98,134,61,95,68,126,34,-11,-6,7,26,31,65,56,25,-20,-14,13,6,21,23,12,17,-23,-27,-2,-5,12,17,6,10,-25,-26,-4,-4,-10,3,3,33,-12,-35,-1,-20,-23,-15,24,38,-22,0,0,0,0,0,0,0,0],
    [-167,-89,-34,-49,61,-97,-15,-107,-73,-41,72,36,23,62,7,-17,-47,60,37,65,84,129,73,44,-9,17,19,53,37,69,18,22,-13,4,16,13,28,19,21,-8,-23,-9,12,10,19,17,25,-16,-29,-53,-12,-3,-1,18,-14,-19,-105,-21,-58,-33,-17,-28,-19,-23],
    [-29,4,-82,-37,-25,-42,7,-8,-26,16,-18,-13,30,59,18,-47,-16,37,43,40,35,50,37,-2,-4,5,19,50,37,37,7,-2,-6,13,13,26,34,12,10,4,0,15,15,15,14,27,18,10,4,15,16,0,7,21,33,1,-33,-3,-14,-21,-13,-12,-39,-21],
    [32,42,32,51,63,9,31,43,27,32,58,62,80,67,26,44,-5,19,26,36,17,45,61,16,-24,-11,7,26,24,35,-8,-20,-36,-26,-12,-1,9,-7,6,-23,-45,-25,-16,-17,3,0,-5,-33,-44,-16,-20,-9,-1,11,-6,-71,-19,-13,1,17,16,7,-37,-26],
    [-28,0,29,12,59,44,43,45,-24,-39,-5,1,-16,57,28,54,-13,-17,7,8,29,56,47,57,-27,-27,-16,-16,-1,17,-2,1,-9,-26,-9,-10,-2,-4,3,-3,-14,2,-11,-2,-5,2,14,5,-35,-8,11,2,8,15,-3,1,-1,-18,-9,10,-15,-25,-31,-50],
    [-65,23,16,-15,-56,-34,2,13,29,-1,-20,-7,-8,-4,-38,-29,-9,24,2,-16,-20,6,22,-22,-17,-20,-12,-27,-30,-25,-14,-36,-49,-1,-27,-39,-46,-44,-33,-51,-14,-14,-22,-46,-44,-30,-15,-27,1,7,-8,-64,-43,-16,9,8,-15,36,12,-54,8,-28,24,14]];
  const TE = [0,
    [0,0,0,0,0,0,0,0,178,173,158,134,147,132,165,187,94,100,85,67,56,53,82,84,32,24,13,5,-2,4,17,17,13,9,-3,-7,-7,-8,3,-1,4,7,-6,1,0,-5,-1,-8,13,8,8,10,13,0,2,-7,0,0,0,0,0,0,0,0],
    [-58,-38,-13,-28,-31,-27,-63,-99,-25,-8,-25,-2,-9,-25,-24,-52,-24,-20,10,9,-1,-9,-19,-41,-17,3,22,22,22,11,8,-18,-18,-6,16,25,16,17,4,-18,-23,-3,-1,15,10,-3,-20,-22,-42,-20,-10,-5,-2,-20,-23,-44,-29,-51,-23,-15,-22,-18,-50,-64],
    [-14,-21,-11,-8,-7,-9,-17,-24,-8,-4,7,-12,-3,-13,-4,-14,2,-8,0,-1,-2,6,0,4,-3,9,12,9,14,10,3,2,-6,3,13,19,7,10,-3,-9,-12,-3,8,10,13,3,-7,-15,-14,-18,-7,-1,4,-9,-15,-27,-23,-9,-23,-5,-9,-16,-5,-17],
    [13,10,18,15,12,12,8,5,11,13,13,11,-3,3,8,3,7,7,7,5,4,-3,-5,-3,4,3,13,1,2,1,-1,2,3,5,8,4,-5,-6,-8,-11,-4,0,-5,-1,-7,-12,-8,-16,-6,-6,0,2,-9,-9,-11,-3,-9,2,3,-1,-5,-13,4,-20],
    [-9,22,22,27,27,19,10,20,-17,20,32,41,58,25,30,0,-20,6,9,49,47,35,19,9,3,22,24,45,57,40,57,36,-18,28,19,47,31,34,39,23,-16,-27,15,6,9,17,10,5,-22,-23,-30,-16,-16,-23,-36,-32,-33,-28,-22,-43,-5,-32,-20,-41],
    [-74,-35,-18,-18,-11,15,4,-17,-12,17,14,17,17,38,23,11,10,17,23,15,20,45,44,13,-8,22,24,27,26,33,26,3,-18,-4,21,24,27,23,9,-11,-19,-3,11,21,23,16,7,-9,-27,-11,4,13,14,4,-5,-17,-53,-34,-21,-11,-28,-14,-24,-43]];
  const MG = [], EG = [], Z1 = [], Z2 = [];
  let seed = 20260101;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
  for (let p = 0; p < 15; p++) {
    MG[p] = new Int32Array(128); EG[p] = new Int32Array(128); Z1[p] = new Int32Array(128); Z2[p] = new Int32Array(128);
    const t = p & 7; if (!t || t > 6) continue;
    for (let s = 0; s < 128; s++) if (!(s & 0x88)) {
      const i = (s >> 4) * 8 + (s & 7), j = p & 8 ? i ^ 56 : i, g = p & 8 ? -1 : 1;
      MG[p][s] = g * (VM[t] + TM[t][j]); EG[p][s] = g * (VE[t] + TE[t][j]);
      Z1[p][s] = rnd(); Z2[p][s] = rnd();
    }
  }
  const S1 = rnd(), S2 = rnd(), C1 = Array.from({ length: 16 }, rnd), C2 = Array.from({ length: 16 }, rnd);
  const E1 = Array.from({ length: 128 }, rnd), E2 = Array.from({ length: 128 }, rnd);
  const CM = new Uint8Array(128).fill(15);
  CM[116] = 12; CM[119] = 14; CM[112] = 13; CM[4] = 3; CM[7] = 11; CM[0] = 7;
  const DN = [-33, -31, -18, -14, 14, 18, 31, 33], DB = [-17, -15, 15, 17], DR = [-16, -1, 1, 16], DQ = [...DB, ...DR];

  const put = (p, s) => { B[s] = p; h1 ^= Z1[p][s]; h2 ^= Z2[p][s]; mg += MG[p][s]; eg += EG[p][s]; phase += PH[p & 7]; };
  const rem = s => { const p = B[s]; B[s] = 0; h1 ^= Z1[p][s]; h2 ^= Z2[p][s]; mg -= MG[p][s]; eg -= EG[p][s]; phase -= PH[p & 7]; };

  function load(fen = START) {
    const f = fen.split(' ');
    B.fill(0); h1 = h2 = mg = eg = phase = 0; H = [];
    let s = 0;
    for (const c of f[0]) {
      if (c === '/') s = (s & 0x70) + 16;
      else if (c > '0' && c < '9') s += +c;
      else { const p = CH.indexOf(c); put(p, s); if ((p & 7) === KI) K[p >> 3] = s; s++; }
    }
    side = f[1] === 'b' ? 1 : 0; if (side) { h1 ^= S1; h2 ^= S2; }
    castle = 0; for (const c of f[2] || '-') castle |= { K: 1, Q: 2, k: 4, q: 8 }[c] || 0;
    ep = f[3] && f[3] !== '-' ? sq(f[3]) : -1;
    h1 ^= C1[castle]; h2 ^= C2[castle]; if (ep >= 0) { h1 ^= E1[ep]; h2 ^= E2[ep]; }
    half = +f[4] || 0; full = +f[5] || 1;
  }
  const sq = n => (8 - n[1]) * 16 + n.charCodeAt(0) - 97;
  const name = s => 'abcdefgh'[s & 7] + (8 - (s >> 4));

  function fen() {
    let o = '';
    for (let r = 0; r < 8; r++) {
      let e = 0;
      for (let c = 0; c < 8; c++) { const p = B[r * 16 + c]; if (!p) e++; else { if (e) o += e; e = 0; o += CH[p]; } }
      if (e) o += e; if (r < 7) o += '/';
    }
    const c = [1, 2, 4, 8].map((b, i) => castle & b ? 'KQkq'[i] : '').join('') || '-';
    return `${o} ${side ? 'b' : 'w'} ${c} ${ep < 0 ? '-' : name(ep)} ${half} ${full}`;
  }

  function attacked(s, by) {
    const c = by << 3, d = by ? -1 : 1;
    if (!((s + 15 * d) & 0x88) && B[s + 15 * d] === (P | c)) return true;
    if (!((s + 17 * d) & 0x88) && B[s + 17 * d] === (P | c)) return true;
    for (let i = 0; i < 8; i++) {
      let t = s + DN[i]; if (!(t & 0x88) && B[t] === (N | c)) return true;
      const v = DQ[i]; t = s + v;
      if (!(t & 0x88) && B[t] === (KI | c)) return true;
      const sl = i < 4 ? BI | c : R | c;
      while (!(t & 0x88)) { const p = B[t]; if (p) { if (p === sl || p === (Q | c)) return true; break; } t += v; }
    }
    return false;
  }
  const inCheck = () => attacked(K[side], side ^ 1);

  // Nước đi: từ | đến<<7 | phong cấp<<14 | cờ<<17 (1 bắt tốt qua đường, 2 nhập thành) | quân bị bắt<<20
  function gen(caps) {
    const L = [], me = side << 3, up = side ? 16 : -16;
    const pawn = (f, t, x, fl) => {
      const r = t >> 4;
      if (r === 0 || r === 7) { const b = f | t << 7 | x << 20; L.push(b | Q << 14); if (!caps) L.push(b | N << 14, b | R << 14, b | BI << 14); }
      else L.push(f | t << 7 | fl << 17 | x << 20);
    };
    for (let f = 0; f < 120; f++) {
      if (f & 0x88) { f += 7; continue; }
      const p = B[f]; if (!p || (p & 8) !== me) continue;
      const ty = p & 7;
      if (ty === P) {
        let t = f + up;
        if (!B[t]) {
          const last = (t >> 4) % 7 === 0;
          if (!caps || last) pawn(f, t, 0, 0);
          if (!caps && (f >> 4) === (side ? 1 : 6) && !B[t + up]) L.push(f | (t + up) << 7);
        }
        for (const d of [up - 1, up + 1]) {
          t = f + d; if (t & 0x88) continue;
          if (B[t] && (B[t] & 8) !== me) pawn(f, t, B[t], 0);
          else if (t === ep) pawn(f, t, P | (me ^ 8), 1);
        }
        continue;
      }
      const D = ty === N ? DN : ty === BI ? DB : ty === R ? DR : DQ, one = ty === N || ty === KI;
      for (let i = 0; i < D.length; i++) {
        let t = f + D[i];
        while (!(t & 0x88)) {
          const x = B[t];
          if (x) { if ((x & 8) !== me) L.push(f | t << 7 | x << 20); break; }
          if (!caps) L.push(f | t << 7);
          if (one) break; t += D[i];
        }
      }
      if (ty === KI && !caps) {
        const c = side ? castle >> 2 : castle, o = side ^ 1;
        if (c & 3 && !attacked(f, o)) {
          if (c & 1 && !B[f + 1] && !B[f + 2] && !attacked(f + 1, o)) L.push(f | (f + 2) << 7 | 2 << 17);
          if (c & 2 && !B[f - 1] && !B[f - 2] && !B[f - 3] && !attacked(f - 1, o)) L.push(f | (f - 2) << 7 | 2 << 17);
        }
      }
    }
    return L;
  }

  const save = m => H.push([m, castle, ep, half, h1, h2]);
  function make(m) { // trả về false (và tự hoàn lại) nếu nước đi làm lộ vua mình
    save(m);
    const f = m & 127, t = m >> 7 & 127, pr = m >> 14 & 7, fl = m >> 17 & 7, x = m >> 20, p = B[f], up = side ? 16 : -16;
    if (ep >= 0) { h1 ^= E1[ep]; h2 ^= E2[ep]; ep = -1; }
    if (x) rem(fl === 1 ? t - up : t);
    rem(f); put(pr ? pr | side << 3 : p, t);
    if (fl === 2) { const a = t > f ? t + 1 : t - 2, b = t > f ? t - 1 : t + 1, r = B[a]; rem(a); put(r, b); }
    if ((p & 7) === KI) K[side] = t;
    const c = castle & CM[f] & CM[t];
    if (c !== castle) { h1 ^= C1[castle] ^ C1[c]; h2 ^= C2[castle] ^ C2[c]; castle = c; }
    half = x || (p & 7) === P ? 0 : half + 1;
    if ((p & 7) === P && t - f === 2 * up) {
      const e = P | (side ^ 1) << 3;
      if (!((t - 1) & 0x88) && B[t - 1] === e || !((t + 1) & 0x88) && B[t + 1] === e) { ep = f + up; h1 ^= E1[ep]; h2 ^= E2[ep]; }
    }
    if (side) full++;
    side ^= 1; h1 ^= S1; h2 ^= S2;
    if (attacked(K[side ^ 1], side)) { unmake(); return false; }
    return true;
  }
  function unmake() {
    const u = H.pop(), m = u[0];
    side ^= 1; if (side) full--;
    const f = m & 127, t = m >> 7 & 127, fl = m >> 17 & 7, x = m >> 20;
    const p = m >> 14 & 7 ? P | side << 3 : B[t];
    rem(t); put(p, f);
    if (fl === 2) { const a = t > f ? t + 1 : t - 2, b = t > f ? t - 1 : t + 1, r = B[b]; rem(b); put(r, a); }
    if (x) put(x, fl === 1 ? t - (side ? 16 : -16) : t);
    if ((p & 7) === KI) K[side] = f;
    castle = u[1]; ep = u[2]; half = u[3]; h1 = u[4]; h2 = u[5];
  }
  const legal = () => gen(false).filter(m => make(m) && (unmake(), true));

  function reps() { let n = 0; for (let i = H.length - 2, e = H.length - half; i >= 0 && i >= e; i -= 2) if (H[i][4] === h1 && H[i][5] === h2) n++; return n; }
  function thin() { // không đủ quân để chiếu hết
    let n = 0, bs = 0, kn = 0, col = 0;
    for (let s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } const t = B[s] & 7; if (!t || t === KI) continue; if (t !== N && t !== BI) return false; n++; if (t === N) kn++; else { bs++; col |= (s + (s >> 4)) & 1 ? 2 : 1; } }
    return n < 2 || (!kn && col < 3);
  }
  function status() {
    if (!legal().length) return inCheck() ? 'mate' : 'stalemate';
    if (thin()) return 'thin'; if (half >= 100) return 'fifty'; if (reps() >= 2) return 'three';
    return '';
  }

  function san(m, L = '.NBRQK') { // gọi trước khi đi; L = chữ cái quân: Tốt . Mã Tượng Xe Hậu Vua
    const f = m & 127, t = m >> 7 & 127, pr = m >> 14 & 7, ty = B[f] & 7, x = m >> 20;
    let o;
    if ((m >> 17 & 7) === 2) o = t > f ? 'O-O' : 'O-O-O';
    else if (ty === P) o = (x ? 'abcdefgh'[f & 7] + 'x' : '') + name(t) + (pr ? '=' + L[pr - 1] : '');
    else {
      const w = legal().filter(k => k !== m && (k >> 7 & 127) === t && B[k & 127] === B[f]).map(k => k & 127);
      let d = ''; if (w.length) d = w.every(s => (s & 7) !== (f & 7)) ? name(f)[0] : w.every(s => s >> 4 !== f >> 4) ? name(f)[1] : name(f);
      o = L[ty - 1] + d + (x ? 'x' : '') + name(t);
    }
    make(m); if (inCheck()) o += legal().length ? '+' : '#'; unmake();
    return o;
  }

  // ---- Đánh giá thế cờ, nhìn từ phía bên sắp đi ----
  const pf = [new Int8Array(10), new Int8Array(10)], adv = [new Int8Array(10), new Int8Array(10)], back = [new Int8Array(10), new Int8Array(10)];
  const PM = [0, 5, 8, 15, 30, 55, 90, 0], PE = [0, 12, 18, 35, 65, 110, 170, 0];
  function evaluate() {
    let m = mg, e = eg, wb = 0, bb = 0; const rooks = [], pawns = [];
    for (const c of [0, 1]) { pf[c].fill(0); adv[c].fill(0); back[c].fill(9); }
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = B[s]; if (!p) continue; const t = p & 7, c = p >> 3;
      if (t === P) { const f = (s & 7) + 1, a = c ? s >> 4 : 7 - (s >> 4); pf[c][f]++; if (a > adv[c][f]) adv[c][f] = a; if (a < back[c][f]) back[c][f] = a; pawns.push(s); }
      else if (t === R) rooks.push(s);
      else if (t === BI) c ? bb++ : wb++;
    }
    if (wb > 1) { m += 25; e += 40; } if (bb > 1) { m -= 25; e -= 40; }
    for (const s of pawns) {
      const c = B[s] >> 3, g = c ? -1 : 1, f = (s & 7) + 1, a = c ? s >> 4 : 7 - (s >> 4), o = back[c ^ 1];
      if (pf[c][f] > 1) { m -= 5 * g; e -= 10 * g; }
      if (!pf[c][f - 1] && !pf[c][f + 1]) { m -= 10 * g; e -= 12 * g; }
      const free = k => o[k] === 9 || 7 - o[k] <= a; // tốt địch ở cột k đã bị vượt qua
      if (free(f - 1) && free(f) && free(f + 1)) { m += PM[a] * g; e += PE[a] * g; }
    }
    for (const s of rooks) { const c = B[s] >> 3, g = c ? -1 : 1, f = (s & 7) + 1; if (!pf[c][f]) { m += (pf[c ^ 1][f] ? 12 : 25) * g; e += 8 * g; } }
    for (const c of [0, 1]) { // hàng tốt che vua
      const g = c ? -1 : 1, f = (K[c] & 7) + 1;
      for (let k = Math.max(1, f - 1); k <= Math.min(8, f + 1); k++) if (!pf[c][k]) m -= 18 * g;
    }
    const ph = phase > 24 ? 24 : phase;
    let v = (m * ph + e * (24 - ph)) / 24;
    if (ph < 10 && Math.abs(e) > 350) { // dồn vua yếu ra biên để chiếu hết
      const w = e > 0 ? 0 : 1, l = K[w ^ 1], k = K[w], cd = Math.max(3 - (l & 7), (l & 7) - 4) + Math.max(3 - (l >> 4), (l >> 4) - 4);
      const md = Math.abs((l & 7) - (k & 7)) + Math.abs((l >> 4) - (k >> 4));
      v += (w ? -1 : 1) * (cd * 10 + (14 - md) * 5);
    }
    return (side ? -v : v) + 10 | 0;
  }

  // ---- Tìm kiếm ----
  const MATE = 30000, TS = 1 << 19, tk1 = new Int32Array(TS), tk2 = new Int32Array(TS), tm = new Int32Array(TS), tv = new Int16Array(TS), td = new Int8Array(TS), tf = new Uint8Array(TS);
  let nodes = 0, end = 0, stop = false, kill = [], hist = new Int32Array(16 * 128), rootBest = 0;
  const tick = () => { if (!(++nodes & 1023) && Date.now() > end) stop = true; };
  const VAL = [0, 1, 3, 3, 5, 9, 20];
  function order(L, ttm, ply) {
    const k = kill[ply] || (kill[ply] = [0, 0]);
    return L.map(m => {
      const x = m >> 20 & 7;
      return m === ttm ? 1e9 : x || m >> 14 & 7 ? 1e8 + (VAL[x] * 16 - VAL[B[m & 127] & 7] + (m >> 14 & 7) * 20) : m === k[0] ? 9e7 : m === k[1] ? 8e7 : hist[B[m & 127] << 7 | m >> 7 & 127];
    });
  }
  function pick(L, S, i) { let b = i; for (let j = i + 1; j < L.length; j++) if (S[j] > S[b]) b = j; const m = L[b], s = S[b]; L[b] = L[i]; S[b] = S[i]; L[i] = m; S[i] = s; return m; }

  function quiet(a, b, ply) {
    tick(); if (stop) return 0;
    const chk = ply < 40 && inCheck(); let best = -MATE + ply;
    if (!chk) { best = evaluate(); if (best >= b || ply > 80) return best; if (best > a) a = best; }
    const stand = best, L = gen(!chk), S = order(L, 0, ply); 
    for (let i = 0; i < L.length; i++) {
      const m = pick(L, S, i);
      if (!chk && !(m >> 14 & 7) && stand + VE[m >> 20 & 7] + 180 < a) continue;
      if (!make(m)) continue;
      const v = -quiet(-b, -a, ply + 1); unmake();
      if (stop) return 0;
      if (v > best) { best = v; if (v > a) a = v; if (a >= b) break; }
    }
    return best;
  }

  function ab(d, a, b, ply, nul) {
    tick(); if (stop) return 0;
    if (ply && (half >= 100 || reps() || thin())) return 0;
    const chk = inCheck(); if (chk) d++;
    if (d <= 0 || ply > 60) return quiet(a, b, ply);
    const pv = b - a > 1, i0 = h1 & TS - 1, a0 = a; let ttm = 0;
    if (tk1[i0] === h1 && tk2[i0] === h2) {
      ttm = tm[i0]; let v = tv[i0]; if (v > 29000) v -= ply; else if (v < -29000) v += ply;
      if (ply && !pv && td[i0] >= d && (tf[i0] === 0 || tf[i0] === 1 && v >= b || tf[i0] === 2 && v <= a)) return v;
    }
    const big = phase > 2;
    if (!pv && !chk && Math.abs(b) < 29000) {
      const ev = evaluate();
      if (d <= 3 && ev - 110 * d >= b) return ev;
      if (nul && d >= 3 && big && ev >= b) {
        save(0); if (ep >= 0) { h1 ^= E1[ep]; h2 ^= E2[ep]; } ep = -1; half = 0; side ^= 1; h1 ^= S1; h2 ^= S2;
        const v = -ab(d - 3 - (d > 6 ? 1 : 0), -b, -b + 1, ply + 1, false);
        const u = H.pop(); side ^= 1; ep = u[2]; half = u[3]; h1 = u[4]; h2 = u[5];
        if (stop) return 0; if (v >= b) return v > 29000 ? b : v;
      }
    }
    const L = gen(false), S = order(L, ttm, ply); let best = -MATE + ply, bm = 0, n = 0;
    for (let i = 0; i < L.length; i++) {
      const m = pick(L, S, i), q = !(m >> 20) && !(m >> 14 & 7);
      if (!make(m)) continue; n++;
      let v;
      if (n === 1) v = -ab(d - 1, -b, -a, ply + 1, true);
      else {
        const r = q && d >= 3 && n > 3 && !chk && S[i] < 8e7 ? (n > 12 && d > 5 ? 2 : 1) : 0;
        v = -ab(d - 1 - r, -a - 1, -a, ply + 1, true);
        if (r && v > a) v = -ab(d - 1, -a - 1, -a, ply + 1, true);
        if (v > a && v < b) v = -ab(d - 1, -b, -a, ply + 1, true);
      }
      unmake(); if (stop) return 0;
      if (v > best) { best = v; bm = m; if (!ply) rootBest = m; if (v > a) a = v;
        if (a >= b) { if (q) { const k = kill[ply]; if (k[0] !== m) { k[1] = k[0]; k[0] = m; } const h = B[m & 127] << 7 | m >> 7 & 127; if ((hist[h] += d * d) > 7e7) hist[h] = 7e7; } break; } }
    }
    if (!n) return chk ? -MATE + ply : 0;
    let v = best; if (v > 29000) v += ply; else if (v < -29000) v -= ply;
    tk1[i0] = h1; tk2[i0] = h2; tm[i0] = bm; tv[i0] = v; td[i0] = d; tf[i0] = best >= b ? 1 : best > a0 ? 0 : 2;
    return best;
  }

  function search(ms, max = 40) {
    const L = legal(); if (!L.length) return { move: 0, score: inCheck() ? -MATE : 0, depth: 0 };
    const t0 = Date.now(); end = Infinity; nodes = 0; stop = false; kill = []; hist.fill(0);
    let move = L[0], score = 0, depth = 0;
    for (let d = 1; d <= max; d++) {
      rootBest = 0; const v = ab(d, -MATE, MATE, 0, false);
      if (stop) { if (rootBest) move = rootBest; break; }
      move = rootBest; score = v; depth = d; end = t0 + ms; // độ sâu 1 luôn được tính xong
      if (Math.abs(v) > 29000 && MATE - Math.abs(v) <= d || Date.now() - t0 > ms * .55) break;
    }
    return { move, score, depth, nodes };
  }

  // Các cấp dễ: chấm điểm mọi nước rồi cộng sai số, giống người còn nhìn sót
  function fuzzy(d, noise, slip) {
    const L = legal(); if (L.length < 2) return L[0] || 0;
    end = Infinity; stop = false; kill = []; hist.fill(0);
    let best = -1e9, bm = L[0]; const wild = Math.random() < slip;
    for (const m of L) {
      make(m);
      let v = status(); v = v === 'mate' ? MATE : v ? 0 : d > 1 ? -ab(d - 1, -MATE, MATE, 1, true) : -evaluate();
      unmake();
      if (Math.abs(v) < 29000) v += (Math.random() + Math.random() + Math.random() - 1.5) * noise * (wild ? 5 : 1);
      if (v > best) { best = v; bm = m; }
    }
    return bm;
  }

  const LINES = `e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7|e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3|e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6|e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5
e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6|e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5|e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 a7a6 f1d3 g8f6|e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7|e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3 d8b6
e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6|e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6 f1e2|e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6
d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8|d2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4 a2a4 c8f5|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8 f1d3 d7d5|d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5|d2d4 g8f6 c2c4 g7g6 b1c3 d7d5 c4d5 f6d5 e2e4 d5c3 b2c3 f8g7
d2d4 d7d5 g1f3 g8f6 c1f4 c7c5 e2e3 b8c6 c2c3|c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 g2g3 d7d5|g1f3 d7d5 g2g3 g8f6 f1g2 e7e6 e1g1 f8e7 c2c4 e8g8|g1f3 g8f6 c2c4 g7g6 g2g3 f8g7 f1g2 e8g8`;
  let book = null;
  const uci = m => name(m & 127) + name(m >> 7 & 127) + (m >> 14 & 7 ? 'nbrq'[(m >> 14 & 7) - 2] : '');
  function makeBook() {
    const back = [fen(), H.map(u => u[0])]; book = new Map();
    for (const l of LINES.split(/[|\n]/)) { load(); for (const w of l.split(' ')) { const m = legal().find(k => uci(k) === w); if (!m) throw Error('book ' + l + ' @' + w); const k = h1 + ',' + h2; (book.get(k) || book.set(k, []).get(k)).push(m); make(m); } }
    return back;
  }

  // Năm cấp độ
  function play(level) {
    if (level > 2) { const o = book.get(h1 + ',' + h2); if (o) return { move: o[Math.random() * o.length | 0], book: true }; }
    if (level === 1) return { move: fuzzy(1, 220, .3) };
    if (level === 2) return { move: fuzzy(2, 120, .12) };
    if (level === 3) return { move: fuzzy(3, 35, 0) };
    return level === 4 ? search(500, 6) : search(2500);
  }
  makeBook(); load();
  return { B, load, fen, legal, make, unmake, inCheck, attacked, status, san, search, play, name, sq, uci, evaluate,
    get side() { return side; }, get king() { return K[side]; },
    replay(moves, start) { load(start); for (const m of moves) make(m); },
    perft(d) { if (!d) return 1; let n = 0; for (const m of gen(false)) if (make(m)) { n += this.perft(d - 1); unmake(); } return n; } };
}
