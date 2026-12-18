// GitHub Pages serves the site from /<repo>/, so plain <a> links need that prefix.
// next/navigation adds it by itself: pass router.push the route without it.
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const withBase = (href: string) => (href.startsWith("/") ? BASE + href : href);

/** A pathname as a bare route: no base path, no trailing slash. */
export function toRoute(pathname: string) {
  const p = BASE && pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname;
  return p.replace(/\/+$/, "") || "/";
}
