import { getSessionUser } from "@/lib/auth";
import { listMailingListForAdmin } from "@/lib/mailing-list/service";
import { cms as ui } from "../../cms-classes";

function formatDate(d: Date | null) {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export default async function MailingListAdminPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return (
      <div className={`${ui.page} ${ui.pageFluid}`}>
        <p className={ui.alertInfo}>Admin only.</p>
      </div>
    );
  }

  const rows = await listMailingListForAdmin();

  return (
    <div className={`${ui.page} ${ui.pageFluid}`}>
      <div className={ui.pageHeader}>
        <div>
          <h1>Mailing list</h1>
          <p className={ui.lead}>
            Public sign-ups from &ldquo;Join Our Mailing List&rdquo; with consent and join timestamps.
          </p>
        </div>
      </div>

      <div className={ui.card}>
        <div className={ui.tableScroll}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Join date</th>
                <th>Consent at</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5}>No subscribers yet.</td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td>{r.email}</td>
                    <td>{formatDate(r.subscribedAt)}</td>
                    <td>{formatDate(r.consentAt)}</td>
                    <td>
                      {r.unsubscribedAt
                        ? "Unsubscribed"
                        : r.confirmedAt
                          ? "Active"
                          : "Pending confirmation"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}