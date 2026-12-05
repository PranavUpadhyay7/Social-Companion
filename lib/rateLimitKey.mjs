// Builds the bucket key for the rate limiter. Pure, so it can be tested.

// Dynamic segments are collapsed, so changing an id does not buy a fresh allowance.
const DYNAMIC_ROUTES = [
  [/^\/api\/events\/media\/[^/]+$/, "/api/events/media/:id"],
  [/^\/api\/events\/[^/]+\/attendees$/, "/api/events/:id/attendees"],
  [/^\/api\/event-chats\/[^/]+\/messages$/, "/api/event-chats/:id/messages"],
  [/^\/api\/conversations\/[^/]+\/messages$/, "/api/conversations/:id/messages"],
  [/^\/api\/guest-passes\/[^/]+$/, "/api/guest-passes/:id"],
  [/^\/api\/profile\/media\/[^/]+$/, "/api/profile/media/:id"],
  [/^\/api\/promoter\/events\/[^/]+$/, "/api/promoter/events/:id"],
];

export function routeGroup(pathname) {
  const path = pathname.replace(/\/+$/, "") || "/";
  const match = DYNAMIC_ROUTES.find(([pattern]) => pattern.test(path));
  return match ? match[1] : path;
}

export function clientAddress(headers, trustProxy) {
  // Forwarded headers can be forged unless a proxy we control overwrites them.
  if (!trustProxy) return "direct";
  return (
    headers.get("x-real-ip") ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "proxy-unknown"
  );
}

export function rateLimitKey({ userId, address, method, pathname }) {
  const caller = userId ? `user:${userId}` : `ip:${address}`;
  return `${caller}:${method}:${routeGroup(pathname)}`;
}
