"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/permission/posts", label: "Posts", prefix: "/permission/posts" },
  { href: "/permission/categories", label: "Categories", prefix: "/permission/categories" },
  { href: "/permission/plug-and-play", label: "Plug & Play", prefix: "/permission/plug-and-play" },
  { href: "/permission/comments", label: "Comments", prefix: "/permission/comments" },
  { href: "/permission/mailing-list", label: "Mailing list", prefix: "/permission/mailing-list" },
  { href: "/permission/media", label: "Media", prefix: "/permission/media" },
  { href: "/permission/settings", label: "Site", prefix: "/permission/settings" },
  { href: "/permission/seo", label: "SEO & tracking", prefix: "/permission/seo" },
  { href: "/permission/push", label: "PWA & push", prefix: "/permission/push" },
  { href: "/permission/users", label: "Users", prefix: "/permission/users" },
] as const;

function isActive(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function CmsNav({ showAdminLinks }: { showAdminLinks: boolean }) {
  const pathname = usePathname() ?? "";

  return (
    <nav className="permission-cms-nav">
      {nav.map((item) => {
        if (
          (item.href === "/permission/settings" ||
            item.href === "/permission/seo" ||
            item.href === "/permission/push" ||
            item.href === "/permission/mailing-list" ||
            item.href === "/permission/users") &&
          !showAdminLinks
        ) {
          return null;
        }
        const active = isActive(pathname, item.prefix);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}