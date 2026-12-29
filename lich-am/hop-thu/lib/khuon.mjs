// Khuôn dữ liệu, giống hệt clean() và jclean() trong index.html
import Lunar from './lunar.mjs';
export { Lunar };
export const MIN = Lunar.jd(1, 1, 1901), MAX = Lunar.jd(31, 12, 2100);
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, chu = s => typeof s === 'string' && s.trim();
export function sach(k, o) {
  if (!o || !chu(o.name)) return null;
  const name = o.name.trim().slice(0, 60);
  if (k === 'e') return (o.t === 'am' || o.t === 'duong') && int(o.d, 1, o.t === 'am' ? 30 : 31) && int(o.m, 1, 12) ? { name, t: o.t, d: o.d, m: o.m } : null;
  if (!chu(o.who) || !int(o.s, 0, 1439) || !int(o.e, 0, 1439) || !int(o.j, MIN, MAX)) return null;
  const v = { name, who: o.who.trim().slice(0, 20), s: o.s, e: o.e, lead: int(o.lead, -1, 1440) ? o.lead : 30, j: o.j };
  if (o.days === undefined) return v;
  if (!Array.isArray(o.days) || !o.days.length || !o.days.every(d => int(d, 0, 6))) return null;
  return { ...v, days: [...new Set(o.days)].sort(), x: (Array.isArray(o.x) ? o.x : []).filter(j => int(j, MIN, MAX)) };
}
