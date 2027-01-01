import { beforeAll, describe, expect, it } from "vitest";
import { GET as healthGet } from "@/app/api/health/route";
import { GET as categoriesGet } from "@/app/api/public/categories/route";
import { GET as postsGet } from "@/app/api/public/posts/route";
import { GET as featuredGet } from "@/app/api/public/posts/featured/route";
import { GET as postBySlugGet } from "@/app/api/public/posts/[slug]/route";

async function readJson(res: Response) {
  return { status: res.status, body: await res.json() };
}

describe("Public API routes (database)", () => {
  let dbUp = false;

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) return;
    const res = await healthGet();
    dbUp = res.status === 200;
  });

  it("GET /api/health reflects Postgres connectivity", async () => {
    if (!process.env.DATABASE_URL) {
      const res = await healthGet();
      expect(res.status).toBe(503);
      return;
    }
    const res = await healthGet();
    const { status, body } = await readJson(res);
    if (!dbUp) {
      expect(status).toBe(503);
      expect(body).toMatchObject({ ok: false, db: false });
      return;
    }
    expect(status).toBe(200);
    expect(body).toMatchObject({ ok: true, db: true });
  });

  it.skipIf(!dbUp)("GET /api/public/categories returns items", async () => {
    const res = await categoriesGet();
    const { status, body } = await readJson(res);
    expect(status).toBe(200);
    expect(res.headers.get("cache-control")).toMatch(/no-cache|must-revalidate/i);
    expect(body).toMatchObject({ items: expect.any(Array) });
  });

  it.skipIf(!dbUp)("GET /api/public/posts returns pagination envelope", async () => {
    const res = await postsGet(new Request("http://localhost/api/public/posts?limit=5"));
    const { status, body } = await readJson(res);
    expect(status).toBe(200);
    expect(body).toMatchObject({
      items: expect.any(Array),
      pagination: {
        page: 1,
        limit: 5,
        total: expect.any(Number),
        totalPages: expect.any(Number),
      },
    });
  });

  it.skipIf(!dbUp)("GET /api/public/posts supports q search param", async () => {
    const res = await postsGet(
      new Request("http://localhost/api/public/posts?q=tax&limit=10"),
    );
    expect(res.status).toBe(200);
  });

  it.skipIf(!dbUp)("GET /api/public/posts/featured returns item or null", async () => {
    const res = await featuredGet();
    const { status, body } = await readJson(res);
    expect(status).toBe(200);
    const item = (body as { item: unknown }).item;
    if (item !== null) {
      expect(item).toMatchObject({
        slug: expect.any(String),
        title: expect.any(String),
      });
    }
  });

  it.skipIf(!dbUp)("GET /api/public/posts/[slug] 404 for missing slug", async () => {
    const res = await postBySlugGet(
      new Request("http://localhost/api/public/posts/not-a-real-slug-xyz"),
      { params: Promise.resolve({ slug: "not-a-real-slug-xyz" }) },
    );
    expect(res.status).toBe(404);
  });
});