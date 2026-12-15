import type { MiddlewareHandler } from 'hono';
import { timingSafeEqual } from 'hono/utils/buffer';
import type { Env } from '../types';
import { fail } from '../lib/http';

/**
 * Guards store-management routes with `Authorization: Bearer <ADMIN_TOKEN>`.
 * Set the token with `wrangler secret put ADMIN_TOKEN` (deploy) or in
 * backend/.dev.vars (local). Without it, admin routes stay closed.
 */
export const requireAdmin: MiddlewareHandler<{ Bindings: Env }> = async (c, next) => {
  const expected = c.env.ADMIN_TOKEN;
  if (!expected) {
    return fail(c, 503, 'Máy chủ chưa cấu hình ADMIN_TOKEN nên trang quản lý đang bị khóa');
  }
  const header = c.req.header('Authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) {
    c.header('WWW-Authenticate', 'Bearer');
    return fail(c, 401, 'Cần mã quản lý để thực hiện thao tác này');
  }
  if (!(await timingSafeEqual(match[1].trim(), expected))) {
    c.header('WWW-Authenticate', 'Bearer error="invalid_token"');
    return fail(c, 401, 'Mã quản lý không đúng');
  }
  await next();
};
