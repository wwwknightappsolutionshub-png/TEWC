import { createHmac, timingSafeEqual } from "crypto";
import { getSigningPepper } from "@/lib/security/signing-pepper";

export function normalizeSubscriberEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function signMailingUnsubscribe(subscriberId: string): string {
  return createHmac("sha256", getSigningPepper())
    .update(`mail-unsub-v1:${subscriberId}`)
    .digest("hex");
}

export function verifyMailingUnsubscribe(subscriberId: string, sig: string): boolean {
  if (!subscriberId || !sig || sig.length < 16) return false;
  const expected = signMailingUnsubscribe(subscriberId);
  try {
    const a = Buffer.from(expected);
    const b = Buffer.from(sig);
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function buildMailingUnsubscribeUrl(origin: string, subscriberId: string): string {
  const sig = signMailingUnsubscribe(subscriberId);
  return `${origin}/api/public/mailing-list/unsubscribe?sid=${encodeURIComponent(subscriberId)}&sig=${encodeURIComponent(sig)}`;
}

export function signMailingConfirm(subscriberId: string): string {
  return createHmac("sha256", getSigningPepper())
    .update(`mail-confirm-v1:${subscriberId}`)
    .digest("hex");
}

export function verifyMailingConfirm(subscriberId: string, sig: string): boolean {
  if (!subscriberId || !sig || sig.length < 16) return false;
  const expected = signMailingConfirm(subscriberId);
  try {
    const a = Buffer.from(expected);
    const b = Buffer.from(sig);
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function buildMailingConfirmUrl(origin: string, subscriberId: string): string {
  const sig = signMailingConfirm(subscriberId);
  return `${origin}/api/public/mailing-list/confirm?sid=${encodeURIComponent(subscriberId)}&sig=${encodeURIComponent(sig)}`;
}