import bcrypt from "bcryptjs";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { eq, inArray } from "drizzle-orm";
import { categories, plugPlayItems, posts, siteSettings, users } from "../drizzle/schema";

const PLUG_PLAY_SAMPLES = [
  {
    title: "Year-end tax checklist (audio)",
    subtitle: "Tax",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    coverTheme: "#064722",
    sortOrder: 0,
    postSlug: "preview-year-end-tax-checklist",
  },
  {
    title: "VAT registration timing (audio)",
    subtitle: "Tax",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    coverTheme: "#3d5c4a",
    sortOrder: 1,
    postSlug: "preview-vat-registration-timing",
  },
  {
    title: "Cash-flow forecasting (audio)",
    subtitle: "Business",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    coverTheme: "#0a5c30",
    sortOrder: 2,
    postSlug: "preview-cash-flow-forecasting",
  },
  {
    title: "Hiring a finance lead (audio)",
    subtitle: "Business",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
    coverTheme: "#1a4d3a",
    sortOrder: 3,
    postSlug: "preview-hiring-finance-lead",
  },
  {
    title: "Audit readiness in 30 days (audio)",
    subtitle: "Audit",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3",
    coverTheme: "#2c5f47",
    sortOrder: 4,
    postSlug: "preview-audit-readiness-30-days",
  },
  {
    title: "Audit controls basics (audio)",
    subtitle: "Audit",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3",
    coverTheme: "#145a32",
    sortOrder: 5,
    postSlug: "preview-audit-controls-basics",
  },
  {
    title: "Companies House calendar (audio)",
    subtitle: "Compliance",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3",
    coverTheme: "#4a6741",
    sortOrder: 6,
    postSlug: "preview-companies-house-calendar",
  },
  {
    title: "Management accounts for investors (audio)",
    subtitle: "Advisory",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3",
    coverTheme: "#5a7349",
    sortOrder: 7,
    postSlug: "preview-management-accounts-investors",
  },
] as const;

const PREVIEW_CATEGORIES = [
  {
    name: "Tax",
    slug: "tax",
    sortOrder: 0,
    metaTitle: "Tax insights | TEWC",
    metaDescription: "Practical tax planning and compliance articles for businesses and advisers.",
  },
  {
    name: "Business",
    slug: "business",
    sortOrder: 1,
    metaTitle: "Business insights | TEWC",
    metaDescription: "Growth, finance, and operations guidance for owners and finance teams.",
  },
  {
    name: "Audit",
    slug: "audit",
    sortOrder: 2,
    metaTitle: "Audit insights | TEWC",
    metaDescription: "Audit readiness, controls, and reporting topics for finance leaders.",
  },
  {
    name: "Compliance",
    slug: "compliance",
    sortOrder: 3,
    metaTitle: "Compliance insights | TEWC",
    metaDescription: "Regulatory updates and compliance checklists for UK businesses.",
  },
  {
    name: "Advisory",
    slug: "advisory",
    sortOrder: 4,
    metaTitle: "Advisory insights | TEWC",
    metaDescription: "Strategic advisory notes on transactions, restructuring, and risk.",
  },
] as const;

/** Two published preview posts per category (inserted by slug; safe to re-run). */
const PREVIEW_POSTS: {
  categorySlug: string;
  title: string;
  slug: string;
  excerpt: string;
  bodyText: string;
  readTimeMinutes: number;
  coverTheme: string;
  daysAgo: number;
}[] = [
  {
    categorySlug: "tax",
    title: "Year-end tax checklist for SMEs",
    slug: "preview-year-end-tax-checklist",
    excerpt: "A concise checklist before your accounting period closes.",
    bodyText: "Use this checklist to capture deductions, review estimates, and align with your adviser before year-end.",
    readTimeMinutes: 4,
    coverTheme: "forest",
    daysAgo: 2,
  },
  {
    categorySlug: "tax",
    title: "VAT registration: when it makes sense",
    slug: "preview-vat-registration-timing",
    excerpt: "Thresholds, voluntary registration, and cash-flow trade-offs.",
    bodyText: "Voluntary VAT registration can help recover input tax early—balance that against admin and pricing.",
    readTimeMinutes: 5,
    coverTheme: "slate",
    daysAgo: 8,
  },
  {
    categorySlug: "business",
    title: "Cash-flow forecasting without the spreadsheet chaos",
    slug: "preview-cash-flow-forecasting",
    excerpt: "Simple rolling forecasts owners can actually maintain.",
    bodyText: "Start with three drivers: receipts, payroll, and recurring suppliers. Update weekly, not monthly.",
    readTimeMinutes: 6,
    coverTheme: "ocean",
    daysAgo: 3,
  },
  {
    categorySlug: "business",
    title: "Hiring your first finance lead",
    slug: "preview-hiring-finance-lead",
    excerpt: "What to look for before you need an full-time FD.",
    bodyText: "Prioritise reporting discipline and stakeholder communication over niche technical credentials early on.",
    readTimeMinutes: 5,
    coverTheme: "amber",
    daysAgo: 10,
  },
  {
    categorySlug: "audit",
    title: "Audit readiness in 30 days",
    slug: "preview-audit-readiness-30-days",
    excerpt: "Evidence, reconciliations, and who owns what before fieldwork.",
    bodyText: "Assign owners to each balance sheet line, freeze sample selections, and document judgments in one place.",
    readTimeMinutes: 7,
    coverTheme: "forest",
    daysAgo: 4,
  },
  {
    categorySlug: "audit",
    title: "Controls that auditors ask about first",
    slug: "preview-audit-controls-basics",
    excerpt: "Segregation of duties, approvals, and bank reconciliations.",
    bodyText: "Strong bank recs and approval trails prevent most first-week audit questions.",
    readTimeMinutes: 4,
    coverTheme: "slate",
    daysAgo: 12,
  },
  {
    categorySlug: "compliance",
    title: "Companies House filing calendar",
    slug: "preview-companies-house-calendar",
    excerpt: "Confirmation statements, accounts, and PSC updates in one view.",
    bodyText: "Diarise confirmation statements separately from account filing—penalties apply to both.",
    readTimeMinutes: 3,
    coverTheme: "ocean",
    daysAgo: 5,
  },
  {
    categorySlug: "compliance",
    title: "AML refresh: what changed this year",
    slug: "preview-aml-refresh",
    excerpt: "Client due diligence reminders for regulated firms.",
    bodyText: "Refresh risk assessments when onboarding flows or ownership structures change materially.",
    readTimeMinutes: 6,
    coverTheme: "amber",
    daysAgo: 14,
  },
  {
    categorySlug: "advisory",
    title: "Management accounts investors expect",
    slug: "preview-management-accounts-investors",
    excerpt: "KPIs, variance commentary, and cadence for board packs.",
    bodyText: "Lead with cash, runway, and gross margin bridges—then explain one-off items clearly.",
    readTimeMinutes: 5,
    coverTheme: "forest",
    daysAgo: 6,
  },
  {
    categorySlug: "advisory",
    title: "Scenario planning for interest-rate shifts",
    slug: "preview-scenario-planning-rates",
    excerpt: "Stress-test debt covenants and working-capital needs.",
    bodyText: "Model base, down, and severe rate paths; tie outputs to covenant headroom and capex timing.",
    readTimeMinutes: 6,
    coverTheme: "slate",
    daysAgo: 11,
  },
];

function lexicalBody(text: string) {
  return {
    root: {
      type: "root",
      children: [{ type: "paragraph", children: [{ type: "text", text }] }],
    },
  };
}

function daysAgoDate(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL required");
  const sql = postgres(url, { prepare: false });
  const db = drizzle(sql);

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@tewc.local";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "changeme";
  const editorEmail = process.env.SEED_EDITOR_EMAIL ?? "editor@tewc.local";
  const editorPassword = process.env.SEED_EDITOR_PASSWORD ?? "changeme";

  const adminHash = await bcrypt.hash(adminPassword, 12);
  const editorHash = await bcrypt.hash(editorPassword, 12);
  await db
    .insert(users)
    .values([
      { email: adminEmail, passwordHash: adminHash, role: "admin" },
      { email: editorEmail, passwordHash: editorHash, role: "editor" },
    ])
    .onConflictDoNothing({ target: users.email });
  await db.insert(siteSettings).values({ id: 1 }).onConflictDoNothing();

  await db
    .insert(categories)
    .values(PREVIEW_CATEGORIES.map((c) => ({ ...c })))
    .onConflictDoNothing({ target: categories.slug });

  for (const c of PREVIEW_CATEGORIES) {
    await db
      .update(categories)
      .set({
        name: c.name,
        sortOrder: c.sortOrder,
        metaTitle: c.metaTitle,
        metaDescription: c.metaDescription,
      })
      .where(eq(categories.slug, c.slug));
  }

  const admin = await db.select().from(users).where(eq(users.email, adminEmail)).limit(1);
  const authorId = admin[0]?.id;
  if (!authorId) throw new Error("Seed admin user missing");

  const categoryRows = await db
    .select({ id: categories.id, slug: categories.slug })
    .from(categories)
    .where(
      inArray(
        categories.slug,
        PREVIEW_CATEGORIES.map((c) => c.slug),
      ),
    );
  const categoryIdBySlug = new Map(categoryRows.map((r) => [r.slug, r.id]));

  const previewSlugs = PREVIEW_POSTS.map((p) => p.slug);
  const existingPreview = await db
    .select({ slug: posts.slug })
    .from(posts)
    .where(inArray(posts.slug, previewSlugs));
  const existingSlugSet = new Set(existingPreview.map((r) => r.slug));

  const previewToInsert = PREVIEW_POSTS.filter((p) => !existingSlugSet.has(p.slug));
  if (previewToInsert.length > 0) {
    await db.insert(posts).values(
      previewToInsert.map((p) => {
        const categoryId = categoryIdBySlug.get(p.categorySlug);
        if (!categoryId) throw new Error(`Missing category ${p.categorySlug}`);
        const body = lexicalBody(p.bodyText);
        return {
          title: p.title,
          slug: p.slug,
          excerpt: p.excerpt,
          categoryId,
          authorId,
          body,
          bodyHtml: `<p>${p.bodyText}</p>`,
          searchText: `${p.title} ${p.excerpt} ${p.bodyText}`,
          readTimeMinutes: p.readTimeMinutes,
          status: "published" as const,
          isFeatured: false,
          coverType: "illustration" as const,
          coverTheme: p.coverTheme,
          publishedAt: daysAgoDate(p.daysAgo),
        };
      }),
    );
    console.log(`Inserted ${previewToInsert.length} preview posts`);
  } else {
    console.log("Preview posts already present (skipped)");
  }

  const taxId = categoryIdBySlug.get("tax");
  if (taxId) {
    const body = lexicalBody("Welcome to TEWC insights.");
    await db
      .insert(posts)
      .values({
        title: "Welcome to TEWC Insights",
        slug: "welcome-to-tewc-insights",
        excerpt: "Your accounting and tax blog is ready to publish.",
        categoryId: taxId,
        authorId,
        body,
        bodyHtml: "<p>Welcome to TEWC insights.</p>",
        searchText: "Welcome to TEWC insights.",
        readTimeMinutes: 1,
        status: "published",
        isFeatured: true,
        publishedAt: new Date(),
      })
      .onConflictDoNothing({ target: posts.slug });
  }

  let plugInserted = 0;
  for (const sample of PLUG_PLAY_SAMPLES) {
    const existing = await db
      .select({ id: plugPlayItems.id })
      .from(plugPlayItems)
      .where(eq(plugPlayItems.audioUrl, sample.audioUrl))
      .limit(1);
    if (existing[0]) continue;

    let postId: string | null = null;
    const postRow = await db
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.slug, sample.postSlug))
      .limit(1);
    postId = postRow[0]?.id ?? null;

    await db.insert(plugPlayItems).values({
      title: sample.title,
      subtitle: sample.subtitle,
      audioUrl: sample.audioUrl,
      coverTheme: sample.coverTheme,
      sortOrder: sample.sortOrder,
      postId,
      isPublished: true,
    });
    plugInserted += 1;
  }
  if (plugInserted > 0) {
    console.log(`Inserted ${plugInserted} Plug & Play sample episodes`);
  }

  await sql.end();
  console.log(
    "Seeded users (admin + editor),",
    PREVIEW_CATEGORIES.length,
    "categories with SEO, preview posts, and Plug & Play samples",
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});