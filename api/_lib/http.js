// Shared server-side HTTP, validation, rate-limiting & error-handling helpers.

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const buckets = new Map();

export function checkRateLimit(key, maxRequests = 30, windowMs = 60_000) {
  const now = Date.now();
  const entries = (buckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (entries.length >= maxRequests) {
    buckets.set(key, entries);
    return { allowed: false, remaining: 0 };
  }
  entries.push(now);
  buckets.set(key, entries);
  return { allowed: true, remaining: maxRequests - entries.length };
}

export function getClientIp(req) {
  const forwarded = req?.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req?.socket?.remoteAddress || 'unknown';
}

export function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_REGEX.test(value.trim())) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
}

export function sanitizeString(value, maxLen = 500) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function parseJsonBody(rawBody) {
  if (rawBody == null) return { ok: true, data: {} };
  if (typeof rawBody === 'object') return { ok: true, data: rawBody };
  if (typeof rawBody === 'string') {
    if (!rawBody.trim()) return { ok: true, data: {} };
    try {
      return { ok: true, data: JSON.parse(rawBody) };
    } catch {
      return { ok: false, error: 'Invalid JSON request body.' };
    }
  }
  return { ok: false, error: 'Unsupported request body format.' };
}

export function sendJson(res, status, payload) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(payload);
}
