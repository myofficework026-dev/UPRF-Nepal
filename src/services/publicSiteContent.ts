import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { HOMEPAGE_CONTENT } from '../data/homepageContent';
import { CONSTITUENT_ORGANIZATIONS } from '../data/organizationsContent';
import {
  DEFAULT_LEADERS,
  DISTRICT_DIRECTORY,
  GALLERY_ITEMS,
  IDEOLOGY_CONTENT,
  SITE_PUBLICATIONS,
  type LeaderProfile,
  type NepalProvince,
} from '../data/publicContent';
import {
  DEFAULT_SITE_THEME,
  normalizeSiteTheme,
  type SiteThemeConfig,
} from '../data/siteTheme';
import {
  MOVEMENTS_POSTERS,
  type MovementPoster,
} from '../components/MovementsPosterStack';
import {
  socialLinks as DEFAULT_HEADER_SOCIAL_LINKS,
  type SocialLinkItem,
} from '../components/SocialFollowBar';
import { resolveCmsMediaBatch, sanitizeSafeUrl } from './cmsMedia';

export type { LeaderProfile, MovementPoster, SocialLinkItem };

export type PublicPost = {
  id: string;
  title: string;
  summary: string;
  body: string;
  category: 'news' | 'notice' | 'press_release' | 'event';
  imageUrl: string;
  status: 'draft' | 'published';
  /** Curated social-media provenance (shown as a source badge on the card). */
  sourceLabel?: string;
  sourceUrl?: string;
  /** Editorial flags managed in the Website CMS. */
  featured?: boolean;
  popular?: boolean;
  /** ISO date (YYYY-MM-DD) for `event` posts; drives the event calendar. */
  eventDate?: string;
  createdAt?: string;
};

export type PublicPage = {
  id: string;
  title: string;
  slug: string;
  body: string;
  status: 'draft' | 'published';
};

export type PublicSiteContent = {
  homepage: typeof HOMEPAGE_CONTENT;
  organizations: typeof CONSTITUENT_ORGANIZATIONS;
  posts: PublicPost[];
  pages: PublicPage[];
  publications: typeof SITE_PUBLICATIONS;
  gallery: typeof GALLERY_ITEMS;
  directory: typeof DISTRICT_DIRECTORY;
  ideology: typeof IDEOLOGY_CONTENT;
  leaders: LeaderProfile[];
  movementPosters: MovementPoster[];
  headerSocialLinks: SocialLinkItem[];
  theme: SiteThemeConfig;
};

export const DEFAULT_PUBLIC_SITE_CONTENT: PublicSiteContent = {
  homepage: HOMEPAGE_CONTENT,
  organizations: CONSTITUENT_ORGANIZATIONS,
  posts: [],
  pages: [],
  publications: SITE_PUBLICATIONS,
  gallery: GALLERY_ITEMS,
  directory: DISTRICT_DIRECTORY,
  ideology: IDEOLOGY_CONTENT,
  leaders: DEFAULT_LEADERS,
  movementPosters: MOVEMENTS_POSTERS,
  headerSocialLinks: DEFAULT_HEADER_SOCIAL_LINKS.map((item) => ({
    ...item,
    enabled: true,
  })),
  theme: DEFAULT_SITE_THEME,
};

const LEGACY_ABOUT_PARAGRAPH_SETS: string[][] = [
  [
    'संयुक्त जनअधिकार मोर्चा, नेपाल (UPRF Nepal) नेपालका आर्थिक, सामाजिक तथा राजनीतिक संघर्षहरूलाई एकीकृत गर्दै श्रमजीवी जनताको अधिकार, न्याय र मुक्ति सुनिश्चित गर्ने उद्देश्यले गठित संगठन हो।',
    'समाजमा विद्यमान वर्गीय शोषण, अन्यायपूर्ण ऋण र भूमिहीनता जस्ता समस्याहरूलाई अलग–अलग होइन, साझा वर्गीय मुद्दाको रूपमा सम्बोधन गर्दै यस संगठनले वैचारिक तथा संगठनात्मक नेतृत्व प्रदान गर्ने लक्ष्य राख्दछ।',
  ],
  [
    'संयुक्त जनअधिकार मोर्चा, नेपाल (UPRF Nepal) देशभर सञ्चालित आर्थिक, सामाजिक तथा राजनीतिक संघर्षहरूलाई एकीकृत गर्दै श्रमजीवी, किसान, मजदुर र उत्पीडित जनताको अधिकार, सामाजिक न्याय तथा वर्गीय मुक्ति सुनिश्चित गर्ने उद्देश्यले स्थापित एक साझा जनमोर्चा हो।',
    'समाजमा विद्यमान वर्गीय शोषण, अन्यायपूर्ण ऋण तथा भूमिहीनताजस्ता समस्याहरूलाई छुट्टाछुट्टै नभई साझा वर्गीय मुद्दाका रूपमा सम्बोधन गर्दै मोर्चाले वैचारिक र संगठनात्मक नेतृत्व प्रदान गर्ने लक्ष्य राखेको छ। यो आधिकारिक वेबसाइट संगठनका नीति, उद्देश्य, अभियान, प्रकाशन, सम्बद्ध जनसंगठनहरू तथा जनसम्पर्कसम्बन्धी प्रमाणित जानकारी सर्वसाधारणसमक्ष पुर्‍याउने औपचारिक डिजिटल माध्यम हो।',
  ],
];

/**
 * Merges saved CMS content over the defaults, keeping every section
 * type-safe even when an older `publicSiteContent/published` document (or a
 * hand-edited draft) omits the newer fields.
 */
export function normalizePublicSiteContent(
  content: Partial<PublicSiteContent> | null | undefined
): PublicSiteContent {
  if (!content) return DEFAULT_PUBLIC_SITE_CONTENT;
  const mergedHomepage =
    content.homepage && typeof content.homepage === 'object'
      ? {
          ...HOMEPAGE_CONTENT,
          ...content.homepage,
          organization: {
            ...HOMEPAGE_CONTENT.organization,
            ...(content.homepage.organization ?? {}),
          },
          hero: {
            ...HOMEPAGE_CONTENT.hero,
            ...(content.homepage.hero ?? {}),
          },
          about: {
            ...HOMEPAGE_CONTENT.about,
            ...(content.homepage.about ?? {}),
          },
          objectives: {
            ...HOMEPAGE_CONTENT.objectives,
            ...(content.homepage.objectives ?? {}),
          },
          activities: {
            ...HOMEPAGE_CONTENT.activities,
            ...(content.homepage.activities ?? {}),
          },
          contact: {
            ...HOMEPAGE_CONTENT.contact,
            ...(content.homepage.contact ?? {}),
          },
          footer: {
            ...HOMEPAGE_CONTENT.footer,
            ...(content.homepage.footer ?? {}),
          },
        }
      : DEFAULT_PUBLIC_SITE_CONTENT.homepage;

  const savedParagraphs = mergedHomepage.about?.paragraphs;
  const usesLegacyAbout =
    Array.isArray(savedParagraphs) &&
    LEGACY_ABOUT_PARAGRAPH_SETS.some(
      (legacySet) =>
        savedParagraphs.length === legacySet.length &&
        savedParagraphs.every((p, idx) => p === legacySet[idx])
    );

  const savedAboutImg = mergedHomepage.organization?.aboutImageSrc;
  const usesLegacyAboutImage =
    !savedAboutImg || savedAboutImg.includes('about_dialogue_assembly');

  const savedHeroImg = mergedHomepage.organization?.heroImageSrc;
  const usesLegacyHeroImage =
    !savedHeroImg || savedHeroImg.includes('hero_nepal_solidarity');

  const homepage = {
    ...mergedHomepage,
    ...(usesLegacyAbout
      ? {
          about: {
            ...mergedHomepage.about,
            paragraphs: HOMEPAGE_CONTENT.about.paragraphs,
          },
        }
      : {}),
    ...((usesLegacyAboutImage || usesLegacyHeroImage) &&
    mergedHomepage.organization
      ? {
          organization: {
            ...mergedHomepage.organization,
            ...(usesLegacyAboutImage
              ? {
                  aboutImageSrc: HOMEPAGE_CONTENT.organization.aboutImageSrc,
                  aboutImageAlt: HOMEPAGE_CONTENT.organization.aboutImageAlt,
                }
              : {}),
            ...(usesLegacyHeroImage
              ? {
                  heroImageSrc: HOMEPAGE_CONTENT.organization.heroImageSrc,
                  heroImageAlt: HOMEPAGE_CONTENT.organization.heroImageAlt,
                }
              : {}),
          },
        }
      : {}),
  };

  return {
    homepage,
    organizations:
      Array.isArray(content.organizations) && content.organizations.length > 0
        ? content.organizations
        : DEFAULT_PUBLIC_SITE_CONTENT.organizations,
    posts: Array.isArray(content.posts)
      ? content.posts.map((post) => ({
          ...post,
          status: post.status === 'published' ? 'published' : 'draft',
        }))
      : [],
    pages: Array.isArray(content.pages)
      ? content.pages.map((page) => ({
          ...page,
          status: page.status === 'published' ? 'published' : 'draft',
        }))
      : [],
    publications: Array.isArray(content.publications)
      ? content.publications
      : DEFAULT_PUBLIC_SITE_CONTENT.publications,
    gallery: Array.isArray(content.gallery)
      ? content.gallery
      : DEFAULT_PUBLIC_SITE_CONTENT.gallery,
    directory: Array.isArray(content.directory)
      ? content.directory
      : DEFAULT_PUBLIC_SITE_CONTENT.directory,
    ideology:
      content.ideology && typeof content.ideology === 'object'
        ? { ...IDEOLOGY_CONTENT, ...content.ideology }
        : DEFAULT_PUBLIC_SITE_CONTENT.ideology,
    leaders: Array.isArray(content.leaders)
      ? content.leaders
          .filter((item): item is LeaderProfile => Boolean(item && typeof item === 'object'))
          .map((leader, idx) => ({
            id: typeof leader.id === 'string' && leader.id.trim() ? leader.id.trim() : `leader-${idx + 1}`,
            name: String(leader.name ?? '').trim(),
            nameEn: String(leader.nameEn ?? '').trim(),
            role: String(leader.role ?? '').trim(),
            committee: String(leader.committee ?? '').trim(),
            district: String(leader.district ?? '').trim(),
            province: (leader.province ?? '') as NepalProvince | '',
            bio: String(leader.bio ?? '').trim(),
            photoUrl: String(leader.photoUrl ?? '').trim(),
            phone: String(leader.phone ?? '').trim(),
            email: String(leader.email ?? '').trim(),
            socialUrl: String(leader.socialUrl ?? '').trim(),
            featured: Boolean(leader.featured),
            order: typeof leader.order === 'number' && Number.isFinite(leader.order) ? leader.order : idx + 1,
          }))
          .filter((leader) => leader.name.length > 0)
          .sort((a, b) => a.order - b.order)
      : DEFAULT_PUBLIC_SITE_CONTENT.leaders,
    movementPosters: Array.isArray(content.movementPosters)
      ? content.movementPosters
          .filter(
            (item): item is MovementPoster =>
              Boolean(item && typeof item === 'object')
          )
          .map((poster, idx) => ({
            id:
              typeof poster.id === 'string' && poster.id.trim()
                ? poster.id.trim()
                : `poster-${idx + 1}`,
            category: String(poster.category ?? '').trim(),
            categoryNe: String(poster.categoryNe ?? '').trim(),
            title: String(poster.title ?? '').trim(),
            titleNe: String(poster.titleNe ?? '').trim(),
            summary: String(poster.summary ?? '').trim(),
            summaryNe: String(poster.summaryNe ?? '').trim(),
            demand: String(poster.demand ?? '').trim(),
            demandNe: String(poster.demandNe ?? '').trim(),
            imageUrl: String(poster.imageUrl ?? '').trim(),
            imageAlt: String(poster.imageAlt ?? '').trim(),
            accentColor:
              typeof poster.accentColor === 'string' &&
              poster.accentColor.trim()
                ? poster.accentColor.trim()
                : '#B3140A',
            targetSlug: String(poster.targetSlug ?? '').trim(),
          }))
          .filter((poster) => poster.title.length > 0 || poster.titleNe.length > 0)
      : DEFAULT_PUBLIC_SITE_CONTENT.movementPosters,
    headerSocialLinks: Array.isArray(content.headerSocialLinks)
      ? DEFAULT_HEADER_SOCIAL_LINKS.map((base) => {
          const saved = content.headerSocialLinks?.find(
            (item) => item && item.id === base.id
          );
          if (!saved) return { ...base, enabled: true };
          const rawUrl = String(saved.url ?? '').trim();
          const url =
            base.id === 'facebook' &&
            (!rawUrl || rawUrl === 'https://www.facebook.com/UPRFNepalOfficial')
              ? base.url
              : rawUrl;
          return {
            id: base.id,
            name: base.name,
            hoverColor: base.hoverColor,
            url,
            enabled: saved.enabled !== false,
          };
        })
      : DEFAULT_PUBLIC_SITE_CONTENT.headerSocialLinks,
    theme: normalizeSiteTheme(content.theme),
  };
}

export async function resolveCmsMediaInContent(
  content: PublicSiteContent
): Promise<PublicSiteContent> {
  const urls: string[] = [
    content.homepage.organization.logoSrc,
    content.homepage.organization.heroImageSrc,
    content.homepage.organization.aboutImageSrc,
    content.homepage.organization.activitiesImageSrc,
    ...content.organizations.map((o) => o.bannerImageSrc),
    ...content.posts.map((p) => p.imageUrl),
    ...content.gallery.map((g) => g.src),
    ...content.leaders.map((l) => l.photoUrl),
    ...content.movementPosters.map((p) => p.imageUrl),
  ];

  const resolvedMap = await resolveCmsMediaBatch(urls);
  const pickUrl = (raw: string, fallback = ''): string => {
    const safe = sanitizeSafeUrl(raw, fallback);
    if (!safe) return fallback;
    return resolvedMap.get(safe) ?? safe;
  };

  return {
    ...content,
    homepage: {
      ...content.homepage,
      organization: {
        ...content.homepage.organization,
        logoSrc: pickUrl(
          content.homepage.organization.logoSrc,
          HOMEPAGE_CONTENT.organization.logoSrc
        ),
        heroImageSrc: pickUrl(
          content.homepage.organization.heroImageSrc,
          HOMEPAGE_CONTENT.organization.heroImageSrc
        ),
        aboutImageSrc: pickUrl(
          content.homepage.organization.aboutImageSrc,
          HOMEPAGE_CONTENT.organization.aboutImageSrc
        ),
        activitiesImageSrc: pickUrl(
          content.homepage.organization.activitiesImageSrc,
          HOMEPAGE_CONTENT.organization.activitiesImageSrc
        ),
      },
      contact: {
        ...content.homepage.contact,
        socialLinks: Array.isArray(content.homepage.contact.socialLinks)
          ? content.homepage.contact.socialLinks.map((soc) => ({
              ...soc,
              href: soc.href ? sanitizeSafeUrl(soc.href, '') : soc.href,
            }))
          : HOMEPAGE_CONTENT.contact.socialLinks,
      },
    },
    organizations: content.organizations.map((org, idx) => ({
      ...org,
      bannerImageSrc: pickUrl(
        org.bannerImageSrc,
        CONSTITUENT_ORGANIZATIONS[idx]?.bannerImageSrc || org.bannerImageSrc
      ),
      facebookUrl: sanitizeSafeUrl(org.facebookUrl, org.facebookUrl),
    })),
    posts: content.posts.map((p) => ({
      ...p,
      imageUrl: pickUrl(p.imageUrl, ''),
      sourceUrl: p.sourceUrl ? sanitizeSafeUrl(p.sourceUrl, '') : p.sourceUrl,
    })),
    gallery: content.gallery.map((g) => ({
      ...g,
      src: pickUrl(g.src, ''),
    })),
    leaders: content.leaders.map((l) => ({
      ...l,
      photoUrl: pickUrl(l.photoUrl, ''),
      socialUrl: l.socialUrl ? sanitizeSafeUrl(l.socialUrl, '') : '',
    })),
    movementPosters: content.movementPosters.map((p) => ({
      ...p,
      imageUrl: pickUrl(p.imageUrl, ''),
    })),
    headerSocialLinks: content.headerSocialLinks.map((s) => ({
      ...s,
      url: s.url ? sanitizeSafeUrl(s.url, '') : '',
    })),
  };
}

export async function getPublicSiteContent(): Promise<PublicSiteContent> {
  try {
    const snapshot = await getDoc(
      doc(db, 'publicSiteContent', 'published')
    );

    if (!snapshot.exists() || snapshot.data().status !== 'published') {
      return DEFAULT_PUBLIC_SITE_CONTENT;
    }

    const content = snapshot.data().content;

    if (
      !content ||
      !content.homepage ||
      !Array.isArray(content.organizations) ||
      content.organizations.length === 0
    ) {
      return DEFAULT_PUBLIC_SITE_CONTENT;
    }

    const normalized = normalizePublicSiteContent(content);
    return await resolveCmsMediaInContent(normalized);
  } catch (error) {
    console.error('Public website content load failed:', error);
    return DEFAULT_PUBLIC_SITE_CONTENT;
  }
}
