"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { withBase } from "@/lib/site";

/**
 * Single-page reader build (NEXT_PUBLIC_READ_SHELL=1, used for Azure Static Web Apps).
 *
 * Instead of pre-rendering every chapter of every version (7,000+ pages),
 * the host rewrites /read/* to one shell page (/read/index.html) that loads
 * chapter text from /data/processed in the browser. Moving between chapters
 * updates the URL with the History API and re-renders, without a page load.
 */

export const READ_NAV_EVENT = "lw:read-navigate";

export function isReadShell() {
  return process.env.NEXT_PUBLIC_READ_SHELL === "1";
}

/** Strip the basePath (if any) from a pathname. */
export function stripBase(pathname: string) {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  if (base && (pathname === base || pathname.startsWith(`${base}/`))) {
    return pathname.slice(base.length) || "/";
  }
  return pathname;
}

/** Change the reader URL in place and tell the shell to load it. */
export function shellNavigate(href: string, replace = false) {
  const url = withBase(href);
  if (replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
  window.dispatchEvent(new Event(READ_NAV_EVENT));
}

/**
 * Drop-in for useRouter() in reader components: in the single-page reader
 * build, /read/... destinations stay inside the shell.
 */
export function useReadRouter() {
  const router = useRouter();
  return useMemo(() => {
    if (!isReadShell()) return router;
    return {
      ...router,
      push(href: string) {
        if (href.startsWith("/read/")) shellNavigate(href);
        else router.push(href);
      },
      replace(href: string) {
        if (href.startsWith("/read/")) shellNavigate(href, true);
        else router.replace(href);
      },
    };
  }, [router]);
}
