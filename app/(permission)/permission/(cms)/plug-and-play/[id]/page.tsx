import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { posts } from "@/drizzle/schema";
import { getPlugAndPlayById } from "@/lib/plug-and-play";
import { PlugAndPlayForm } from "@/components/cms/PlugAndPlayForm";
import { cms as ui } from "../../../cms-classes";

export default async function EditPlugAndPlayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await getPlugAndPlayById(id);
  if (!item) notFound();

  const postRows = await db
    .select({ id: posts.id, title: posts.title })
    .from(posts)
    .where(eq(posts.status, "published"))
    .orderBy(desc(posts.publishedAt));

  return (
    <div className={ui.page}>
      <div className={ui.pageHeader}>
        <div>
          <h1>Edit episode</h1>
          <p className={ui.lead}>{item.title}</p>
        </div>
      </div>
      <PlugAndPlayForm
        item={item}
        posts={postRows}
      />
    </div>
  );
}