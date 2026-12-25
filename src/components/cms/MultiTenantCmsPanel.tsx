import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  ExternalLink,
  FileText,
  Globe,
  Handshake,
  Inbox,
  Layers,
  Newspaper,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import type {
  ContactSubmission,
  MultiTenantDataset,
  OrganizationPortalRecord,
  PortalArchiveItem,
  PortalArticle,
  PortalGalleryItem,
  PortalPublication,
  PortalTemplateId,
} from '../../types/multiTenant';
import {
  createEmptyOrganizationTemplate,
  HUB_ORG_ID,
} from '../../data/defaultPortalRegistry';
import {
  deleteArchiveInFirestore,
  deleteArticleInFirestore,
  deleteGalleryItemInFirestore,
  deleteOrganizationInFirestore,
  deletePublicationInFirestore,
  deleteSolidarityCampaignInFirestore,
  loadInboxSubmissionsForAdmin,
  saveArchiveInFirestore,
  saveArticleInFirestore,
  saveGalleryItemInFirestore,
  saveOrganizationInFirestore,
  savePublicationInFirestore,
  saveSolidarityCampaignInFirestore,
  seedMultiTenantCollectionsInFirestore,
  updateSubmissionStatusInFirestore,
} from '../../services/multiTenantStore';
import {
  buildPortalUrl,
  getDisplaySubdomain,
  sanitizeSubdomain,
} from '../../services/tenantResolver';
import { formatFirestoreFriendlyError } from '../../firebase/config';

interface Props {
  dataset: MultiTenantDataset;
  onRefreshDataset: () => Promise<void>;
  initialSection?: 'workspace' | 'inbox';
  onOpenPortalPreview?: (subdomain: string) => void;
}

type WorkspaceSection =
  | 'org_settings'
  | 'articles'
  | 'archives'
  | 'publications'
  | 'gallery'
  | 'solidarity'
  | 'inbox'
  | 'dns_guide';

const TEMPLATE_OPTIONS: { id: PortalTemplateId; label: string; desc: string }[] = [
  {
    id: 'campaign_urgency',
    label: 'Campaign Urgency',
    desc: 'उच्च प्रभावको ब्यानर + प्रमुख माग र संघर्ष टाइमलाइन (मिटरब्याज शैली)',
  },
  {
    id: 'research_advocacy',
    label: 'Research & Advocacy',
    desc: 'Split विश्लेषणात्मक हेरो + तथ्याङ्क प्यानल र प्रतिवेदन फोकस (वित्तीय न्याय शैली)',
  },
  {
    id: 'editorial_story',
    label: 'Editorial Story',
    desc: 'Warm archival paper शैली + कथा र ग्यालरी अग्रभागमा (भूमि अधिकार शैली)',
  },
  {
    id: 'youth_action',
    label: 'Youth Action',
    desc: 'Dark charcoal + bold action highlights (Peoples Force शैली)',
  },
];

export const MultiTenantCmsPanel: React.FC<Props> = ({
  dataset,
  onRefreshDataset,
  initialSection = 'workspace',
  onOpenPortalPreview,
}) => {
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>(HUB_ORG_ID);
  const [section, setSection] = useState<WorkspaceSection>(
    initialSection === 'inbox' ? 'inbox' : 'articles'
  );
  const [statusNote, setStatusNote] = useState('');
  const [statusTone, setStatusTone] = useState<'info' | 'success' | 'error'>('info');
  const [busy, setBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Inbox state
  const [inboxItems, setInboxItems] = useState<ContactSubmission[]>([]);
  const [inboxLoading, setInboxLoading] = useState(false);

  // Organization editor state
  const [orgDraft, setOrgDraft] = useState<OrganizationPortalRecord | null>(null);
  const [creatingNewOrg, setCreatingNewOrg] = useState(false);

  // Article draft
  const [artTitle, setArtTitle] = useState('');
  const [artType, setArtType] = useState<PortalArticle['type']>('news');
  const [artSummary, setArtSummary] = useState('');
  const [artBody, setArtBody] = useState('');
  const [artCover, setArtCover] = useState('');
  const [artShared, setArtShared] = useState(true);

  // Archive draft
  const [arcTitle, setArcTitle] = useState('');
  const [arcYear, setArcYear] = useState('2082');
  const [arcDateBs, setArcDateBs] = useState('');
  const [arcDistrict, setArcDistrict] = useState('');
  const [arcProvince, setArcProvince] = useState('बागमती');
  const [arcType, setArcType] = useState<PortalArchiveItem['milestoneType']>('movement');
  const [arcDesc, setArcDesc] = useState('');
  const [arcDocUrl, setArcDocUrl] = useState('');
  const [arcShared, setArcShared] = useState(true);

  // Publication draft
  const [pubTitle, setPubTitle] = useState('');
  const [pubType, setPubType] = useState<PortalPublication['type']>('report');
  const [pubYear, setPubYear] = useState('२०८२');
  const [pubSummary, setPubSummary] = useState('');
  const [pubFileUrl, setPubFileUrl] = useState('');
  const [pubShared, setPubShared] = useState(true);

  // Gallery draft
  const [galTitle, setGalTitle] = useState('');
  const [galType, setGalType] = useState<PortalGalleryItem['mediaType']>('image');
  const [galUrl, setGalUrl] = useState('');
  const [galCaption, setGalCaption] = useState('');
  const [galShared, setGalShared] = useState(true);

  // Solidarity draft
  const [solTitle, setSolTitle] = useState('');
  const [solSummary, setSolSummary] = useState('');
  const [solLocation, setSolLocation] = useState('');
  const [solOrgs, setSolOrgs] = useState<string[]>([]);

  const notify = (msg: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setStatusNote(msg);
    setStatusTone(tone);
  };

  const selectedOrg = useMemo(
    () =>
      selectedWorkspaceId === HUB_ORG_ID
        ? null
        : dataset.organizations.find((o) => o.id === selectedWorkspaceId) ?? null,
    [dataset.organizations, selectedWorkspaceId]
  );

  useEffect(() => {
    if (initialSection === 'inbox') {
      setSection('inbox');
    }
  }, [initialSection]);

  useEffect(() => {
    if (selectedOrg && !creatingNewOrg) {
      setOrgDraft(selectedOrg);
    }
  }, [selectedOrg, creatingNewOrg]);

  const loadInbox = useCallback(async () => {
    setInboxLoading(true);
    try {
      const items = await loadInboxSubmissionsForAdmin();
      setInboxItems(items);
    } catch (err) {
      notify(formatFirestoreFriendlyError(err, 'ne').message, 'error');
    } finally {
      setInboxLoading(false);
    }
  }, []);

  useEffect(() => {
    if (section === 'inbox') {
      void loadInbox();
    }
  }, [section, loadInbox]);

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // clipboard blocked
    }
  };

  const handleSeedDefaults = async () => {
    setBusy(true);
    try {
      const res = await seedMultiTenantCollectionsInFirestore();
      await onRefreshDataset();
      notify(
        `डेटाबेस तयार भयो: ${res.organizations} संगठन, ${res.articles} समाचार, ${res.archives} अभिलेख, ${res.publications} प्रकाशन, ${res.galleryItems} ग्यालरी, ${res.solidarityCampaigns} ऐक्यबद्धता अभियान सुरक्षित।`,
        'success'
      );
    } catch (err) {
      notify(formatFirestoreFriendlyError(err, 'ne').message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleStartNewOrg = () => {
    const empty = createEmptyOrganizationTemplate(dataset.organizations.length);
    setOrgDraft(empty);
    setCreatingNewOrg(true);
    setSection('org_settings');
  };

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgDraft) return;
    if (!orgDraft.nameNe.trim() || !orgDraft.subdomain.trim()) {
      notify('कृपया संगठनको नेपाली नाम र Subdomain अनिवार्य प्रविष्ट गर्नुहोस्।', 'error');
      return;
    }
    setBusy(true);
    try {
      const saved = await saveOrganizationInFirestore({
        ...orgDraft,
        subdomain: sanitizeSubdomain(orgDraft.subdomain),
        slug: sanitizeSubdomain(orgDraft.slug || orgDraft.subdomain),
        status: orgDraft.status === 'draft' && creatingNewOrg ? 'active' : orgDraft.status,
      });
      setCreatingNewOrg(false);
      setSelectedWorkspaceId(saved.id);
      await onRefreshDataset();
      notify(
        `"${saved.nameNe}" (${getDisplaySubdomain(saved.subdomain)}) सुरक्षित भयो। अब DNS/Firebase Hosting मा यो Subdomain जोड्नासाथ लाइभ हुन्छ!`,
        'success'
      );
    } catch (err) {
      notify(formatFirestoreFriendlyError(err, 'ne').message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteOrg = async (orgId: string) => {
    setBusy(true);
    try {
      await deleteOrganizationInFirestore(orgId);
      setSelectedWorkspaceId(HUB_ORG_ID);
      await onRefreshDataset();
      notify('जनसंगठन अभिलेख हटाइयो।', 'success');
    } catch (err) {
      notify(formatFirestoreFriendlyError(err, 'ne').message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!artTitle.trim()) return;
    setBusy(true);
    try {
      await saveArticleInFirestore({
        id: `art-${Date.now().toString(36)}`,
        ownerOrgId: selectedWorkspaceId,
        sharedToHub: selectedWorkspaceId === HUB_ORG_ID ? true : artShared,
        type: artType,
        titleNe: artTitle,
        titleEn: '',
        slug: `post-${Date.now().toString(36)}`,
        summaryNe: artSummary || artTitle,
        bodyNe: artBody || artSummary || artTitle,
        coverUrl: artCover,
        author: selectedOrg ? selectedOrg.nameNe : 'UPRF नेपाल सचिवालय',
        tags: [],
        status: 'published',
        publishedAt: new Date().toISOString().slice(0, 10),
      });
      setArtTitle('');
      setArtSummary('');
      setArtBody('');
      setArtCover('');
      await onRefreshDataset();
      notify('समाचार/गतिविधि सुरक्षित भयो।', 'success');
    } catch (err) {
      notify(formatFirestoreFriendlyError(err, 'ne').message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddArchive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!arcTitle.trim()) return;
    setBusy(true);
    try {
      await saveArchiveInFirestore({
        id: `arc-${Date.now().toString(36)}`,
        ownerOrgId: selectedWorkspaceId,
        sharedToHub: selectedWorkspaceId === HUB_ORG_ID ? true : arcShared,
        year: arcYear,
        eventDateBs: arcDateBs || arcYear,
        eventDateAd: '',
        district: arcDistrict,
        province: arcProvince,
        milestoneType: arcType,
        titleNe: arcTitle,
        descriptionNe: arcDesc,
        documentUrl: arcDocUrl,
        mediaUrl: '',
        createdAt: new Date().toISOString().slice(0, 10),
      });
      setArcTitle('');
      setArcDesc('');
      setArcDocUrl('');
      await onRefreshDataset();
      notify('ऐतिहासिक अभिलेख सुरक्षित भयो।', 'success');
    } catch (err) {
      notify(formatFirestoreFriendlyError(err, 'ne').message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddPublication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pubTitle.trim()) return;
    setBusy(true);
    try {
      await savePublicationInFirestore({
        id: `ppub-${Date.now().toString(36)}`,
        ownerOrgId: selectedWorkspaceId,
        sharedToHub: selectedWorkspaceId === HUB_ORG_ID ? true : pubShared,
        type: pubType,
        titleNe: pubTitle,
        summaryNe: pubSummary,
        year: pubYear,
        fileUrl: pubFileUrl,
        coverUrl: '',
      });
      setPubTitle('');
      setPubSummary('');
      setPubFileUrl('');
      await onRefreshDataset();
      notify('प्रकाशन सुरक्षित भयो।', 'success');
    } catch (err) {
      notify(formatFirestoreFriendlyError(err, 'ne').message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!galTitle.trim() || !galUrl.trim()) return;
    setBusy(true);
    try {
      await saveGalleryItemInFirestore({
        id: `pgal-${Date.now().toString(36)}`,
        ownerOrgId: selectedWorkspaceId,
        sharedToHub: selectedWorkspaceId === HUB_ORG_ID ? true : galShared,
        mediaType: galType,
        url: galUrl,
        thumbnailUrl: galUrl,
        titleNe: galTitle,
        captionNe: galCaption,
        date: new Date().toISOString().slice(0, 10),
      });
      setGalTitle('');
      setGalUrl('');
      setGalCaption('');
      await onRefreshDataset();
      notify('ग्यालरी सामग्री सुरक्षित भयो।', 'success');
    } catch (err) {
      notify(formatFirestoreFriendlyError(err, 'ne').message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddSolidarity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!solTitle.trim()) return;
    setBusy(true);
    try {
      await saveSolidarityCampaignInFirestore({
        id: `sol-${Date.now().toString(36)}`,
        titleNe: solTitle,
        titleEn: '',
        summaryNe: solSummary,
        bodyNe: solSummary,
        participatingOrgIds:
          solOrgs.length > 0 ? solOrgs : dataset.organizations.map((o) => o.id),
        status: 'active',
        location: solLocation || 'राष्ट्रव्यापी समन्वय',
        dateLabel: 'निरन्तर',
        callToActionUrl: '',
        coverUrl: '',
        createdAt: new Date().toISOString().slice(0, 10),
      });
      setSolTitle('');
      setSolSummary('');
      setSolLocation('');
      setSolOrgs([]);
      await onRefreshDataset();
      notify('ऐक्यबद्धता अभियान सुरक्षित भयो।', 'success');
    } catch (err) {
      notify(formatFirestoreFriendlyError(err, 'ne').message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const scopedArticles = useMemo(
    () => dataset.articles.filter((a) => a.ownerOrgId === selectedWorkspaceId),
    [dataset.articles, selectedWorkspaceId]
  );
  const scopedArchives = useMemo(
    () => dataset.archives.filter((a) => a.ownerOrgId === selectedWorkspaceId),
    [dataset.archives, selectedWorkspaceId]
  );
  const scopedPublications = useMemo(
    () => dataset.publications.filter((p) => p.ownerOrgId === selectedWorkspaceId),
    [dataset.publications, selectedWorkspaceId]
  );
  const scopedGallery = useMemo(
    () => dataset.galleryItems.filter((g) => g.ownerOrgId === selectedWorkspaceId),
    [dataset.galleryItems, selectedWorkspaceId]
  );

  return (
    <div className="space-y-6">
      {/* Header + Database Seed Status */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            बहु-पोर्टल र Subdomain व्यवस्थापन केन्द्र
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            एउटै CMS बाट मुख्य मञ्च (uprfnepal.org), ४ वटै जनसंगठनका अलग Subdomain पोर्टलहरू र भविष्यमा थपिने नयाँ संगठनहरू व्यवस्थापन गर्नुहोस्।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {dataset.source === 'fallback' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSeedDefaults()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#B3140A] text-white text-xs font-semibold hover:bg-[#B3140A] disabled:opacity-60 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              Firestore मा प्रारम्भिक डेटा सेभ गर्नुहोस्
            </button>
          )}
          <button
            type="button"
            onClick={handleStartNewOrg}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            नयाँ जनसंगठन थप्नुहोस्
          </button>
        </div>
      </div>

      {statusNote && (
        <div
          role="status"
          className={`px-4 py-3 rounded-lg text-xs font-medium border ${
            statusTone === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : statusTone === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}
        >
          {statusNote}
        </div>
      )}

      {/* Portal Workspace Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="text-xs font-semibold text-slate-500">
          १. सम्पादन गर्ने पोर्टल (Workspace) छान्नुहोस्:
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedWorkspaceId(HUB_ORG_ID);
              setCreatingNewOrg(false);
              if (section === 'org_settings') setSection('articles');
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              selectedWorkspaceId === HUB_ORG_ID && !creatingNewOrg
                ? 'bg-[#B3140A] text-white border-[#B3140A]'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            मुख्य पोर्टल (uprfnepal.org)
          </button>

          {dataset.organizations.map((org) => {
            const active = selectedWorkspaceId === org.id && !creatingNewOrg;
            return (
              <button
                key={org.id}
                type="button"
                onClick={() => {
                  setSelectedWorkspaceId(org.id);
                  setCreatingNewOrg(false);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  active ? 'text-white border-transparent' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
                style={active ? { backgroundColor: org.branding.primaryColor } : undefined}
              >
                {org.branding.logoUrl ? (
                  <img
                    src={org.branding.logoUrl}
                    alt=""
                    className="w-5 h-5 rounded-full bg-white object-cover ring-1 ring-white/50 shrink-0"
                  />
                ) : (
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: active ? '#fff' : org.branding.primaryColor }}
                  />
                )}
                {org.nameNe}
                <span className="font-mono text-[10px] opacity-80">
                  ({org.subdomain})
                </span>
              </button>
            );
          })}
        </div>

        {selectedOrg && !creatingNewOrg && (
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-slate-600">
              Subdomain: <strong>{getDisplaySubdomain(selectedOrg.subdomain)}</strong>
            </span>
            <a
              href={buildPortalUrl(selectedOrg.subdomain, '/')}
              onClick={(e) => {
                if (onOpenPortalPreview) {
                  e.preventDefault();
                  onOpenPortalPreview(selectedOrg.subdomain);
                }
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#B3140A] hover:underline"
            >
              पोर्टल प्रिव्यू खोल्नुहोस्
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
        {(selectedOrg || creatingNewOrg) && (
          <button
            type="button"
            onClick={() => setSection('org_settings')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              section === 'org_settings'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {creatingNewOrg ? 'नयाँ संगठन सेटअप' : 'रङ, लोगो र Subdomain'}
          </button>
        )}
        <button
          type="button"
          onClick={() => setSection('articles')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            section === 'articles' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Newspaper className="w-3.5 h-3.5" />
          समाचार ({scopedArticles.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('archives')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            section === 'archives' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          अभिलेख ({scopedArchives.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('publications')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            section === 'publications' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          प्रकाशन ({scopedPublications.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('gallery')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            section === 'gallery' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          ग्यालरी ({scopedGallery.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('solidarity')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            section === 'solidarity' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Handshake className="w-3.5 h-3.5" />
          ऐक्यबद्धता ({dataset.solidarityCampaigns.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('inbox')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            section === 'inbox' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Inbox className="w-3.5 h-3.5" />
          सम्पर्क/सदस्यता Inbox
        </button>
        <button
          type="button"
          onClick={() => setSection('dns_guide')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            section === 'dns_guide' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          DNS / Subdomain गाइड
        </button>
      </div>

      {/* SECTION: Organization Settings / Add New Org */}
      {section === 'org_settings' && orgDraft && (
        <form onSubmit={handleSaveOrg} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">
              {creatingNewOrg ? 'नयाँ जनसंगठन पोर्टल सिर्जना गर्नुहोस्' : `${orgDraft.nameNe} — पोर्टल सेटिङ`}
            </h3>
            {!creatingNewOrg && (
              <button
                type="button"
                onClick={() => void handleDeleteOrg(orgDraft.id)}
                className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                हटाउनुहोस्
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-700">नेपाली नाम *</span>
              <input
                required
                value={orgDraft.nameNe}
                onChange={(e) => setOrgDraft({ ...orgDraft, nameNe: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-700">अङ्ग्रेजी नाम</span>
              <input
                value={orgDraft.nameEn}
                onChange={(e) => setOrgDraft({ ...orgDraft, nameEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-700">Subdomain Prefix * (जस्तै: kisan)</span>
              <input
                required
                value={orgDraft.subdomain}
                onChange={(e) =>
                  setOrgDraft({
                    ...orgDraft,
                    subdomain: sanitizeSubdomain(e.target.value),
                    slug: creatingNewOrg ? sanitizeSubdomain(e.target.value) : orgDraft.slug,
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
              <span className="text-[11px] text-slate-500">
                पूरा URL: <strong>{getDisplaySubdomain(orgDraft.subdomain || 'org')}</strong>
              </span>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-700">Homepage Template</span>
              <select
                value={orgDraft.portalLayout.templateId}
                onChange={(e) =>
                  setOrgDraft({
                    ...orgDraft,
                    portalLayout: {
                      ...orgDraft.portalLayout,
                      templateId: e.target.value as PortalTemplateId,
                    },
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                {TEMPLATE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label} — {opt.desc}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-700">Primary Color</span>
              <input
                type="color"
                value={orgDraft.branding.primaryColor}
                onChange={(e) =>
                  setOrgDraft({
                    ...orgDraft,
                    branding: { ...orgDraft.branding, primaryColor: e.target.value },
                  })
                }
                className="w-full h-10 rounded border border-slate-300"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-700">Accent Color</span>
              <input
                type="color"
                value={orgDraft.branding.accentColor}
                onChange={(e) =>
                  setOrgDraft({
                    ...orgDraft,
                    branding: { ...orgDraft.branding, accentColor: e.target.value },
                  })
                }
                className="w-full h-10 rounded border border-slate-300"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-700">Surface Background</span>
              <input
                type="color"
                value={orgDraft.branding.surfaceColor}
                onChange={(e) =>
                  setOrgDraft({
                    ...orgDraft,
                    branding: { ...orgDraft.branding, surfaceColor: e.target.value },
                  })
                }
                className="w-full h-10 rounded border border-slate-300"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-700">Logo URL (छुट्टै संगठन लोगो)</span>
              <div className="flex items-center gap-2.5">
                <span
                  className="h-11 w-11 shrink-0 rounded-full bg-white ring-1 ring-slate-300 overflow-hidden p-0.5 flex items-center justify-center font-bold text-xs"
                  style={{ color: orgDraft.branding.primaryColor }}
                >
                  {orgDraft.branding.logoUrl ? (
                    <img
                      src={orgDraft.branding.logoUrl}
                      alt={orgDraft.nameNe}
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    orgDraft.branding.initials
                  )}
                </span>
                <input
                  value={orgDraft.branding.logoUrl}
                  onChange={(e) =>
                    setOrgDraft({
                      ...orgDraft,
                      branding: { ...orgDraft.branding, logoUrl: e.target.value },
                    })
                  }
                  placeholder="/images/..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-700">Cover Image URL</span>
              <input
                value={orgDraft.branding.coverUrl}
                onChange={(e) =>
                  setOrgDraft({
                    ...orgDraft,
                    branding: { ...orgDraft.branding, coverUrl: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-slate-700">संक्षिप्त परिचय</span>
            <textarea
              rows={3}
              value={orgDraft.descriptionNe}
              onChange={(e) => setOrgDraft({ ...orgDraft, descriptionNe: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-700">Hero Headline</span>
              <input
                value={orgDraft.portalLayout.heroHeadlineNe}
                onChange={(e) =>
                  setOrgDraft({
                    ...orgDraft,
                    portalLayout: {
                      ...orgDraft.portalLayout,
                      heroHeadlineNe: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-700">Facebook URL</span>
              <input
                value={orgDraft.contact.facebookUrl}
                onChange={(e) =>
                  setOrgDraft({
                    ...orgDraft,
                    contact: { ...orgDraft.contact, facebookUrl: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#B3140A] text-white text-sm font-semibold hover:bg-[#B3140A] disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {creatingNewOrg ? 'नयाँ पोर्टल सिर्जना गर्नुहोस्' : 'परिवर्तन सेभ गर्नुहोस्'}
          </button>
        </form>
      )}

      {/* SECTION: Articles */}
      {section === 'articles' && (
        <div className="space-y-5">
          <form onSubmit={handleAddArticle} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              नयाँ समाचार / गतिविधि थप्नुहोस् ({selectedOrg ? selectedOrg.nameNe : 'मुख्य पोर्टल'})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                required
                placeholder="शीर्षक *"
                value={artTitle}
                onChange={(e) => setArtTitle(e.target.value)}
                className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <select
                value={artType}
                onChange={(e) => setArtType(e.target.value as PortalArticle['type'])}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="news">समाचार</option>
                <option value="notice">सूचना</option>
                <option value="press_release">प्रेस विज्ञप्ति</option>
                <option value="event">कार्यक्रम</option>
                <option value="opinion">विचार</option>
                <option value="document">दस्तावेज</option>
              </select>
            </div>
            <input
              placeholder="संक्षिप्त सारांश"
              value={artSummary}
              onChange={(e) => setArtSummary(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <textarea
              rows={3}
              placeholder="पूर्ण विवरण..."
              value={artBody}
              onChange={(e) => setArtBody(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                placeholder="Cover Image URL (वैकल्पिक)"
                value={artCover}
                onChange={(e) => setArtCover(e.target.value)}
                className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              {selectedOrg && (
                <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={artShared}
                    onChange={(e) => setArtShared(e.target.checked)}
                  />
                  मुख्य UPRF वेबसाइटमा पनि देखाउनुहोस्
                </label>
              )}
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                प्रकाशित गर्नुहोस्
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {scopedArticles.map((art) => (
              <div key={art.id} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">{art.titleNe}</div>
                  <div className="text-xs text-slate-500">
                    {art.type} · {art.publishedAt} {art.sharedToHub ? '· मुख्य साइटमा साझा' : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteArticleInFirestore(art.id);
                    await onRefreshDataset();
                  }}
                  className="p-2 text-slate-400 hover:text-red-700 cursor-pointer"
                  aria-label="हटाउनुहोस्"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {scopedArticles.length === 0 && (
              <p className="p-6 text-center text-xs text-slate-500">यस पोर्टलमा हाल समाचार छैन।</p>
            )}
          </div>
        </div>
      )}

      {/* SECTION: Archives */}
      {section === 'archives' && (
        <div className="space-y-5">
          <form onSubmit={handleAddArchive} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">नयाँ ऐतिहासिक अभिलेख / माइलस्टोन</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                required
                placeholder="अभिलेख शीर्षक *"
                value={arcTitle}
                onChange={(e) => setArcTitle(e.target.value)}
                className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <select
                value={arcType}
                onChange={(e) => setArcType(e.target.value as PortalArchiveItem['milestoneType'])}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="movement">आन्दोलन</option>
                <option value="agreement">सहमति</option>
                <option value="memorandum">ध्यानाकर्षण</option>
                <option value="rally">जनप्रदर्शन</option>
                <option value="assembly">भेला / सभा</option>
                <option value="report">प्रतिवेदन</option>
              </select>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <input
                placeholder="वर्ष (जस्तै: 2081)"
                value={arcYear}
                onChange={(e) => setArcYear(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <input
                placeholder="वि.सं. मिति"
                value={arcDateBs}
                onChange={(e) => setArcDateBs(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <input
                placeholder="जिल्ला"
                value={arcDistrict}
                onChange={(e) => setArcDistrict(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <input
                placeholder="प्रदेश"
                value={arcProvince}
                onChange={(e) => setArcProvince(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <textarea
              rows={3}
              placeholder="घटना वा दस्तावेजको विस्तृत अभिलेख..."
              value={arcDesc}
              onChange={(e) => setArcDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                placeholder="दस्तावेज / PDF लिङ्क (वैकल्पिक)"
                value={arcDocUrl}
                onChange={(e) => setArcDocUrl(e.target.value)}
                className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              {selectedOrg && (
                <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={arcShared}
                    onChange={(e) => setArcShared(e.target.checked)}
                  />
                  मुख्य अभिलेखमा साझा गर्नुहोस्
                </label>
              )}
              <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">
                अभिलेख सेभ गर्नुहोस्
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {scopedArchives.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">{item.titleNe}</div>
                  <div className="text-xs text-slate-500">
                    {item.eventDateBs || item.year} · {item.milestoneType} {item.district ? `· ${item.district}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteArchiveInFirestore(item.id);
                    await onRefreshDataset();
                  }}
                  className="p-2 text-slate-400 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION: Publications */}
      {section === 'publications' && (
        <div className="space-y-5">
          <form onSubmit={handleAddPublication} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">नयाँ प्रकाशन / प्रतिवेदन</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                required
                placeholder="शीर्षक *"
                value={pubTitle}
                onChange={(e) => setPubTitle(e.target.value)}
                className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <select
                value={pubType}
                onChange={(e) => setPubType(e.target.value as PortalPublication['type'])}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="manifesto">घोषणापत्र</option>
                <option value="report">प्रतिवेदन</option>
                <option value="pamphlet">पुस्तिका</option>
                <option value="statement">वक्तव्य</option>
                <option value="book">पुस्तक</option>
              </select>
              <input
                placeholder="वर्ष"
                value={pubYear}
                onChange={(e) => setPubYear(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <input
              placeholder="संक्षिप्त विवरण"
              value={pubSummary}
              onChange={(e) => setPubSummary(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <div className="flex flex-wrap items-center gap-3">
              <input
                placeholder="PDF / फाइल URL"
                value={pubFileUrl}
                onChange={(e) => setPubFileUrl(e.target.value)}
                className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              {selectedOrg && (
                <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                  <input type="checkbox" checked={pubShared} onChange={(e) => setPubShared(e.target.checked)} />
                  मुख्य साइटमा साझा
                </label>
              )}
              <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">
                थप्नुहोस्
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {scopedPublications.map((pub) => (
              <div key={pub.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-slate-900">{pub.titleNe}</div>
                  <div className="text-xs text-slate-500">{pub.type} · {pub.year}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deletePublicationInFirestore(pub.id);
                    await onRefreshDataset();
                  }}
                  className="p-2 text-slate-400 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION: Gallery */}
      {section === 'gallery' && (
        <div className="space-y-5">
          <form onSubmit={handleAddGallery} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">ग्यालरीमा फोटो वा भिडियो थप्नुहोस्</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                required
                placeholder="शीर्षक *"
                value={galTitle}
                onChange={(e) => setGalTitle(e.target.value)}
                className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <select
                value={galType}
                onChange={(e) => setGalType(e.target.value as PortalGalleryItem['mediaType'])}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="image">फोटो</option>
                <option value="video">भिडियो</option>
              </select>
            </div>
            <input
              required
              placeholder="छवि वा भिडियो URL *"
              value={galUrl}
              onChange={(e) => setGalUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <div className="flex flex-wrap items-center gap-3">
              <input
                placeholder="क्याप्सन"
                value={galCaption}
                onChange={(e) => setGalCaption(e.target.value)}
                className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              {selectedOrg && (
                <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                  <input type="checkbox" checked={galShared} onChange={(e) => setGalShared(e.target.checked)} />
                  मुख्य ग्यालरीमा साझा
                </label>
              )}
              <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">
                थप्नुहोस्
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {scopedGallery.map((g) => (
              <div key={g.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                  <img src={g.thumbnailUrl || g.url} alt={g.titleNe} className="w-full h-full object-cover" />
                </div>
                <div className="p-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 truncate">{g.titleNe}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteGalleryItemInFirestore(g.id);
                      await onRefreshDataset();
                    }}
                    className="text-slate-400 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION: Solidarity */}
      {section === 'solidarity' && (
        <div className="space-y-5">
          <form onSubmit={handleAddSolidarity} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">नयाँ ऐक्यबद्धता तथा सहकार्य अभियान</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                required
                placeholder="अभियान शीर्षक *"
                value={solTitle}
                onChange={(e) => setSolTitle(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <input
                placeholder="स्थान / क्षेत्र"
                value={solLocation}
                onChange={(e) => setSolLocation(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <textarea
              rows={2}
              placeholder="संयुक्त अभियानको उद्देश्य र सारांश..."
              value={solSummary}
              onChange={(e) => setSolSummary(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <div className="flex flex-wrap gap-3 text-xs">
              {dataset.organizations.map((org) => {
                const checked = solOrgs.includes(org.id);
                return (
                  <label key={org.id} className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSolOrgs((prev) =>
                          checked ? prev.filter((id) => id !== org.id) : [...prev, org.id]
                        )
                      }
                    />
                    {org.nameNe}
                  </label>
                );
              })}
            </div>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">
              ऐक्यबद्धता अभियान थप्नुहोस्
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {dataset.solidarityCampaigns.map((camp) => (
              <div key={camp.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-slate-900">{camp.titleNe}</div>
                  <div className="text-xs text-slate-500">{camp.location} · {camp.participatingOrgIds.length} संगठन</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteSolidarityCampaignInFirestore(camp.id);
                    await onRefreshDataset();
                  }}
                  className="p-2 text-slate-400 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION: Inbox */}
      {section === 'inbox' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">सम्पर्क, सदस्यता तथा ऐक्यबद्धता अनुरोध Inbox</h3>
            <button
              type="button"
              onClick={() => void loadInbox()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${inboxLoading ? 'animate-spin' : ''}`} />
              ताजा गर्नुहोस्
            </button>
          </div>

          {inboxItems.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">
              {inboxLoading ? 'लोड हुँदैछ...' : 'हाल कुनै नयाँ अनुरोध छैन।'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {inboxItems.map((item) => {
                const isLegacy = item.id.startsWith('UPRF-');
                return (
                  <div key={item.id} className="py-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-bold text-slate-900">
                        {item.name} · <span className="font-mono text-xs text-slate-500">{item.contact}</span>
                      </div>
                      <select
                        value={item.status}
                        onChange={async (e) => {
                          await updateSubmissionStatusInFirestore(
                            item.id,
                            e.target.value as ContactSubmission['status'],
                            isLegacy
                          );
                          await loadInbox();
                        }}
                        className="px-2.5 py-1 rounded border border-slate-300 text-xs"
                      >
                        <option value="new">नयाँ</option>
                        <option value="reviewed">हेरेको / सम्पर्क भएको</option>
                        <option value="archived">अभिलेख (Archived)</option>
                      </select>
                    </div>
                    <div className="text-xs text-slate-500">
                      {item.type} · लक्ष्य पोर्टल: {item.targetOrgId} {item.district ? `· ${item.district}` : ''}
                    </div>
                    <p className="text-sm text-slate-700">{item.message}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION: DNS & Firebase Hosting Setup Checklist */}
      {section === 'dns_guide' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-sm text-slate-700">
          <h3 className="text-base font-bold text-slate-900">
            Firebase Hosting Subdomain सेटअप चेकलिस्ट (uprfnepal.org खरिद भएपछि)
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            तपाईंले <strong>uprfnepal.org</strong> डोमेन खरिद गरिसकेपछि <strong>कुनै कोड परिवर्तन नगरी</strong> Firebase Console → Hosting → <code>uprfnepal</code> साइटमा तलका सबै Custom Domain हरू जोड्नुहोस्:
          </p>
          <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
            {[
              'uprfnepal.org',
              'www.uprfnepal.org',
              'cms.uprfnepal.org',
              ...dataset.organizations.map((o) => getDisplaySubdomain(o.subdomain)),
            ].map((domain) => (
              <div key={domain} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                <code className="font-mono text-slate-900">{domain}</code>
                <button
                  type="button"
                  onClick={() => void copyText(domain, domain)}
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  {copiedKey === domain ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === domain ? 'कपी भयो' : 'कपी'}
                </button>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500">
            नोट: Firebase Authentication → Settings → <strong>Authorized domains</strong> मा <code>uprfnepal.org</code> र <code>cms.uprfnepal.org</code> पनि थप्नुहोस्।
          </p>
        </div>
      )}
    </div>
  );
};
