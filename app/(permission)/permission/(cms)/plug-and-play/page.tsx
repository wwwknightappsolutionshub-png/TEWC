import Link from "next/link";
import { PlugAndPlaySortableTable } from "@/components/cms/PlugAndPlaySortableTable";
import { getSessionUser } from "@/lib/auth";
import { listPlugAndPlayForAdmin } from "@/lib/plug-and-play";
import { cms as ui } from "../../cms-classes";

export default async function PlugAndPlayAdminPage() {
  const user = await getSessionUser();
  const rows = await listPlugAndPlayForAdmin();
  const isAdmin = user?.role === "admin";

  return (
    <div className={`${ui.page} ${ui.pageFluid}`}>
      <div className={ui.pageHeader}>
        <div>
          <h1>Plug &amp; Play</h1>
          <p className={ui.lead}>
            Manage audio episodes for the /insights carousel. API:{" "}
            <code>GET /api/public/plug-and-play</code>
          </p>
        </div>
        <Link className={ui.btnPrimary} href="/permission/plug-and-play/new">
          Add episode
        </Link>
      </div>

      <div className={ui.card}>
        <div className={ui.tableScroll}>
        <PlugAndPlaySortableTable
          isAdmin={isAdmin}
          rows={rows.map((r) => ({
            id: r.id,
            title: r.title,
            subtitle: r.subtitle,
            audioUrl: r.audioUrl,
            postSlug: r.postSlug,
            postTitle: r.postTitle,
            isPublished: r.isPublished,
          }))}
        />
        </div>
      </div>
    </div>
  );
}