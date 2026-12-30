
import "server-only";

export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");

  if (!origin) {
    return false;
  }

  try {
    const requestOrigin = new URL(request.url).origin;
    const receivedOrigin = new URL(origin).origin;

    return requestOrigin === receivedOrigin;
  } catch {
    return false;
  }
}

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");

  const ip = forwardedFor?.split(",")[0]?.trim();

  if (ip && ip.length <= 100) {
    return ip;
  }

  return "unknown";
}
