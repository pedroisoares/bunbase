import { removeHopByHopHeaders } from '../proxy/http-proxy.js';

/** The request's headers as an upstream receives them: hop-by-hop headers removed, the public host preserved. */
export function forwardedHeaders(request: Request): Headers {
  const headers = new Headers(request.headers);
  const url = new URL(request.url);
  removeHopByHopHeaders(headers);
  headers.set('host', url.host);
  headers.set('x-forwarded-host', url.host);
  if (!headers.has('x-forwarded-proto'))
    headers.set('x-forwarded-proto', url.protocol.slice(0, -1));
  return headers;
}

/** Tells a client the upstream is starting and the request is worth retrying shortly. */
export function retryHeaders(): Headers {
  return new Headers({ 'retry-after': '2', 'cache-control': 'no-store' });
}
