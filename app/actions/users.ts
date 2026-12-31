"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { and, count, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { posts, users } from "@/drizzle/schema";
import { writeAuditLog } from "@/lib/audit";
import { getSessionUser, revokeAllSessionsForUser } from "@/lib/auth";
import { getClientIp } from "@/lib/client-ip";
import { revalidatePath } from "next/cache";

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["admin", "editor"]),
});

const updateUserSchema = z.object({
  email: z.string().email(),
  password: z.string(),
  role: z.enum(["admin", "editor"]),
});

async function adminCount(): Promise<number> {
  const [{ value }] = await db.select({ value: count() }).from(users).where(eq(users.role, "admin"));
  return value;
}

export async function createUserAction(
  formData: FormData,
): Promise<{ ok: true } | { error: string }> {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") return { error: "Admin only." };

  const parsed = createUserSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role"),
  });
  if (!parsed.success) return { error: "Check email, password (min 8 characters), and role." };

  const hash = await bcrypt.hash(parsed.data.password, 12);
  await db.insert(users).values({
    email: parsed.data.email,
    passwordHash: hash,
    role: parsed.data.role,
  });
  const ip = await getClientIp();
  await writeAuditLog({
    eventType: "user_created",
    actorUserId: session.id,
    email: parsed.data.email,
    ip,
    detail: `role=${parsed.data.role}`,
  });
  revalidatePath("/permission/users");
  return { ok: true };
}

export async function updateUserAction(
  id: string,
  formData: FormData,
): Promise<{ ok: true } | { error: string }> {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") return { error: "Admin only." };

  const parsed = updateUserSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role"),
  });
  if (!parsed.success) return { error: "Check email, role, and password (min 8 characters if changing)." };

  const password = parsed.data.password.trim();
  if (password.length > 0 && password.length < 8) {
    return { error: "New password must be at least 8 characters." };
  }

  const existing = await db.select().from(users).where(eq(users.id, id)).limit(1);
  const user = existing[0];
  if (!user) return { error: "User not found." };

  const emailTaken = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.email, parsed.data.email), ne(users.id, id)))
    .limit(1);
  if (emailTaken[0]) return { error: "That email is already in use." };

  if (user.role === "admin" && parsed.data.role === "editor") {
    const admins = await adminCount();
    if (admins <= 1) return { error: "Keep at least one admin account." };
  }

  const patch: { email: string; role: "admin" | "editor"; passwordHash?: string } = {
    email: parsed.data.email,
    role: parsed.data.role,
  };
  const passwordChanged = password.length > 0;
  if (passwordChanged) {
    patch.passwordHash = await bcrypt.hash(password, 12);
  }

  await db.update(users).set(patch).where(eq(users.id, id));
  if (passwordChanged) {
    await revokeAllSessionsForUser(id);
  }
  const ip = await getClientIp();
  await writeAuditLog({
    eventType: "password_changed",
    actorUserId: session.id,
    email: parsed.data.email,
    ip,
    detail: passwordChanged ? "Password updated; all sessions revoked for user" : "Profile updated",
  });
  revalidatePath("/permission/users");
  return { ok: true };
}

export async function deleteUserAction(
  id: string,
  _formData?: FormData,
): Promise<{ ok: true } | { error: string }> {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") return { error: "Admin only." };
  if (session.id === id) return { error: "You cannot delete your own account." };

  const target = await db.select({ role: users.role }).from(users).where(eq(users.id, id)).limit(1);
  if (target[0]?.role === "admin") {
    const admins = await adminCount();
    if (admins <= 1) return { error: "Keep at least one admin account." };
  }

  const [{ value }] = await db
    .select({ value: count() })
    .from(posts)
    .where(eq(posts.authorId, id));
  if (value > 0) return { error: "Reassign or delete this user's posts before removing them." };

  const ip = await getClientIp();
  await db.delete(users).where(eq(users.id, id));
  await writeAuditLog({
    eventType: "user_deleted",
    actorUserId: session.id,
    ip,
    detail: `deleted user id=${id}`,
  });
  revalidatePath("/permission/users");
  return { ok: true };
}