const raw = import.meta.env.BASE_URL ?? "/";

/** Base path without trailing slash, e.g. '' or '/brew-me-app-lit' */
export const BASE_PATH = raw.endsWith("/") ? raw.slice(0, -1) : raw;

/** Prefix a path with the configured base, e.g. '/calculate' -> '/brew-me-app-lit/calculate'. Idempotent. */
export const withBase = (path: string): string => {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (BASE_PATH && (normalized === BASE_PATH || normalized.startsWith(`${BASE_PATH}/`))) {
    return normalized;
  }
  return `${BASE_PATH}${normalized}`;
};

const EXTERNAL_HREF_RE = /^(?:https?:\/\/|mailto:|tel:|#)/i;

/** Resolves an app href against `BASE_PATH`, leaving empty or external/hash URLs unchanged. */
export const resolveAppHref = (href: string): string => {
  if (!href || EXTERNAL_HREF_RE.test(href)) return href;
  return withBase(href);
};
