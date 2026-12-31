import { logoutAction } from "@/app/actions/auth";
import { ActionFeedbackProvider } from "@/components/ActionFeedback";
import { getSessionUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { CmsNav } from "./CmsNav";

export const dynamic = "force-dynamic";

export default async function PermissionCmsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, settings] = await Promise.all([getSessionUser(), getSiteSettings()]);

  return (
    <ActionFeedbackProvider>
    <div className="permission-cms-shell">
      <aside className="permission-cms-sidebar">
        <div className="permission-cms-brand-bar" aria-hidden />
        <div className="permission-cms-brand-name">{settings.siteName}</div>
        <div className="permission-cms-brand-meta">Permission</div>
        <CmsNav showAdminLinks={user?.role === "admin"} />
        <form className="permission-cms-logout" action={logoutAction}>
          <button type="submit">Log out</button>
        </form>
      </aside>
      <main className="permission-cms-main">{children}</main>
    </div>
    </ActionFeedbackProvider>
  );
}