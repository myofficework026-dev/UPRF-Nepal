import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { HOMEPAGE_CONTENT } from '../data/homepageContent';
import { CONSTITUENT_ORGANIZATIONS } from '../data/organizationsContent';
import {
  DISTRICT_DIRECTORY,
  GALLERY_ITEMS,
  IDEOLOGY_CONTENT,
  SITE_PUBLICATIONS,
} from '../data/publicContent';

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
function normalizeContent(
  content: Partial<PublicSiteContent> | null | undefined
): PublicSiteContent {
  if (!content) return DEFAULT_PUBLIC_SITE_CONTENT;
  const mergedHomepage =
    content.homepage && typeof content.homepage === 'object'
      ? { ...HOMEPAGE_CONTENT, ...content.homepage }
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
    ...(usesLegacyAboutImage && mergedHomepage.organization
      ? {
          organization: {
            ...mergedHomepage.organization,
            aboutImageSrc: HOMEPAGE_CONTENT.organization.aboutImageSrc,
            aboutImageAlt: HOMEPAGE_CONTENT.organization.aboutImageAlt,
          },
        }
      : {}),
  };

  return {
    homepage,
    organizations:
      Array.isArray(content.organizations) && content.organizations.length === 4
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
      content.organizations.length !== 4
    ) {
      return DEFAULT_PUBLIC_SITE_CONTENT;
    }

    return normalizeContent(content);
  } catch (error) {
    console.error('Public website content load failed:', error);
    return DEFAULT_PUBLIC_SITE_CONTENT;
  }
}
