// Cổng cho Claude (MCP). Mã bí mật nằm trong đường dẫn; sai mã thì trả lời như trang không tồn tại.
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { dung } from '../../lib/kho.mjs';
import { may } from '../../lib/cong-cu.mjs';

export default async (req, ctx) => {
  if (!dung(ctx.params.ma)) return new Response('Not found', { status: 404 });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
  const server = may(), cong = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(cong);
  return cong.handleRequest(req);
};
export const config = { path: '/mcp/:ma', rateLimit: { windowSize: 60, windowLimit: 120, aggregateBy: ['ip', 'domain'] } };
