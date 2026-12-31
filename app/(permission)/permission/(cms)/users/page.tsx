import { db } from "@/lib/db";
import { users } from "@/drizzle/schema";
import { createUserAction, deleteUserAction } from "@/app/actions/users";
import { CmsForm } from "@/components/cms/CmsForm";
import { CmsInlineActionForm } from "@/components/cms/CmsInlineActionForm";
import { getSessionUser } from "@/lib/auth";
import { cms as ui } from "../../cms-classes";

export default async function PermissionUsersPage() {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return (
      <div className={ui.page}>
        <p className={ui.alertInfo}>Admin only.</p>
      </div>
    );
  }
  const rows = await db.select({ id: users.id, email: users.email, role: users.role }).from(users);

  return (
    <div className={ui.page}>
      <div className={ui.pageHeader}>
        <div>
          <h1>Users</h1>
          <p className={ui.lead}>Admins and editors who can sign in to Permission.</p>
        </div>
      </div>

      <div className={ui.card} style={{ marginBottom: "1.25rem" }}>
        <table className={ui.table}>
          <thead>
            <tr>
              <th>Email</th>
              <th>Role</th>
              <th aria-hidden />
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id}>
                <td>{u.email}</td>
                <td>
                  <span className={u.role === "admin" ? ui.badgePublished : ui.badgeDraft}>
                    {u.role}
                  </span>
                </td>
                <td className={ui.rowActions}>
                  {u.id !== session.id && (
                    <CmsInlineActionForm
                      className={ui.inlineForm}
                      action={(fd) => deleteUserAction(u.id, fd)}
                      successMessage="User deleted."
                      confirmMessage="Delete this user?"
                    >
                      <button className={ui.btnDanger} type="submit">
                        Delete
                      </button>
                    </CmsInlineActionForm>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <CmsForm
        className={`${ui.card} ${ui.formStack}`}
        action={createUserAction}
        successMessage="User created."
        style={{ padding: "1.25rem", maxWidth: 400 }}
      >
        <strong>Add user</strong>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="email">
            Email
          </label>
          <input className={ui.input} id="email" name="email" type="email" required />
        </div>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="password">
            Password
          </label>
          <input
            className={ui.input}
            id="password"
            name="password"
            type="password"
            placeholder="Min 8 characters"
            required
            minLength={8}
          />
        </div>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="role">
            Role
          </label>
          <select className={ui.select} id="role" name="role" defaultValue="editor">
            <option value="editor">editor</option>
            <option value="admin">admin</option>
          </select>
        </div>
        <button className={ui.btnPrimary} type="submit" style={{ alignSelf: "flex-start" }}>
          Create user
        </button>
      </CmsForm>
    </div>
  );
}