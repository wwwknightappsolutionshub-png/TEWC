import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { posts } from "@/drizzle/schema";
import { PlugAndPlayForm } from "@/components/cms/PlugAndPlayForm";
import { cms as ui } from "../../../cms-classes";

export default async function NewPlugAndPlayPage() {
  const postRows = await db
    .select({ id: posts.id, title: posts.title })
    .from(posts)
    .where(eq(posts.status, "published"))
    .orderBy(desc(posts.publishedAt));

  return (
    <div className={ui.page}>
      <div className={ui.pageHeader}>
        <div>
          <h1>New Plug &amp; Play episode</h1>
          <p className={ui.lead}>Hosted MP3 URL or YouTube fallback for the public carousel.</p>
        </div>
      </div>
      <PlugAndPlayForm posts={postRows} />
    </div>
  );
}