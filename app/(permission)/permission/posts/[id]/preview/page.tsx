import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";
import { getPostByIdForEditor } from "@/lib/posts";
import { getSessionUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { ArticleBody } from "@/components/ArticleBody";
import article from "@/app/(site)/article-layout.module.css";
import preview from "../../../cms-preview.module.css";

export default async function PostFullPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) notFound();
  const { id } = await params;
  const [post, settings] = await Promise.all([getPostByIdForEditor(id), getSiteSettings()]);
  if (!post) notFound();

  return (
    <>
      <header className={preview.previewHeader}>
        <div className={preview.previewHeaderInner}>
          <Link className={preview.previewBrand} href="/insights">
            {settings.siteName}
          </Link>
          <span className={preview.previewBadge}>Draft preview</span>
          <Link className={preview.previewBack} href={`/permission/posts/${post.id}`}>
            Back to editor
          </Link>
        </div>
      </header>
      <article className={article.articlePage}>
        <h1 className={article.articleTitle}>{post.title}</h1>
        {post.excerpt ? <p className={article.articleMeta}>{post.excerpt}</p> : null}
        <ArticleBody html={post.bodyHtml ?? "<p></p>"} />
      </article>
      <footer className={preview.previewFooter}>{settings.footerText}</footer>
    </>
  );
}