import { db } from "@/lib/db";
import { securityAuditLog } from "@/drizzle/schema";
import { sendTransactionalEmail } from "@/lib/email";

export type AuditEventType =
  | "login_success"
  | "login_failed"
  | "login_locked"
  | "mfa_sent"
  | "mfa_failed"
  | "mfa_locked"
  | "logout"
  | "password_changed"
  | "user_created"
  | "user_updated"
  | "user_deleted"
  | "route_probe_block"
  | "upload_rejected";

export function maskIp(ip: string): string {
  const t = ip.trim();
  if (t.includes(".")) {
    const parts = t.split(".");
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.${parts[2]}.xxx`;
  }
  if (t.includes(":")) return `${t.split(":").slice(0, 4).join(":")}::`;
  return "unknown";
}

function alertRecipient(): string | null {
  return (
    process.env.SECURITY_ALERT_EMAIL?.trim() ||
    process.env.MODERATOR_EMAIL?.trim() ||
    null
  );
}

const ALERT_EVENTS = new Set<AuditEventType>([
  "login_success",
  "login_failed",
  "login_locked",
  "mfa_locked",
  "password_changed",
  "route_probe_block",
]);

export async function writeAuditLog(input: {
  eventType: AuditEventType;
  actorUserId?: string | null;
  email?: string | null;
  ip?: string | null;
  detail?: string | null;
  alert?: boolean;
}): Promise<void> {
  const ipMasked = input.ip ? maskIp(input.ip) : null;
  try {
    await db.insert(securityAuditLog).values({
      eventType: input.eventType,
      actorUserId: input.actorUserId ?? null,
      email: input.email?.slice(0, 255) ?? null,
      ipMasked,
      detail: input.detail?.slice(0, 4000) ?? null,
    });
  } catch (e) {
    console.error("[audit] insert failed", e);
  }

  const shouldAlert = input.alert ?? ALERT_EVENTS.has(input.eventType);
  if (!shouldAlert) return;
  const to = alertRecipient();
  if (!to) return;

  const lines = [
    `Event: ${input.eventType}`,
    input.email ? `Email: ${input.email}` : null,
    ipMasked ? `IP: ${ipMasked}` : null,
    input.detail ? `Detail: ${input.detail}` : null,
    `Time: ${new Date().toISOString()}`,
    `Site: ${process.env.SITE_URL ?? "unknown"}`,
  ].filter(Boolean);

  void sendTransactionalEmail(
    to,
    `[TEWC Security] ${input.eventType}`,
    lines.join("\n"),
  );
}