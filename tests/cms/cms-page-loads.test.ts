import { beforeAll, describe, expect } from "vitest";
import { issueSessionForEmail } from "./issue-session";
import { cmsGet, resolveDevBaseUrl } from "./resolve-base-url";
import { whenReady } from "./when-ready";

const ADMIN = process.env.SEED_ADMIN_EMAIL ?? "admin@tewc.local";
const EDITOR = process.env.SEED_EDITOR_EMAIL ?? "editor@tewc.local";

describe("CMS navigation (HTTP regression)", () => {
  let base: string | null = null;
  let adminToken: string;
  let editorToken: string;
  let ready = false;

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) return;
    base = await resolveDevBaseUrl();
    if (!base) return;
    const admin = await issueSessionForEmail(ADMIN);
    const editor = await issueSessionForEmail(EDITOR);
    adminToken = admin.token;
    editorToken = editor.token;
    ready = true;
  });

  async function expectPage(
    path: string,
    token: string,
    fragments: string[],
    status = 200,
  ) {
    const res = await cmsGet(base!, path, token);
    expect(res.status, `${path} status`).toBe(status);
    if (status !== 200) return;
    const html = await res.text();
    for (const text of fragments) {
      expect(html, `${path} includes "${text}"`).toContain(text);
    }
  }

  whenReady(
    () => ready,
    "unauthenticated CMS URLs redirect to login",
    async () => {
      const res = await cmsGet(base!, "/permission/posts");
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toMatch(/\/permission\/login/);
    },
  );

  whenReady(() => ready, "login page renders sign-in form", async () => {
    const res = await cmsGet(base!, "/permission/login");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toMatch(/email/i);
    expect(html).toMatch(/password/i);
  });

  const adminPages: { path: string; fragments: string[] }[] = [
    { path: "/permission/posts", fragments: ["Posts", "New post"] },
    { path: "/permission/posts/new", fragments: ["New post", "Save draft"] },
    { path: "/permission/plug-and-play", fragments: ["Plug", "Add episode"] },
    { path: "/permission/comments", fragments: ["Comments", "pending"] },
    { path: "/permission/categories", fragments: ["Categories", "Add category"] },
    { path: "/permission/media", fragments: ["Media", "Upload"] },
    { path: "/permission/settings", fragments: ["Site settings", "siteName"] },
    { path: "/permission/users", fragments: ["Users", ADMIN] },
  ];

  for (const { path, fragments } of adminPages) {
    whenReady(() => ready, `admin GET ${path}`, async () => {
      await expectPage(path, adminToken, fragments);
    });
  }

  whenReady(() => ready, "editor loads posts, categories, media", async () => {
    await expectPage("/permission/posts", editorToken, ["Posts", "New post"]);
    await expectPage("/permission/comments", editorToken, ["Comments"]);
    await expectPage("/permission/categories", editorToken, ["Categories"]);
    await expectPage("/permission/media", editorToken, ["Media", "Upload"]);
  });

  whenReady(
    () => ready,
    "editor settings and users show admin-only notice",
    async () => {
      await expectPage("/permission/settings", editorToken, ["Admin only"]);
      await expectPage("/permission/users", editorToken, ["Admin only"]);
    },
  );

  whenReady(
    () => ready,
    "can open first post edit screen when posts exist",
    async () => {
      const list = await cmsGet(base!, "/permission/posts", adminToken);
      expect(list.status).toBe(200);
      const html = await list.text();
      const match = html.match(/\/permission\/posts\/[0-9a-f-]{36}/i);
      if (!match) return;
      const edit = await cmsGet(base!, match[0], adminToken);
      expect(edit.status).toBe(200);
      const editHtml = await edit.text();
      expect(editHtml).toMatch(/Save draft|Publish/i);
    },
  );
});