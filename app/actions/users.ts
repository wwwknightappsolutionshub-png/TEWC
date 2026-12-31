"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { count, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { posts, users } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["admin", "editor"]),
});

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

  const [{ value }] = await db
    .select({ value: count() })
    .from(posts)
    .where(eq(posts.authorId, id));
  if (value > 0) return { error: "Reassign or delete this user's posts before removing them." };

  await db.delete(users).where(eq(users.id, id));
  revalidatePath("/permission/users");
  return { ok: true };
}