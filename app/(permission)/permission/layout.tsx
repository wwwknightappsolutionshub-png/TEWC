import "@/app/globals.css";
import "./permission.css";

export default function PermissionLayout({ children }: { children: React.ReactNode }) {
  return <div className="permission-layout">{children}</div>;
}