/**
 * Hostname-based multi-tenant resolver for UPRF Nepal.
 *
 * Production (after DNS is connected on Firebase Hosting):
 *   uprfnepal.org / www.uprfnepal.org      -> { mode: 'hub' }
 *   cms.uprfnepal.org                      -> { mode: 'cms' }
 *   meterbyaj.uprfnepal.org                -> { mode: 'org', subdomain: 'meterbyaj' }
 *   bittiya.uprfnepal.org                  -> { mode: 'org', subdomain: 'bittiya' }
 *   bhumi.uprfnepal.org                    -> { mode: 'org', subdomain: 'bhumi' }
 *   peoplesforce.uprfnepal.org             -> { mode: 'org', subdomain: 'peoplesforce' }
 *   <any-future-org>.uprfnepal.org         -> { mode: 'org', subdomain: '<any-future-org>' }
 *
 * Preview / dev hosts (localhost, *.run.app, *.web.app, *.firebaseapp.com):
 *   Supports `?tenant=<subdomain>` (e.g. `?tenant=meterbyaj`, `?tenant=cms`)
 *   and path `/org/<subdomain>` so every portal can be tested live before DNS setup.
 */

export const PRIMARY_ROOT_DOMAIN = 'uprfnepal.org';

export type ResolvedTenant =
  | { mode: 'hub'; subdomain: null; isPreviewHost: boolean }
  | { mode: 'cms'; subdomain: 'cms'; isPreviewHost: boolean }
  | { mode: 'org'; subdomain: string; isPreviewHost: boolean };

function isPreviewHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (!host) return true;
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local')) {
    return true;
  }
  if (
    host.endsWith('.run.app') ||
    host.endsWith('.web.app') ||
    host.endsWith('.firebaseapp.com') ||
    host.endsWith('.pages.dev')
  ) {
    return true;
  }
  if (host !== PRIMARY_ROOT_DOMAIN && !host.endsWith(`.${PRIMARY_ROOT_DOMAIN}`)) {
    return true;
  }
  return false;
}

export function sanitizeSubdomain(raw: string | null | undefined): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function resolveTenantFromLocation(loc?: Location): ResolvedTenant {
  const locationObj =
    loc ?? (typeof window !== 'undefined' ? window.location : undefined);
  if (!locationObj) {
    return { mode: 'hub', subdomain: null, isPreviewHost: true };
  }

  const host = (locationObj.hostname || '').toLowerCase();
  const isPreviewHost = isPreviewHostname(host);

  // 1) Real custom subdomain resolution on production domain
  if (host.endsWith(`.${PRIMARY_ROOT_DOMAIN}`)) {
    const sub = sanitizeSubdomain(host.slice(0, -(`.${PRIMARY_ROOT_DOMAIN}`).length));
    if (!sub || sub === 'www') {
      return { mode: 'hub', subdomain: null, isPreviewHost: false };
    }
    if (sub === 'cms' || sub === 'admin') {
      return { mode: 'cms', subdomain: 'cms', isPreviewHost: false };
    }
    return { mode: 'org', subdomain: sub, isPreviewHost: false };
  }

  if (host === PRIMARY_ROOT_DOMAIN) {
    return { mode: 'hub', subdomain: null, isPreviewHost: false };
  }

  // 2) Preview/dev host query parameter `?tenant=...`
  try {
    const params = new URLSearchParams(locationObj.search || '');
    const tenantParam = sanitizeSubdomain(params.get('tenant'));
    if (tenantParam) {
      if (tenantParam === 'hub' || tenantParam === 'main' || tenantParam === 'www') {
        return { mode: 'hub', subdomain: null, isPreviewHost };
      }
      if (tenantParam === 'cms' || tenantParam === 'admin') {
        return { mode: 'cms', subdomain: 'cms', isPreviewHost };
      }
      return { mode: 'org', subdomain: tenantParam, isPreviewHost };
    }
  } catch {
    // ignore malformed query string
  }

  // 3) Preview path fallback `/org/<subdomain>`
  const path = locationObj.pathname || '/';
  const orgMatch = path.match(/^\/org\/([a-zA-Z0-9-]+)(?:\/|$)/);
  if (orgMatch?.[1]) {
    return {
      mode: 'org',
      subdomain: sanitizeSubdomain(orgMatch[1]),
      isPreviewHost,
    };
  }

  return { mode: 'hub', subdomain: null, isPreviewHost };
}

export function isPreviewDeployment(): boolean {
  if (typeof window === 'undefined') return true;
  return isPreviewHostname(window.location.hostname);
}

/**
 * Generates the canonical URL for any portal (`hub`, `cms`, or an org subdomain).
 * Uses real `https://<sub>.uprfnepal.org` in production and `?tenant=<sub>` on preview hosts.
 */
export function buildPortalUrl(
  target: 'hub' | 'cms' | string,
  subPath = '/'
): string {
  const normalizedPath = subPath.startsWith('/') ? subPath : `/${subPath}`;
  if (typeof window === 'undefined') {
    if (target === 'hub') return `https://${PRIMARY_ROOT_DOMAIN}${normalizedPath}`;
    return `https://${sanitizeSubdomain(target)}.${PRIMARY_ROOT_DOMAIN}${normalizedPath}`;
  }

  const host = (window.location.hostname || '').toLowerCase();
  const isProd = host === PRIMARY_ROOT_DOMAIN || host.endsWith(`.${PRIMARY_ROOT_DOMAIN}`);

  if (isProd) {
    if (target === 'hub') {
      return `https://${PRIMARY_ROOT_DOMAIN}${normalizedPath}`;
    }
    return `https://${sanitizeSubdomain(target)}.${PRIMARY_ROOT_DOMAIN}${normalizedPath}`;
  }

  if (target === 'hub') {
    return `${normalizedPath}`;
  }
  const sep = normalizedPath.includes('?') ? '&' : '?';
  return `${normalizedPath}${sep}tenant=${encodeURIComponent(sanitizeSubdomain(target))}`;
}

export function getDisplaySubdomain(subdomain: string): string {
  const clean = sanitizeSubdomain(subdomain);
  return clean ? `${clean}.${PRIMARY_ROOT_DOMAIN}` : PRIMARY_ROOT_DOMAIN;
}
