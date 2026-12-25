import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Globe,
  Images,
  Landmark,
  Mail,
  MapPin,
  Megaphone,
  Phone,
  ScrollText,
  Share2,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { HOMEPAGE_CONTENT, type ActivityCategory } from '../data/homepageContent';
import { sanitizeSafeUrl } from '../services/cmsMedia';
import {
  DEFAULT_PUBLIC_SITE_CONTENT,
  getPublicSiteContent,
  type PublicPost,
} from '../services/publicSiteContent';
import {
  PROVINCE_ORDER,
  type GalleryItem,
  type NepalProvince,
  type PublicationItem,
} from '../data/publicContent';
import {
  SEO_TITLES,
  type PublicLang,
} from '../i18n/publicStrings';
import {
  type OrganizationSlug,
} from '../data/organizationsContent';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useScrollRevealAll } from '../hooks/useScrollReveal';
import { usePublicLang, PublicLangProvider } from './PublicLangContext';
import { CountUp } from './ScrollEffects';
import { EditorialMediaFrame } from './EditorialMediaFrame';
import { PublicSiteShell } from './PublicSiteShell';
import { OrganizationDetailPage } from './OrganizationDetailPage';
import { NewsArticleReader } from './NewsArticleReader';
import { LeadershipSection } from './LeadershipSection';
import { MovementsPosterStack } from './MovementsPosterStack';
import {
  MovementArchiveSection,
  SolidarityCollaborationSection,
} from './hub/ArchiveAndSolidaritySections';
import {
  filterItemsForPortal,
  submitPublicContactToFirestore,
} from '../services/multiTenantStore';
import { buildPortalUrl } from '../services/tenantResolver';
import type { MultiTenantDataset } from '../types/multiTenant';
import {
  BS_MONTHS_EN,
  BS_MONTHS_NE,
  adToBs,
  bsToAd,
  formatDisplayDate,
  getBsMonthDays,
  getSupportedBsYears,
  toDevanagariDigits,
} from '../utils/bsDate';
import {
  AnimatedHeadline,
  ParallaxFrame,
} from './motion/MotionPrimitives';

const organizationCardImages: Record<string, string> = {
  'meter-byaj-andolan': '/images/organizations/meterbyaj.jpg',
  'bittiya-shoshan-andolan': '/images/organizations/financial-exploitation.jpg',
  'bhumi-adhikar-andolan': '/images/organizations/land-rights.jpg',
  'peoples-force-nepal': '/images/organizations/peoples-force.jpg',
};

/** Accent palette per constituent front (kept distinct from the UPRF emblem). */
const ORG_ACCENTS: Record<string, string> = {
  'meter-byaj-andolan': '#B3140A',
  'bittiya-shoshan-andolan': '#1d4ed8',
  'bhumi-adhikar-andolan': '#15803d',
  'peoples-force-nepal': '#7e22ce',
};

/** High-contrast accent shades for text labels inside dark #111317 cards. */
const ORG_ACCENTS_ON_DARK: Record<string, string> = {
  'meter-byaj-andolan': '#f87171',
  'bittiya-shoshan-andolan': '#60a5fa',
  'bhumi-adhikar-andolan': '#4ade80',
  'peoples-force-nepal': '#c084fc',
};

/** Publication type → badge tone. */
const PUBLICATION_TONES: Record<string, string> = {
  manifesto: 'uprf-pub-badge--manifesto',
  report: 'uprf-pub-badge--report',
  pamphlet: 'uprf-pub-badge--pamphlet',
  statement: 'uprf-pub-badge--statement',
};

const MEMBERSHIP_QUEUE_KEY = 'uprfMembershipOfflineQueue';

const META_DESCRIPTIONS: Record<string, Record<PublicLang, string>> = {
  home: {
    ne: 'संयुक्त जनअधिकार मोर्चा, नेपाल (UPRF Nepal) — जनअधिकार, सामाजिक न्याय र श्रमजीवी वर्गको मुक्तिका लागि एकीकृत राजनीतिक अभियान।',
    en: "United People's Rights Front Nepal (UPRF Nepal) — a united political front for people's rights, social justice and working-class liberation.",
  },
  leadership: {
    ne: 'UPRF नेपालका नेता तथा जिम्मेवार पदाधिकारीहरू — नाम, पद, समिति वा जिल्लाअनुसार सजिलै खोज्नुहोस्।',
    en: 'Leaders and representatives of UPRF Nepal — search by name, role, committee or district.',
  },
  ideology: {
    ne: 'UPRF नेपालको वैचारिक आधार — जनअधिकार र मुक्तिको घोषणापत्र, आधारभूत सिद्धान्त र राजनीतिक अभिव्यक्ति।',
    en: 'The ideological foundation of UPRF Nepal — manifesto, core principles and political statements.',
  },
  publications: {
    ne: 'UPRF नेपालका घोषणापत्र, प्रतिवेदन, पुस्तिका र आधिकारिक दस्तावेजहरू।',
    en: 'Manifestos, reports, pamphlets and official documents of UPRF Nepal.',
  },
  'public-updates': {
    ne: 'UPRF नेपालका समाचार, सूचना, प्रेस विज्ञप्ति र कार्यक्रम घोषणाहरू।',
    en: 'News, notices, press releases and event announcements of UPRF Nepal.',
  },
  directory: {
    ne: 'प्रदेश तथा जिल्लागत समन्वय निर्देशिका — UPRF नेपाल।',
    en: 'Province and district coordination directory of UPRF Nepal.',
  },
  membership: {
    ne: 'UPRF नेपालको सार्वजनिक सदस्यता तथा ऐक्यबद्धता दर्ता।',
    en: 'Public membership and solidarity registration of UPRF Nepal.',
  },
  contact: {
    ne: 'संयुक्त जनअधिकार मोर्चा, नेपालसँग सम्पर्क गर्नुहोस्।',
    en: "Contact the United People's Rights Front, Nepal.",
  },
};

/** All section ids that the public hash-router can reveal. */
const ROUTABLE_SECTIONS = [
  'about',
  'leadership',
  'objectives',
  'ideology',
  'organizations',
  'activities',
  'campaigns',
  'archive',
  'solidarity',
  'gallery',
  'publications',
  'public-updates',
  'events',
  'directory',
  'membership',
  'contact',
  'calendar',
  'public-pages',
] as const;

const CLEAN_PATH_TO_PAGE: Record<string, string> = {
  '/': 'home',
  '/about': 'about',
  '/documents': 'ideology',
  '/ideology': 'ideology',
  '/news': 'public-updates',
  '/publications': 'publications',
  '/organizations': 'organizations',
  '/archive': 'archive',
  '/gallery': 'gallery',
  '/solidarity': 'solidarity',
  '/leadership': 'leadership',
  '/contact': 'contact',
  '/membership': 'membership',
  '/calendar': 'calendar',
};

const PAGE_TO_CLEAN_PATH: Record<string, string> = {
  home: '/',
  about: '/about',
  ideology: '/documents',
  'public-updates': '/news',
  publications: '/publications',
  organizations: '/organizations',
  archive: '/archive',
  gallery: '/gallery',
  solidarity: '/solidarity',
  leadership: '/leadership',
  contact: '/contact',
  membership: '/membership',
  calendar: '/calendar',
};

interface ParsedHash {
  page: string;
  postId: string | null;
}

/**
 * Public router parser supporting clean History API paths (`/about`, `/archive`,
 * `/solidarity`, `/news`, ...) as well as legacy `#page/<section>` & `#post-<id>`.
 */
function parsePublicHash(hash: string): ParsedHash {
  if (hash.startsWith('#page/')) {
    return { page: hash.slice('#page/'.length), postId: null };
  }
  if (hash.startsWith('#post-')) {
    return { page: 'public-updates', postId: hash.slice('#post-'.length) };
  }
  const bare = hash.startsWith('#') ? hash.slice(1) : hash;
  if (bare === 'top') {
    return { page: 'home', postId: null };
  }
  if (bare && (ROUTABLE_SECTIONS as readonly string[]).includes(bare)) {
    return { page: bare, postId: null };
  }
  if (typeof window !== 'undefined') {
    const clean = window.location.pathname.replace(/\/+$/, '') || '/';
    if (CLEAN_PATH_TO_PAGE[clean]) {
      return { page: CLEAN_PATH_TO_PAGE[clean], postId: null };
    }
  }
  return { page: 'home', postId: null };
}

const BS_WEEKDAYS_NE = ['आइत', 'सोम', 'मंगल', 'बुध', 'बिही', 'शुक्र', 'शनि'];
const BS_WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SUPPORTED_BS_YEARS = getSupportedBsYears();
const MIN_BS_YEAR = Math.min(...SUPPORTED_BS_YEARS);
const MAX_BS_YEAR = Math.max(...SUPPORTED_BS_YEARS);

function formatEventDate(iso: string, lang: PublicLang): string {
  if (!iso) return '';
  return formatDisplayDate(iso.slice(0, 10), 'BS', lang);
}

function isPastEventDate(iso: string): boolean {
  try {
    const date = new Date(`${iso}T23:59:59`);
    if (Number.isNaN(date.getTime())) return false;
    return date.getTime() < Date.now();
  } catch {
    return false;
  }
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

export interface HomeLandingPageProps {
  activeOrgSlug: OrganizationSlug | null;
  portalDataset?: MultiTenantDataset;
  onSelectOrganization: (slug: OrganizationSlug | null) => void;
  onOpenOrgPortal?: (subdomain: string) => void;
  onOpenStaffAccess: () => void;
}

const HomeLandingPageInner: React.FC<HomeLandingPageProps> = ({
  activeOrgSlug,
  portalDataset,
  onSelectOrganization,
  onOpenOrgPortal,
  onOpenStaffAccess,
}) => {
  const { lang, tr, trVar, trCategory } = usePublicLang();
  const { isOnline } = useOnlineStatus();

  const [selectedCategory, setSelectedCategory] =
    useState<ActivityCategory>('all');

  const [currentPublicPage, setCurrentPublicPage] = useState<string>(() => {
    if (typeof window === 'undefined') return 'home';
    const parsed = parsePublicHash(window.location.hash);
    return parsed.page;
  });
  const [readingPostId, setReadingPostId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const parsed = parsePublicHash(window.location.hash);
    return parsed.postId;
  });
  const returnHashRef = useRef<string>('#page/public-updates');

  useEffect(() => {
    const syncPage = () => {
      const parsed = parsePublicHash(window.location.hash);
      setCurrentPublicPage(parsed.page);
      setReadingPostId(parsed.postId);
    };
    window.addEventListener('hashchange', syncPage);
    window.addEventListener('popstate', syncPage);
    return () => {
      window.removeEventListener('hashchange', syncPage);
      window.removeEventListener('popstate', syncPage);
    };
  }, []);

  const [siteContent, setSiteContent] = useState(DEFAULT_PUBLIC_SITE_CONTENT);

  useEffect(() => {
    let active = true;
    getPublicSiteContent().then((content) => {
      if (active) setSiteContent(content);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.getElementById('top');
    if (!root || activeOrgSlug) return;

    const hiddenSet = new Set(siteContent.theme.hiddenSections ?? []);
    const sections = Array.from(root.children).filter(
      (node): node is HTMLElement => node instanceof HTMLElement &&
        node.tagName.toLowerCase() === 'section'
    );

    sections.forEach((section) => {
      section.hidden = true;
    });

    const show = (id: string) => {
      const section = root.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
      if (section) {
        section.hidden = false;
        // Replay the section entrance animation on each navigation.
        section.classList.remove('uprf-section-enter');
        void section.offsetWidth;
        section.classList.add('uprf-section-enter');
        if (
          id === 'about' &&
          section.nextElementSibling instanceof HTMLElement &&
          section.nextElementSibling.tagName.toLowerCase() === 'section'
        ) {
          const nextId =
            section.nextElementSibling.dataset.sectionId ||
            section.nextElementSibling.id;
          if (!nextId || !hiddenSet.has(nextId)) {
            section.nextElementSibling.hidden = false;
          }
        }
      }
    };

    if (currentPublicPage === 'home') {
      sections.forEach((section) => {
        const secId = section.dataset.sectionId || section.id;
        const isHidden = Boolean(secId && hiddenSet.has(secId));
        section.hidden = isHidden;
        if (!isHidden) {
          section.classList.add('uprf-section-enter');
        }
      });
    } else if ((ROUTABLE_SECTIONS as readonly string[]).includes(currentPublicPage)) {
      show(currentPublicPage);
    } else {
      sections.forEach((section) => {
        const secId = section.dataset.sectionId || section.id;
        const isHidden = Boolean(secId && hiddenSet.has(secId));
        section.hidden = isHidden;
        if (!isHidden) {
          section.classList.add('uprf-section-enter');
        }
      });
    }

    if (!window.location.hash.startsWith('#post-')) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [currentPublicPage, activeOrgSlug, siteContent.theme.hiddenSections]);

  /* ----------------- scroll reveal + hero parallax ----------------- */
  const revealKey = `${currentPublicPage}|${activeOrgSlug ?? ''}|${siteContent.posts.length}|${siteContent.gallery.length}|${siteContent.publications.length}|${siteContent.leaders.length}`;
  useScrollRevealAll(revealKey);

  useEffect(() => {
    if (activeOrgSlug) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
    if (els.length === 0) return;

    let raf = 0;
    const apply = () => {
      raf = 0;
      const y = window.scrollY;
      els.forEach((el) => {
        const speed = parseFloat(el.dataset.parallax || '0');
        if (speed) el.style.transform = `translate3d(0, ${(y * speed).toFixed(1)}px, 0)`;
      });
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [activeOrgSlug, currentPublicPage]);

  /* -------------------------- derived copy ------------------------ */
  const { organization, hero, about, objectives, activities, contact } =
    siteContent.homepage;

  const activeOrganization = siteContent.organizations.find(
    (item) => item.slug === activeOrgSlug
  ) ?? null;

  /* --------------------- News state and filters -------------------- */
  const [uprfNewsSearch, setUprfNewsSearch] = useState('');
  const [uprfNewsCategory, setUprfNewsCategory] = useState('all');
  const [uprfNewsPage, setUprfNewsPage] = useState(1);
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [copyErrorPostId, setCopyErrorPostId] = useState<string | null>(null);
  const UPRF_NEWS_PER_PAGE = 6;

  const publishedPosts = useMemo<PublicPost[]>(() => {
    const portalArticles = portalDataset
      ? filterItemsForPortal(portalDataset.articles, 'hub').filter(
          (a) => a.status === 'published'
        )
      : [];
    if (portalArticles.length > 0) {
      return portalArticles.map((art) => ({
        id: art.id,
        title: art.titleNe,
        summary: art.summaryNe,
        body: art.bodyNe,
        category:
          art.type === 'notice' ||
          art.type === 'press_release' ||
          art.type === 'event'
            ? art.type
            : 'news',
        imageUrl: art.coverUrl,
        status: 'published',
        sourceLabel: art.author || undefined,
        eventDate: art.eventDate,
        createdAt: art.publishedAt,
      }));
    }
    return siteContent.posts.filter((post) => post.status === 'published');
  }, [portalDataset, siteContent.posts]);

  const activeReadingPost = useMemo(
    () =>
      readingPostId
        ? publishedPosts.find((post) => post.id === readingPostId) ?? null
        : null,
    [publishedPosts, readingPostId]
  );

  const seoKey = activeOrgSlug ? 'home' : currentPublicPage;
  useEffect(() => {
    if (activeReadingPost) {
      const suffix =
        lang === 'en'
          ? "United People's Rights Front Nepal"
          : 'संयुक्त जनअधिकार मोर्चा, नेपाल';
      const title = `${activeReadingPost.title} — ${suffix}`;
      const description =
        activeReadingPost.summary ||
        (META_DESCRIPTIONS['public-updates'] ?? META_DESCRIPTIONS.home)[lang];
      document.title = title;
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) metaDescription.setAttribute('content', description);
      const ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle) ogTitle.setAttribute('content', title);
      const ogDescription = document.querySelector('meta[property="og:description"]');
      if (ogDescription) ogDescription.setAttribute('content', description);
      return;
    }

    const title = (SEO_TITLES[seoKey] ?? SEO_TITLES.home)[lang];
    document.title = title;
    const description = (META_DESCRIPTIONS[seoKey] ?? META_DESCRIPTIONS.home)[lang];
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) metaDescription.setAttribute('content', description);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', title);
    const ogDescription = document.querySelector('meta[property="og:description"]');
    if (ogDescription) ogDescription.setAttribute('content', description);
  }, [activeReadingPost, seoKey, lang]);

  const openNewsArticle = (postId: string) => {
    const currentHash = window.location.hash;
    if (currentHash && !currentHash.startsWith('#post-')) {
      returnHashRef.current = currentHash;
    } else if (!currentHash) {
      returnHashRef.current = '#top';
    }
    setReadingPostId(postId);
    if (window.location.hash !== `#post-${postId}`) {
      window.history.pushState(null, '', `#post-${postId}`);
    }
  };

  const closeNewsArticle = () => {
    setReadingPostId(null);
    if (window.location.hash.startsWith('#post-')) {
      window.history.replaceState(null, '', returnHashRef.current || '#page/public-updates');
    }
  };

  // Popular rail: CMS "popular"/"featured" flags first, then most recent.
  const popularPosts = useMemo(() => {
    const flagged = publishedPosts.filter(
      (post) => post.popular || post.featured
    );
    const rest = publishedPosts.filter(
      (post) => !(post.popular || post.featured)
    );
    return [...flagged, ...rest].slice(0, 3);
  }, [publishedPosts]);

  const popularIds = useMemo(
    () => new Set(popularPosts.map((post) => post.id)),
    [popularPosts]
  );

  // Ticker: everything that is not in the popular rail (falls back to the
  // full list when there are fewer than four items so the loop stays full).
  const tickerPosts = useMemo(() => {
    const rest = publishedPosts.filter((post) => !popularIds.has(post.id));
    return (rest.length >= 4 ? rest : publishedPosts).slice(0, 8);
  }, [publishedPosts, popularIds]);

  const uprfNewsCategories = useMemo(() => {
    const present = Array.from(new Set(publishedPosts.map((post) => post.category)));
    const known = ['news', 'notice', 'press_release', 'event'];
    return [
      ...known.filter((cat) => present.includes(cat as PublicPost['category'])),
      ...present.filter((cat) => !known.includes(cat)),
    ];
  }, [publishedPosts]);

  const uprfFilteredPosts = useMemo(() => {
    const query = uprfNewsSearch.trim().toLocaleLowerCase();
    return publishedPosts.filter((post) => {
      const matchesSearch =
        !query ||
        [post.title, post.summary, post.body, post.category]
          .filter(Boolean)
          .some((value) => String(value).toLocaleLowerCase().includes(query));
      const matchesCategory =
        uprfNewsCategory === 'all' || post.category === uprfNewsCategory;
      return matchesSearch && matchesCategory;
    });
  }, [publishedPosts, uprfNewsSearch, uprfNewsCategory]);

  const uprfNewsTotalPages = Math.max(
    1,
    Math.ceil(uprfFilteredPosts.length / UPRF_NEWS_PER_PAGE)
  );

  const uprfCurrentNewsPage = Math.min(uprfNewsPage, uprfNewsTotalPages);

  const uprfVisiblePosts = uprfFilteredPosts.slice(
    (uprfCurrentNewsPage - 1) * UPRF_NEWS_PER_PAGE,
    uprfCurrentNewsPage * UPRF_NEWS_PER_PAGE
  );

  const publishedPages = siteContent.pages.filter(
    (page) => page.status === 'published'
  );

  const filteredActivities =
    selectedCategory === 'all'
      ? activities.items
      : activities.items.filter((item) => item.category === selectedCategory);
  /* ------------------------- Gallery state ------------------------ */
  const [galleryFilter, setGalleryFilter] = useState<'all' | 'photo' | 'video'>('all');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const hubGallery = useMemo<GalleryItem[]>(() => {
    const portalGal = portalDataset
      ? filterItemsForPortal(portalDataset.galleryItems, 'hub')
      : [];
    if (portalGal.length > 0) {
      return portalGal.map((g) => ({
        id: g.id,
        kind: g.mediaType === 'video' ? 'video' : 'photo',
        src: g.url || g.thumbnailUrl,
        title: g.titleNe,
        caption: g.captionNe,
      }));
    }
    return siteContent.gallery;
  }, [portalDataset, siteContent.gallery]);

  const hubPublications = useMemo<PublicationItem[]>(() => {
    const portalPubs = portalDataset
      ? filterItemsForPortal(portalDataset.publications, 'hub')
      : [];
    if (portalPubs.length > 0) {
      return portalPubs.map((p) => ({
        id: p.id,
        title: p.titleNe,
        type:
          p.type === 'manifesto' ||
          p.type === 'report' ||
          p.type === 'pamphlet' ||
          p.type === 'statement'
            ? p.type
            : 'report',
        description: p.summaryNe,
        fileUrl: p.fileUrl,
        readUrl: '',
        year: p.year,
      }));
    }
    return siteContent.publications;
  }, [portalDataset, siteContent.publications]);

  const filteredGallery = useMemo(
    () =>
      galleryFilter === 'all'
        ? hubGallery
        : hubGallery.filter((item) => item.kind === galleryFilter),
    [hubGallery, galleryFilter]
  );

  // Close the gallery lightbox with Escape.
  useEffect(() => {
    if (!lightboxItem) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [lightboxItem]);

  /* ------------------------ Directory state ----------------------- */
  const [directorySearch, setDirectorySearch] = useState('');
  const [directoryProvince, setDirectoryProvince] = useState<'all' | NepalProvince>('all');

  const filteredDirectory = useMemo(() => {
    const query = directorySearch.trim().toLocaleLowerCase();
    return siteContent.directory.filter((entry) => {
      const matchesProvince =
        directoryProvince === 'all' || entry.province === directoryProvince;
      const matchesSearch =
        !query ||
        entry.districtNe.toLocaleLowerCase().includes(query) ||
        entry.districtEn.toLocaleLowerCase().includes(query) ||
        entry.province.toLocaleLowerCase().includes(query);
      return matchesProvince && matchesSearch;
    });
  }, [siteContent.directory, directorySearch, directoryProvince]);

  const activeProvincesInDirectory = useMemo(
    () =>
      PROVINCE_ORDER.filter((province) =>
        siteContent.directory.some((entry) => entry.province === province)
      ),
    [siteContent.directory]
  );

  /* ------------------------- Events state ------------------------- */
  const eventPosts = useMemo(
    () =>
      publishedPosts
        .filter((post) => post.category === 'event')
        .slice()
        .sort((a, b) => (a.eventDate ?? '').localeCompare(b.eventDate ?? '')),
    [publishedPosts]
  );

  const upcomingEvents = eventPosts.filter(
    (post) => !post.eventDate || !isPastEventDate(post.eventDate)
  );
  const pastEvents = eventPosts
    .filter((post) => post.eventDate && isPastEventDate(post.eventDate))
    .slice()
    .reverse();

  /* ---------------------- Calendar state (नेपाली पात्रो - वि.सं.) ------------------- */
  const todayISO = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  }, []);

  const [calCursor, setCalCursor] = useState<{ y: number; m: number }>(() => {
    const now = new Date();
    const iso = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    const bs = adToBs(iso);
    return { y: bs.year, m: bs.month };
  });
  const [calSelected, setCalSelected] = useState<string | null>(null);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, PublicPost[]>();
    eventPosts.forEach((post) => {
      if (!post.eventDate) return;
      const list = map.get(post.eventDate) ?? [];
      list.push(post);
      map.set(post.eventDate, list);
    });
    return map;
  }, [eventPosts]);

  const calCells = useMemo(() => {
    const firstAdIso = bsToAd(calCursor.y, calCursor.m, 1);
    const lead = new Date(`${firstAdIso}T00:00:00`).getDay();
    const total = getBsMonthDays(calCursor.y, calCursor.m);
    const cells: ({ adIso: string; bsDay: number } | null)[] = [];
    for (let i = 0; i < lead; i += 1) cells.push(null);
    for (let d = 1; d <= total; d += 1) {
      cells.push({ adIso: bsToAd(calCursor.y, calCursor.m, d), bsDay: d });
    }
    return cells;
  }, [calCursor]);

  const calMonthTitle = useMemo(() => {
    const monthName =
      lang === 'ne'
        ? BS_MONTHS_NE[calCursor.m - 1]
        : BS_MONTHS_EN[calCursor.m - 1];
    if (lang === 'ne') {
      return `${monthName} ${toDevanagariDigits(calCursor.y)} (वि.सं.)`;
    }
    return `${monthName} ${calCursor.y} BS`;
  }, [calCursor, lang]);

  const calWeekdayLabels = lang === 'ne' ? BS_WEEKDAYS_NE : BS_WEEKDAYS_EN;

  const calMonthEvents = useMemo(
    () =>
      eventPosts
        .filter((post) => {
          if (!post.eventDate || !/^\d{4}-\d{2}-\d{2}$/.test(post.eventDate)) {
            return false;
          }
          const bs = adToBs(post.eventDate);
          return bs.year === calCursor.y && bs.month === calCursor.m;
        })
        .slice()
        .sort((a, b) => (a.eventDate ?? '').localeCompare(b.eventDate ?? '')),
    [eventPosts, calCursor]
  );

  const calSelectedEvents = calSelected
    ? eventsByDate.get(calSelected) ?? []
    : null;

  /** Events shown in the calendar side panel (selected date → month view). */
  const calDisplayEvents: PublicPost[] = calSelected
    ? eventsByDate.get(calSelected) ?? []
    : calMonthEvents;

  const calGoMonth = (delta: number) => {
    setCalSelected(null);
    setCalCursor((prev) => {
      let y = prev.y;
      let m = prev.m + delta;
      while (m < 1) {
        m += 12;
        y -= 1;
      }
      while (m > 12) {
        m -= 12;
        y += 1;
      }
      if (y < MIN_BS_YEAR) return { y: MIN_BS_YEAR, m: 1 };
      if (y > MAX_BS_YEAR) return { y: MAX_BS_YEAR, m: 12 };
      return { y, m };
    });
  };

  const calGoToday = () => {
    const bs = adToBs(todayISO);
    setCalCursor({ y: bs.year, m: bs.month });
    setCalSelected(todayISO);
  };

  /* -------------------- Stats band (संख्यामा मोर्चा) ---------------- */
  const statValues = useMemo(
    () => [
      { id: 'orgs', value: siteContent.organizations.length, label: tr('statOrgs') },
      { id: 'districts', value: siteContent.directory.length, label: tr('statDistricts') },
      {
        id: 'provinces',
        value: PROVINCE_ORDER.filter((province) =>
          siteContent.directory.some((entry) => entry.province === province)
        ).length,
        label: tr('statProvinces'),
      },
      {
        id: 'publications',
        value: siteContent.publications.length,
        label: tr('statPublications'),
      },
    ],
    [siteContent.organizations, siteContent.directory, siteContent.publications, tr]
  );

  /* ---------------------- Membership state ------------------------ */
  const [memberName, setMemberName] = useState('');
  const [memberContact, setMemberContact] = useState('');
  const [memberDistrict, setMemberDistrict] = useState('');
  const [memberProvince, setMemberProvince] = useState<string>('');
  const [memberInterest, setMemberInterest] = useState('general');
  const [memberMessage, setMemberMessage] = useState('');
  const [membershipError, setMembershipError] = useState('');
  const [membershipSubmitting, setMembershipSubmitting] = useState(false);
  const [membershipRecord, setMembershipRecord] = useState<{
    name: string;
    refId: string;
    offline: boolean;
  } | null>(null);

  /* --------------------------- handlers --------------------------- */
  const handleNavigateHomeSection = (sectionId?: string) => {
    onSelectOrganization(null);
    const page = !sectionId || sectionId === 'top' ? 'home' : sectionId;
    setCurrentPublicPage(page);
    setReadingPostId(null);
    if (typeof window !== 'undefined') {
      const targetPath = PAGE_TO_CLEAN_PATH[page] ?? '/';
      const keepSearch = window.location.search || '';
      if (PAGE_TO_CLEAN_PATH[page]) {
        try {
          window.history.pushState(null, '', `${targetPath}${keepSearch}`);
        } catch {
          window.location.hash = page === 'home' ? 'top' : `page/${page}`;
        }
      } else {
        window.location.hash = page === 'home' ? 'top' : `page/${page}`;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectOrgFromView = (slug: OrganizationSlug) => {
    onSelectOrganization(slug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Resolve an in-site link such as `#page/ideology` through the router. */
  const handleInternalLink = (url: string) => {
    const path = url.startsWith('#') ? url.slice(1) : url;
    if (path.startsWith('org/')) {
      const slug = path.slice('org/'.length) as OrganizationSlug;
      handleSelectOrgFromView(slug);
      window.location.hash = path;
      return;
    }
    if (path.startsWith('page/')) {
      handleNavigateHomeSection(path.slice('page/'.length));
      return;
    }
    handleNavigateHomeSection('top');
  };

  const markPostCopied = (postId: string, ok: boolean) => {
    if (ok) {
      setCopyErrorPostId(null);
      setCopiedPostId(postId);
      window.setTimeout(() => {
        setCopiedPostId((prev) => (prev === postId ? null : prev));
      }, 2500);
    } else {
      setCopiedPostId(null);
      setCopyErrorPostId(postId);
      window.setTimeout(() => {
        setCopyErrorPostId((prev) => (prev === postId ? null : prev));
      }, 2500);
    }
  };

  const copyPostLink = (post: PublicPost) => {
    const url = `${window.location.origin}${window.location.pathname}#post-${post.id}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(
        () => markPostCopied(post.id, true),
        () => markPostCopied(post.id, false)
      );
      return;
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      markPostCopied(post.id, copied);
    } catch {
      markPostCopied(post.id, false);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = senderName.trim();
    const cleanContact = senderContact.trim();
    const cleanDistrict = senderDistrict.trim();
    const cleanMessage = senderMessage.trim();

    if (cleanName.length < 2) {
      setFormError('कृपया कम्तीमा २ अक्षरको पूरा नाम लेख्नुहोस्।');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneDigits = cleanContact.replace(/[^0-9]/g, '');
    if (!emailRegex.test(cleanContact) && phoneDigits.length < 7) {
      setFormError(
        'कृपया मान्य इमेल ठेगाना वा कम्तीमा ७ अङ्कको फोन नम्बर प्रविष्ट गर्नुहोस्।'
      );
      return;
    }

    if (cleanMessage.length < 10) {
      setFormError('कृपया कम्तीमा १० अक्षरको स्पष्ट सन्देश लेख्नुहोस्।');
      return;
    }

    try {
      await submitPublicContactToFirestore({
        type: 'contact',
        targetOrgId: 'uprf-hub',
        name: cleanName,
        contact: cleanContact,
        district: cleanDistrict || 'उल्लेख नभएको',
        province: '',
        interest: 'मुख्य मञ्च सम्पर्क',
        message: cleanMessage,
      });
    } catch {
      // Keep UX smooth even when offline; Firestore sync resumes online
    }

    setSubmittedRecord({
      name: cleanName,
      contact: cleanContact,
      district: cleanDistrict || 'उल्लेख नभएको',
    });
    setSenderName('');
    setSenderContact('');
    setSenderDistrict('');
    setSenderMessage('');
  };

  const submitMembership = async (e: React.FormEvent) => {
    e.preventDefault();
    setMembershipError('');

    const cleanName = memberName.trim();
    const cleanContact = memberContact.trim();
    const cleanDistrict = memberDistrict.trim();
    const cleanMessage = memberMessage.trim();

    if (cleanName.length < 2) {
      setMembershipError(
        lang === 'en'
          ? 'Please enter your full name (at least 2 characters).'
          : 'कृपया कम्तीमा २ अक्षरको पूरा नाम लेख्नुहोस्।'
      );
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneDigits = cleanContact.replace(/[^0-9]/g, '');
    if (!emailRegex.test(cleanContact) && phoneDigits.length < 7) {
      setMembershipError(
        lang === 'en'
          ? 'Please enter a valid email or a phone number with at least 7 digits.'
          : 'कृपया मान्य इमेल ठेगाना वा कम्तीमा ७ अङ्कको फोन नम्बर प्रविष्ट गर्नुहोस्।'
      );
      return;
    }

    const refId = `UPRF-${Date.now().toString(36).toUpperCase()}`;
    const record = {
      refId,
      name: cleanName.slice(0, 120),
      contact: cleanContact.slice(0, 160),
      district: cleanDistrict.slice(0, 80),
      province: String(memberProvince || '').slice(0, 40),
      interest: String(memberInterest || '').slice(0, 60),
      message: cleanMessage.slice(0, 2000),
      status: 'new',
      source: 'public-website',
      createdAt: serverTimestamp(),
    };

    setMembershipSubmitting(true);
    try {
      if (!isOnline) {
        throw new Error('offline');
      }
      await setDoc(doc(db, 'membershipRequests', refId), record);
      setMembershipRecord({ name: cleanName, refId, offline: false });
    } catch {
      // Offline, offline queueing, or rules not yet deployed: keep the
      // registration safely on this device instead of losing it.
      try {
        const queue = JSON.parse(
          window.localStorage.getItem(MEMBERSHIP_QUEUE_KEY) ?? '[]'
        );
        queue.push({ ...record, createdAtClient: new Date().toISOString() });
        window.localStorage.setItem(MEMBERSHIP_QUEUE_KEY, JSON.stringify(queue));
        setMembershipRecord({ name: cleanName, refId, offline: true });
      } catch {
        setMembershipError(
          lang === 'en'
            ? 'Registration could not be stored on this device. Please try again.'
            : 'दर्ता विवरण यस उपकरणमा सुरक्षित गर्न सकिएन। कृपया पुनः प्रयास गर्नुहोस्।'
        );
      }
    } finally {
      setMembershipSubmitting(false);
    }
  };

  const resetMembershipForm = () => {
    setMembershipRecord(null);
    setMemberName('');
    setMemberContact('');
    setMemberDistrict('');
    setMemberProvince('');
    setMemberInterest('general');
    setMemberMessage('');
  };

  /* --------------------------- form state ------------------------- */
  const [senderName, setSenderName] = useState('');
  const [senderContact, setSenderContact] = useState('');
  const [senderDistrict, setSenderDistrict] = useState('');
  const [senderMessage, setSenderMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState<{
    name: string;
    contact: string;
    district: string;
  } | null>(null);

  return (
    <PublicSiteShell
      activeOrgSlug={activeOrgSlug}
      homepage={siteContent.homepage}
      organizations={siteContent.organizations}
      portalOrganizations={portalDataset?.organizations}
      headerSocialLinks={siteContent.headerSocialLinks}
      theme={siteContent.theme}
      onNavigateHomeSection={handleNavigateHomeSection}
      onSelectOrganization={handleSelectOrgFromView}
      onOpenOrgPortal={onOpenOrgPortal}
      onOpenStaffAccess={onOpenStaffAccess}
      onQuickSearch={(query) => {
        setUprfNewsSearch(query);
        setUprfNewsCategory('all');
        setUprfNewsPage(1);
        handleNavigateHomeSection('public-updates');
      }}
    >
      {activeOrganization ? (
        <OrganizationDetailPage
          organizations={siteContent.organizations}
          organization={activeOrganization}
          onBackHome={() => handleNavigateHomeSection('top')}
          onSelectOrganization={handleSelectOrgFromView}
        />
      ) : (
        <div id="top">
          {/* 1. Hero Section */}
          <section data-section-id="hero" className="relative overflow-hidden bg-white">
            <div
              className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-[#B3140A]/[0.04] blur-3xl"
              aria-hidden="true"
            />
            <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-stretch lg:gap-12 lg:px-8 lg:py-20">
              <div className="uprf-hero-stagger flex flex-col justify-center lg:col-span-6">
                <div className="flex items-center gap-3.5">
                  <img
                    src={sanitizeSafeUrl(organization.logoSrc, HOMEPAGE_CONTENT.organization.logoSrc)}
                    alt={organization.shortMark}
                    className="h-12 w-12 rounded-xl object-contain shrink-0"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#B3140A]">
                      {lang === 'en' ? organization.nameEn : organization.nameNe}
                    </p>
                    <p className="text-xs font-medium text-zinc-500">
                      {lang === 'en' ? organization.nameNe : organization.nameEn}
                    </p>
                  </div>
                </div>

                <AnimatedHeadline className="mt-6 font-display text-3xl font-bold leading-[1.22] tracking-tight text-zinc-950 sm:text-4xl lg:text-[2.85rem]">
                  {organization.heroHeadline}
                </AnimatedHeadline>

                <p className="mt-5 max-w-2xl text-base leading-[1.75] text-zinc-700 sm:text-lg">
                  {organization.introLead}
                </p>
                <p className="mt-3 max-w-2xl text-sm leading-[1.7] text-zinc-600 sm:text-base">
                  {organization.introSecondary}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <a
                    href="#about"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigateHomeSection('about');
                    }}
                    className="uprf-btn-primary inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#B3140A] px-6 py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B3140A] whitespace-nowrap"
                  >
                    <span>{hero.primaryCta}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                  <a
                    href="#contact"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigateHomeSection('contact');
                    }}
                    className="uprf-btn-secondary inline-flex min-h-[46px] items-center justify-center rounded-lg border border-zinc-900 bg-white px-6 py-3 text-sm font-semibold text-zinc-900 transition-all duration-200 hover:-translate-y-0.5 hover:bg-zinc-900 hover:text-white whitespace-nowrap"
                  >
                    {hero.secondaryCta}
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <ParallaxFrame className="h-full rounded-2xl border border-zinc-200" offset={20}>
                  <EditorialMediaFrame
                    src={sanitizeSafeUrl(organization.heroImageSrc, HOMEPAGE_CONTENT.organization.heroImageSrc)}
                    alt={organization.heroImageAlt}
                    fit={siteContent.theme.heroImageFit}
                    caption="नेपालका आर्थिक, सामाजिक तथा राजनीतिक संघर्षहरूलाई एकीकृत गर्दै श्रमजीवी जनताको अधिकार, न्याय र मुक्तिको यात्रा।"
                    className="h-full min-h-[280px] sm:min-h-[380px] lg:min-h-[460px]"
                  />
                </ParallaxFrame>
              </div>
            </div>

            <div className="mx-auto max-w-7xl px-4 pb-4 sm:px-6 lg:px-8">
              <MovementsPosterStack
                posters={siteContent.movementPosters}
                lang={lang}
                onReadMore={(poster) => {
                  if (
                    poster.targetSlug &&
                    siteContent.organizations.some(
                      (org) => org.slug === poster.targetSlug
                    )
                  ) {
                    handleSelectOrgFromView(
                      poster.targetSlug as OrganizationSlug
                    );
                    return true;
                  }
                  return false;
                }}
              />
            </div>

            <button
              type="button"
              className="uprf-scroll-cue"
              aria-label={tr('scrollCue')}
              onClick={() =>
                document
                  .getElementById('highlights')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
            >
              <ChevronDown className="h-5 w-5" aria-hidden="true" />
            </button>
          </section>

          {/* 1b. संख्यामा मोर्चा (Stats band) + मूल्य-मार्की (Values marquee) */}
          <section
            id="highlights"
            className="uprf-highlights scroll-mt-16 border-t border-zinc-200 py-14 sm:py-16"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="uprf-reveal max-w-2xl">
                <p className="uprf-kicker uprf-kicker--gold">{tr('statsKicker')}</p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="mt-2 font-display text-2xl font-bold leading-snug text-white sm:text-3xl"
                >
                  {tr('statsHeading')}
                </h2>
                <p className="mt-3 text-sm leading-[1.75] text-zinc-300 sm:text-base">
                  {tr('statsLead')}
                </p>
              </div>

              <div className="uprf-stats-grid mt-8">
                {statValues.map((stat) => (
                  <article key={stat.id} className="uprf-stat-card">
                    <p className="uprf-stat-value">
                      <CountUp value={stat.value} locale={lang === 'ne' ? 'ne-NP' : 'en-GB'} />
                    </p>
                    <p className="uprf-stat-label">{stat.label}</p>
                  </article>
                ))}
              </div>
            </div>

            <div className="uprf-marquee" aria-hidden="true">
              <div className="uprf-marquee-track">
                {[0, 1].map((copy) => (
                  <span className="uprf-marquee-group" key={copy}>
                    <em>{tr('valRights')}</em>
                    <i>◆</i>
                    <em>{tr('valJustice')}</em>
                    <i>◆</i>
                    <em>{tr('valUnity')}</em>
                    <i>◆</i>
                    <em>{tr('valStruggle')}</em>
                    <i>◆</i>
                    <em>{tr('valLiberation')}</em>
                    <i>◆</i>
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* 2. हाम्रो परिचय (About Us) */}
          <section
            id="about"
            className="scroll-mt-16 border-t border-zinc-200 bg-zinc-50 py-16 sm:py-20 lg:py-24"
          >
            <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-stretch lg:gap-14 lg:px-8">
              <div className="uprf-reveal lg:col-span-5" data-reveal="left">
                <EditorialMediaFrame
                  src={sanitizeSafeUrl(organization.aboutImageSrc, HOMEPAGE_CONTENT.organization.aboutImageSrc)}
                  alt={organization.aboutImageAlt}
                  fit={siteContent.theme.aboutImageFit}
                  className="h-full min-h-[300px] sm:min-h-[360px] border border-zinc-200"
                />
              </div>

              <div className="uprf-reveal flex flex-col justify-between gap-8 lg:col-span-7" data-reveal="right">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#B3140A]">
                    {about.kicker}
                  </p>
                  <h2
                    style={{ textWrap: 'balance' }}
                    className="mt-2 font-display text-2xl font-bold leading-snug text-zinc-950 sm:text-3xl"
                  >
                    {about.heading}
                  </h2>
                  <div className="mt-5 space-y-4 text-base leading-[1.75] text-zinc-700">
                    {about.paragraphs.map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-zinc-200 border-y border-zinc-200">
                  {about.pillars.map((pillar) => (
                    <div
                      key={pillar.title}
                      className="grid gap-1.5 py-4 sm:grid-cols-12 sm:items-baseline sm:gap-4"
                    >
                      <h3 className="text-sm font-semibold text-zinc-950 sm:col-span-4">
                        {pillar.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-zinc-600 sm:col-span-8">
                        {pillar.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 2b. नेतृत्व र पदाधिकारी (Searchable Leadership Directory) */}
          <LeadershipSection leaders={siteContent.leaders} />

          {/* 3. हाम्रो उद्देश्य (Dark Obsidian Contrast Section) */}
          <section
            id="objectives"
            className="scroll-mt-16 bg-[#111317] py-16 text-zinc-100 sm:py-20 lg:py-24"
          >
            <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
              <div className="uprf-reveal uprf-objectives-intro lg:col-span-4 lg:sticky lg:top-28 lg:self-start">
                <p className="uprf-objectives-kicker text-xs font-semibold tracking-wide text-[#F87171]">
                  {objectives.kicker}
                </p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="uprf-objectives-heading mt-2 font-display text-2xl font-bold leading-snug text-white sm:text-3xl"
                >
                  {objectives.heading}
                </h2>
                <span className="uprf-objectives-rule" aria-hidden="true" />
                <p className="uprf-objectives-lead mt-4 text-sm leading-[1.75] text-zinc-300 sm:text-base">
                  {objectives.lead}
                </p>
              </div>

              <div className="uprf-objective-list space-y-4 lg:col-span-8">
                {objectives.items.map((obj) => (
                  <article
                    key={obj.number}
                    className="uprf-objective-card rounded-xl border border-zinc-800 bg-[#181B20] p-6 sm:p-7"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:gap-6">
                      <span className="uprf-objective-num font-mono text-2xl font-bold text-[#EF4444] tabular-nums shrink-0">
                        {obj.number}.
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-bold text-white sm:text-xl">
                          {obj.title}
                        </h3>
                        <p className="mt-1 text-xs font-medium text-zinc-400">
                          {obj.subtitle}
                        </p>
                        <p className="mt-3 text-sm leading-[1.75] text-zinc-300 sm:text-base">
                          {obj.description}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* 4. विचार र सिद्धान्त (Ideology — manifesto, principles, statements) */}
          <section
            id="ideology"
            className="uprf-ideology scroll-mt-16 border-t border-zinc-200 bg-white py-16 sm:py-20 lg:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl">
                <p className="uprf-kicker">{siteContent.ideology.kicker}</p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="mt-2 font-display text-2xl font-bold leading-snug text-zinc-950 sm:text-3xl"
                >
                  {siteContent.ideology.heading}
                </h2>
                <p className="mt-3 text-sm leading-[1.75] text-zinc-600 sm:text-base">
                  {siteContent.ideology.lead}
                </p>
              </div>

              {/* Manifesto panel — dark slate, serif editorial */}
              <article className="uprf-manifesto uprf-reveal mt-10">
                <p className="uprf-manifesto-kicker">
                  <ScrollText className="h-4 w-4" aria-hidden="true" />
                  <span>{siteContent.ideology.manifestoTitle}</span>
                </p>
                <div className="uprf-manifesto-body">
                  {siteContent.ideology.manifestoParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              </article>

              <div className="mt-12">
                <h3 className="uprf-section-subheading">
                  {siteContent.ideology.principlesHeading}
                </h3>
                <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
                  {siteContent.ideology.principles.map((principle, idx) => (
                    <article key={principle.id} className="uprf-principle-card">
                      <span className="uprf-principle-number">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <h4>{principle.title}</h4>
                      <p>{principle.detail}</p>
                    </article>
                  ))}
                </div>
              </div>

              <div className="mt-12">
                <h3 className="uprf-section-subheading">
                  {siteContent.ideology.statementsHeading}
                </h3>
                <div className="mt-6 space-y-5">
                  {siteContent.ideology.statements.map((statement) => (
                    <article key={statement.id} className="uprf-statement-card">
                      <h4>
                        <Megaphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{statement.heading}</span>
                      </h4>
                      <p>{statement.body}</p>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 5. सम्बद्ध संगठनहरू (4 Constituent Organizations Overview) */}
          <section
            id="organizations"
            className="scroll-mt-16 border-t border-zinc-200 bg-zinc-50 py-16 sm:py-20"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl">
                <p className="uprf-kicker">{tr('navOrgs')}</p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="mt-2 font-display text-2xl font-bold leading-snug text-zinc-950 sm:text-3xl"
                >
                  आबद्ध जनसंगठनहरू र तिनका अलग डिजिटल पोर्टलहरू
                </h2>
                <p className="mt-3 text-sm leading-[1.75] text-zinc-600 sm:text-base">
                  प्रत्येक जनसंगठनको आफ्नै Subdomain, रंग, लोगो, समाचार, अभिलेख र ग्यालरीसहितको छुट्टै पोर्टल उपलब्ध छ। भविष्यमा थप संगठन सहजै आबद्ध गर्न सकिन्छ।
                </p>
              </div>

              <div className="mt-8 grid gap-6 md:grid-cols-2">
                {(portalDataset?.organizations && portalDataset.organizations.length > 0
                  ? portalDataset.organizations
                  : []
                ).map((portal, idx) => (
                  <article
                    key={portal.id}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200 bg-white hover:border-zinc-300 transition-colors"
                  >
                    <div>
                      <div
                        className="aspect-[16/9] w-full overflow-hidden relative"
                        style={{ backgroundColor: portal.branding.surfaceColor }}
                      >
                        {portal.branding.coverUrl && (
                          <img
                            src={sanitizeSafeUrl(portal.branding.coverUrl, organizationCardImages[portal.slug] ?? '')}
                            alt={portal.nameNe}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-center"
                          />
                        )}
                      </div>
                      <div className="p-6 sm:p-7">
                        <div className="flex items-start gap-3.5">
                          <div
                            className="h-12 w-12 shrink-0 rounded-full bg-white ring-1 ring-zinc-200 overflow-hidden p-0.5 shadow-sm flex items-center justify-center font-bold text-xs"
                            style={{ color: portal.branding.primaryColor }}
                          >
                            {portal.branding.logoUrl ? (
                              <img
                                src={sanitizeSafeUrl(portal.branding.logoUrl, '')}
                                alt={`${portal.nameNe} Logo`}
                                referrerPolicy="no-referrer"
                                className="h-full w-full rounded-full object-cover"
                              />
                            ) : (
                              portal.branding.initials
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-zinc-500 flex flex-wrap items-center gap-x-2">
                              <span
                                className="font-mono font-semibold"
                                style={{ color: portal.branding.primaryColor }}
                              >
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{portal.shortTag}</span>
                            </p>
                            <h3 className="mt-1 font-display text-xl font-black leading-snug text-zinc-950 sm:text-2xl">
                              {portal.nameNe}
                            </h3>
                          </div>
                        </div>
                        <p className="mt-3 text-sm leading-[1.7] text-zinc-600">
                          {portal.descriptionNe}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 px-6 py-4 bg-zinc-50/60">
                      <a
                        href={buildPortalUrl(portal.subdomain, '/')}
                        onClick={(e) => {
                          if (onOpenOrgPortal) {
                            e.preventDefault();
                            onOpenOrgPortal(portal.subdomain);
                          }
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap"
                        style={{ backgroundColor: portal.branding.primaryColor }}
                      >
                        <span>अलग पोर्टल खोल्नुहोस्</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>

                      {portal.contact.facebookUrl && (
                        <a
                          href={sanitizeSafeUrl(portal.contact.facebookUrl, '#top')}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:border-[#B3140A] hover:text-[#B3140A] whitespace-nowrap"
                        >
                          <span>Facebook पेज</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* आन्दोलनहरूको इतिहास तथा अभिलेख (Shared Archive Timeline) */}
          {portalDataset && (
            <MovementArchiveSection
              archives={portalDataset.archives}
              organizations={portalDataset.organizations}
              onOpenOrgPortal={onOpenOrgPortal}
            />
          )}

          {/* ऐक्यबद्धता तथा सहकार्य (Solidarity & Joint Campaigns) */}
          {portalDataset && (
            <SolidarityCollaborationSection
              campaigns={portalDataset.solidarityCampaigns}
              organizations={portalDataset.organizations}
              onOpenOrgPortal={onOpenOrgPortal}
            />
          )}

          {/* 6. हाम्रा गतिविधिहरू (Our Activities — Editable Non-Fabricated Program Slots) */}
          <section
            id="activities"
            className="scroll-mt-16 border-t border-zinc-200 bg-white py-16 sm:py-20 lg:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <p className="uprf-kicker">{activities.kicker}</p>
                  <h2
                    style={{ textWrap: 'balance' }}
                    className="mt-2 font-display text-2xl font-bold leading-snug text-zinc-950 sm:text-3xl"
                  >
                    {activities.heading}
                  </h2>
                  <p className="mt-3 text-sm leading-[1.75] text-zinc-600 sm:text-base">
                    {activities.lead}
                  </p>
                </div>

                {/* Interactive Filter Tabs */}
                <div
                  role="tablist"
                  aria-label="गतिविधि वर्ग छनोट"
                  className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-1 shrink-0"
                >
                  {activities.categories.map((cat) => {
                    const active = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#B3140A] text-white'
                            : 'text-zinc-700 hover:bg-white hover:text-zinc-950'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="mt-4 text-xs text-zinc-500">
                {activities.editableBanner}
              </p>

              <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-stretch">
                <div className="lg:col-span-5">
                  <EditorialMediaFrame
                    src={sanitizeSafeUrl(organization.activitiesImageSrc, HOMEPAGE_CONTENT.organization.activitiesImageSrc)}
                    alt={organization.activitiesImageAlt}
                    caption="सार्वजनिक संवाद, अधिकार सचेतना र स्थानीय तहमा न्यायिक सहजीकरण कार्यक्रम।"
                    className="h-full min-h-[260px] sm:min-h-[340px] border border-zinc-200"
                  />
                </div>

                <div className="uprf-activity-list space-y-4 lg:col-span-7">
                  {filteredActivities.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-xl border border-zinc-200 bg-white p-6 transition-colors hover:border-zinc-300"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-500">
                        <span className="font-semibold text-[#B3140A]">
                          {item.categoryLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.editableNote}</span>
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold text-zinc-950">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-[1.7] text-zinc-600">
                        {item.summary}
                      </p>
                      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-zinc-100 pt-3 text-xs text-zinc-500">
                        <span>{item.schedulePlaceholder}</span>
                        <span aria-hidden="true">/</span>
                        <span>{item.locationPlaceholder}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 7. अभियान र आन्दोलन (Campaigns — from constituent fronts) */}
          <section
            id="campaigns"
            className="uprf-campaigns scroll-mt-16 bg-[#111317] py-16 text-zinc-100 sm:py-20 lg:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl">
                <p className="uprf-kicker uprf-kicker--ondark">
                  <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tr('campaignKicker')}</span>
                </p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="mt-2 font-display text-2xl font-bold leading-snug text-white sm:text-3xl"
                >
                  {tr('campaignHeading')}
                </h2>
                <p className="mt-3 text-sm leading-[1.75] text-zinc-300 sm:text-base">
                  {tr('campaignLead')}
                </p>
              </div>

              <div className="mt-10 space-y-6">
                {siteContent.organizations.map((org) => {
                  const accent = ORG_ACCENTS[org.slug] ?? '#ef4444';
                  const darkLabelAccent = ORG_ACCENTS_ON_DARK[org.slug] ?? '#f87171';
                  return (
                    <article
                      key={org.slug}
                      className="uprf-campaign-org"
                      style={{ borderLeftColor: accent }}
                    >
                      <div className="uprf-campaign-org-head">
                        <div className="min-w-0">
                          <h3 className="font-display text-lg font-black text-white sm:text-xl">
                            {org.name}
                          </h3>
                          <p className="text-xs font-medium text-zinc-400">
                            {org.englishSubtitle}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleSelectOrgFromView(org.slug)}
                            className="uprf-campaign-org-btn"
                            aria-label={tr('campaignOrgPage')}
                          >
                            <span>{tr('campaignViewOrg')}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <a
                            href={sanitizeSafeUrl(org.facebookUrl, '#top')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="uprf-campaign-org-btn uprf-campaign-org-btn--ghost"
                          >
                            <span>Facebook</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                      <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        {org.campaigns.map((campaign) => (
                          <article key={campaign.id} className="uprf-campaign-item">
                            <p
                              className="uprf-campaign-item-label"
                              style={{ color: darkLabelAccent }}
                            >
                              {campaign.categoryLabel}
                            </p>
                            <h4>{campaign.title}</h4>
                            <p className="uprf-campaign-item-summary">{campaign.summary}</p>
                            <p className="uprf-campaign-item-meta">
                              <span>{campaign.schedulePlaceholder}</span>
                              <span aria-hidden="true"> · </span>
                              <span>{campaign.locationPlaceholder}</span>
                            </p>
                          </article>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 8. फोटो तथा भिडियो ग्यालरी (Photo & Video Gallery) */}
          <section
            id="gallery"
            className="scroll-mt-16 border-t border-zinc-200 bg-white py-16 sm:py-20 lg:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <p className="uprf-kicker">
                    <Images className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tr('galleryKicker')}</span>
                  </p>
                  <h2
                    style={{ textWrap: 'balance' }}
                    className="mt-2 font-display text-2xl font-bold leading-snug text-zinc-950 sm:text-3xl"
                  >
                    {tr('galleryHeading')}
                  </h2>
                  <p className="mt-3 text-sm leading-[1.75] text-zinc-600 sm:text-base">
                    {tr('galleryLead')}
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="ग्यालरी छनोट"
                  className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-1 shrink-0"
                >
                  {([
                    ['all', tr('galleryFilterAll')],
                    ['photo', tr('galleryFilterPhoto')],
                    ['video', tr('galleryFilterVideo')],
                  ] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="tab"
                      aria-selected={galleryFilter === value}
                      onClick={() => setGalleryFilter(value)}
                      className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        galleryFilter === value
                          ? 'bg-[#B3140A] text-white'
                          : 'text-zinc-700 hover:bg-white hover:text-zinc-950'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredGallery.length === 0 ? (
                <p className="uprf-empty-note">{tr('galleryEmpty')}</p>
              ) : (
                <div className="uprf-gallery-grid mt-8">
                  {filteredGallery.map((item) => (
                    <figure key={item.id} className="uprf-gallery-card">
                      <button
                        type="button"
                        className="uprf-gallery-media-btn"
                        onClick={() => setLightboxItem(item)}
                        aria-label={item.title}
                      >
                        <img
                          src={item.src}
                          alt={item.caption || item.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="uprf-gallery-image"
                        />
                        <span className="uprf-gallery-kind">
                          {item.kind === 'video' ? tr('galleryFilterVideo') : tr('galleryFilterPhoto')}
                        </span>
                      </button>
                      <figcaption className="uprf-gallery-caption">
                        <strong>{item.title}</strong>
                        <span>{item.caption}</span>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </div>

            {lightboxItem && (
              <div
                className="uprf-lightbox"
                role="dialog"
                aria-modal="true"
                aria-label={lightboxItem.title}
                onClick={() => setLightboxItem(null)}
              >
                <div
                  className="uprf-lightbox-panel"
                  onClick={(event) => event.stopPropagation()}
                >
                  <button
                    type="button"
                    className="uprf-lightbox-close"
                    onClick={() => setLightboxItem(null)}
                    aria-label={tr('menuClose')}
                  >
                    <X className="h-5 w-5" />
                  </button>
                  {lightboxItem.kind === 'video' ? (
                    <video
                      src={lightboxItem.src}
                      controls
                      playsInline
                      className="uprf-lightbox-media"
                    />
                  ) : (
                    <img
                      src={lightboxItem.src}
                      alt={lightboxItem.caption || lightboxItem.title}
                      className="uprf-lightbox-media"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <div className="uprf-lightbox-caption">
                    <strong>{lightboxItem.title}</strong>
                    <span>{lightboxItem.caption}</span>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 9. प्रकाशन (Publications — manifestos, reports, pamphlets) */}
          <section
            id="publications"
            className="scroll-mt-16 border-t border-zinc-200 bg-zinc-50 py-16 sm:py-20 lg:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl">
                <p className="uprf-kicker">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tr('pubKicker')}</span>
                </p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="mt-2 font-display text-2xl font-bold leading-snug text-zinc-950 sm:text-3xl"
                >
                  {tr('pubHeading')}
                </h2>
                <p className="mt-3 text-sm leading-[1.75] text-zinc-600 sm:text-base">
                  {tr('pubLead')}
                </p>
              </div>

              {hubPublications.length === 0 ? (
                <p className="uprf-empty-note mt-8">{tr('pubEmpty')}</p>
              ) : (
                <div className="uprf-publications-grid mt-8">
                  {hubPublications.map((pub: PublicationItem) => (
                    <article key={pub.id} className="uprf-publication-card">
                      <div className="uprf-publication-head">
                        <span className={`uprf-pub-badge ${PUBLICATION_TONES[pub.type] ?? ''}`}>
                          {pub.type}
                        </span>
                        {pub.year && <span className="uprf-pub-year">{pub.year}</span>}
                      </div>
                      <h3>{pub.title}</h3>
                      <p className="uprf-publication-desc">{pub.description}</p>
                      <div className="uprf-publication-actions">
                        {pub.fileUrl ? (
                          <a
                            href={sanitizeSafeUrl(pub.fileUrl, '#publications')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="uprf-pub-btn uprf-pub-btn--primary"
                          >
                            <span>{tr('pubDownload')}</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="uprf-pub-office-note">{tr('pubAskOffice')}</span>
                        )}
                        {pub.readUrl && (
                          <button
                            type="button"
                            onClick={() => handleInternalLink(pub.readUrl)}
                            className="uprf-pub-btn"
                          >
                            <span>{tr('pubReadOnSite')}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 10. समाचार, सूचना तथा कार्यक्रम (News hub — ticker / feed / popular) */}
          <section id="public-updates" className="scroll-mt-16 bg-white py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-8">
                <p className="uprf-kicker">{tr('sectionKickerNews')}</p>
                <h2 className="mt-2 text-2xl font-bold text-zinc-950 sm:text-3xl">
                  {tr('sectionTitleNews')}
                </h2>
              </div>
              <div className="uprf-news-controls">
                <div className="uprf-news-search">
                  <input
                    type="search"
                    value={uprfNewsSearch}
                    onChange={(event) => {
                      setUprfNewsSearch(event.target.value);
                      setUprfNewsPage(1);
                    }}
                    placeholder={lang === 'en'
                      ? 'Search titles, summaries or keywords...'
                      : 'समाचार, शीर्षक वा शब्द खोज्नुहोस्...'}
                    aria-label={tr('newsSearchLabel')}
                  />
                </div>
                <div className="uprf-news-categories" aria-label="समाचारको विषय छान्नुहोस्">
                  <button
                    type="button"
                    className={uprfNewsCategory === 'all' ? 'active' : ''}
                    onClick={() => {
                      setUprfNewsCategory('all');
                      setUprfNewsPage(1);
                    }}
                  >
                    {tr('newsAll')}
                  </button>
                  {uprfNewsCategories.map((category) => (
                    <button
                      type="button"
                      key={category}
                      className={uprfNewsCategory === category ? 'active' : ''}
                      onClick={() => {
                        setUprfNewsCategory(category);
                        setUprfNewsPage(1);
                      }}
                    >
                      {trCategory(category)}
                    </button>
                  ))}
                </div>
                <p className="uprf-news-result-count">
                  {trVar('newsTotalLabel', { n: uprfFilteredPosts.length })}
                </p>
              </div>
              <div className="uprf-editorial-layout">
                <aside className="uprf-news-recent uprfNewsVerticalScroll-side uprf-reveal" data-reveal="left">
                  <div className="uprf-news-side-heading">
                    <span className="uprf-news-live-dot"></span>
                    <h3>{tr('newsRecentHeading')}</h3>
                  </div>
                  {tickerPosts.length > 0 ? (
                    <div className="uprf-news-ticker-window uprfNewsVerticalScroll">
                      <div className="uprf-news-ticker-track uprfNewsVerticalScroll-track">
                        {[...tickerPosts, ...tickerPosts].map((post, index) => (
                          <a
                            key={`ticker-${index}-${post.id}`}
                            href={`#post-${post.id}`}
                            onClick={(e) => {
                              e.preventDefault();
                              openNewsArticle(post.id);
                            }}
                            className="uprf-news-ticker-item"
                          >
                            <span className="uprf-news-ticker-category">
                              {trCategory(post.category)}
                            </span>
                            <strong>{post.title}</strong>
                            {post.summary && <span>{post.summary}</span>}
                          </a>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="uprf-news-empty">{tr('newsEmptyRecent')}</p>
                  )}
                </aside>

                <div className="uprf-editorial-main">
                  {uprfFilteredPosts.length === 0 ? (
                    <p className="uprf-news-empty">{tr('newsEmptyFeed')}</p>
                  ) : (
                    <div className="uprf-editorial-post-grid">
                      {uprfVisiblePosts.map((post) => {
                        return (
                          <article
                            key={post.id}
                            id={`post-${post.id}`}
                            className="uprf-editorial-post-card overflow-hidden rounded-xl border border-slate-200 bg-white"
                          >
                            {post.imageUrl && (
                              <button
                                type="button"
                                onClick={() => openNewsArticle(post.id)}
                                className="block w-full overflow-hidden text-left focus-visible:outline-none"
                                aria-label={post.title}
                              >
                                <img
                                  src={post.imageUrl}
                                  alt={post.title}
                                  className="h-48 w-full object-cover"
                                  loading="lazy"
                                  referrerPolicy="no-referrer"
                                />
                              </button>
                            )}
                            <div className="flex flex-col justify-between space-y-3 p-5">
                              <div className="space-y-3">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#B3140A]">
                                  <span>{trCategory(post.category)}</span>
                                  {post.featured && (
                                    <>
                                      <span className="text-slate-300" aria-hidden="true">·</span>
                                      <span className="text-amber-800">{tr('newsFeatured')}</span>
                                    </>
                                  )}
                                  {post.sourceLabel && (
                                    <>
                                      <span className="text-slate-300" aria-hidden="true">·</span>
                                      {post.sourceUrl ? (
                                        <a
                                          className="inline-flex items-center gap-1 text-slate-600 hover:text-[#B3140A]"
                                          href={sanitizeSafeUrl(post.sourceUrl, '#public-updates')}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                        >
                                          <Share2 className="h-3 w-3" aria-hidden="true" />
                                          <span>{post.sourceLabel}</span>
                                        </a>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 text-slate-600">
                                          <Share2 className="h-3 w-3" aria-hidden="true" />
                                          <span>{post.sourceLabel}</span>
                                        </span>
                                      )}
                                    </>
                                  )}
                                </div>
                                <h3 className="text-lg font-bold text-slate-900">
                                  <button
                                    type="button"
                                    onClick={() => openNewsArticle(post.id)}
                                    className="text-left transition-colors hover:text-[#B3140A]"
                                  >
                                    {post.title}
                                  </button>
                                </h3>
                                {post.summary && (
                                  <p className="line-clamp-3 text-sm text-slate-600">{post.summary}</p>
                                )}
                              </div>

                              <div className="uprf-article-actions border-t border-slate-100 pt-3">
                                <button
                                  type="button"
                                  onClick={() => openNewsArticle(post.id)}
                                  className="uprf-article-read-btn"
                                >
                                  <span>{tr('newsReadMore')}</span>
                                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <button type="button" onClick={() => copyPostLink(post)}>
                                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>
                                    {copiedPostId === post.id
                                      ? tr('newsLinkCopied')
                                      : copyErrorPostId === post.id
                                        ? tr('newsLinkCopyFailed')
                                        : tr('newsCopyLink')}
                                  </span>
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>

                <aside className="uprf-news-popular uprf-reveal" data-reveal="right">
                  <div className="uprf-news-side-heading">
                    <span className="uprf-news-popular-mark">★</span>
                    <h3>{tr('newsPopularHeading')}</h3>
                  </div>
                  <div className="uprf-news-popular-list">
                    {popularPosts.length > 0 ? (
                      popularPosts.map((post, index) => (
                        <a
                          key={`popular-${post.id}`}
                          href={`#post-${post.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            openNewsArticle(post.id);
                          }}
                          className={`uprf-news-popular-card uprf-news-popular-card-${index + 1}`}
                        >
                          {post.imageUrl && (
                            <img
                              src={post.imageUrl}
                              alt={post.title}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                            />
                          )}
                          <span className="uprf-news-popular-number">०{index + 1}</span>
                          <span className="uprf-news-popular-category">
                            {trCategory(post.category)}
                          </span>
                          <strong>{post.title}</strong>
                          {post.summary && (
                            <span className="uprf-news-popular-summary">{post.summary}</span>
                          )}
                        </a>
                      ))
                    ) : (
                      <p className="uprf-news-empty">{tr('newsEmptyRecent')}</p>
                    )}
                  </div>
                </aside>
              </div>
              {uprfFilteredPosts.length > UPRF_NEWS_PER_PAGE && (
                <nav className="uprf-news-pagination" aria-label="समाचार पृष्ठहरू">
                  <button
                    type="button"
                    disabled={uprfCurrentNewsPage === 1}
                    onClick={() => setUprfNewsPage((page) => Math.max(1, page - 1))}
                  >
                    {tr('newsPrev')}
                  </button>
                  <span>
                    {trVar('newsPageOf', { a: uprfCurrentNewsPage, b: uprfNewsTotalPages })}
                  </span>
                  <button
                    type="button"
                    disabled={uprfCurrentNewsPage >= uprfNewsTotalPages}
                    onClick={() => setUprfNewsPage((page) => Math.min(uprfNewsTotalPages, page + 1))}
                  >
                    {tr('newsNext')}
                  </button>
                </nav>
              )}
            </div>
          </section>

          {/* 11. कार्यक्रम तालिका (Event calendar — synced with `event` posts) */}
          <section
            id="events"
            className="scroll-mt-16 border-t border-zinc-200 bg-zinc-50 py-16 sm:py-20 lg:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl">
                <p className="uprf-kicker">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tr('eventsKicker')}</span>
                </p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="mt-2 font-display text-2xl font-bold leading-snug text-zinc-950 sm:text-3xl"
                >
                  {tr('eventsHeading')}
                </h2>
                <p className="mt-3 text-sm leading-[1.75] text-zinc-600 sm:text-base">
                  {tr('eventsLead')}
                </p>
              </div>

              <div className="mt-8 grid gap-8 lg:grid-cols-2">
                <div className="uprf-events-panel">
                  <h3 className="uprf-events-heading">
                    <span className="uprf-events-dot" aria-hidden="true"></span>
                    {tr('eventsUpcoming')} ({upcomingEvents.length})
                  </h3>
                  {upcomingEvents.length === 0 ? (
                    <p className="uprf-empty-note">{tr('eventsEmptyUpcoming')}</p>
                  ) : (
                    <div className="uprf-events-list">
                      {upcomingEvents.map((post) => (
                        <article key={post.id} className="uprf-event-card">
                          <div className="uprf-event-date" aria-label={tr('eventsDateLabel')}>
                            {post.eventDate ? (
                              <strong>{formatEventDate(post.eventDate, lang)}</strong>
                            ) : (
                              <strong>{lang === 'en' ? 'Date TBA' : 'मिति घोषणा बाँकी'}</strong>
                            )}
                          </div>
                          <div className="uprf-event-body">
                            <p className="uprf-event-category">{trCategory(post.category)}</p>
                            <h4>
                              <a
                                href={`#post-${post.id}`}
                                onClick={(e) => {
                                  e.preventDefault();
                                  openNewsArticle(post.id);
                                }}
                              >
                                {post.title}
                              </a>
                            </h4>
                            {post.summary && <p>{post.summary}</p>}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                <div className="uprf-events-panel uprf-events-panel--muted">
                  <h3 className="uprf-events-heading">
                    {tr('eventsPast')} ({pastEvents.length})
                  </h3>
                  {pastEvents.length === 0 ? (
                    <p className="uprf-empty-note">{tr('eventsEmptyPast')}</p>
                  ) : (
                    <div className="uprf-events-list">
                      {pastEvents.map((post) => (
                        <article key={post.id} className="uprf-event-card uprf-event-card--past">
                          <div className="uprf-event-date">
                            {post.eventDate && (
                              <strong>{formatEventDate(post.eventDate, lang)}</strong>
                            )}
                          </div>
                          <div className="uprf-event-body">
                            <p className="uprf-event-category">{trCategory(post.category)}</p>
                            <h4>
                              <a
                                href={`#post-${post.id}`}
                                onClick={(e) => {
                                  e.preventDefault();
                                  openNewsArticle(post.id);
                                }}
                              >
                                {post.title}
                              </a>
                            </h4>
                            {post.summary && <p>{post.summary}</p>}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 12. जिल्ला तथा स्थानीय कमिटी निर्देशिका (District directory) */}
          <section
            id="directory"
            className="scroll-mt-16 border-t border-zinc-200 bg-white py-16 sm:py-20 lg:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl">
                <p className="uprf-kicker">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tr('directoryKicker')}</span>
                </p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="mt-2 font-display text-2xl font-bold leading-snug text-zinc-950 sm:text-3xl"
                >
                  {tr('directoryHeading')}
                </h2>
                <p className="mt-3 text-sm leading-[1.75] text-zinc-600 sm:text-base">
                  {tr('directoryLead')}
                </p>
              </div>

              <div className="uprf-directory-controls mt-8">
                <div className="uprf-directory-search">
                  <input
                    type="search"
                    value={directorySearch}
                    onChange={(event) => setDirectorySearch(event.target.value)}
                    placeholder={tr('directorySearchLabel')}
                    aria-label={tr('directorySearchLabel')}
                  />
                </div>
                <div className="uprf-directory-pills" role="group" aria-label={tr('directoryProvince')}>
                  <button
                    type="button"
                    className={directoryProvince === 'all' ? 'active' : ''}
                    onClick={() => setDirectoryProvince('all')}
                  >
                    {tr('directoryAllProvinces')}
                  </button>
                  {activeProvincesInDirectory.map((province) => (
                    <button
                      key={province}
                      type="button"
                      className={directoryProvince === province ? 'active' : ''}
                      onClick={() => setDirectoryProvince(province)}
                    >
                      {province}
                    </button>
                  ))}
                </div>
                <p className="uprf-directory-count">
                  {filteredDirectory.length} {tr('directoryDistrict')}
                </p>
              </div>

              {filteredDirectory.length === 0 ? (
                <p className="uprf-empty-note mt-6">{tr('directoryEmpty')}</p>
              ) : (
                <div className="uprf-directory-grid mt-6">
                  {filteredDirectory.map((entry) => (
                    <article key={entry.id} className="uprf-directory-card">
                      <div className="uprf-directory-card-head">
                        <h3>{entry.districtNe}</h3>
                        <span className="uprf-directory-province">{entry.province}</span>
                      </div>
                      <p className="uprf-directory-en">{entry.districtEn}</p>
                      <div className="uprf-directory-note">
                        <p className="uprf-directory-note-label">{tr('directoryNoteHeading')}</p>
                        <p>{entry.coordinationNote}</p>
                        {entry.contact ? (
                          <p className="uprf-directory-contact">{entry.contact}</p>
                        ) : (
                          <p className="uprf-directory-contact uprf-directory-contact--central">
                            {tr('directoryCentralNote')}
                          </p>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 12b. सहभागी हुनुहोस् (Join CTA band) */}
          <section
            id="join"
            className="uprf-cta-band scroll-mt-16 py-14 sm:py-16"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="uprf-cta-panel uprf-reveal">
                <div className="uprf-cta-text">
                  <p className="uprf-kicker uprf-kicker--gold">
                    <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tr('ctaKicker')}</span>
                  </p>
                  <h2
                    style={{ textWrap: 'balance' }}
                    className="mt-2 font-display text-2xl font-black leading-snug text-white sm:text-3xl"
                  >
                    {tr('ctaHeading')}
                  </h2>
                  <p className="mt-3 max-w-2xl text-sm leading-[1.8] text-zinc-200 sm:text-base">
                    {tr('ctaBody')}
                  </p>
                </div>
                <div className="uprf-cta-actions">
                  <button
                    type="button"
                    onClick={() => handleNavigateHomeSection('membership')}
                    className="uprf-cta-btn uprf-cta-btn--gold"
                  >
                    <span>{tr('ctaJoin')}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateHomeSection('contact')}
                    className="uprf-cta-btn uprf-cta-btn--ghost"
                  >
                    <span>{tr('ctaContact')}</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 13. सदस्यता / ऐक्यबद्धता दर्ता (Public membership registration) */}
          <section
            id="membership"
            className="scroll-mt-16 border-t border-zinc-200 bg-zinc-50 py-16 sm:py-20 lg:py-24"
          >
            <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
              <div className="uprf-reveal space-y-6 lg:col-span-5" data-reveal="left">
                <div>
                  <p className="uprf-kicker">
                    <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tr('membershipKicker')}</span>
                  </p>
                  <h2
                    style={{ textWrap: 'balance' }}
                    className="mt-2 font-display text-2xl font-bold leading-snug text-zinc-950 sm:text-3xl"
                  >
                    {tr('membershipHeading')}
                  </h2>
                  <p className="mt-3 text-sm leading-[1.75] text-zinc-600 sm:text-base">
                    {tr('membershipLead')}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-5">
                  <p className="text-xs font-semibold text-zinc-800">
                    {tr('membershipPrivacyNote')}
                  </p>
                  {!isOnline && (
                    <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                      {tr('membershipOfflineNote')}
                    </p>
                  )}
                </div>
              </div>

              <div className="uprf-reveal lg:col-span-7" data-reveal="right">
                <div className="rounded-xl border border-zinc-200 bg-white p-6 sm:p-8">
                  <h3 className="font-display text-xl font-bold text-zinc-950">
                    {tr('membershipHeading')}
                  </h3>

                  {membershipRecord ? (
                    <div
                      role="status"
                      className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-950"
                    >
                      <div className="flex items-start gap-3">
                        <CheckCircle2
                          className="mt-0.5 h-5 w-5 text-emerald-700 shrink-0"
                          aria-hidden="true"
                        />
                        <div>
                          <h4 className="text-base font-bold">
                            {tr('membershipSuccessTitle')}
                          </h4>
                          <p className="mt-2 text-sm leading-relaxed text-emerald-900">
                            {trVar('membershipSuccessBody', {
                              name: membershipRecord.name,
                              ref: membershipRecord.refId,
                            })}
                          </p>
                          {membershipRecord.offline && (
                            <p className="mt-2 text-xs font-medium text-emerald-800">
                              {tr('membershipSuccessOffline')}
                            </p>
                          )}
                          <button
                            type="button"
                            onClick={resetMembershipForm}
                            className="mt-4 inline-flex min-h-[40px] items-center rounded-lg border border-emerald-800 px-4 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                          >
                            {tr('membershipAnother')}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={submitMembership} noValidate className="mt-6 space-y-5">
                      {membershipError && (
                        <div
                          role="alert"
                          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 sm:text-sm"
                        >
                          {membershipError}
                        </div>
                      )}

                      <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                          <label htmlFor="member-name" className="block text-xs font-semibold text-zinc-800">
                            {tr('membershipName')}
                          </label>
                          <input
                            id="member-name"
                            type="text"
                            value={memberName}
                            onChange={(e) => setMemberName(e.target.value)}
                            placeholder={lang === 'en' ? 'Your full name' : 'तपाईंको पूरा नाम'}
                            className="mt-1.5 w-full min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-[#B3140A] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label htmlFor="member-contact" className="block text-xs font-semibold text-zinc-800">
                            {tr('membershipContact')}
                          </label>
                          <input
                            id="member-contact"
                            type="text"
                            value={memberContact}
                            onChange={(e) => setMemberContact(e.target.value)}
                            placeholder="+977-98XXXXXXXX वा email@example.com"
                            className="mt-1.5 w-full min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-[#B3140A] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                          <label htmlFor="member-district" className="block text-xs font-semibold text-zinc-800">
                            {tr('membershipDistrict')}
                          </label>
                          <input
                            id="member-district"
                            type="text"
                            list="uprf-district-options"
                            value={memberDistrict}
                            onChange={(e) => setMemberDistrict(e.target.value)}
                            placeholder={lang === 'en'
                              ? 'e.g. Sarlahi, Kathmandu...'
                              : 'उदाहरण: सर्लाही, काठमाडौं...'}
                            className="mt-1.5 w-full min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-[#B3140A] focus:outline-none"
                          />
                          <datalist id="uprf-district-options">
                            {siteContent.directory.map((entry) => (
                              <option key={entry.id} value={entry.districtNe}>
                                {entry.districtEn}
                              </option>
                            ))}
                          </datalist>
                        </div>
                        <div>
                          <label htmlFor="member-province" className="block text-xs font-semibold text-zinc-800">
                            {tr('membershipProvince')}
                          </label>
                          <select
                            id="member-province"
                            value={memberProvince}
                            onChange={(e) => setMemberProvince(e.target.value)}
                            className="mt-1.5 w-full min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#B3140A] focus:outline-none"
                          >
                            <option value="">{tr('membershipProvinceNone')}</option>
                            {PROVINCE_ORDER.map((province) => (
                              <option key={province} value={province}>
                                {province}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="member-interest" className="block text-xs font-semibold text-zinc-800">
                          {tr('membershipInterest')}
                        </label>
                        <select
                          id="member-interest"
                          value={memberInterest}
                          onChange={(e) => setMemberInterest(e.target.value)}
                          className="mt-1.5 w-full min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#B3140A] focus:outline-none"
                        >
                          <option value="general">{tr('membershipInterestGeneral')}</option>
                          <option value="meter_byaj">{tr('membershipInterestMeterByaj')}</option>
                          <option value="land_rights">{tr('membershipInterestLand')}</option>
                          <option value="financial_literacy">{tr('membershipInterestFinancial')}</option>
                          <option value="youth_civic">{tr('membershipInterestYouth')}</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="member-message" className="block text-xs font-semibold text-zinc-800">
                          {tr('membershipMessage')}
                        </label>
                        <textarea
                          id="member-message"
                          rows={4}
                          value={memberMessage}
                          onChange={(e) => setMemberMessage(e.target.value)}
                          placeholder={lang === 'en'
                            ? 'Tell us briefly about yourself...'
                            : 'तपाईंको छोटो परिचय वा सन्देश लेख्नुहोस्...'}
                          className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#B3140A] focus:outline-none"
                        />
                      </div>

                      <div className="pt-1">
                        <button
                          type="submit"
                          disabled={membershipSubmitting}
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#B3140A] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B3140A] whitespace-nowrap disabled:opacity-60"
                        >
                          <span>
                            {membershipSubmitting
                              ? tr('membershipSubmitting')
                              : tr('membershipSubmit')}
                          </span>
                          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </section>

          {publishedPages.length > 0 && (
            <section id="public-pages" className="scroll-mt-16 bg-zinc-50 py-14">
              <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                <h2 className="text-2xl font-bold text-zinc-950">{tr('navDocuments')}</h2>
                {publishedPages.map((page) => (
                  <article key={page.id} id={`page-${page.slug}`} className="rounded-xl border border-zinc-200 bg-white p-6">
                    <h3 className="mb-3 text-xl font-bold text-zinc-950">{page.title}</h3>
                    <p className="whitespace-pre-wrap text-sm leading-7 text-zinc-700">{page.body}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* 14. सम्पर्क तथा सूचना (Contact & Official Information) */}
          <section
            id="contact"
            className="scroll-mt-16 border-t border-zinc-200 bg-zinc-50 py-16 sm:py-20 lg:py-24"
          >
            <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
              <div className="space-y-8 uprf-reveal lg:col-span-5" data-reveal="left">
                <div>
                  <p className="uprf-kicker">{contact.kicker}</p>
                  <h2
                    style={{ textWrap: 'balance' }}
                    className="mt-2 font-display text-2xl font-bold leading-snug text-zinc-950 sm:text-3xl"
                  >
                    {contact.heading}
                  </h2>
                  <p className="mt-3 text-sm leading-[1.75] text-zinc-600 sm:text-base">
                    {contact.lead}
                  </p>
                </div>

                <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
                  {contact.infoItems.map((item) => (
                    <div key={item.id} className="p-4 sm:px-5">
                      <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
                        {item.id === 'address' && (
                          <MapPin
                            className="h-3.5 w-3.5 text-[#B3140A]"
                            aria-hidden="true"
                          />
                        )}
                        {item.id === 'phone' && (
                          <Phone
                            className="h-3.5 w-3.5 text-[#B3140A]"
                            aria-hidden="true"
                          />
                        )}
                        {item.id === 'email' && (
                          <Mail
                            className="h-3.5 w-3.5 text-[#B3140A]"
                            aria-hidden="true"
                          />
                        )}
                        {item.id === 'hours' && (
                          <Shield
                            className="h-3.5 w-3.5 text-[#B3140A]"
                            aria-hidden="true"
                          />
                        )}
                        <span>{item.label}</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-zinc-900">
                        {item.value}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {item.placeholderNote}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-zinc-200 bg-white p-5">
                  <h3 className="text-sm font-bold text-zinc-950">
                    {contact.socialHeading}
                  </h3>
                  <div className="mt-3 divide-y divide-zinc-100">
                    {contact.socialLinks.map((soc) => {
                      const validHref = soc.href && /^https?:\/\//i.test(soc.href.trim()) ? soc.href.trim() : undefined;
                      return (
                        <div key={soc.id} className="py-3 first:pt-1 last:pb-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500">
                              {soc.id === 'website' ? (
                                <Globe
                                  className="h-3.5 w-3.5 text-[#B3140A]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Share2
                                  className="h-3.5 w-3.5 text-[#B3140A]"
                                  aria-hidden="true"
                                />
                              )}
                              {soc.label}
                            </span>
                            {validHref && (
                              <a
                                href={validHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={soc.label}
                                className="text-zinc-500 hover:text-[#B3140A]"
                              >
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                          {validHref ? (
                            <a
                              href={validHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-block text-sm font-medium text-zinc-900 hover:text-[#B3140A] hover:underline break-words"
                            >
                              {soc.value}
                            </a>
                          ) : (
                            <p className="mt-1 text-sm font-medium text-zinc-900 break-words">
                              {soc.value}
                            </p>
                          )}
                          <p className="mt-0.5 text-xs text-zinc-500">
                            {soc.placeholderNote}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Interactive Validated Inquiry Form */}
              <div className="uprf-reveal lg:col-span-7" data-reveal="right">
                <div className="rounded-xl border border-zinc-200 bg-white p-6 sm:p-8">
                  <h3 className="font-display text-xl font-bold text-zinc-950">
                    {contact.formHeading}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-500 sm:text-sm">
                    {contact.formNote}
                  </p>

                  {submittedRecord ? (
                    <div
                      role="status"
                      className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-950"
                    >
                      <div className="flex items-start gap-3">
                        <CheckCircle2
                          className="mt-0.5 h-5 w-5 text-emerald-700 shrink-0"
                          aria-hidden="true"
                        />
                        <div>
                          <h4 className="text-base font-bold">
                            तपाईंको सम्पर्क सन्देश सफलतापूर्वक अभिलेख गरियो
                          </h4>
                          <p className="mt-2 text-sm leading-relaxed text-emerald-900">
                            धन्यवाद,{' '}
                            <span className="font-semibold">
                              {submittedRecord.name}
                            </span>{' '}
                            ({submittedRecord.district})। सम्पर्क विवरण (
                            {submittedRecord.contact}) सहितको सन्देश तयार गरिएको छ।
                          </p>
                          <button
                            type="button"
                            onClick={() => setSubmittedRecord(null)}
                            className="mt-4 inline-flex min-h-[40px] items-center rounded-lg border border-emerald-800 px-4 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                          >
                            अर्को सन्देश पठाउनुहोस्
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleContactSubmit}
                      noValidate
                      className="mt-6 space-y-5"
                    >
                      {formError && (
                        <div
                          role="alert"
                          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 sm:text-sm"
                        >
                          {formError}
                        </div>
                      )}

                      <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="contact-name"
                            className="block text-xs font-semibold text-zinc-800"
                          >
                            पूरा नाम <span className="text-[#B3140A]">*</span>
                          </label>
                          <input
                            id="contact-name"
                            type="text"
                            value={senderName}
                            onChange={(e) => setSenderName(e.target.value)}
                            placeholder="तपाईंको पूरा नाम"
                            className="mt-1.5 w-full min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-[#B3140A] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="contact-info"
                            className="block text-xs font-semibold text-zinc-800"
                          >
                            फोन नम्बर वा इमेल{' '}
                            <span className="text-[#B3140A]">*</span>
                          </label>
                          <input
                            id="contact-info"
                            type="text"
                            value={senderContact}
                            onChange={(e) => setSenderContact(e.target.value)}
                            placeholder="+977-98XXXXXXXX वा email@example.com"
                            className="mt-1.5 w-full min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-[#B3140A] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="contact-district"
                          className="block text-xs font-semibold text-zinc-800"
                        >
                          जिल्ला / स्थानीय तह
                        </label>
                        <input
                          id="contact-district"
                          type="text"
                          value={senderDistrict}
                          onChange={(e) => setSenderDistrict(e.target.value)}
                          placeholder="उदाहरण: सर्लाही, काठमाडौं, नवलपरासी..."
                          className="mt-1.5 w-full min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-[#B3140A] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="contact-message"
                          className="block text-xs font-semibold text-zinc-800"
                        >
                          सन्देश वा विषय{' '}
                          <span className="text-[#B3140A]">*</span>
                        </label>
                        <textarea
                          id="contact-message"
                          rows={4}
                          value={senderMessage}
                          onChange={(e) => setSenderMessage(e.target.value)}
                          placeholder="तपाईंको विषय, सुझाव वा सम्पर्क प्रयोजन स्पष्ट लेख्नुहोस्..."
                          className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#B3140A] focus:outline-none"
                        />
                      </div>

                      <div className="pt-1">
                        <button
                          type="submit"
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#B3140A] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B3140A] whitespace-nowrap"
                        >
                          <span>सन्देश पठाउनुहोस्</span>
                          <ArrowRight
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </section>
          {/* 15. कार्यक्रम पात्रो (Programme calendar — LAST section) */}
          <section
            id="calendar"
            className="scroll-mt-16 border-t border-zinc-200 bg-white py-16 sm:py-20 lg:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="uprf-reveal max-w-2xl">
                <p className="uprf-kicker">
                  <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tr('navCalendar')}</span>
                </p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="mt-2 font-display text-2xl font-bold leading-snug text-zinc-950 sm:text-3xl"
                >
                  {tr('calHeading')}
                </h2>
                <p className="mt-3 text-sm leading-[1.75] text-zinc-600 sm:text-base">
                  {tr('calLead')}
                </p>
              </div>

              <div className="uprf-calendar-layout mt-8">
                <div className="uprf-calendar-panel uprf-reveal">
                  <div className="uprf-calendar-head">
                    <h3 className="uprf-calendar-month">{calMonthTitle}</h3>
                    <div className="uprf-calendar-nav">
                      <button
                        type="button"
                        onClick={() => calGoMonth(-1)}
                        aria-label={tr('calPrevMonth')}
                      >
                        ←
                      </button>
                      <button type="button" onClick={calGoToday} className="uprf-calendar-today-btn">
                        {tr('calToday')}
                      </button>
                      <button
                        type="button"
                        onClick={() => calGoMonth(1)}
                        aria-label={tr('calNextMonth')}
                      >
                        →
                      </button>
                    </div>
                  </div>

                  <div className="uprf-calendar-grid" role="grid" aria-label={calMonthTitle}>
                    {calWeekdayLabels.map((label) => (
                      <div key={`dow-${label}`} className="uprf-cal-dow">
                        {label}
                      </div>
                    ))}
                    {calCells.map((cell, index) =>
                      cell === null ? (
                        <div key={`blank-${index}`} className="uprf-cal-day uprf-cal-day--out" />
                      ) : (
                        <button
                          key={cell.adIso}
                          type="button"
                          onClick={() => setCalSelected(cell.adIso)}
                          className={[
                            'uprf-cal-day',
                            cell.adIso === todayISO ? 'uprf-cal-day--today' : '',
                            eventsByDate.has(cell.adIso) ? 'uprf-cal-day--event' : '',
                            calSelected === cell.adIso ? 'uprf-cal-day--selected' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          aria-label={formatEventDate(cell.adIso, lang)}
                          aria-pressed={calSelected === cell.adIso}
                        >
                          <span>
                            {lang === 'ne' ? toDevanagariDigits(cell.bsDay) : cell.bsDay}
                          </span>
                          {eventsByDate.has(cell.adIso) && (
                            <span className="uprf-cal-dot" aria-hidden="true" />
                          )}
                        </button>
                      )
                    )}
                  </div>
                  <p className="uprf-calendar-hint">{tr('calHint')}</p>
                </div>

                <div className="uprf-calendar-side uprf-reveal">
                  <h3 className="uprf-events-heading">
                    <span className="uprf-events-dot" aria-hidden="true" />
                    {calSelected ? tr('calSelectedHeading') : tr('calMonthEvents')}
                    {calSelected && (
                      <span className="uprf-cal-selected-date">
                        {formatEventDate(calSelected, lang)}
                      </span>
                    )}
                  </h3>
                  {calSelected && calSelectedEvents !== null && (
                    <button
                      type="button"
                      className="uprf-cal-clear"
                      onClick={() => setCalSelected(null)}
                    >
                      {tr('calMonthEvents')} ↺
                    </button>
                  )}
                  {calDisplayEvents.length === 0 ? (
                    <p className="uprf-empty-note">{tr('calNoMonthEvents')}</p>
                  ) : (
                    <div className="uprf-events-list">
                      {calDisplayEvents.map((post) => (
                        <article key={post.id} className="uprf-event-card">
                          <div className="uprf-event-date">
                            {post.eventDate && (
                              <strong>{formatEventDate(post.eventDate, lang)}</strong>
                            )}
                          </div>
                          <div className="uprf-event-body">
                            <p className="uprf-event-category">{trCategory(post.category)}</p>
                            <h4>
                              <a
                                href={`#post-${post.id}`}
                                onClick={(e) => {
                                  e.preventDefault();
                                  openNewsArticle(post.id);
                                }}
                              >
                                {post.title}
                              </a>
                            </h4>
                            {post.summary && <p>{post.summary}</p>}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {activeReadingPost && (
        <NewsArticleReader
          post={activeReadingPost}
          allPosts={publishedPosts}
          onClose={closeNewsArticle}
          onSelectPost={openNewsArticle}
          onCopyLink={copyPostLink}
          copiedPostId={copiedPostId}
          copyErrorPostId={copyErrorPostId}
        />
      )}
    </PublicSiteShell>
  );
};

/**
 * Public provider boundary: every consumer (this page, the shell, org
 * detail pages) reads the Nepali/English language state from here.
 */
export const HomeLandingPage: React.FC<HomeLandingPageProps> = (props) => (
  <PublicLangProvider>
    <HomeLandingPageInner {...props} />
  </PublicLangProvider>
);
