export function shareBase(site, base) {
  if (!site) return '';
  return new URL(base || '/', site.replace(/\/?$/, '/')).href;
}
