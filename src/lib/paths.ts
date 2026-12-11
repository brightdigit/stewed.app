// Small, pure URL helpers shared by Nav, Footer, BaseHead and the layouts.

/** `/help/icloud/` → `/help/icloud`; `/` stays `/`. Drops `index.html`. */
export function normalizePath(pathname: string): string {
  const path = pathname.replace(/index\.html$/, '').replace(/\/+$/, '');
  return path === '' ? '/' : path;
}

/**
 * How a nav link relates to the current page: `'page'` when it is the page,
 * `'section'` when the page is inside it (e.g. /help/icloud under /help), else null.
 */
export function linkState(currentPathname: string, href: string): 'page' | 'section' | null {
  const current = normalizePath(currentPathname);
  const target = normalizePath(href);
  if (current === target) return 'page';
  if (target !== '/' && current.startsWith(`${target}/`)) return 'section';
  return null;
}

/**
 * The canonical URL for a page: `siteUrl` + the trailing-slash form GitHub Pages
 * serves (`/help/icloud/`). File-like paths (`/404.html`, `/appcast.xml`) are kept.
 */
export function canonicalUrl(siteUrl: string, pathname: string): string {
  const base = siteUrl.replace(/\/+$/, '');
  if (/\.[a-z0-9]+$/i.test(pathname)) return `${base}${pathname}`;
  const path = normalizePath(pathname);
  return path === '/' ? `${base}/` : `${base}${path}/`;
}
