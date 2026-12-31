import Link from "next/link";
import { notFound } from "next/navigation";
import { updateCategoryFromEditAction } from "@/app/actions/categories";
import { CmsForm } from "@/components/cms/CmsForm";
import { getCategoryById } from "@/lib/categories-admin";
import { cms as ui } from "../../../cms-classes";

function statusClass(isPublished: boolean) {
  return isPublished ? ui.badgePublished : ui.badgeDraft;
}

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const category = await getCategoryById(id);
  if (!category) notFound();

  const siteBase = process.env.SITE_URL ?? "http://localhost:3000";
  const publicUrl = `${siteBase}/insights/category/${category.slug}`;

  return (
    <div className={`${ui.page} ${ui.pageFluid}`}>
      <div className={ui.pageHeader}>
        <div>
          <h1>Edit category</h1>
          <p className={ui.lead}>
            <span className={statusClass(category.isPublished)}>
              {category.isPublished ? "published" : "unpublished"}
            </span>
          </p>
        </div>
        <Link className={ui.btnSecondary} href="/permission/categories">
          Back to categories
        </Link>
      </div>

      <div className={ui.card} style={{ padding: "1rem", maxWidth: 720 }}>
        <CmsForm
          className={ui.settingsForm}
          action={updateCategoryFromEditAction}
          successMessage="Category saved."
        >
          <input type="hidden" name="id" value={category.id} />
          <label className={ui.fieldFull}>
            Name
            <input className={ui.input} name="name" defaultValue={category.name} required />
          </label>
          <label className={ui.fieldFull}>
            SEO slug
            <input className={ui.input} name="slug" defaultValue={category.slug} required />
          </label>
          <label className={ui.fieldFull}>
            Meta title
            <input
              className={ui.input}
              name="metaTitle"
              defaultValue={category.metaTitle ?? ""}
              maxLength={70}
            />
          </label>
          <label className={ui.fieldFull}>
            Meta description
            <textarea
              className={ui.input}
              name="metaDescription"
              defaultValue={category.metaDescription ?? ""}
              maxLength={160}
              rows={3}
            />
          </label>
          <p className={ui.lead} style={{ margin: 0 }}>
            Public page:{" "}
            <a className={ui.linkQuiet} href={publicUrl} target="_blank" rel="noopener noreferrer">
              {publicUrl}
            </a>
          </p>
          <button className={ui.btnPrimary} type="submit">
            Save category
          </button>
        </CmsForm>
      </div>
    </div>
  );
}