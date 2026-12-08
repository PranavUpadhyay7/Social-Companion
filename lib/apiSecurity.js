import { clientAddress, rateLimitKey } from "@/lib/rateLimitKey.mjs";
import { getSessionUser } from "@/lib/session";

const requestBuckets = new Map();
const MAX_BUCKETS = 10_000;

function pruneBuckets(now) {
  if (requestBuckets.size < MAX_BUCKETS) return;
  for (const [key, bucket] of requestBuckets) {
    if (now - bucket.startedAt > bucket.windowMs) requestBuckets.delete(key);
  }
  if (requestBuckets.size >= MAX_BUCKETS) {
    requestBuckets.delete(requestBuckets.keys().next().value);
  }
}

// Vercel overwrites the forwarded headers itself, so they are safe to read there.
function trustsProxy() {
  return process.env.TRUST_PROXY_HEADERS === "true" || process.env.VERCEL === "1";
}

// Signed-in people are counted by account, everyone else by network address.
export async function enforceRateLimit(request, limit = 40, windowMs = 60_000) {
  const user = await getSessionUser();
  const now = Date.now();
  pruneBuckets(now);
  const key = rateLimitKey({
    userId: user?.id,
    address: clientAddress(request.headers, trustsProxy()),
    method: request.method,
    pathname: new URL(request.url).pathname,
  });
  const bucket = requestBuckets.get(key);

  if (!bucket || now - bucket.startedAt > windowMs) {
    requestBuckets.set(key, { count: 1, startedAt: now, windowMs });
    return null;
  }
  bucket.count += 1;
  if (bucket.count <= limit) return null;

  const retryAfter = Math.max(1, Math.ceil((windowMs - (now - bucket.startedAt)) / 1000));
  return new Response(JSON.stringify({ error: "Too many requests. Try again shortly." }), {
    status: 429,
    headers: {
      "cache-control": "no-store",
      "content-type": "application/json",
      "retry-after": String(retryAfter),
    },
  });
}

export function rejectCrossOrigin(request) {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && !new Set(["same-origin", "same-site", "none"]).has(fetchSite)) {
    return Response.json(
      { error: "Cross-origin request rejected." },
      { status: 403, headers: { "cache-control": "no-store" } },
    );
  }

  const origin = request.headers.get("origin");
  if (!origin) return null;
  try {
    if (new URL(origin).origin === new URL(request.url).origin) return null;
  } catch {
    // Treat malformed origins as untrusted.
  }
  return Response.json(
    { error: "Cross-origin request rejected." },
    { status: 403, headers: { "cache-control": "no-store" } },
  );
}

export function rejectBodyOverLimit(request, maxBytes = 32 * 1024) {
  const contentLength = request.headers.get("content-length");
  if (!contentLength) {
    // Without a length, a body can only arrive chunked, and a chunked body
    // could be any size before it is read into memory. Browsers always send a
    // length for fetch bodies, so only a body-less request passes here.
    if (request.headers.get("transfer-encoding")) {
      return Response.json(
        { error: "Send the request with a Content-Length header." },
        { status: 411, headers: { "cache-control": "no-store" } },
      );
    }
    return null;
  }
  const bytes = Number(contentLength);
  if (Number.isSafeInteger(bytes) && bytes >= 0 && bytes <= maxBytes) return null;
  return Response.json(
    { error: "Request body is too large." },
    { status: 413, headers: { "cache-control": "no-store" } },
  );
}
