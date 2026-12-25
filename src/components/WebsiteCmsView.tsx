import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import {
  CheckCircle2,
  Code2,
  Eye,
  FileText,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Layers,
  MapPin,
  Palette,
  Phone,
  RotateCcw,
  Save,
  Share2,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { auth, db, formatFirestoreFriendlyError } from '../firebase/config';
import { normalizeSiteTheme } from '../data/siteTheme';
import {
  extractCmsMediaId,
  listCmsMediaPage,
  sanitizeSafeUrl,
  type CmsMediaItem,
} from '../services/cmsMedia';
import {
  DEFAULT_PUBLIC_SITE_CONTENT,
  normalizePublicSiteContent,
  type PublicPage,
  type PublicPost,
  type PublicSiteContent,
} from '../services/publicSiteContent';
import type { AdminNotification, StaffInvite, StaffUser } from '../types';
import { CmsImagePicker, MediaLibraryManager } from './cms/CmsImagePicker';
import { CmsStyleStudio } from './cms/CmsStyleStudio';
import {
  AboutVisualEditor,
  ActivitiesVisualEditor,
  ContactVisualEditor,
  DirectoryVisualEditor,
  IdentityHeroEditor,
  IdeologyVisualEditor,
  ObjectivesVisualEditor,
} from './cms/CmsSectionEditors';
import { LeadershipEditor } from './cms/LeadershipEditor';
import { MovementsAndSocialEditor } from './cms/MovementsAndSocialEditor';
import { CmsStaffAccessPanel } from './cms/CmsStaffAccessPanel';
import { MultiTenantCmsPanel } from './cms/MultiTenantCmsPanel';
import type { MultiTenantDataset } from '../types/multiTenant';

interface Props {
  currentUser: StaffUser | null;
  isAdmin: boolean;
  adminEmail: string | null;
  staffUsers?: StaffUser[];
  staffInvites?: StaffInvite[];
  adminNotifications?: AdminNotification[];
  portalDataset?: MultiTenantDataset;
  onRefreshPortalDataset?: () => Promise<void>;
  onOpenPortalPreview?: (subdomain: string) => void;
  requestedTab?: CmsTabId | null;
  onClearRequestedTab?: () => void;
  onPreviewSite?: () => void;
}

type PublicationRecord = PublicSiteContent['publications'][number];
type GalleryRecord = PublicSiteContent['gallery'][number];

type SocialChannelRecord = {
  id: string;
  label: string;
  url: string;
};

export type CmsTabId =
  | 'multi_tenant'
  | 'inbox'
  | 'style'
  | 'posts'
  | 'leaders'
  | 'movements_social'
  | 'staff_access'
  | 'organization'
  | 'about'
  | 'objectives'
  | 'activities'
  | 'ideology'
  | 'publications'
  | 'gallery'
  | 'pages'
  | 'directory'
  | 'contact'
  | 'media'
  | 'json';

const CMS_TAB_GROUPS: {
  id: string;
  title: string;
  subtitle: string;
  tabs: {
    id: CmsTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}[] = [
  {
    id: 'portals',
    title: '१. पोर्टल, समाचार, प्रकाशन, ग्यालरी र Inbox',
    subtitle: 'मुख्य पेज र ४ वटै जनसंगठनका अलग लोगो, Subdomain, समाचार, अभिलेख, प्रकाशन, ग्यालरी र Inbox एउटै ठाउँमा',
    tabs: [
      { id: 'multi_tenant', label: 'जनसंगठन, लोगो र Subdomain पोर्टल केन्द्र', icon: Globe },
    ],
  },
  {
    id: 'hub',
    title: '२. मुख्य वेबसाइट लेआउट र परिचय',
    subtitle: 'मुख्य गृहपृष्ठको डिजाइन, हेडिङ, ब्यानर, परिचय, नेतृत्व र जिल्ला निर्देशिका',
    tabs: [
      { id: 'style', label: 'रङ, फन्ट र स्टाइल', icon: Palette },
      { id: 'organization', label: 'लोगो, ब्यानर र फुटर', icon: Globe },
      { id: 'movements_social', label: 'पोस्टर स्ट्याक र सामाजिक लिङ्क', icon: Share2 },
      { id: 'about', label: 'हाम्रो परिचय', icon: Sparkles },
      { id: 'objectives', label: 'उद्देश्यहरू', icon: Layers },
      { id: 'activities', label: 'गतिविधिहरू', icon: Layers },
      { id: 'ideology', label: 'विचार तथा दस्तावेज', icon: FileText },
      { id: 'leaders', label: 'नेतृत्व विवरण', icon: UserCheck },
      { id: 'pages', label: 'थप पेजहरू', icon: FileText },
      { id: 'directory', label: 'जिल्ला निर्देशिका', icon: MapPin },
      { id: 'contact', label: 'सम्पर्क विवरण', icon: Phone },
      { id: 'media', label: 'मिडिया लाइब्रेरी', icon: ImageIcon },
    ],
  },
  {
    id: 'system',
    title: '३. प्रणाली र सुरक्षा',
    subtitle: 'स्टाफ पहुँच नियन्त्रण र उन्नत ब्याकअप JSON',
    tabs: [
      { id: 'staff_access', label: 'स्टाफ पहुँच र सुरक्षा', icon: KeyRound },
      { id: 'json', label: 'Advanced JSON', icon: Code2 },
    ],
  },
];

const CATEGORY_OPTIONS: { value: PublicPost['category']; label: string }[] = [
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

function resolvePreviewThumb(
  rawUrl: string,
  mediaLibrary: CmsMediaItem[]
): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  const id = extractCmsMediaId(trimmed);
  if (id) {
    return mediaLibrary.find((item) => item.id === id)?.dataUrl ?? '';
  }
  return sanitizeSafeUrl(trimmed, '');
}

export const WebsiteCmsView: React.FC<Props> = ({
  currentUser,
  isAdmin,
  adminEmail,
  staffUsers = [],
  staffInvites = [],
  adminNotifications = [],
  portalDataset,
  onRefreshPortalDataset,
  onOpenPortalPreview,
  requestedTab = null,
  onClearRequestedTab,
  onPreviewSite,
}) => {
  const [content, setContent] = useState<PublicSiteContent>(
    DEFAULT_PUBLIC_SITE_CONTENT
  );
  const [section, setSection] = useState<CmsTabId>('multi_tenant');

  useEffect(() => {
    if (requestedTab) {
      setSection(requestedTab);
      onClearRequestedTab?.();
    }
  }, [requestedTab, onClearRequestedTab]);

  const unreadSecurityCount = useMemo(
    () => adminNotifications.filter((n) => !n.read).length,
    [adminNotifications]
  );

  const [mediaLibrary, setMediaLibrary] = useState<CmsMediaItem[]>([]);
  const [mediaCursor, setMediaCursor] =
    useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMoreMedia, setHasMoreMedia] = useState(false);
  const [mediaLoading, setMediaLoading] = useState(false);

  const [jsonTarget, setJsonTarget] = useState<'all' | 'homepage' | 'theme' | 'organizations' | 'posts' | 'leaders' | 'movementPosters' | 'headerSocialLinks' | 'ideology'>('all');
  const [editorText, setEditorText] = useState('');
  const [editorError, setEditorError] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageTone, setMessageTone] = useState<'info' | 'success' | 'error'>('info');
  const [confirmAction, setConfirmAction] = useState<string | null>(null);

  // Posts form state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [postTitle, setPostTitle] = useState('');
  const [postSummary, setPostSummary] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postImage, setPostImage] = useState('');
  const [postCategory, setPostCategory] = useState<PublicPost['category']>('news');
  const [postFeatured, setPostFeatured] = useState(false);
  const [postPopular, setPostPopular] = useState(false);
  const [postEventDate, setPostEventDate] = useState('');
  const [postSourceLabel, setPostSourceLabel] = useState('');
  const [postSourceUrl, setPostSourceUrl] = useState('');

  // Pages form state
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [pageTitle, setPageTitle] = useState('');
  const [pageSlug, setPageSlug] = useState('');
  const [pageBody, setPageBody] = useState('');

  // Publications form state
  const [editingPublicationId, setEditingPublicationId] = useState<string | null>(null);
  const [pubTitle, setPubTitle] = useState('');
  const [pubType, setPubType] = useState<PublicationRecord['type']>('statement');
  const [pubDescription, setPubDescription] = useState('');
  const [pubFileUrl, setPubFileUrl] = useState('');
  const [pubReadUrl, setPubReadUrl] = useState('');
  const [pubYear, setPubYear] = useState('');

  // Gallery form state
  const [editingGalleryId, setEditingGalleryId] = useState<string | null>(null);
  const [galleryKind, setGalleryKind] = useState<GalleryRecord['kind']>('photo');
  const [gallerySrc, setGallerySrc] = useState('');
  const [galleryTitle, setGalleryTitle] = useState('');
  const [galleryCaption, setGalleryCaption] = useState('');

  // Social channels state
  const [channelLabel, setChannelLabel] = useState('');
  const [channelUrl, setChannelUrl] = useState('');

  const creatorUid = auth.currentUser?.uid ?? currentUser?.uid ?? '';

  const showNotice = useCallback(
    (text: string, tone: 'info' | 'success' | 'error' = 'info') => {
      setMessage(text);
      setMessageTone(tone);
    },
    []
  );

  const loadMedia = useCallback(async () => {
    if (!isAdmin) return;
    setMediaLoading(true);
    try {
      const page = await listCmsMediaPage(null);
      setMediaLibrary(page.items);
      setMediaCursor(page.lastDoc);
      setHasMoreMedia(page.hasMore);
    } catch (err) {
      console.error('CMS media load error:', err);
    } finally {
      setMediaLoading(false);
    }
  }, [isAdmin]);

  const loadMoreMedia = useCallback(async () => {
    if (!isAdmin || !mediaCursor || mediaLoading) return;
    setMediaLoading(true);
    try {
      const page = await listCmsMediaPage(mediaCursor);
      setMediaLibrary((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const extra = page.items.filter((m) => !seen.has(m.id));
        return [...prev, ...extra];
      });
      setMediaCursor(page.lastDoc);
      setHasMoreMedia(page.hasMore);
    } catch (err) {
      console.error('CMS media pagination error:', err);
    } finally {
      setMediaLoading(false);
    }
  }, [isAdmin, mediaCursor, mediaLoading]);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    let active = true;
    const load = async () => {
      try {
        let snapshot = await getDoc(doc(db, 'publicSiteContent', 'draft'));
        if (!snapshot.exists() || !snapshot.data()?.content) {
          snapshot = await getDoc(doc(db, 'publicSiteContent', 'published'));
        }
        if (snapshot.exists() && snapshot.data()?.content) {
          const saved = snapshot.data().content as Partial<PublicSiteContent>;
          if (active) {
            setContent(normalizePublicSiteContent(saved));
          }
        }
      } catch (error) {
        console.error('CMS load error:', error);
        if (active) {
          showNotice(
            formatFirestoreFriendlyError(error, 'ne').message,
            'error'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    void loadMedia();
    return () => {
      active = false;
    };
  }, [isAdmin, loadMedia, showNotice]);

  // Keep JSON editor synced when user opens Advanced JSON tab or switches target
  useEffect(() => {
    if (section !== 'json') return;
    const targetData =
      jsonTarget === 'all'
        ? content
        : content[jsonTarget];
    setEditorText(JSON.stringify(targetData, null, 2));
    setEditorError('');
  }, [section, jsonTarget, content]);

  const socialChannels = useMemo<SocialChannelRecord[]>(() => {
    const raw = (
      content.homepage as unknown as {
        _socialChannels?: SocialChannelRecord[];
      }
    )._socialChannels;
    return Array.isArray(raw) ? raw : [];
  }, [content.homepage]);

  // --- Pages handlers ---
  const resetPageForm = () => {
    setEditingPageId(null);
    setPageTitle('');
    setPageSlug('');
    setPageBody('');
  };

  const savePage = () => {
    if (!pageTitle.trim() || !pageSlug.trim() || !pageBody.trim()) {
      showNotice('शीर्षक, URL नाम र विवरण अनिवार्य छन्।', 'error');
      return;
    }

    const existing = editingPageId
      ? content.pages.find((page) => page.id === editingPageId)
      : undefined;

    const item: PublicPage = {
      id: editingPageId ?? `page-${Date.now()}`,
      title: pageTitle.trim(),
      slug: pageSlug.trim().toLowerCase().replace(/\s+/g, '-'),
      body: pageBody.trim(),
      status: existing?.status ?? 'published',
    };

    setContent((previous) => ({
      ...previous,
      pages: editingPageId
        ? previous.pages.map((page) => (page.id === editingPageId ? item : page))
        : [item, ...previous.pages],
    }));

    resetPageForm();
    showNotice('Page सूचीमा थपियो। सार्वजनिक साइटमा देखाउन Publish Website थिच्नुहोस्।', 'success');
  };

  const editPage = (page: PublicPage) => {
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
    showNotice('Page हटाइयो। सुरक्षित गर्न Save Draft वा Publish Website थिच्नुहोस्।');
  };

  // --- Posts handlers ---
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
      showNotice('शीर्षक र पूरा विवरण अनिवार्य छन्।', 'error');
      return;
    }

    if (postCategory === 'event' && !postEventDate.trim()) {
      showNotice('कार्यक्रम पोस्टका लागि मिति (YYYY-MM-DD) अनिवार्य छ।', 'error');
      return;
    }

    const previousItem = editingPostId
      ? content.posts.find((post) => post.id === editingPostId)
      : undefined;

    const safeImage = postImage.trim()
      ? sanitizeSafeUrl(postImage.trim(), '')
      : '';
    const safeSource = postSourceUrl.trim()
      ? sanitizeSafeUrl(postSourceUrl.trim(), '')
      : '';

    const item: PublicPost = {
      id: editingPostId ?? `post-${Date.now()}`,
      title: postTitle.trim(),
      summary: postSummary.trim(),
      body: postBody.trim(),
      category: postCategory,
      imageUrl: safeImage,
      status: previousItem?.status ?? 'published',
      featured: postFeatured,
      popular: postPopular,
      eventDate: postCategory === 'event' ? postEventDate.trim() : '',
      sourceLabel: postSourceLabel.trim(),
      sourceUrl: safeSource,
      createdAt: previousItem?.createdAt ?? new Date().toISOString(),
    };

    setContent((previous) => ({
      ...previous,
      posts: editingPostId
        ? previous.posts.map((post) => (post.id === editingPostId ? item : post))
        : [item, ...previous.posts],
    }));

    resetPostForm();
    showNotice('सामग्री सूचीमा थपियो। वेबसाइटमा लाइभ गर्न Publish Website थिच्नुहोस्।', 'success');
  };

  const editPost = (post: PublicPost) => {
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
    showNotice('सामग्री हटाइयो। सुरक्षित गर्न Save Draft वा Publish Website थिच्नुहोस्।');
  };

  const setPostStatus = (id: string, status: PublicPost['status']) => {
    setContent((previous) => ({
      ...previous,
      posts: previous.posts.map((post) =>
        post.id === id ? { ...post, status } : post
      ),
    }));
    showNotice(
      status === 'published'
        ? 'सामग्री Publish-का लागि चिन्हित भयो। Publish Website थिच्नुहोस्।'
        : 'सामग्री Draft मा राखियो। Save Draft थिच्नुहोस्।'
    );
  };

  // --- Publications handlers ---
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
      showNotice('प्रकाशनको शीर्षक र विवरण अनिवार्य छन्।', 'error');
      return;
    }

    const item: PublicationRecord = {
      id: editingPublicationId ?? `pub-${Date.now()}`,
      title: pubTitle.trim(),
      type: pubType,
      description: pubDescription.trim(),
      fileUrl: pubFileUrl.trim() ? sanitizeSafeUrl(pubFileUrl.trim(), '') : '',
      readUrl: pubReadUrl.trim() ? sanitizeSafeUrl(pubReadUrl.trim(), '') : '',
      year: pubYear.trim(),
    };

    setContent((previous) => ({
      ...previous,
      publications: editingPublicationId
        ? previous.publications.map((entry) =>
            entry.id === editingPublicationId ? item : entry
          )
        : [item, ...previous.publications],
    }));

    resetPublicationForm();
    showNotice('प्रकाशन सूचीमा थपियो। Publish Website थिच्नुहोस्।', 'success');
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
    showNotice('प्रकाशन हटाइयो। सुरक्षित गर्न Save Draft वा Publish Website थिच्नुहोस्।');
  };

  // --- Gallery handlers ---
  const resetGalleryForm = () => {
    setEditingGalleryId(null);
    setGalleryKind('photo');
    setGallerySrc('');
    setGalleryTitle('');
    setGalleryCaption('');
  };

  const saveGalleryItem = () => {
    const safeSrc = sanitizeSafeUrl(gallerySrc.trim(), '');
    if (!safeSrc || !galleryTitle.trim()) {
      showNotice('ग्यालरी सामग्रीको मान्य फोटो/भिडियो URL र शीर्षक अनिवार्य छन्।', 'error');
      return;
    }

    const item: GalleryRecord = {
      id: editingGalleryId ?? `gal-${Date.now()}`,
      kind: galleryKind,
      src: safeSrc,
      title: galleryTitle.trim(),
      caption: galleryCaption.trim(),
    };

    setContent((previous) => ({
      ...previous,
      gallery: editingGalleryId
        ? previous.gallery.map((entry) =>
            entry.id === editingGalleryId ? item : entry
          )
        : [item, ...previous.gallery],
    }));

    resetGalleryForm();
    showNotice('ग्यालरी सामग्री थपियो। Publish Website थिच्नुहोस्।', 'success');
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
    showNotice('ग्यालरी सामग्री हटाइयो। सुरक्षित गर्न Save Draft वा Publish Website थिच्नुहोस्।');
  };

  // --- Social channels ---
  const addSocialChannel = () => {
    const safeUrl = sanitizeSafeUrl(channelUrl.trim(), '');
    if (!channelLabel.trim() || !safeUrl) {
      showNotice('च्यानलको नाम र मान्य URL अनिवार्य छन्।', 'error');
      return;
    }
    const channel: SocialChannelRecord = {
      id: `ch-${Date.now()}`,
      label: channelLabel.trim(),
      url: safeUrl,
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
    showNotice('आधिकारिक च्यानल थपियो। Save Draft थिच्नुहोस्।', 'success');
  };

  const deleteSocialChannel = (id: string) => {
    setContent((previous) => ({
      ...previous,
      homepage: {
        ...previous.homepage,
        _socialChannels: socialChannels.filter((channel) => channel.id !== id),
      } as typeof previous.homepage,
    }));
    showNotice('च्यानल हटाइयो। Save Draft थिच्नुहोस्।');
  };

  // --- Advanced JSON apply ---
  const applyEditor = () => {
    try {
      const parsed = JSON.parse(editorText);
      if (jsonTarget === 'all') {
        setContent(normalizePublicSiteContent(parsed as Partial<PublicSiteContent>));
      } else if (jsonTarget === 'theme') {
        setContent((prev) => ({ ...prev, theme: normalizeSiteTheme(parsed) }));
      } else if (jsonTarget === 'posts') {
        if (!Array.isArray(parsed)) throw new Error('समाचार सूची Array हुनुपर्छ।');
        setContent((prev) => ({ ...prev, posts: parsed }));
      } else if (jsonTarget === 'leaders') {
        if (!Array.isArray(parsed)) throw new Error('नेतृत्व सूची Array हुनुपर्छ।');
        setContent((prev) =>
          normalizePublicSiteContent({ ...prev, leaders: parsed })
        );
      } else if (jsonTarget === 'movementPosters') {
        if (!Array.isArray(parsed)) throw new Error('पोस्टर सूची Array हुनुपर्छ।');
        setContent((prev) =>
          normalizePublicSiteContent({ ...prev, movementPosters: parsed })
        );
      } else if (jsonTarget === 'headerSocialLinks') {
        if (!Array.isArray(parsed)) throw new Error('सामाजिक लिङ्क सूची Array हुनुपर्छ।');
        setContent((prev) =>
          normalizePublicSiteContent({ ...prev, headerSocialLinks: parsed })
        );
      } else if (jsonTarget === 'organizations') {
        if (!Array.isArray(parsed) || parsed.length !== 4) {
          throw new Error('संगठन सूचीमा ४ वटा संगठन हुनैपर्छ।');
        }
        setContent((prev) => ({ ...prev, organizations: parsed }));
      } else if (jsonTarget === 'homepage') {
        setContent((prev) =>
          normalizePublicSiteContent({ ...prev, homepage: parsed })
        );
      } else if (jsonTarget === 'ideology') {
        setContent((prev) =>
          normalizePublicSiteContent({ ...prev, ideology: parsed })
        );
      }
      setEditorError('');
      showNotice('JSON परिवर्तन लागू भयो। सुरक्षित गर्न Save Draft वा Publish Website थिच्नुहोस्।', 'success');
    } catch (err) {
      setEditorError(
        err instanceof Error ? err.message : 'JSON मिलेन। कृपया Syntax जाँच गर्नुहोस्।'
      );
    }
  };

  // --- Save / Publish / Unpublish ---
  const saveContent = async (publish: boolean) => {
    if (!isAdmin || (!currentUser?.uid && !adminEmail)) return;

    setSaving(true);
    setMessage('');

    try {
      const normalized = normalizePublicSiteContent({
        ...content,
        theme: normalizeSiteTheme(content.theme),
      });

      const serialized = JSON.stringify(normalized);
      if (serialized.length > 850000) {
        throw new Error(
          'सामग्रीको टेक्स्ट आकार धेरै ठूलो भयो। कृपया सिधै ठूलो Data-URL को सट्टा फोटो अपलोड बटन प्रयोग गर्नुहोस्।'
        );
      }

      if (
        !normalized.homepage ||
        !Array.isArray(normalized.organizations) ||
        normalized.organizations.length !== 4
      ) {
        throw new Error('Homepage र चारवटै संगठनको सामग्री आवश्यक छ।');
      }

      const payload = {
        content: normalized,
        updatedAt: serverTimestamp(),
        updatedBy: creatorUid,
      };

      const batch = writeBatch(db);
      batch.set(doc(db, 'publicSiteContent', 'draft'), {
        ...payload,
        status: 'draft',
      });

      if (publish) {
        const publishedContent: PublicSiteContent = {
          ...normalized,
          posts: (normalized.posts ?? []).map((post) => ({
            ...post,
            status: post.status === 'draft' ? 'draft' : 'published',
          })),
          pages: (normalized.pages ?? []).map((page) => ({
            ...page,
            status: page.status === 'draft' ? 'draft' : 'published',
          })),
        };

        batch.set(doc(db, 'publicSiteContent', 'published'), {
          ...payload,
          content: publishedContent,
          status: 'published',
          publishedAt: serverTimestamp(),
        });
      }

      await batch.commit();

      setContent(normalized);
      showNotice(
        publish
          ? 'वेबसाइट सामग्री सफलतापूर्वक Publish भयो! सार्वजनिक वेबसाइटमा तुरुन्तै देखिनेछ।'
          : 'Draft सुरक्षित भयो।',
        'success'
      );
    } catch (error) {
      console.error('CMS save error:', error);
      showNotice(formatFirestoreFriendlyError(error, 'ne').message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const unpublishWebsite = async () => {
    if (!isAdmin) return;

    setSaving(true);
    setMessage('');
    setConfirmAction(null);
    try {
      await deleteDoc(doc(db, 'publicSiteContent', 'published'));
      showNotice(
        'वेबसाइट Unpublish भयो। सार्वजनिक साइटमा पूर्वनिर्धारित सामग्री देखिन्छ।',
        'info'
      );
    } catch (error) {
      console.error('CMS unpublish error:', error);
      showNotice(formatFirestoreFriendlyError(error, 'ne').message, 'error');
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
    return (
      <p className="p-5 text-sm text-slate-500">
        Website CMS सामग्री लोड हुँदैछ...
      </p>
    );
  }

  const editingPost = editingPostId
    ? content.posts.find((post) => post.id === editingPostId) ?? null
    : null;
  const postPreviewThumb = resolvePreviewThumb(postImage, mediaLibrary);

  return (
    <section className="space-y-5">
      {/* Header & Top Action Bar */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
            UPRF Nepal एकीकृत CMS
          </h2>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            सबै ४ जनसंगठनका अलग Subdomain पोर्टल, लोगो, समाचार, अभिलेख र मुख्य वेबसाइट एउटै स्पष्ट CMS बाट व्यवस्थापन गर्नुहोस्।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (onPreviewSite) {
                onPreviewSite();
              } else {
                window.location.hash = '#top';
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>सार्वजनिक साइट हेर्नुहोस्</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveContent(false)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving ? 'सुरक्षित हुँदै...' : 'Save Draft'}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveContent(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#991b1b] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#7f1d1d] disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving ? 'Publishing...' : 'Publish Website'}</span>
          </button>
        </div>
      </div>

      {message && (
        <div
          role="status"
          className={`rounded-xl border p-3.5 text-sm font-medium ${
            messageTone === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : messageTone === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-slate-200 bg-slate-100 text-slate-800'
          }`}
        >
          {message}
        </div>
      )}

      {/* Unified Grouped Section Tabs */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        {CMS_TAB_GROUPS.map((group) => (
          <div key={group.id} className="space-y-2">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 px-1">
              <span className="text-xs font-bold text-slate-900">{group.title}</span>
              <span className="text-[11px] text-slate-500">{group.subtitle}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {group.tabs.map((tab) => {
                const Icon = tab.icon;
                const active = section === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSection(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:text-[13px] cursor-pointer ${
                      active
                        ? 'bg-[#1e3a5f] text-white shadow-sm'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{tab.label}</span>
                    {tab.id === 'staff_access' && unreadSecurityCount > 0 && (
                      <span className="ml-0.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#991b1b] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {unreadSecurityCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* TAB 1: Style & Theme Studio */}
      {section === 'style' && (
        <CmsStyleStudio
          theme={content.theme}
          onChange={(theme) => setContent((prev) => ({ ...prev, theme }))}
        />
      )}

      {/* TAB: Leadership Directory */}
      {section === 'leaders' && (
        <LeadershipEditor
          leaders={content.leaders}
          onChange={(leaders) => setContent((prev) => ({ ...prev, leaders }))}
          creatorUid={creatorUid}
          mediaLibrary={mediaLibrary}
          onMediaAdded={(item) => setMediaLibrary((prev) => [item, ...prev])}
          onNotify={showNotice}
        />
      )}

      {/* TAB: Hero Poster Stack & Header Social Links */}
      {section === 'movements_social' && (
        <MovementsAndSocialEditor
          posters={content.movementPosters}
          socialLinks={content.headerSocialLinks}
          onPostersChange={(movementPosters) =>
            setContent((prev) => ({ ...prev, movementPosters }))
          }
          onSocialLinksChange={(headerSocialLinks) =>
            setContent((prev) => ({ ...prev, headerSocialLinks }))
          }
          creatorUid={creatorUid}
          mediaLibrary={mediaLibrary}
          onMediaAdded={(item) => setMediaLibrary((prev) => [item, ...prev])}
          onNotify={showNotice}
        />
      )}

      {/* TAB: Multi-Tenant Subdomain Portals & Inbox */}
      {(section === 'multi_tenant' || section === 'inbox') && portalDataset && onRefreshPortalDataset && (
        <MultiTenantCmsPanel
          dataset={portalDataset}
          onRefreshDataset={onRefreshPortalDataset}
          initialSection={section === 'inbox' ? 'inbox' : 'workspace'}
          onOpenPortalPreview={onOpenPortalPreview}
        />
      )}

      {/* TAB: CMS Staff Access & 2-Step Security Verification */}
      {section === 'staff_access' && (
        <CmsStaffAccessPanel
          currentUser={currentUser}
          adminEmail={adminEmail}
          staffUsers={staffUsers}
          staffInvites={staffInvites}
          adminNotifications={adminNotifications}
          onNotify={showNotice}
        />
      )}

      {/* TAB 2: Identity, Hero, Images, Nav & Footer */}
      {section === 'organization' && (
        <IdentityHeroEditor
          homepage={content.homepage}
          onChange={(homepage) => setContent((prev) => ({ ...prev, homepage }))}
          creatorUid={creatorUid}
          mediaLibrary={mediaLibrary}
          onMediaAdded={(item) => setMediaLibrary((prev) => [item, ...prev])}
        />
      )}

      {/* TAB 3: About Us */}
      {section === 'about' && (
        <AboutVisualEditor
          about={content.homepage.about}
          onChange={(about) =>
            setContent((prev) => ({
              ...prev,
              homepage: { ...prev.homepage, about },
            }))
          }
        />
      )}

      {/* TAB 4: Objectives */}
      {section === 'objectives' && (
        <ObjectivesVisualEditor
          objectives={content.homepage.objectives}
          onChange={(objectives) =>
            setContent((prev) => ({
              ...prev,
              homepage: { ...prev.homepage, objectives },
            }))
          }
        />
      )}

      {/* TAB 5: Activities */}
      {section === 'activities' && (
        <ActivitiesVisualEditor
          activities={content.homepage.activities}
          onChange={(activities) =>
            setContent((prev) => ({
              ...prev,
              homepage: { ...prev.homepage, activities },
            }))
          }
        />
      )}

      {/* TAB 6: Ideology */}
      {section === 'ideology' && (
        <IdeologyVisualEditor
          ideology={content.ideology}
          onChange={(ideology) => setContent((prev) => ({ ...prev, ideology }))}
        />
      )}

      {/* Note: Constituent organizations, logos, themes & subdomains are managed centrally in Tab 1 (जनसंगठन, लोगो र Subdomain पोर्टल). */}

      {/* TAB 8: Contact & Social */}
      {section === 'contact' && (
        <ContactVisualEditor
          contact={content.homepage.contact}
          onChange={(contact) =>
            setContent((prev) => ({
              ...prev,
              homepage: { ...prev.homepage, contact },
            }))
          }
        />
      )}

      {/* TAB 9: District Directory */}
      {section === 'directory' && (
        <DirectoryVisualEditor
          directory={content.directory}
          onChange={(directory) => setContent((prev) => ({ ...prev, directory }))}
        />
      )}

      {/* TAB 10: Media Library */}
      {section === 'media' && (
        <MediaLibraryManager
          creatorUid={creatorUid}
          mediaLibrary={mediaLibrary}
          onMediaAdded={(item) => setMediaLibrary((prev) => [item, ...prev])}
          onMediaDeleted={(id) =>
            setMediaLibrary((prev) => prev.filter((item) => item.id !== id))
          }
          onReload={() => void loadMedia()}
          loading={mediaLoading}
          hasMore={hasMoreMedia}
          onLoadMore={() => void loadMoreMedia()}
        />
      )}

      {/* TAB 11: News / Notices / Press Releases / Events */}
      {section === 'posts' && (
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-bold text-slate-900">
            {editingPostId ? 'सामग्री सम्पादन' : 'नयाँ समाचार / सूचना / कार्यक्रम थप्नुहोस्'}
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-slate-700">
              सामग्रीको प्रकार
              <select
                value={postCategory}
                onChange={(e) =>
                  setPostCategory(e.target.value as PublicPost['category'])
                }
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

          <CmsImagePicker
            label="समाचारको फोटो (फोटो अपलोड वा लाइब्रेरीबाट छान्नुहोस्)"
            value={postImage}
            onChange={setPostImage}
            creatorUid={creatorUid}
            mediaLibrary={mediaLibrary}
            onMediaAdded={(item) => setMediaLibrary((prev) => [item, ...prev])}
            helperText="यहाँबाट सीधै कम्प्युटर/मोबाइलको फोटो अपलोड गर्न वा बाह्य फोटो लिंक राख्न सकिन्छ।"
          />

          <div className="space-y-3 rounded-lg border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-slate-800">
                आधिकारिक सामाजिक संजालबाट सङ्कलन (Source curation)
              </h4>
              {socialChannels.length > 0 && (
                <select
                  value=""
                  onChange={(e) => {
                    const channel = socialChannels.find(
                      (c) => c.id === e.target.value
                    );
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

          {(postTitle.trim() || editingPost) && (
            <div className="rounded-lg border border-dashed border-slate-300 p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Live Preview (सार्वजनिक कार्ड)
              </p>
              <div className="max-w-sm overflow-hidden rounded-xl border border-slate-200 bg-white">
                {postPreviewThumb && (
                  <img
                    src={postPreviewThumb}
                    alt="preview"
                    className="h-36 w-full object-cover"
                  />
                )}
                <div className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold uppercase text-[#B91C1C]">
                      {
                        CATEGORY_OPTIONS.find((o) => o.value === postCategory)
                          ?.label
                      }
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
              <p className="text-sm text-slate-500">
                अहिलेसम्म सामग्री थपिएको छैन।
              </p>
            )}
            {content.posts.map((post) => {
              const thumb = resolvePreviewThumb(post.imageUrl, mediaLibrary);
              return (
                <div
                  key={post.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {thumb && (
                      <img
                        src={thumb}
                        alt={post.title}
                        className="h-11 w-16 shrink-0 rounded object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900">
                        {post.title}
                        {post.featured && (
                          <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            ★
                          </span>
                        )}
                        {post.popular && (
                          <span className="ml-1 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-800">
                            P
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        {post.category}
                        {post.category === 'event' && post.eventDate
                          ? ` · ${post.eventDate}`
                          : ''}
                        {' · '}
                        {post.status === 'published' ? 'Published' : 'Draft'}
                        {post.sourceLabel ? ` · स्रोत: ${post.sourceLabel}` : ''}
                      </p>
                    </div>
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
                      onClick={() =>
                        setPostStatus(
                          post.id,
                          post.status === 'published' ? 'draft' : 'published'
                        )
                      }
                      className="rounded-md border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700"
                    >
                      {post.status === 'published' ? 'Draft बनाउनुहोस्' : 'Publish'}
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
              );
            })}
          </div>

          <div className="space-y-3 rounded-lg border border-slate-200 p-4">
            <h4 className="text-sm font-semibold text-slate-800">
              आधिकारिक च्यानलहरू (सङ्कलन स्रोत)
            </h4>
            {socialChannels.map((channel) => (
              <div
                key={channel.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 p-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">
                    {channel.label}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {channel.url}
                  </p>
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

      {/* TAB 12: Custom Website Pages */}
      {section === 'pages' && (
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-bold text-slate-900">
            {editingPageId ? 'Page सम्पादन' : 'नयाँ Website Page थप्नुहोस्'}
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-sm font-medium text-slate-700">
              Page शीर्षक *
              <input
                value={pageTitle}
                onChange={(e) => setPageTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="उदाहरण: हाम्रो विधान"
              />
            </label>

            <label className="block space-y-1 text-sm font-medium text-slate-700">
              URL नाम (Slug) *
              <input
                value={pageSlug}
                onChange={(e) => setPageSlug(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="उदाहरण: hamro-bidhan"
              />
            </label>
          </div>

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
              <p className="text-sm text-slate-500">
                अहिलेसम्म Page थपिएको छैन।
              </p>
            )}
            {content.pages.map((page) => (
              <div
                key={page.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">{page.title}</p>
                  <p className="text-xs text-slate-500">
                    /{page.slug} ·{' '}
                    {page.status === 'published' ? 'Published' : 'Draft'}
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

      {/* TAB 13: Publications */}
      {section === 'publications' && (
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-bold text-slate-900">
            {editingPublicationId ? 'प्रकाशन सम्पादन' : 'नयाँ प्रकाशन थप्नुहोस्'}
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-slate-700">
              प्रकाशनको प्रकार
              <select
                value={pubType}
                onChange={(e) =>
                  setPubType(e.target.value as PublicationRecord['type'])
                }
                className="w-full rounded-lg border border-slate-300 p-3"
              >
                {PUBLICATION_TYPE_OPTIONS.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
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
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">{entry.title}</p>
                  <p className="text-xs text-slate-500">
                    {entry.type}
                    {entry.year ? ` · ${entry.year}` : ''}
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

      {/* TAB 14: Photo & Video Gallery */}
      {section === 'gallery' && (
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-bold text-slate-900">
            {editingGalleryId ? 'ग्यालरी सामग्री सम्पादन' : 'नयाँ ग्यालरी सामग्री थप्नुहोस्'}
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-slate-700">
              प्रकार
              <select
                value={galleryKind}
                onChange={(e) =>
                  setGalleryKind(e.target.value as GalleryRecord['kind'])
                }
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

          <CmsImagePicker
            label="फोटो अपलोड गर्नुहोस् वा फोटो/भिडियो लिंक छान्नुहोस् *"
            value={gallerySrc}
            onChange={setGallerySrc}
            creatorUid={creatorUid}
            mediaLibrary={mediaLibrary}
            onMediaAdded={(item) => setMediaLibrary((prev) => [item, ...prev])}
            placeholder="/images/... वा https://..."
          />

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
            {content.gallery.map((entry) => {
              const thumb =
                entry.kind === 'photo'
                  ? resolvePreviewThumb(entry.src, mediaLibrary)
                  : '';
              return (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {thumb && (
                      <img
                        src={thumb}
                        alt={entry.title}
                        className="h-10 w-16 shrink-0 rounded object-cover"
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
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 15: Optional Advanced JSON Editor */}
      {section === 'json' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-900">
                Advanced Raw JSON Editor (वैकल्पिक)
              </h3>
              <p className="text-xs text-slate-500">
                सामान्य सम्पादनका लागि माथिका Visual ट्याबहरू नै प्रयोग गर्नुहोस्। थोक ब्याकअप वा उन्नत सम्पादनका लागि मात्र यो प्रयोग गर्नुहोस्।
              </p>
            </div>
            <select
              value={jsonTarget}
              onChange={(e) =>
                setJsonTarget(e.target.value as typeof jsonTarget)
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="all">सम्पूर्ण वेबसाइट डेटा (Full Site JSON)</option>
              <option value="theme">थिम र स्टाइल (Theme)</option>
              <option value="homepage">गृहपृष्ठ सामग्री (Homepage)</option>
              <option value="organizations">४ संगठन (Organizations)</option>
              <option value="ideology">विचार र घोषणापत्र (Ideology)</option>
              <option value="leaders">नेतृत्व विवरण (Leaders)</option>
              <option value="movementPosters">पोस्टर स्ट्याक (Movement Posters)</option>
              <option value="headerSocialLinks">हेडर सामाजिक लिङ्क (Header Social)</option>
              <option value="posts">समाचार र कार्यक्रम (Posts)</option>
            </select>
          </div>

          <textarea
            value={editorText}
            onChange={(event) => setEditorText(event.target.value)}
            spellCheck={false}
            className="min-h-[420px] w-full rounded-lg border border-slate-300 bg-slate-950 p-4 font-mono text-xs leading-6 text-green-300 outline-none focus:border-blue-500"
            aria-label="Advanced JSON editor"
          />

          {editorError && (
            <p className="text-sm text-red-600">{editorError}</p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={applyEditor}
              className="rounded-lg bg-[#1e3a5f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#162d4a]"
            >
              JSON परिवर्तन लागू गर्नुहोस्
            </button>
            <button
              type="button"
              onClick={() => {
                setContent(DEFAULT_PUBLIC_SITE_CONTENT);
                showNotice('स्थानीय सम्पादन पूर्वनिर्धारित अवस्थामा रिसेट भयो।');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Default मा रिसेट</span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom Publish Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveContent(false)}
            className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Draft'}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void saveContent(true)}
            className="rounded-lg bg-[#991b1b] px-5 py-3 text-sm font-semibold text-white hover:bg-[#7f1d1d] disabled:opacity-50"
          >
            {saving ? 'Publishing...' : 'Publish Website'}
          </button>
        </div>

        {confirmAction === 'unpublish' ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2">
            <span className="text-xs font-medium text-red-800">
              सार्वजनिक साइट पूर्वनिर्धारित सामग्रीमा फर्किनेछ:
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
            className="rounded-lg border border-red-300 bg-white px-5 py-3 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            Unpublish Website
          </button>
        )}
      </div>
    </section>
  );
};
