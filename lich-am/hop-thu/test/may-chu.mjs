// Hộp thư chạy tại chỗ để thử ứng dụng: node test/may-chu.mjs [cổng]; mã thử là "thu" lặp 12 lần
import { BlobsServer } from '@netlify/blobs/server'; import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import http from 'node:http';
const kho = new BlobsServer({ directory: mkdtempSync(tmpdir() + '/kho-'), token: 't' }), { port } = await kho.start(), e = `http://localhost:${port}`;
process.env.LICH_KEY = 'thu'.repeat(12); process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: e, uncachedEdgeURL: e, siteID: 's', token: 't', primaryRegion: 'us-east-2' })).toString('base64');
const lich = (await import('../netlify/functions/lich.mjs')).default;
http.createServer(async (q, r) => { const b = []; for await (const x of q) b.push(x); const t = await lich(new Request('http://x' + q.url, { method: q.method, headers: q.headers, body: b.length ? Buffer.concat(b) : undefined })); r.writeHead(t.status, Object.fromEntries(t.headers)); r.end(await t.text()); }).listen(+process.argv[2] || 8899, () => console.log('sẵn sàng'));
