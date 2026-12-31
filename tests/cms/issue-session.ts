import { createHash, randomBytes } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { sessions, users } from "@/drizzle/schema";
import { setSessionCookie } from "./cookie-jar";

function hashToken(token: string): string {
  const pepper = process.env.SESSION_SECRET ?? "";
  return createHash("sha256").update(`${token}:${pepper}`).digest("hex");
}

export async function issueSessionForEmail(email: string): Promise<{
  token: string;
  userId: string;
  role: "admin" | "editor";
}> {
  const row = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = row[0];
  if (!user) throw new Error(`No user for email: ${email}`);

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 14);

  await db.insert(sessions).values({
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt,
  });

  return { token, userId: user.id, role: user.role };
}

export async function installSessionForEmail(email: string) {
  const { token } = await issueSessionForEmail(email);
  setSessionCookie(token);
  return token;
}