import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { ApiResponse } from '../types';

/** Error with an HTTP status, thrown inside handlers and rendered by app.onError. */
export class HttpError extends Error {
  constructor(public status: ContentfulStatusCode, message: string) {
    super(message);
  }
}

export function ok<T>(c: Context, data: T, extra: Omit<ApiResponse<T>, 'success' | 'data'> = {}, status: ContentfulStatusCode = 200) {
  return c.json<ApiResponse<T>>({ success: true, data, ...extra }, status);
}

export function fail(c: Context, status: ContentfulStatusCode, error: string) {
  return c.json<ApiResponse<null>>({ success: false, error }, status);
}

/** Parses a positive integer route param or throws 400. */
export function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'ID phải là số nguyên dương');
  return id;
}

/** Reads a JSON object body or throws 400. */
export async function readJson<T = Record<string, unknown>>(c: Context): Promise<T> {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    throw new HttpError(400, 'Body phải là JSON hợp lệ');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Body phải là một object JSON');
  }
  return body as T;
}

/** Parses an integer query param with bounds; falls back to `def` when missing. */
export function intQuery(raw: string | undefined, def: number, min: number, max: number, name: string): number {
  if (raw === undefined || raw === '') return def;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new HttpError(400, `Tham số ${name} phải là số nguyên từ ${min} đến ${max}`);
  }
  return n;
}
