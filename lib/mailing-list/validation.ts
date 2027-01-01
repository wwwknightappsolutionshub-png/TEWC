import { z } from "zod";

/** Max POST body bytes for subscribe (abuse / oversized JSON). */
export const MAILING_SUBSCRIBE_MAX_BODY_BYTES = 4096;

export const MAILING_RATE_LIMIT = {
  /** Per-IP burst: submissions per minute. */
  ipBurstMax: 2,
  ipBurstWindowSec: 60,
  /** Per-IP sustained: submissions per hour. */
  ipHourMax: 3,
  ipHourWindowSec: 3600,
  /** Per normalized email per hour. */
  emailHourMax: 3,
  emailHourWindowSec: 3600,
} as const;

/** Minimum ms between form shown and submit (bot timing). */
export const MAILING_MIN_SUBMIT_MS = 2000;
/** Reject stale `loadedAt` older than this (replay). */
export const MAILING_MAX_FORM_AGE_MS = 30 * 60 * 1000;

const CONTROL_OR_ANGLE = /[\u0000-\u001f\u007f<>]/;
const URL_LIKE = /(?:https?:\/\/|www\.)/i;

export function sanitizeSubscriberName(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, "")
    .replace(CONTROL_OR_ANGLE, "")
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

export function isPlausibleSubscriberName(name: string): boolean {
  if (name.length < 1 || name.length > 120) return false;
  if (URL_LIKE.test(name)) return false;
  const digits = name.replace(/\D/g, "").length;
  if (digits > name.length * 0.6) return false;
  return true;
}

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email()
  .max(255)
  .refine((v) => !/\s/.test(v), { message: "invalid" });

export const mailingSubscribeBodySchema = z.object({
  name: z.string(),
  email: z.string(),
  consent: z.literal(true),
  website: z.string().optional(),
  loadedAt: z.union([z.string(), z.number()]),
});

export type MailingSubscribeBody = z.infer<typeof mailingSubscribeBodySchema>;

export type ParsedMailingSubscribe =
  | { kind: "honeypot" }
  | { kind: "invalid" }
  | { kind: "too_fast" | "stale_form" }
  | {
      kind: "ok";
      name: string;
      email: string;
    };

export function parseMailingSubscribePayload(
  raw: unknown,
  nowMs: number = Date.now(),
): ParsedMailingSubscribe {
  const parsed = mailingSubscribeBodySchema.safeParse(raw);
  if (!parsed.success) return { kind: "invalid" };

  if (parsed.data.website?.trim()) return { kind: "honeypot" };

  const loadedMs = Number(parsed.data.loadedAt);
  if (!Number.isFinite(loadedMs) || loadedMs <= 0) return { kind: "invalid" };
  const elapsed = nowMs - loadedMs;
  if (elapsed < MAILING_MIN_SUBMIT_MS) return { kind: "too_fast" };
  if (elapsed > MAILING_MAX_FORM_AGE_MS) return { kind: "stale_form" };

  const name = sanitizeSubscriberName(parsed.data.name);
  if (!isPlausibleSubscriberName(name)) return { kind: "invalid" };

  const emailParsed = emailSchema.safeParse(parsed.data.email);
  if (!emailParsed.success) return { kind: "invalid" };

  return { kind: "ok", name, email: emailParsed.data };
}