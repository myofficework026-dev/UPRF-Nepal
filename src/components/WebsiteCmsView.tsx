import React, { useEffect, useMemo, useState } from 'react';
import { deleteDoc, doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { HOMEPAGE_CONTENT } from '../data/homepageContent';
import { CONSTITUENT_ORGANIZATIONS } from '../data/organizationsContent';
import {
  DISTRICT_DIRECTORY,
  GALLERY_ITEMS,
  IDEOLOGY_CONTENT,
  SITE_PUBLICATIONS,
} from '../data/publicContent';
import type { StaffUser } from '../types';

interface Props {
  currentUser: StaffUser | null;
  isAdmin: boolean;
  adminEmail: string | null;
}

type ContentItem = {
  id: string;
  title: string;
  summary: string;
  body: string;
  category: 'news' | 'notice' | 'press_release' | 'event';
  imageUrl: string;
  status: 'draft' | 'published';
  createdAt?: string;
  /** Editorial flags shown on the public site. */
  featured?: boolean;
  popular?: boolean;
  /** ISO date (YYYY-MM-DD) for `event` posts. */
  eventDate?: string;
  /** Curated social-media provenance. */
  sourceLabel?: string;
  sourceUrl?: string;
};

type ContentPage = {
  id: string;
  title: string;
  slug: string;
  body: string;
  status: 'draft' | 'published';
};

type PublicationRecord = {
  id: string;
  title: string;
  type: 'manifesto' | 'report' | 'pamphlet' | 'statement';
  description: string;
  fileUrl: string;
  readUrl: string;
  year: string;
};

type GalleryRecord = {
  id: string;
  kind: 'photo' | 'video';
  src: string;
  title: string;
  caption: string;
};

type SocialChannelRecord = {
  id: string;
  label: string;
  url: string;
};

const DEFAULT_CONTENT = {
  homepage: HOMEPAGE_CONTENT,
  organizations: CONSTITUENT_ORGANIZATIONS,
  posts: [] as ContentItem[],
  pages: [] as ContentPage[],
  publications: SITE_PUBLICATIONS as PublicationRecord[],
  gallery: GALLERY_ITEMS as GalleryRecord[],
  directory: DISTRICT_DIRECTORY,
  ideology: IDEOLOGY_CONTENT,
};

type Content = typeof DEFAULT_CONTENT;

const homepageSections = [
  ['organization', 'वेबसाइट परिचय'],
  ['navigation', 'Navigation Menu'],
  ['hero', 'Homepage Banner'],
  ['about', 'हाम्रो परिचय'],
  ['objectives', 'उद्देश्यहरू'],
  ['activities', 'गतिविधिहरू'],
  ['contact', 'सम्पर्क विवरण'],
  ['footer', 'Footer'],
] as const;

const CATEGORY_OPTIONS: { value: ContentItem['category']; label: string }[] = [
  { value: 'news', label: 'समाचार' },
  { value: 'notice', label: 'सूचना' },
  { value: 'press_release', label: 'प्रेस विज्ञप्ति' },
  { value: 'event', label: 'कार्यक्रम' },
];

const PUBLICATION_TYPE_OPTIONS: PublicationRecord['type'][] = [
  'manifesto',
  'report',
  'pamphlet',
  'statement',
];

/** Offline-safe merge of a saved draft over the current defaults. */
function normalizeSavedContent(saved: Partial<Content> | null | undefined): Content {
  if (!saved) return DEFAULT_CONTENT;
  return {
    homepage:
      saved.homepage && typeof saved.homepage === 'object'
        ? { ...HOMEPAGE_CONTENT, ...saved.homepage }
        : DEFAULT_CONTENT.homepage,
    organizations:
      Array.isArray(saved.organizations) && saved.organizations.length === 4
        ? saved.organizations
        : DEFAULT_CONTENT.organizations,
    posts: Array.isArray(saved.posts) ? saved.posts : [],
    pages: Array.isArray(saved.pages) ? saved.pages : [],
    publications: Array.isArray(saved.publications)
      ? saved.publications
      : DEFAULT_CONTENT.publications,
    gallery: Array.isArray(saved.gallery) ? saved.gallery : DEFAULT_CONTENT.gallery,
    directory: Array.isArray(saved.directory)
      ? saved.directory
      : DEFAULT_CONTENT.directory,
    ideology:
      saved.ideology && typeof saved.ideology === 'object'
        ? { ...IDEOLOGY_CONTENT, ...saved.ideology }
        : DEFAULT_CONTENT.ideology,
  };
}

export const WebsiteCmsView: React.FC<Props> = ({
  currentUser,
  isAdmin,
  adminEmail,
}) => {
  const [content, setContent] = useState<Content>(DEFAULT_CONTENT);
  const [section, setSection] = useState('organization');
  const [organizationIndex, setOrganizationIndex] = useState(0);
  const [editorText, setEditorText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [editorError, setEditorError] = useState('');
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [postTitle, setPostTitle] = useState('');
  const [postSummary, setPostSummary] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postImage, setPostImage] = useState('');
  const [postCategory, setPostCategory] = useState<ContentItem['category']>('news');
  const [postFeatured, setPostFeatured] = useState(false);
  const [postPopular, setPostPopular] = useState(false);
  const [postEventDate, setPostEventDate] = useState('');
  const [postSourceLabel, setPostSourceLabel] = useState('');
  const [postSourceUrl, setPostSourceUrl] = useState('');

  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [pageTitle, setPageTitle] = useState('');
  const [pageSlug, setPageSlug] = useState('');
  const [pageBody, setPageBody] = useState('');

  const [editingPublicationId, setEditingPublicationId] = useState<string | null>(null);
  const [pubTitle, setPubTitle] = useState('');
  const [pubType, setPubType] = useState<PublicationRecord['type']>('statement');
  const [pubDescription, setPubDescription] = useState('');
  const [pubFileUrl, setPubFileUrl] = useState('');
  const [pubReadUrl, setPubReadUrl] = useState('');
  const [pubYear, setPubYear] = useState('');

  const [editingGalleryId, setEditingGalleryId] = useState<string | null>(null);
  const [galleryKind, setGalleryKind] = useState<GalleryRecord['kind']>('photo');
  const [gallerySrc, setGallerySrc] = useState('');
  const [galleryTitle, setGalleryTitle] = useState('');
  const [galleryCaption, setGalleryCaption] = useState('');

  const [channelLabel, setChannelLabel] = useState('');
  const [channelUrl, setChannelUrl] = useState('');
  const [confirmAction, setConfirmAction] = useState<string | null>(null);

  const socialChannels = useMemo<SocialChannelRecord[]>(() => {
    // Simple, stable storage inside the draft: channels live in the CMS
    // JSON under `homepage._socialChannels` (editors can also edit JSON).
    const raw = (content.homepage as unknown as {
      _socialChannels?: SocialChannelRecord[];
    })._socialChannels;
    return Array.isArray(raw) ? raw : [];
  }, [content.homepage]);

  const resetPageForm = () => {
    setEditingPageId(null);
    setPageTitle('');
    setPageSlug('');
    setPageBody('');
  };

  const savePage = () => {
    if (!pageTitle.trim() || !pageSlug.trim() || !pageBody.trim()) {
      setMessage('शीर्षक, URL नाम र विवरण अनिवार्य छन्।');
      return;
    }

    const item: ContentPage = {
      id: editingPageId ?? `page-${Date.now()}`,
      title: pageTitle.trim(),
      slug: pageSlug.trim().toLowerCase().replace(/\s+/g, '-'),
      body: pageBody.trim(),
      status: editingPageId
        ? content.pages.find((page) => page.id === editingPageId)?.status ?? 'draft'
        : 'draft',
    };

    setContent((previous) => ({
      ...previous,
      pages: editingPageId
        ? previous.pages.map((page) => page.id === editingPageId ? item : page)
        : [item, ...previous.pages],
    }));

    resetPageForm();
    setMessage('Page सूचीमा थपियो। परिवर्तन सुरक्षित गर्न Save Draft थिच्नुहोस्।');
  };

  const editPage = (page: ContentPage) => {
    setEditingPageId(page.id);
    setPageTitle(page.title);
    setPageSlug(page.slug);
    setPageBody(page.body);
  };

  const deletePage = (id: string) => {
    setContent((previous) => ({
      ...previous,
      pages: previous.pages.filter((page) => page.id !== id),
    }));

    if (editingPageId === id) resetPageForm();
    setConfirmAction(null);
    setMessage('Page हटाइयो। स्थायी रूपमा सुरक्षित गर्न Save Draft थिच्नुहोस्।');
  };


  const resetPostForm = () => {
    setEditingPostId(null);
    setPostTitle('');
    setPostSummary('');
    setPostBody('');
    setPostImage('');
    setPostCategory('news');
    setPostFeatured(false);
    setPostPopular(false);
    setPostEventDate('');
    setPostSourceLabel('');
    setPostSourceUrl('');
  };

  const savePost = () => {
    if (!postTitle.trim() || !postBody.trim()) {
      setMessage('शीर्षक र पूरा विवरण अनिवार्य छन्।');
      return;
    }

    if (postCategory === 'event' && !postEventDate.trim()) {
      setMessage('कार्यक्रम पोस्टका लागि मिति (YYYY-MM-DD) अनिवार्य छ।');
      return;
    }

    const previousItem = editingPostId
      ? content.posts.find((post) => post.id === editingPostId)
      : undefined;

    const item: ContentItem = {
      id: editingPostId ?? `post-${Date.now()}`,
      title: postTitle.trim(),
      summary: postSummary.trim(),
      body: postBody.trim(),
      category: postCategory,
      imageUrl: postImage.trim(),
      status: editingPostId
        ? previousItem?.status ?? 'draft'
        : 'draft',
      featured: postFeatured,
      popular: postPopular,
      eventDate: postCategory === 'event' ? postEventDate.trim() : '',
      sourceLabel: postSourceLabel.trim(),
      sourceUrl: postSourceUrl.trim(),
      createdAt: previousItem?.createdAt ?? new Date().toISOString(),
    };

    setContent((previous) => ({
      ...previous,
      posts: editingPostId
        ? previous.posts.map((post) => post.id === editingPostId ? item : post)
        : [item, ...previous.posts],
    }));

    resetPostForm();
    setMessage('सामग्री सूचीमा थपियो। परिवर्तन सुरक्षित गर्न Save Draft थिच्नुहोस्।');
  };

  const editPost = (post: ContentItem) => {
    setEditingPostId(post.id);
    setPostTitle(post.title);
    setPostSummary(post.summary);
    setPostBody(post.body);
    setPostImage(post.imageUrl);
    setPostCategory(post.category);
    setPostFeatured(Boolean(post.featured));
    setPostPopular(Boolean(post.popular));
    setPostEventDate(post.eventDate ?? '');
    setPostSourceLabel(post.sourceLabel ?? '');
    setPostSourceUrl(post.sourceUrl ?? '');
  };

  const deletePost = (id: string) => {
    setContent((previous) => ({
      ...previous,
      posts: previous.posts.filter((post) => post.id !== id),
    }));
    if (editingPostId === id) resetPostForm();
    setConfirmAction(null);
    setMessage('सामग्री हटाइयो। स्थायी रूपमा सुरक्षित गर्न Save Draft थिच्नुहोस्।');
  };

  /** Per-post publish / unpublish without touching anything else. */
  const setPostStatus = (id: string, status: ContentItem['status']) => {
    setContent((previous) => ({
      ...previous,
      posts: previous.posts.map((post) =>
        post.id === id ? { ...post, status } : post
      ),
    }));
    setMessage(
      status === 'published'
        ? 'सामग्री Publish-का लागि चिन्हित भयो। Save Draft वा Publish Website थिच्नुहोस्।'
        : 'सामग्री Draft मा फर्काइयो। Save Draft थिच्नुहोस्।'
    );
  };

  const resetPublicationForm = () => {
    setEditingPublicationId(null);
    setPubTitle('');
    setPubType('statement');
    setPubDescription('');
    setPubFileUrl('');
    setPubReadUrl('');
    setPubYear('');
  };

  const savePublication = () => {
    if (!pubTitle.trim() || !pubDescription.trim()) {
      setMessage('प्रकाशनको शीर्षक र विवरण अनिवार्य छन्।');
      return;
    }

    const item: PublicationRecord = {
      id: editingPublicationId ?? `pub-${Date.now()}`,
      title: pubTitle.trim(),
      type: pubType,
      description: pubDescription.trim(),
      fileUrl: pubFileUrl.trim(),
      readUrl: pubReadUrl.trim(),
      year: pubYear.trim(),
    };

    setContent((previous) => ({
      ...previous,
      publications: editingPublicationId
        ? previous.publications.map((entry) => entry.id === editingPublicationId ? item : entry)
        : [item, ...previous.publications],
    }));

    resetPublicationForm();
    setMessage('प्रकाशन सूचीमा थपियो। Save Draft थिच्नुहोस्।');
  };

  const editPublication = (entry: PublicationRecord) => {
    setEditingPublicationId(entry.id);
    setPubTitle(entry.title);
    setPubType(entry.type);
    setPubDescription(entry.description);
    setPubFileUrl(entry.fileUrl);
    setPubReadUrl(entry.readUrl);
    setPubYear(entry.year);
  };

  const deletePublication = (id: string) => {
    setContent((previous) => ({
      ...previous,
      publications: previous.publications.filter((entry) => entry.id !== id),
    }));
    if (editingPublicationId === id) resetPublicationForm();
    setConfirmAction(null);
    setMessage('प्रकाशन हटाइयो। Save Draft थिच्नुहोस्।');
  };

  const resetGalleryForm = () => {
    setEditingGalleryId(null);
    setGalleryKind('photo');
    setGallerySrc('');
    setGalleryTitle('');
    setGalleryCaption('');
  };

  const saveGalleryItem = () => {
    if (!gallerySrc.trim() || !galleryTitle.trim()) {
      setMessage('ग्यालरी सामग्रीको URL र शीर्षक अनिवार्य छन्।');
      return;
    }

    const item: GalleryRecord = {
      id: editingGalleryId ?? `gal-${Date.now()}`,
      kind: galleryKind,
      src: gallerySrc.trim(),
      title: galleryTitle.trim(),
      caption: galleryCaption.trim(),
    };

    setContent((previous) => ({
      ...previous,
      gallery: editingGalleryId
        ? previous.gallery.map((entry) => entry.id === editingGalleryId ? item : entry)
        : [item, ...previous.gallery],
    }));

    resetGalleryForm();
    setMessage('ग्यालरी सामग्री थपियो। Save Draft थिच्नुहोस्।');
  };

  const editGalleryItem = (entry: GalleryRecord) => {
    setEditingGalleryId(entry.id);
    setGalleryKind(entry.kind);
    setGallerySrc(entry.src);
    setGalleryTitle(entry.title);
    setGalleryCaption(entry.caption);
  };

  const deleteGalleryItem = (id: string) => {
    setContent((previous) => ({
      ...previous,
      gallery: previous.gallery.filter((entry) => entry.id !== id),
    }));
    if (editingGalleryId === id) resetGalleryForm();
    setConfirmAction(null);
    setMessage('ग्यालरी सामग्री हटाइयो। Save Draft थिच्नुहोस्।');
  };

  const addSocialChannel = () => {
    if (!channelLabel.trim() || !channelUrl.trim()) {
      setMessage('च्यानलको नाम र URL अनिवार्य छन्।');
      return;
    }
    const channel: SocialChannelRecord = {
      id: `ch-${Date.now()}`,
      label: channelLabel.trim(),
      url: channelUrl.trim(),
    };
    setContent((previous) => ({
      ...previous,
      homepage: {
        ...previous.homepage,
        _socialChannels: [...socialChannels, channel],
      } as typeof previous.homepage,
    }));
    setChannelLabel('');
    setChannelUrl('');
    setMessage('आधिकारिक च्यानल थपियो। Save Draft थिच्नुहोस्।');
  };

  const deleteSocialChannel = (id: string) => {
    setContent((previous) => ({
      ...previous,
      homepage: {
        ...previous.homepage,
        _socialChannels: socialChannels.filter((channel) => channel.id !== id),
      } as typeof previous.homepage,
    }));
    setMessage('च्यानल हटाइयो। Save Draft थिच्नुहोस्।');
  };

  const selectedOrganization = content.organizations[organizationIndex];

  const isOrganizationSection = section === 'organizations';

  const selectedValue = useMemo(() => {
    if (isOrganizationSection) return selectedOrganization;
    if (section === 'posts') return content.posts;
    if (section === 'pages') return content.pages;
    if (section === 'publications') return content.publications;
    if (section === 'gallery') return content.gallery;
    return content.homepage[section as keyof typeof content.homepage];
  }, [content, section, isOrganizationSection, selectedOrganization]);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    let active = true;

    const load = async () => {
      try {
        const snapshot = await getDoc(
          doc(db, 'publicSiteContent', 'draft')
        );

        if (snapshot.exists() && snapshot.data().content) {
          const saved = snapshot.data().content as Partial<Content>;
          if (saved.homepage && Array.isArray(saved.organizations)) {
            if (active) setContent(normalizeSavedContent(saved));
          }
        }
      } catch (error) {
        console.error('CMS load error:', error);
        if (active) setMessage('Draft लोड भएन। Firestore Rules जाँच गर्नुहोस्।');
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [isAdmin]);

  useEffect(() => {
    setEditorText(JSON.stringify(selectedValue, null, 2));
    setEditorError('');
  }, [selectedValue]);

  const applyEditor = () => {
    try {
      const parsed = JSON.parse(editorText);

      if (section === 'posts') {
        if (!Array.isArray(parsed)) throw new Error('समाचार सामग्री सूची हुनुपर्छ।');
        setContent((previous) => ({ ...previous, posts: parsed }));
      } else if (section === 'pages') {
        if (!Array.isArray(parsed)) throw new Error('Pages सामग्री सूची हुनुपर्छ।');
        setContent((previous) => ({ ...previous, pages: parsed }));
      } else if (section === 'publications') {
        if (!Array.isArray(parsed)) throw new Error('प्रकाशन सूची हुनुपर्छ।');
        setContent((previous) => ({ ...previous, publications: parsed }));
      } else if (section === 'gallery') {
        if (!Array.isArray(parsed)) throw new Error('ग्यालरी सूची हुनुपर्छ।');
        setContent((previous) => ({ ...previous, gallery: parsed }));
      } else if (isOrganizationSection) {
        setContent((previous) => {
          const organizations = [...previous.organizations];
          organizations[organizationIndex] = parsed;
          return { ...previous, organizations };
        });
      } else {
        setContent((previous) => ({
          ...previous,
          homepage: {
            ...previous.homepage,
            [section]: parsed,
          },
        }));
      }

      setEditorError('');
      setMessage('Section परिवर्तन भयो। Draft Save गर्न नबिर्सनुहोस्।');
    } catch {
      setEditorError('JSON मिलेन। कृपया Syntax जाँच गर्नुहोस्।');
    }
  };

  const saveContent = async (publish: boolean) => {
    if (!isAdmin || (!currentUser?.uid && !adminEmail)) return;

    setSaving(true);
    setMessage('');

    try {
      const serialized = JSON.stringify(content);
      if (serialized.length > 800000) {
        throw new Error('सामग्रीको आकार धेरै ठूलो भयो।');
      }

      if (
        !content.homepage ||
        !Array.isArray(content.organizations) ||
        content.organizations.length !== 4
      ) {
        throw new Error('Homepage र चारवटै संगठनको सामग्री आवश्यक छ।');
      }

      const payload = {
        content,
        updatedAt: serverTimestamp(),
        updatedBy: currentUser?.uid ?? adminEmail ?? 'admin',
      };

      await setDoc(doc(db, 'publicSiteContent', 'draft'), {
        ...payload,
        status: 'draft',
      });

      if (publish) {
        const publishedContent = {
          ...content,
          posts: (content.posts ?? []).map((post) => ({
            ...post,
            status: 'published' as const,
          })),
          pages: (content.pages ?? []).map((page) => ({
            ...page,
            status: 'published' as const,
          })),
        };

        await setDoc(doc(db, 'publicSiteContent', 'published'), {
          ...payload,
          content: publishedContent,
          status: 'published',
          publishedAt: serverTimestamp(),
        });
      }

      setMessage(publish ? 'वेबसाइट सामग्री Publish भयो।' : 'Draft सुरक्षित भयो।');
    } catch (error) {
      console.error('CMS save error:', error);
      setMessage(
        error instanceof Error
          ? error.message
          : 'Save भएन। Firestore Rules अनुमति जाँच गर्नुहोस्।'
      );
    } finally {
      setSaving(false);
    }
  };

  /** Take the whole public site back to the built-in defaults. */
  const unpublishWebsite = async () => {
    if (!isAdmin) return;

    setSaving(true);
    setMessage('');
    setConfirmAction(null);
    try {
      await deleteDoc(doc(db, 'publicSiteContent', 'published'));
      setMessage('वेबसाइट Unpublish भयो। सार्वजनिक साइटमा पूर्वनिर्धारित सामग्री देखिन्छ।');
    } catch (error) {
      console.error('CMS unpublish error:', error);
      setMessage('Unpublish भएन। Firestore Rules अनुमति जाँच गर्नुहोस्।');
    } finally {
      setSaving(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-800">
        यो सुविधा Super Admin का लागि मात्र उपलब्ध छ।
      </div>
    );
  }

  if (loading) {
    return <p className="p-5 text-sm text-slate-500">CMS सामग्री लोड हुँदैछ...</p>;
  }

  const editingPost = editingPostId
    ? content.posts.find((post) => post.id === editingPostId) ?? null
    : null;

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Website Content Management
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          वेबसाइटका विभिन्न Section छुट्टाछुट्टै सम्पादन र Publish गर्नुहोस्।
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {homepageSections.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSection(key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              section === key
                ? 'bg-[#1e3a5f] text-white'
                : 'border border-slate-300 bg-white text-slate-700'
            }`}
          >
            {label}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setSection('posts')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            section === 'posts' ? 'bg-[#1e3a5f] text-white' : 'border border-slate-300 bg-white text-slate-700'
          }`}
        >
          समाचार / सूचना / कार्यक्रम
        </button>

        <button
          type="button"
          onClick={() => setSection('pages')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            section === 'pages' ? 'bg-[#1e3a5f] text-white' : 'border border-slate-300 bg-white text-slate-700'
          }`}
        >
          Website Pages
        </button>

        <button
          type="button"
          onClick={() => setSection('publications')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            section === 'publications' ? 'bg-[#1e3a5f] text-white' : 'border border-slate-300 bg-white text-slate-700'
          }`}
        >
          प्रकाशन
        </button>

        <button
          type="button"
          onClick={() => setSection('gallery')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            section === 'gallery' ? 'bg-[#1e3a5f] text-white' : 'border border-slate-300 bg-white text-slate-700'
          }`}
        >
          ग्यालरी
        </button>

        <button
          type="button"
          onClick={() => setSection('organizations')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            isOrganizationSection
              ? 'bg-[#1e3a5f] text-white'
              : 'border border-slate-300 bg-white text-slate-700'
          }`}
        >
          संगठनहरू
        </button>
      </div>

      {section === 'pages' && (
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="font-semibold text-slate-900">
            {editingPageId ? 'Page सम्पादन' : 'नयाँ Website Page थप्नुहोस्'}
          </h3>

          <label className="block space-y-1 text-sm font-medium text-slate-700">
            Page शीर्षक *
            <input
              value={pageTitle}
              onChange={(e) => setPageTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-3"
              placeholder="उदाहरण: हाम्रो बारेमा"
            />
          </label>

          <label className="block space-y-1 text-sm font-medium text-slate-700">
            URL नाम (Slug) *
            <input
              value={pageSlug}
              onChange={(e) => setPageSlug(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-3"
              placeholder="उदाहरण: hamro-barema"
            />
          </label>

          <label className="block space-y-1 text-sm font-medium text-slate-700">
            पूरा विवरण *
            <textarea
              value={pageBody}
              onChange={(e) => setPageBody(e.target.value)}
              rows={9}
              className="w-full rounded-lg border border-slate-300 p-3"
              placeholder="Page को पूरा विवरण..."
            />
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={savePage}
              className="rounded-lg bg-[#1e3a5f] px-5 py-3 text-sm font-semibold text-white"
            >
              {editingPageId ? 'परिवर्तन लागू गर्नुहोस्' : 'Page थप्नुहोस्'}
            </button>
            {editingPageId && (
              <button
                type="button"
                onClick={resetPageForm}
                className="rounded-lg border border-slate-300 px-4 py-3 text-sm"
              >
                रद्द गर्नुहोस्
              </button>
            )}
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold text-slate-800">
              थपिएका Pages ({content.pages.length})
            </h4>
            {content.pages.length === 0 && (
              <p className="text-sm text-slate-500">अहिलेसम्म Page थपिएको छैन।</p>
            )}
            {content.pages.map((page) => (
              <div key={page.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">{page.title}</p>
                  <p className="text-xs text-slate-500">
                    /{page.slug} · {page.status === 'published' ? 'Published' : 'Draft'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => editPage(page)}
                    className="rounded-md border px-3 py-2 text-xs font-semibold"
                  >
                    सम्पादन
                  </button>
                  {confirmAction === `page:${page.id}` ? (
                    <>
                      <button
                        type="button"
                        onClick={() => deletePage(page.id)}
                        className="rounded-md bg-red-600 px-3 py-2 text-xs font-semibold text-white"
                      >
                        निश्चित हटाउनुहोस्
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAction(null)}
                        className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        रद्द
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmAction(`page:${page.id}`)}
                      className="rounded-md border border-red-200 px-3 py-2 text-xs font-semibold text-red-700"
                    >
                      हटाउनुहोस्
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isOrganizationSection && (
        <div className="flex flex-wrap gap-2">
          {content.organizations.map((org, index) => (
            <button
              key={org.slug}
              type="button"
              onClick={() => setOrganizationIndex(index)}
              className={`rounded-lg border px-3 py-2 text-sm ${
                organizationIndex === index
                  ? 'border-blue-700 bg-blue-50 text-blue-900'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              {org.name}
            </button>
          ))}
        </div>
      )}

      {section === 'posts' && (
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="font-semibold text-slate-900">
            {editingPostId ? 'सामग्री सम्पादन' : 'नयाँ समाचार / सूचना थप्नुहोस्'}
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-slate-700">
              सामग्रीको प्रकार
              <select
                value={postCategory}
                onChange={(e) => setPostCategory(e.target.value as ContentItem['category'])}
                className="w-full rounded-lg border border-slate-300 p-3"
              >
                {CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            {postCategory === 'event' ? (
              <label className="space-y-1 text-sm font-medium text-slate-700">
                कार्यक्रम मिति * (YYYY-MM-DD)
                <input
                  type="date"
                  value={postEventDate}
                  onChange={(e) => setPostEventDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3"
                />
              </label>
            ) : (
              <label className="space-y-1 text-sm font-medium text-slate-700">
                शीर्षक *
                <input
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3"
                  placeholder="सामग्रीको शीर्षक"
                />
              </label>
            )}
          </div>

          {postCategory === 'event' && (
            <label className="block space-y-1 text-sm font-medium text-slate-700">
              शीर्षक *
              <input
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="कार्यक्रमको शीर्षक"
              />
            </label>
          )}

          <div className="flex flex-wrap gap-6 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={postFeatured}
                onChange={(e) => setPostFeatured(e.target.checked)}
                className="h-4 w-4"
              />
              Featured (मुख्य समाचार)
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={postPopular}
                onChange={(e) => setPostPopular(e.target.checked)}
                className="h-4 w-4"
              />
              Popular (लोकप्रिय रेलमा देखाउने)
            </label>
          </div>

          <label className="block space-y-1 text-sm font-medium text-slate-700">
            छोटो विवरण
            <textarea
              value={postSummary}
              onChange={(e) => setPostSummary(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-slate-300 p-3"
              placeholder="छोटो परिचय..."
            />
          </label>

          <label className="block space-y-1 text-sm font-medium text-slate-700">
            पूरा विवरण *
            <textarea
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              rows={7}
              className="w-full rounded-lg border border-slate-300 p-3"
              placeholder="समाचार वा सूचनाको पूरा विवरण..."
            />
          </label>

          <label className="block space-y-1 text-sm font-medium text-slate-700">
            फोटो URL
            <input
              value={postImage}
              onChange={(e) => setPostImage(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-3"
              placeholder="https://..."
            />
          </label>

          {/* Social-media curation fields */}
          <div className="space-y-3 rounded-lg border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-slate-800">
                आधिकारिक सामाजिक संजालबाट सङ्कलन (Source curation)
              </h4>
              {socialChannels.length > 0 && (
                <select
                  value=""
                  onChange={(e) => {
                    const channel = socialChannels.find((c) => c.id === e.target.value);
                    if (channel) {
                      setPostSourceLabel(channel.label);
                      setPostSourceUrl(channel.url);
                    }
                  }}
                  className="rounded-lg border border-slate-300 p-2 text-xs"
                  aria-label="च्यानल छान्नुहोस्"
                >
                  <option value="">च्यानलबाट भर्नुहोस्...</option>
                  {socialChannels.map((channel) => (
                    <option key={channel.id} value={channel.id}>
                      {channel.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-sm font-medium text-slate-700">
                स्रोतको नाम (जस्तै: Facebook पेज)
                <input
                  value={postSourceLabel}
                  onChange={(e) => setPostSourceLabel(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3"
                  placeholder="उदाहरण: मिटरब्याज आन्दोलन FB"
                />
              </label>
              <label className="space-y-1 text-sm font-medium text-slate-700">
                स्रोतको लिंक
                <input
                  value={postSourceUrl}
                  onChange={(e) => setPostSourceUrl(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3"
                  placeholder="https://facebook.com/..."
                />
              </label>
            </div>
            <p className="text-xs text-slate-500">
              स्रोत जानकारी सार्वजनिक कार्डमा सानो बैजका रूपमा देखिन्छ — आधिकारिक पृष्ठको पोस्ट पुनःप्रकाशन गर्दा पारदर्शिताका लागि।
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={savePost}
              className="rounded-lg bg-[#1e3a5f] px-5 py-3 text-sm font-semibold text-white"
            >
              {editingPostId ? 'परिवर्तन लागू गर्नुहोस्' : 'सामग्री थप्नुहोस्'}
            </button>
            {editingPostId && (
              <button
                type="button"
                onClick={resetPostForm}
                className="rounded-lg border border-slate-300 px-4 py-3 text-sm"
              >
                रद्द गर्नुहोस्
              </button>
            )}
          </div>

          {/* Live preview — how the card appears on the public site */}
          {(postTitle.trim() || editingPost) && (
            <div className="rounded-lg border border-dashed border-slate-300 p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Live Preview (सार्वजनिक कार्ड)
              </p>
              <div className="max-w-sm overflow-hidden rounded-xl border border-slate-200 bg-white">
                {postImage.trim() && (
                  <img
                    src={postImage.trim()}
                    alt="preview"
                    className="h-36 w-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                )}
                <div className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold uppercase text-[#B91C1C]">
                      {CATEGORY_OPTIONS.find((o) => o.value === postCategory)?.label}
                    </p>
                    {postFeatured && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        ★ Featured
                      </span>
                    )}
                    {postPopular && (
                      <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-800">
                        Popular
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {postTitle.trim() || editingPost?.title}
                  </p>
                  {postSummary.trim() && (
                    <p className="text-xs text-slate-600">{postSummary}</p>
                  )}
                  {postCategory === 'event' && postEventDate && (
                    <p className="text-xs font-semibold text-slate-700">
                      मिति: {postEventDate}
                    </p>
                  )}
                  {postSourceLabel.trim() && (
                    <p className="text-[10px] font-semibold text-slate-500">
                      स्रोत: {postSourceLabel}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <h4 className="font-semibold text-slate-800">
              थपिएका सामग्री ({content.posts.length})
            </h4>
            {content.posts.length === 0 && (
              <p className="text-sm text-slate-500">अहिलेसम्म सामग्री थपिएको छैन।</p>
            )}
            {content.posts.map((post) => (
              <div key={post.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">
                    {post.title}
                    {post.featured && (
                      <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">★</span>
                    )}
                    {post.popular && (
                      <span className="ml-1 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-800">P</span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500">
                    {post.category}
                    {post.category === 'event' && post.eventDate ? ` · ${post.eventDate}` : ''}
                    {' · '}
                    {post.status === 'published' ? 'Published' : 'Draft'}
                    {post.sourceLabel ? ` · स्रोत: ${post.sourceLabel}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => editPost(post)}
                    className="rounded-md border px-3 py-2 text-xs font-semibold"
                  >
                    सम्पादन
                  </button>
                  <button
                    type="button"
                    onClick={() => setPostStatus(post.id, post.status === 'published' ? 'draft' : 'published')}
                    className="rounded-md border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700"
                  >
                    {post.status === 'published' ? 'Unpublish' : 'Publish'}
                  </button>
                  {confirmAction === `post:${post.id}` ? (
                    <>
                      <button
                        type="button"
                        onClick={() => deletePost(post.id)}
                        className="rounded-md bg-red-600 px-3 py-2 text-xs font-semibold text-white"
                      >
                        निश्चित हटाउनुहोस्
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAction(null)}
                        className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        रद्द
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmAction(`post:${post.id}`)}
                      className="rounded-md border border-red-200 px-3 py-2 text-xs font-semibold text-red-700"
                    >
                      हटाउनुहोस्
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Social channel registry */}
          <div className="space-y-3 rounded-lg border border-slate-200 p-4">
            <h4 className="text-sm font-semibold text-slate-800">
              आधिकारिक च्यानलहरू (सङ्कलन स्रोत)
            </h4>
            {socialChannels.length === 0 && (
              <p className="text-xs text-slate-500">
                अझै च्यानल थपिएको छैन — आधिकारिक Facebook/YouTube पृष्ठ थप्नुहोस्।
              </p>
            )}
            {socialChannels.map((channel) => (
              <div key={channel.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 p-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">{channel.label}</p>
                  <p className="truncate text-xs text-slate-500">{channel.url}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteSocialChannel(channel.id)}
                  className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700"
                >
                  हटाउनुहोस्
                </button>
              </div>
            ))}
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={channelLabel}
                onChange={(e) => setChannelLabel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                placeholder="च्यानल नाम"
              />
              <input
                value={channelUrl}
                onChange={(e) => setChannelUrl(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                placeholder="https://..."
              />
            </div>
            <button
              type="button"
              onClick={addSocialChannel}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
            >
              च्यानल थप्नुहोस्
            </button>
          </div>
        </div>
      )}

      {section === 'publications' && (
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="font-semibold text-slate-900">
            {editingPublicationId ? 'प्रकाशन सम्पादन' : 'नयाँ प्रकाशन थप्नुहोस्'}
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-slate-700">
              प्रकाशनको प्रकार
              <select
                value={pubType}
                onChange={(e) => setPubType(e.target.value as PublicationRecord['type'])}
                className="w-full rounded-lg border border-slate-300 p-3"
              >
                {PUBLICATION_TYPE_OPTIONS.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700">
              शीर्षक *
              <input
                value={pubTitle}
                onChange={(e) => setPubTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="प्रकाशनको शीर्षक"
              />
            </label>
          </div>

          <label className="block space-y-1 text-sm font-medium text-slate-700">
            विवरण *
            <textarea
              value={pubDescription}
              onChange={(e) => setPubDescription(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-slate-300 p-3"
              placeholder="प्रकाशनको छोटो विवरण..."
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-sm font-medium text-slate-700">
              फाइल URL (वैकल्पिक)
              <input
                value={pubFileUrl}
                onChange={(e) => setPubFileUrl(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="https://..."
              />
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700">
              साइटभित्रको लिंक (वैकल्पिक)
              <input
                value={pubReadUrl}
                onChange={(e) => setPubReadUrl(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="#page/ideology"
              />
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700">
              वर्ष (वैकल्पिक)
              <input
                value={pubYear}
                onChange={(e) => setPubYear(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="२०८२"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={savePublication}
              className="rounded-lg bg-[#1e3a5f] px-5 py-3 text-sm font-semibold text-white"
            >
              {editingPublicationId ? 'परिवर्तन लागू गर्नुहोस्' : 'प्रकाशन थप्नुहोस्'}
            </button>
            {editingPublicationId && (
              <button
                type="button"
                onClick={resetPublicationForm}
                className="rounded-lg border border-slate-300 px-4 py-3 text-sm"
              >
                रद्द गर्नुहोस्
              </button>
            )}
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold text-slate-800">
              प्रकाशनहरू ({content.publications.length})
            </h4>
            {content.publications.map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">{entry.title}</p>
                  <p className="text-xs text-slate-500">
                    {entry.type}{entry.year ? ` · ${entry.year}` : ''}
                    {entry.fileUrl ? ' · फाइल छ' : ' · साइटभित्र मात्र'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => editPublication(entry)}
                    className="rounded-md border px-3 py-2 text-xs font-semibold"
                  >
                    सम्पादन
                  </button>
                  {confirmAction === `pub:${entry.id}` ? (
                    <>
                      <button
                        type="button"
                        onClick={() => deletePublication(entry.id)}
                        className="rounded-md bg-red-600 px-3 py-2 text-xs font-semibold text-white"
                      >
                        निश्चित हटाउनुहोस्
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAction(null)}
                        className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        रद्द
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmAction(`pub:${entry.id}`)}
                      className="rounded-md border border-red-200 px-3 py-2 text-xs font-semibold text-red-700"
                    >
                      हटाउनुहोस्
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'gallery' && (
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="font-semibold text-slate-900">
            {editingGalleryId ? 'ग्यालरी सामग्री सम्पादन' : 'नयाँ ग्यालरी सामग्री थप्नुहोस्'}
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-slate-700">
              प्रकार
              <select
                value={galleryKind}
                onChange={(e) => setGalleryKind(e.target.value as GalleryRecord['kind'])}
                className="w-full rounded-lg border border-slate-300 p-3"
              >
                <option value="photo">फोटो</option>
                <option value="video">भिडियो</option>
              </select>
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700">
              शीर्षक *
              <input
                value={galleryTitle}
                onChange={(e) => setGalleryTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="जस्तै: जनसभा, सर्लाही"
              />
            </label>
          </div>

          <label className="block space-y-1 text-sm font-medium text-slate-700">
            URL (फोटो/भिडियो) *
            <input
              value={gallerySrc}
              onChange={(e) => setGallerySrc(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-3"
              placeholder="/src/assets/images/... वा https://..."
            />
          </label>

          <label className="block space-y-1 text-sm font-medium text-slate-700">
            विवरण
            <textarea
              value={galleryCaption}
              onChange={(e) => setGalleryCaption(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-slate-300 p-3"
              placeholder="तस्बिर/भिडियोको संक्षिप्त विवरण..."
            />
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={saveGalleryItem}
              className="rounded-lg bg-[#1e3a5f] px-5 py-3 text-sm font-semibold text-white"
            >
              {editingGalleryId ? 'परिवर्तन लागू गर्नुहोस्' : 'ग्यालरीमा थप्नुहोस्'}
            </button>
            {editingGalleryId && (
              <button
                type="button"
                onClick={resetGalleryForm}
                className="rounded-lg border border-slate-300 px-4 py-3 text-sm"
              >
                रद्द गर्नुहोस्
              </button>
            )}
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold text-slate-800">
              ग्यालरी सामग्री ({content.gallery.length})
            </h4>
            {content.gallery.map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                <div className="flex min-w-0 items-center gap-3">
                  {entry.kind === 'photo' && entry.src && (
                    <img
                      src={entry.src}
                      alt={entry.title}
                      className="h-10 w-16 shrink-0 rounded object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.visibility = 'hidden';
                      }}
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">{entry.title}</p>
                    <p className="text-xs text-slate-500">{entry.kind}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => editGalleryItem(entry)}
                    className="rounded-md border px-3 py-2 text-xs font-semibold"
                  >
                    सम्पादन
                  </button>
                  {confirmAction === `gal:${entry.id}` ? (
                    <>
                      <button
                        type="button"
                        onClick={() => deleteGalleryItem(entry.id)}
                        className="rounded-md bg-red-600 px-3 py-2 text-xs font-semibold text-white"
                      >
                        निश्चित हटाउनुहोस्
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAction(null)}
                        className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        रद्द
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmAction(`gal:${entry.id}`)}
                      className="rounded-md border border-red-200 px-3 py-2 text-xs font-semibold text-red-700"
                    >
                      हटाउनुहोस्
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-slate-900">
            {isOrganizationSection
              ? selectedOrganization?.name ?? 'संगठन विवरण'
              : section === 'posts'
              ? 'समाचार, सूचना, प्रेस विज्ञप्ति र कार्यक्रम'
              : section === 'pages'
                ? 'Website Pages'
                : section === 'publications'
                  ? 'प्रकाशन (Publications)'
                  : section === 'gallery'
                    ? 'ग्यालरी (Photo & Video)'
                    : homepageSections.find(([key]) => key === section)?.[1]}
          </h3>
          <span className="text-xs text-slate-500">Section Editor</span>
        </div>

        <textarea
          value={editorText}
          onChange={(event) => setEditorText(event.target.value)}
          spellCheck={false}
          className="min-h-[420px] w-full rounded-lg border border-slate-300 bg-slate-950 p-4 font-mono text-xs leading-6 text-green-300 outline-none focus:border-blue-500"
          aria-label="Selected website section editor"
        />

        {editorError && (
          <p className="mt-2 text-sm text-red-600">{editorError}</p>
        )}

        <button
          type="button"
          onClick={applyEditor}
          className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Apply Section Changes
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => void saveContent(false)}
          className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Draft'}
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => void saveContent(true)}
          className="rounded-lg bg-[#1e3a5f] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          Publish Website
        </button>

        {confirmAction === 'unpublish' ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2">
            <span className="text-xs font-medium text-red-800">
              सार्वजनिक साइटमा पूर्वनिर्धारित सामग्री देखिनेछ:
            </span>
            <button
              type="button"
              disabled={saving}
              onClick={() => void unpublishWebsite()}
              className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              निश्चित Unpublish गर्नुहोस्
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmAction(null)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              रद्द
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={saving}
            onClick={() => setConfirmAction('unpublish')}
            className="rounded-lg border border-red-300 bg-white px-5 py-3 text-sm font-semibold text-red-700 disabled:opacity-50"
          >
            Unpublish Website
          </button>
        )}
      </div>

      {message && (
        <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
          {message}
        </p>
      )}
    </section>
  );
};
