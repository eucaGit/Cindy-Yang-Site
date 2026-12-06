// Pure URL-driven bilingual path helpers: `/` is always EN, `/zh/` is ZH.
export type Lang = 'en' | 'zh';

const ZH_PREFIX_RE = /^\/zh(\/|$)/;
const ANY_ZH_PREFIX_RE = /^\/(zh)(\/|$)/i;

export function langFromPath(pathname: string): Lang {
  return ZH_PREFIX_RE.test(pathname || '/') ? 'zh' : 'en';
}

export function normalizeZhRedirect(pathname: string, search = '', hash = ''): string | null {
  const m = (pathname || '').match(ANY_ZH_PREFIX_RE);
  if (!m) return null;
  if (m[1] === 'zh') return null;
  const rest = pathname.slice(3);
  const normalized = rest ? `/zh${rest}` : '/zh/';
  return `${normalized}${search}${hash}`;
}

export function stripLangPrefix(pathname: string): string {
  const clean = pathname || '/';
  const m = clean.match(ANY_ZH_PREFIX_RE);
  if (!m) return clean.startsWith('/') ? clean : `/${clean}`;
  const rest = clean.slice(3);
  return rest ? (rest.startsWith('/') ? rest : `/${rest}`) : '/';
}

export function langPath(path: string, lang: Lang): string {
  const s = path || '/';
  const hashIdx = s.indexOf('#');
  const beforeHash = hashIdx >= 0 ? s.slice(0, hashIdx) : s;
  const hash = hashIdx >= 0 ? s.slice(hashIdx) : '';
  const qIdx = beforeHash.indexOf('?');
  const rawPath = qIdx >= 0 ? beforeHash.slice(0, qIdx) : beforeHash;
  const search = qIdx >= 0 ? beforeHash.slice(qIdx) : '';

  const base = stripLangPrefix(rawPath || '/');
  if (lang === 'en') return `${base}${search}${hash}`;
  const zhBase = base === '/' ? '/zh/' : `/zh${base}`;
  return `${zhBase}${search}${hash}`;
}

export function swapLangPath(pathname: string, target: Lang, search = '', hash = ''): string {
  return `${langPath(pathname, target)}${search}${hash}`;
}
