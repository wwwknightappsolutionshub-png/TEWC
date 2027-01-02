import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["admin", "editor"]);
export const postStatusEnum = pgEnum("post_status", [
  "draft",
  "published",
  "scheduled",
]);
export const commentStatusEnum = pgEnum("comment_status", [
  "pending",
  "approved",
  "rejected",
  "spam",
]);
export const coverTypeEnum = pgEnum("cover_type", ["image", "illustration"]);
export const bodyFormatEnum = pgEnum("body_format", ["lexical_json"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: userRoleEnum("role").notNull().default("editor"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const authMfaChallenges = pgTable("auth_mfa_challenges", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  codeHash: text("code_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  metaTitle: varchar("meta_title", { length: 70 }),
  metaDescription: varchar("meta_description", { length: 160 }),
  isPublished: boolean("is_published").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const media = pgTable("media", {
  id: uuid("id").primaryKey().defaultRandom(),
  storageKey: text("storage_key").notNull().unique(),
  url: text("url").notNull(),
  mimeType: varchar("mime_type", { length: 100 }).notNull(),
  byteSize: integer("byte_size").notNull(),
  width: integer("width"),
  height: integer("height"),
  alt: varchar("alt", { length: 500 }).notNull().default(""),
  uploadedBy: uuid("uploaded_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const redirects = pgTable("redirects", {
  id: uuid("id").primaryKey().defaultRandom(),
  fromSlug: varchar("from_slug", { length: 500 }).notNull().unique(),
  toSlug: varchar("to_slug", { length: 500 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: varchar("title", { length: 500 }).notNull(),
    slug: varchar("slug", { length: 500 }).notNull().unique(),
    excerpt: text("excerpt").notNull(),
    body: jsonb("body").notNull(),
    bodyFormat: bodyFormatEnum("body_format").notNull().default("lexical_json"),
    bodyHtml: text("body_html"),
    searchText: text("search_text"),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id),
    featuredMediaId: uuid("featured_media_id").references(() => media.id),
    coverType: coverTypeEnum("cover_type").notNull().default("image"),
    coverTheme: varchar("cover_theme", { length: 32 }),
    status: postStatusEnum("status").notNull().default("draft"),
    isFeatured: boolean("is_featured").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    metaTitle: varchar("meta_title", { length: 70 }),
    metaDescription: varchar("meta_description", { length: 160 }),
    ogMediaId: uuid("og_media_id").references(() => media.id),
    podcastMediaId: uuid("podcast_media_id").references(() => media.id),
    podcastYoutubeUrl: varchar("podcast_youtube_url", { length: 500 }),
    readTimeMinutes: integer("read_time_minutes"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
);

export const siteSettings = pgTable("site_settings", {
  id: integer("id").primaryKey().default(1),
  siteName: varchar("site_name", { length: 120 }).notNull().default("TEWC Insights"),
  ctaLabel: varchar("cta_label", { length: 80 }).notNull().default("Become a member"),
  ctaHref: varchar("cta_href", { length: 500 }).notNull().default("/insights"),
  footerText: text("footer_text").notNull().default(
    "Practical accounting, tax, and business guidance for owners, finance teams, and advisers.",
  ),
  footerCopyright: varchar("footer_copyright", { length: 300 })
    .notNull()
    .default("TEWC. All rights reserved."),
  insightsHeroTitle: varchar("insights_hero_title", { length: 200 })
    .notNull()
    .default("Money Wisdom Journal"),
  insightsHeroLead: text("insights_hero_lead")
    .notNull()
    .default(
      "Practical guidance for owners, finance teams, and advisers—clear takes on tax, compliance, and growth.",
    ),
  insightsHeroMediaId: uuid("insights_hero_media_id").references(() => media.id),
  socialInstagramUrl: varchar("social_instagram_url", { length: 500 }),
  socialFacebookUrl: varchar("social_facebook_url", { length: 500 }),
  socialXUrl: varchar("social_x_url", { length: 500 }),
  privacyPolicyHtml: text("privacy_policy_html"),
  seoDefaultMetaDescription: text("seo_default_meta_description"),
  seoDefaultOgMediaId: uuid("seo_default_og_media_id").references(() => media.id),
  seoRobotsIndex: boolean("seo_robots_index").notNull().default(true),
  seoCanonicalBaseUrl: varchar("seo_canonical_base_url", { length: 500 }),
  googleSiteVerification: varchar("google_site_verification", { length: 120 }),
  bingSiteVerification: varchar("bing_site_verification", { length: 120 }),
  googleAnalyticsId: varchar("google_analytics_id", { length: 32 }),
  googleAnalyticsEnabled: boolean("google_analytics_enabled").notNull().default(false),
  facebookPixelId: varchar("facebook_pixel_id", { length: 32 }),
  facebookPixelEnabled: boolean("facebook_pixel_enabled").notNull().default(false),
  pwaEnabled: boolean("pwa_enabled").notNull().default(false),
  pwaShortName: varchar("pwa_short_name", { length: 32 }),
  pwaDescription: text("pwa_description"),
  pushNotificationsEnabled: boolean("push_notifications_enabled").notNull().default(false),
  pushPromptMessage: text("push_prompt_message"),
  pwaInstallPromptEnabled: boolean("pwa_install_prompt_enabled").notNull().default(true),
  pwaInstallPromptMessage: text("pwa_install_prompt_message"),
});

export const mailingListSubscribers = pgTable(
  "mailing_list_subscribers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 255 }).notNull(),
    name: varchar("name", { length: 200 }).notNull(),
    consentText: text("consent_text").notNull(),
    consentAt: timestamp("consent_at", { withTimezone: true }).notNull(),
    signupIp: varchar("signup_ip", { length: 64 }),
    subscribedAt: timestamp("subscribed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
    unsubscribeTokenHash: text("unsubscribe_token_hash").notNull(),
  },
  (t) => [uniqueIndex("mailing_list_subscribers_email_unique").on(t.email)],
);

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: varchar("user_agent", { length: 500 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("push_subscriptions_endpoint_unique").on(t.endpoint)],
);

export const postComments = pgTable("post_comments", {
  id: uuid("id").primaryKey().defaultRandom(),
  postId: uuid("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  parentId: uuid("parent_id").references((): AnyPgColumn => postComments.id, {
    onDelete: "cascade",
  }),
  authorUserId: uuid("author_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  authorName: varchar("author_name", { length: 120 }).notNull(),
  authorEmail: varchar("author_email", { length: 255 }),
  body: text("body").notNull(),
  status: commentStatusEnum("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  moderatedBy: uuid("moderated_by").references(() => users.id, {
    onDelete: "set null",
  }),
  moderatedAt: timestamp("moderated_at", { withTimezone: true }),
  notifyOnApprove: boolean("notify_on_approve").notNull().default(false),
});

export const plugPlayItems = pgTable("plug_play_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: varchar("title", { length: 500 }).notNull(),
  subtitle: varchar("subtitle", { length: 200 }),
  audioUrl: text("audio_url").notNull(),
  youtubeUrl: varchar("youtube_url", { length: 500 }),
  thumbnailUrl: text("thumbnail_url"),
  coverTheme: varchar("cover_theme", { length: 32 }),
  postId: uuid("post_id").references(() => posts.id, { onDelete: "set null" }),
  sortOrder: integer("sort_order").notNull().default(0),
  isPublished: boolean("is_published").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const rateLimitBuckets = pgTable("rate_limit_buckets", {
  id: uuid("id").primaryKey().defaultRandom(),
  bucketKey: varchar("bucket_key", { length: 64 }).notNull(),
  action: varchar("action", { length: 64 }).notNull(),
  hits: integer("hits").notNull().default(1),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  windowEnd: timestamp("window_end", { withTimezone: true }).notNull(),
});

export const securityAuditLog = pgTable("security_audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  eventType: varchar("event_type", { length: 64 }).notNull(),
  actorUserId: uuid("actor_user_id"),
  email: varchar("email", { length: 255 }),
  ipMasked: varchar("ip_masked", { length: 45 }),
  detail: text("detail"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const postRevisions = pgTable("post_revisions", {
  id: uuid("id").primaryKey().defaultRandom(),
  postId: uuid("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  snapshot: jsonb("snapshot").notNull(),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});