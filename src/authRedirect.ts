export function accountEmailRedirect(pageUrl: string, slot?: string): string {
  const url = new URL(pageUrl);
  url.search = ''; url.hash = '';
  if (slot) url.searchParams.set('auth_account', slot);
  return url.href;
}
