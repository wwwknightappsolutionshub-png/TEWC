"use client";

import { logoutAction } from "@/app/actions/auth";

function IconLogout() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5M21 12H9" />
    </svg>
  );
}

export function CmsLogoutButton() {
  return (
    <form className="permission-cms-logout" action={logoutAction}>
      <button type="submit" title="Log out" aria-label="Log out">
        <IconLogout />
        <span className="permission-cms-logout-label">Log out</span>
      </button>
    </form>
  );
}