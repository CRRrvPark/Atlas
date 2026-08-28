import { verifyDeviceToken } from "./devices";
import { containsPersonalGmail } from "./park";
import { hostnameFromHeaders, isLoopbackOrPrivateHost, isPublicDeskHost } from "./public-door";

export type GuardOpts = {
  allowBenchSecret?: boolean;
  localOnly?: boolean;
};

export function requestHostname(request: Request) {
  const url = new URL(request.url);
  return hostnameFromHeaders(request.headers.get("host"), request.headers.get("x-forwarded-host"), url.hostname);
}

export function isPublicDoorRequest(request: Request) {
  return isPublicDeskHost(requestHostname(request));
}

export function isLocalOfficeRequest(request: Request) {
  return isLoopbackOrPrivateHost(requestHostname(request)) && !isPublicDoorRequest(request);
}

export function extractDeviceToken(request: Request) {
  const header = request.headers.get("x-atlas-device-token")?.trim();
  if (header) return header;
  const auth = request.headers.get("authorization") || "";
  if (/^bearer\s+/i.test(auth)) return auth.replace(/^bearer\s+/i, "").trim();
  return "";
}

function requestMentionsPersonalGmail(request: Request) {
  const parts = [
    request.headers.get("authorization") || "",
    request.headers.get("x-atlas-device-token") || "",
    request.headers.get("from") || "",
    request.headers.get("x-user-email") || "",
    request.headers.get("cf-access-authenticated-user-email") || "",
  ];
  return parts.some((part) => containsPersonalGmail(part));
}

export function assertApiAccess(request: Request, opts: GuardOpts = {}): Response | null {
  if (requestMentionsPersonalGmail(request)) {
    return Response.json({ error: "Personal Gmail is not allowed in Atlas." }, { status: 403 });
  }

  if (opts.localOnly && !isLocalOfficeRequest(request)) {
    return Response.json({ error: "This action is only available on the office machine." }, { status: 403 });
  }

  if (!isPublicDoorRequest(request) && process.env.ATLAS_REQUIRE_DEVICE_TOKEN !== "1") {
    return null;
  }

  if (opts.allowBenchSecret) {
    const expected = process.env.ATLAS_BENCH_WEBHOOK_SECRET;
    const provided = request.headers.get("x-bench-secret");
    if (expected && provided && provided === expected) {
      return null;
    }
  }

  const device = verifyDeviceToken(extractDeviceToken(request));
  if (!device) {
    return Response.json(
      {
        error: "Atlas device token required.",
        hint: "Mint on the office machine with npm run token:mint. The phone sends X-Atlas-Device-Token. This is not a browser cookie.",
      },
      { status: 401 },
    );
  }
  return null;
}

export function guarded<Ctx = unknown>(
  handler: (request: Request, ctx: Ctx) => Promise<Response> | Response,
  opts: GuardOpts = {},
) {
  return async (request: Request, ctx: Ctx) => {
    const denied = assertApiAccess(request, opts);
    if (denied) return denied;
    return handler(request, ctx);
  };
}
