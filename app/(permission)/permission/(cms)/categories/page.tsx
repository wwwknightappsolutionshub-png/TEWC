import { createCategoryAction, updateCategoryAction } from "@/app/actions/categories";
import { getSessionUser } from "@/lib/auth";
import { listCategoriesForAdmin } from "@/lib/categories-admin";
import { CategoryListRowActions } from "@/components/cms/CategoryListRowActions";
import { CmsForm } from "@/components/cms/CmsForm";
import { cms as ui } from "../../cms-classes";

function statusClass(isPublished: boolean) {
  return isPublished ? ui.badgePublished : ui.badgeDraft;
}

export default async function CategoriesPage() {
  const user = await getSessionUser();
  const rows = await listCategoriesForAdmin();
  const canEdit = user?.role === "admin";

  return (
    <div className={`${ui.page} ${ui.pageFluid}`}>
      <div className={ui.pageHeader}>
        <div>
          <h1>Categories</h1>
          <p className={ui.lead}>
            SEO landing pages at <code>/insights/category/[slug]</code> — add categories above and
            edit inline or use row actions.
          </p>
        </div>
      </div>

      {canEdit && (
        <div className={`${ui.card} ${ui.categoryAddCard}`}>
          <strong>Add category</strong>
          <CmsForm
            className={ui.categoryAddForm}
            action={createCategoryAction}
            successMessage="Category added."
          >
            <input className={ui.input} name="name" placeholder="Name" required />
            <input className={ui.input} name="slug" placeholder="SEO slug" required />
            <input
              className={ui.input}
              name="metaTitle"
              placeholder="Meta title"
              maxLength={70}
            />
            <input
              className={ui.input}
              name="metaDescription"
              placeholder="Meta description"
              maxLength={160}
            />
            <button className={ui.btnPrimary} type="submit">
              Add
            </button>
          </CmsForm>
        </div>
      )}

      <div className={ui.card}>
        <div className={ui.tableScroll}>
          <table className={`${ui.table} ${ui.categoryTable}`}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Status</th>
                <th>SEO slug</th>
                <th>Meta title</th>
                <th>Meta description</th>
                <th className={ui.colCount}>Posts</th>
                {canEdit && <th className={ui.colActions}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 7 : 6}>No categories yet.</td>
                </tr>
              ) : (
                rows.map((c) => {
                  const formId = `category-form-${c.id}`;
                  return (
                    <tr key={c.id}>
                      <td>
                        {canEdit ? (
                          <input
                            className={ui.input}
                            name="name"
                            form={formId}
                            defaultValue={c.name}
                            aria-label="Name"
                            required
                          />
                        ) : (
                          c.name
                        )}
                      </td>
                      <td>
                        <span className={statusClass(c.isPublished)}>
                          {c.isPublished ? "published" : "unpublished"}
                        </span>
                      </td>
                      <td>
                        {canEdit ? (
                          <input
                            className={ui.input}
                            name="slug"
                            form={formId}
                            defaultValue={c.slug}
                            aria-label="SEO slug"
                            required
                          />
                        ) : (
                          c.slug
                        )}
                      </td>
                      <td>
                        {canEdit ? (
                          <input
                            className={ui.input}
                            name="metaTitle"
                            form={formId}
                            defaultValue={c.metaTitle ?? ""}
                            placeholder="≤70 chars"
                            aria-label="Meta title"
                            maxLength={70}
                          />
                        ) : (
                          (c.metaTitle ?? "—")
                        )}
                      </td>
                      <td>
                        {canEdit ? (
                          <input
                            className={ui.input}
                            name="metaDescription"
                            form={formId}
                            defaultValue={c.metaDescription ?? ""}
                            placeholder="≤160 chars"
                            aria-label="Meta description"
                            maxLength={160}
                          />
                        ) : (
                          (c.metaDescription ?? "—")
                        )}
                      </td>
                      <td className={ui.colCount}>
                        <strong>{c.postCount}</strong>
                      </td>
                      {canEdit && (
                        <td className={ui.rowActions}>
                          <CmsForm
                            id={formId}
                            action={updateCategoryAction}
                            className={ui.srOnly}
                            aria-hidden
                            successMessage="Category saved."
                          >
                            <input type="hidden" name="id" value={c.id} />
                          </CmsForm>
                          <CategoryListRowActions
                            category={c}
                            showDelete
                            formId={formId}
                          />
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}