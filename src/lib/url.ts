import type { NextRequest } from "next/server";

export function getBaseUrl(request?: NextRequest) {
  if (process.env.APP_BASE_URL) {
    return process.env.APP_BASE_URL.replace(/\/$/, "");
  }

  if (!request) {
    return "http://localhost:3000";
  }

  const protocol = request.headers.get("x-forwarded-proto") ?? "http";
  const host = request.headers.get("host") ?? "localhost:3000";
  return `${protocol}://${host}`;
}

export function resolveTargetUrl(url: string, baseUrl: string) {
  return new URL(url, baseUrl).toString();
}
