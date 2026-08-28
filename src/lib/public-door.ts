import { PUBLIC_DESK_HOST } from "./park";

export function publicDeskHost() {
  return (process.env.ATLAS_PUBLIC_HOST || PUBLIC_DESK_HOST).toLowerCase();
}

export function hostnameFromHeaders(hostHeader: string | null, forwardedHost: string | null, fallback = "") {
  const raw = (forwardedHost || hostHeader || fallback).split(",")[0]?.trim() || "";
  return raw.split(":")[0].toLowerCase();
}

export function isPublicDeskHost(host: string) {
  return host === publicDeskHost();
}

export function isLoopbackOrPrivateHost(host: string) {
  if (!host) return false;
  if (host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host === "::1") return true;
  if (/^10\.\d+\.\d+\.\d+$/.test(host)) return true;
  if (/^192\.168\.\d+\.\d+$/.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/.test(host)) return true;
  return false;
}

export const PUBLIC_DOOR_HTML_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "x-robots-tag": "noindex, nofollow, noarchive",
  "cache-control": "no-store",
} as const;
