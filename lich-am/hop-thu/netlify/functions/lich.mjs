// Điện thoại gửi phần vừa đổi lên và nhận về toàn bộ lịch
import { dung, sua, tron, doc } from '../../lib/kho.mjs';

const CORS = { 'Access-Control-Allow-Origin': 'https://appassets.androidplatform.net', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store' };
const tra = (o, status = 200) => Response.json(o, { status, headers: CORS });
export default async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return tra({ loi: 'method' }, 405);
  if (!dung((req.headers.get('authorization') ?? '').replace(/^Bearer /, ''))) return tra({ loi: 'khoa' }, 401);
  const chu = await req.text(); if (chu.length > 2e6) return tra({ loi: 'to' }, 413);
  let moi; try { moi = JSON.parse(chu).muc ?? {} } catch { return tra({ loi: 'json' }, 400) }
  if (typeof moi !== 'object' || Array.isArray(moi)) return tra({ loi: 'json' }, 400);
  try { return tra({ muc: Object.keys(moi).length ? (await sua(ds => tron(ds, moi))).ds : await doc() }) }
  catch (e) { console.error(e.message); return tra({ loi: 'kho' }, 503) }
};
export const config = { path: '/lich', rateLimit: { windowSize: 60, windowLimit: 60, aggregateBy: ['ip', 'domain'] } };
