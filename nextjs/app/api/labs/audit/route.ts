import { isIP } from 'node:net';
import { object } from '@/lib/labs/contract';

export const runtime = 'nodejs';
export const maxDuration = 180;
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const error = (status: number, message: string, extra?: HeadersInit) =>
  Response.json({ error: { message } }, { status, headers: { ...headers, ...extra } });

function website(value: unknown): URL {
  if (typeof value !== 'string' || value.length > 2048) throw new Error();
  const input = value.trim();
  const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(input) ? input : 'https://' + input);
  const host = url.hostname.replace(/\.$/, '').toLowerCase();
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
      url.port || isIP(host) || !host.includes('.') ||
      /(?:^|\.)(localhost|local|internal|test|invalid|example|onion|home|lan|corp|arpa)$/.test(host) ||
      !/^[a-z\d.-]+$/.test(host)) throw new Error();
  url.hostname = host;
  url.hash = '';
  return url;
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (request.headers.get('sec-fetch-site') === 'cross-site' ||
      (origin && origin !== new URL(request.url).origin && origin !== 'https://' + host && origin !== 'http://' + host)) {
    return error(403, 'Open Cliqover Labs to start a diagnostic.');
  }
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return error(415, 'Expected a JSON website URL.');
  }

  let url: URL;
  try {
    const reader = request.body?.getReader();
    if (!reader) return error(400, 'Enter a public website URL.');
    const decoder = new TextDecoder();
    let size = 0;
    let body = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) {
        await reader.cancel();
        return error(413, 'Website URL is too long.');
      }
      body += decoder.decode(value, { stream: true });
    }
    url = website(object(JSON.parse(body + decoder.decode())).url);
  } catch {
    return error(400, 'Enter a public HTTP or HTTPS website address without credentials or a custom port.');
  }

  const base = process.env.CLIQOVER_INTELLIGENCE_URL;
  const key = process.env.CLIQOVER_API_KEY;
  if (!base || !key) return error(503, 'The diagnostic service is currently unavailable.');

  const timeout = AbortSignal.timeout(165_000);
  try {
    const endpoint = new URL('/api/v1/audit?stream=1', base);
    if (endpoint.protocol !== 'https:') return error(503, 'The diagnostic service is currently unavailable.');
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson, application/json', 'X-Cliqover-Key': key },
      body: JSON.stringify({ url: url.href }),
      signal: AbortSignal.any([request.signal, timeout]),
      redirect: 'error',
      cache: 'no-store',
    });
    if (response.status === 429) {
      const retry = response.headers.get('retry-after');
      return error(429, 'Scan limit reached. Please try again later.', retry ? { 'Retry-After': retry } : {});
    }
    if ([408, 504].includes(response.status)) return error(504, 'The scan timed out. Try again in a moment.');
    if ([400, 422].includes(response.status)) {
      return error(response.status, 'The diagnostic service could not assess this website.');
    }
    const type = response.headers.get('content-type') || '';
    if (!response.ok || !response.body || !/application\/(?:x-ndjson|ndjson|json)\b/i.test(type)) {
      return error(502, 'The diagnostic service is currently unavailable.');
    }
    return new Response(response.body, { headers: { ...headers, 'Content-Type': type, 'X-Accel-Buffering': 'no' } });
  } catch {
    return timeout.aborted
      ? error(504, 'The scan timed out. Try again in a moment.')
      : error(502, 'Could not connect to the diagnostic service. Try again shortly.');
  }
}
