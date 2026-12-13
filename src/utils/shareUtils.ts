export const VALID_APP_PAGES = [
  'home',
  'about',
  'services',
  'service',
  'workflow',
  'suppliers',
  'contact',
  'quote',
  'track',
  'verify',
  'privacy',
  'admin',
] as const;

export type AppPageId = (typeof VALID_APP_PAGES)[number];

export interface ParsedRouteState {
  page: AppPageId;
  serviceId?: string;
  ref?: string;
  doc?: string;
}

export function isValidAppPage(val: string | null | undefined): val is AppPageId {
  if (!val) return false;
  return (VALID_APP_PAGES as readonly string[]).includes(val);
}

export function parseNavigationParams(search: string): ParsedRouteState {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const rawPage = params.get('page');
  const page: AppPageId = isValidAppPage(rawPage) ? rawPage : 'home';

  const rawService = params.get('service')?.trim();
  const rawRef = params.get('ref')?.trim();
  const rawDoc = params.get('doc')?.trim();

  return {
    page,
    serviceId: rawService ? rawService.slice(0, 80) : undefined,
    ref: rawRef ? rawRef.slice(0, 60) : undefined,
    ...(rawDoc ? { doc: rawDoc.slice(0, 60) } : {}),
  };
}

export function buildShareUrl(
  route: { page?: string; service?: string; ref?: string; doc?: string },
  baseHref = 'https://flowlines.pro/'
): string {
  const url = new URL(baseHref);
  url.search = '';

  const page = route.page && isValidAppPage(route.page) ? route.page : 'home';
  if (page !== 'home') {
    url.searchParams.set('page', page);
  }
  if (route.service && route.service !== 'custom') {
    url.searchParams.set('service', route.service);
  }
  if (route.ref) {
    url.searchParams.set('ref', route.ref.trim());
  }
  if (route.doc) {
    url.searchParams.set('doc', route.doc.trim());
  }

  return url.toString();
}

export async function copyTextWithFallback(text: string): Promise<boolean> {
  if (!text) return false;

  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Blocked in restricted iframe permissions; proceed to execCommand fallback
    }
  }

  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return Boolean(copied);
  } catch {
    return false;
  }
}

export async function shareOrCopyUrl(options: {
  title: string;
  text?: string;
  url: string;
}): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && typeof (navigator as any).share === 'function') {
    try {
      await (navigator as any).share({
        title: options.title,
        text: options.text || options.title,
        url: options.url,
      });
      return 'shared';
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        return 'failed';
      }
      // Fall back to clipboard copy on permission/unsupported iframe errors
    }
  }

  const copied = await copyTextWithFallback(options.url);
  return copied ? 'copied' : 'failed';
}
