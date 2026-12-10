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

/**
 * Merges saved CMS content over the defaults, keeping every section
 * type-safe even when an older `publicSiteContent/published` document (or a
 * hand-edited draft) omits the newer fields.
 */
function normalizeContent(
  content: Partial<PublicSiteContent> | null | undefined
): PublicSiteContent {
  if (!content) return DEFAULT_PUBLIC_SITE_CONTENT;
  return {
    homepage:
      content.homepage && typeof content.homepage === 'object'
        ? { ...HOMEPAGE_CONTENT, ...content.homepage }
        : DEFAULT_PUBLIC_SITE_CONTENT.homepage,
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
