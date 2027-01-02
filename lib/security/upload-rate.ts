import { getClientIpFromRequest } from "@/lib/client-ip";
import { enforceRateLimit } from "@/lib/rate-limit";

const UPLOAD_MAX_PER_HOUR = 120;

export async function enforcePermissionUploadRate(request: Request): Promise<Response | null> {
  const ip = getClientIpFromRequest(request);
  const limited = await enforceRateLimit(ip, "permission_upload_ip", UPLOAD_MAX_PER_HOUR, 3600);
  if (!limited.ok) {
    return Response.json(
      { error: "Too many uploads. Try again later." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  return null;
}