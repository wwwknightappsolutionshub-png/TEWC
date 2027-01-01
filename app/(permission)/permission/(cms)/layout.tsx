import { redirect } from "next/navigation";
import { ActionFeedbackProvider } from "@/components/ActionFeedback";
import { CmsLogoutButton } from "@/components/cms/CmsLogoutButton";
import { CmsSessionIdle } from "@/components/cms/CmsSessionIdle";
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
  if (!user) redirect("/permission/login");

  return (
    <ActionFeedbackProvider>
    <CmsSessionIdle />
    <div className="permission-cms-shell">
      <aside className="permission-cms-sidebar">
        <div className="permission-cms-brand-bar" aria-hidden />
        <div className="permission-cms-top-row">
          <div className="permission-cms-brand-block">
            <div className="permission-cms-brand-name">{settings.siteName}</div>
            <div className="permission-cms-brand-meta">Permission</div>
          </div>
          <CmsLogoutButton />
        </div>
        <CmsNav showAdminLinks={user?.role === "admin"} />
      </aside>
      <main className="permission-cms-main">{children}</main>
    </div>
    </ActionFeedbackProvider>
  );
}