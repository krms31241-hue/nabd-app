import type { AppSection, Creator, ReelPost, UserProfile } from '../types/social';

export interface SeoMetaInput {
  title: string;
  description: string;
  urlPath?: string;
}

const DEFAULT_TITLE = 'نبض | Nabd — منصة الفيديو والتواصل الاجتماعي';
const DEFAULT_DESCRIPTION =
  'منصة نبض للتواصل الاجتماعي ومقاطع الفيديو القصيرة والقصص التفاعلية واقتصاد المبدعين 70/30 من الصافي.';

function setMetaTag(selector: string, attrName: 'name' | 'property', key: string, value: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

export function applySeoMeta({ title, description, urlPath }: SeoMetaInput): void {
  if (typeof document === 'undefined') return;
  const cleanTitle = title.trim().slice(0, 120) || DEFAULT_TITLE;
  const cleanDesc = description.trim().slice(0, 220) || DEFAULT_DESCRIPTION;

  document.title = cleanTitle;
  setMetaTag('meta[name="description"]', 'name', 'description', cleanDesc);
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', cleanTitle);
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', cleanDesc);
  setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', cleanTitle);
  setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', cleanDesc);

  if (typeof window !== 'undefined') {
    const shareUrl = urlPath
      ? `${window.location.origin}${urlPath}`
      : `${window.location.origin}${window.location.pathname}`;
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', shareUrl);
  }
}

export function getSeoMetaForView(params: {
  section: AppSection;
  activePost?: ReelPost | null;
  activeCreator?: Creator | UserProfile | null;
}): SeoMetaInput {
  if (params.section === 'feed' && params.activePost) {
    const handle = params.activeCreator ? `@${params.activeCreator.handle}` : 'Nabd';
    return {
      title: `${params.activePost.caption.slice(0, 60)} — ${handle} | نبض Nabd`,
      description: `${params.activePost.caption.slice(0, 140)} · ${params.activePost.category} · نبض`,
      urlPath: `/?reel=${encodeURIComponent(params.activePost.id)}`,
    };
  }
  if (params.section === 'profile' && params.activeCreator) {
    return {
      title: `${params.activeCreator.name} (@${params.activeCreator.handle}) | نبض Nabd`,
      description: params.activeCreator.bio || DEFAULT_DESCRIPTION,
      urlPath: `/?creator=${encodeURIComponent(params.activeCreator.handle)}`,
    };
  }
  const sectionTitles: Partial<Record<AppSection, string>> = {
    explore: 'استكشف الترندات | نبض Nabd',
    live: 'البث المباشر LIVE | نبض Nabd',
    studio: 'استوديو المبدعين | نبض Nabd',
    clubs: 'نوادي المبدعين | نبض Nabd',
    inbox: 'الرسائل والإشعارات | نبض Nabd',
    balance: 'الرصيد والمحفظة 70/30 | نبض Nabd',
    promote: 'نظام الترويج | نبض Nabd',
    activity: 'مركز الأنشطة | نبض Nabd',
    policies: 'السياسات والأمان والخصوصية | نبض Nabd',
    support: 'تواصل مع الدعم | نبض Nabd',
    admin: 'لوحة الإدارة | نبض Nabd',
  };
  return {
    title: sectionTitles[params.section] ?? DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  };
}
