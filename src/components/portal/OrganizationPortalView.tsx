import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  Mail,
  MapPin,
  Menu,
  Phone,
  Send,
  X,
} from 'lucide-react';
import type {
  OrganizationPortalRecord,
  OrgPortalSectionKey,
  PortalArchiveItem,
  PortalArticle,
  PortalGalleryItem,
  PortalPublication,
} from '../../types/multiTenant';
import {
  buildPortalUrl,
  getDisplaySubdomain,
} from '../../services/tenantResolver';
import { submitPublicContactToFirestore } from '../../services/multiTenantStore';
import { sanitizeSafeUrl } from '../../services/cmsMedia';

interface Props {
  org: OrganizationPortalRecord;
  allOrganizations: OrganizationPortalRecord[];
  articles: PortalArticle[];
  archives: PortalArchiveItem[];
  publications: PortalPublication[];
  galleryItems: PortalGalleryItem[];
  onBackToHub: () => void;
  onSwitchOrg?: (subdomain: string) => void;
}

const FONT_CLASS_MAP: Record<OrganizationPortalRecord['branding']['fontFamily'], string> = {
  mukta: "font-['Mukta','Noto_Sans_Devanagari',sans-serif]",
  noto_sans: "font-['Noto_Sans_Devanagari','DM_Sans',sans-serif]",
  noto_serif: "font-['Noto_Serif_Devanagari','Playfair_Display',serif]",
};

const ARTICLE_TYPE_LABEL: Record<PortalArticle['type'], string> = {
  news: 'समाचार',
  notice: 'सूचना',
  press_release: 'प्रेस विज्ञप्ति',
  event: 'कार्यक्रम',
  opinion: 'विचार',
  document: 'दस्तावेज',
};

const MILESTONE_LABEL: Record<PortalArchiveItem['milestoneType'], string> = {
  movement: 'आन्दोलन',
  agreement: 'सहमति',
  memorandum: 'ध्यानाकर्षण',
  rally: 'जनप्रदर्शन',
  assembly: 'भेला / सभा',
  report: 'प्रतिवेदन',
};

const PUB_TYPE_LABEL: Record<PortalPublication['type'], string> = {
  manifesto: 'घोषणापत्र',
  report: 'प्रतिवेदन',
  pamphlet: 'पुस्तिका',
  statement: 'वक्तव्य',
  book: 'पुस्तक',
};

export const OrganizationPortalView: React.FC<Props> = ({
  org,
  allOrganizations,
  articles,
  archives,
  publications,
  galleryItems,
  onBackToHub,
  onSwitchOrg,
}) => {
  const [activeSection, setActiveSection] = useState<OrgPortalSectionKey>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<PortalArticle | null>(null);
  const [lightboxItem, setLightboxItem] = useState<PortalGalleryItem | null>(null);
  const [archiveYearFilter, setArchiveYearFilter] = useState<string>('all');

  // Contact form state
  const [senderName, setSenderName] = useState('');
  const [senderContact, setSenderContact] = useState('');
  const [senderDistrict, setSenderDistrict] = useState('');
  const [senderMessage, setSenderMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitDoneRef, setSubmitDoneRef] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState('');

  const displayHost = getDisplaySubdomain(org.subdomain);
  const primary = org.branding.primaryColor || '#991b1b';
  const accent = org.branding.accentColor || '#d97706';
  const surface = org.branding.surfaceColor || '#faf8f5';
  const templateId = org.portalLayout.templateId || 'editorial_story';
  const fontClass = FONT_CLASS_MAP[org.branding.fontFamily] || FONT_CLASS_MAP.mukta;

  const navItems = useMemo(
    () =>
      (org.portalLayout.customNav || []).filter((item) => item.enabled),
    [org.portalLayout.customNav]
  );

  const archiveYears = useMemo(
    () => Array.from(new Set(archives.map((a) => a.year).filter(Boolean))).sort().reverse(),
    [archives]
  );

  const filteredArchives = useMemo(
    () =>
      archiveYearFilter === 'all'
        ? archives
        : archives.filter((a) => a.year === archiveYearFilter),
    [archives, archiveYearFilter]
  );

  const sisterOrgs = useMemo(
    () => allOrganizations.filter((o) => o.id !== org.id && o.status === 'active'),
    [allOrganizations, org.id]
  );

  useEffect(() => {
    setActiveSection('home');
    setSelectedArticle(null);
    setLightboxItem(null);
    setArchiveYearFilter('all');
    if (typeof document !== 'undefined') {
      document.title = `${org.nameNe} — ${displayHost}`;
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [org.id, org.nameNe, displayHost]);

  const navigate = (section: OrgPortalSectionKey) => {
    setActiveSection(section);
    setSelectedArticle(null);
    setMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (senderName.trim().length < 2) {
      setSubmitError('कृपया कम्तीमा २ अक्षरको पूरा नाम लेख्नुहोस्।');
      return;
    }
    if (senderContact.trim().length < 6) {
      setSubmitError('कृपया मान्य फोन नम्बर वा इमेल ठेगाना लेख्नुहोस्।');
      return;
    }
    if (senderMessage.trim().length < 8) {
      setSubmitError('कृपया कम्तीमा ८ अक्षरको स्पष्ट सन्देश लेख्नुहोस्।');
      return;
    }

    setSubmitting(true);
    try {
      const saved = await submitPublicContactToFirestore({
        type: 'contact',
        targetOrgId: org.id,
        name: senderName,
        contact: senderContact,
        district: senderDistrict,
        province: '',
        interest: org.nameNe,
        message: senderMessage,
      });
      setSubmitDoneRef(saved.id);
      setSenderName('');
      setSenderContact('');
      setSenderDistrict('');
      setSenderMessage('');
    } catch {
      setSubmitError('सन्देश पठाउन अस्थायी समस्या आयो। कृपया केही समयपछि पुनः प्रयास गर्नुहोस्।');
    } finally {
      setSubmitting(false);
    }
  };

  const cssVars = {
    '--portal-primary': primary,
    '--portal-accent': accent,
    '--portal-surface': surface,
  } as React.CSSProperties;

  /* ---------------- DISTINCT HOMEPAGE TEMPLATES ---------------- */

  const renderHero = () => {
    const coverSrc = sanitizeSafeUrl(org.branding.coverUrl, '');

    if (templateId === 'campaign_urgency') {
      // Template 1: High-impact crimson campaign layout (Meter Byaj)
      return (
        <section
          className="relative overflow-hidden text-white"
          style={{ backgroundColor: primary }}
        >
          {coverSrc && (
            <img
              src={coverSrc}
              alt={org.nameNe}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-25 mix-blend-luminosity"
            />
          )}
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
            <div className="max-w-3xl">
              <p className="text-xs tracking-wider font-medium text-amber-200 mb-3">
                {displayHost} · {org.shortTag}
              </p>
              <h1 className="text-3xl sm:text-5xl font-bold leading-tight tracking-tight text-balance">
                {org.portalLayout.heroHeadlineNe || org.nameNe}
              </h1>
              <p className="mt-4 text-base sm:text-lg text-white/90 leading-relaxed max-w-2xl">
                {org.portalLayout.heroSubheadlineNe || org.descriptionNe}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate('news')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-stone-900 font-semibold text-sm hover:bg-amber-50 transition-colors cursor-pointer"
                >
                  {org.portalLayout.primaryCtaLabelNe || 'ताजा गतिविधि'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('archive')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/40 text-white font-medium text-sm hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {org.portalLayout.secondaryCtaLabelNe || 'ऐतिहासिक अभिलेख'}
                </button>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-white/20 grid grid-cols-1 md:grid-cols-3 gap-6">
              {org.objectives.slice(0, 3).map((obj) => (
                <div key={obj.number} className="space-y-1">
                  <div className="text-xs font-mono tabular-nums text-amber-300">
                    प्रमुख माग {obj.number}
                  </div>
                  <div className="font-semibold text-white">{obj.title}</div>
                  <p className="text-sm text-white/80 leading-relaxed line-clamp-2">
                    {obj.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }

    if (templateId === 'research_advocacy') {
      // Template 2: Structured analytical split hero (Bittiya Shoshan)
      return (
        <section className="bg-white border-b border-stone-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-center">
                <p
                  className="text-xs font-semibold tracking-wider mb-3"
                  style={{ color: primary }}
                >
                  {displayHost} · {org.shortTag}
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-stone-900 leading-tight text-balance">
                  {org.portalLayout.heroHeadlineNe || org.nameNe}
                </h1>
                <p className="mt-4 text-base text-stone-600 leading-relaxed max-w-2xl">
                  {org.portalLayout.heroSubheadlineNe || org.descriptionNe}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('publications')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-white font-semibold text-sm transition-opacity hover:opacity-90 cursor-pointer"
                    style={{ backgroundColor: primary }}
                  >
                    {org.portalLayout.primaryCtaLabelNe || 'अध्ययन तथा प्रतिवेदन'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('contact')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-stone-300 text-stone-800 font-medium text-sm hover:bg-stone-50 transition-colors cursor-pointer"
                  >
                    सम्पर्क तथा सुझाव
                  </button>
                </div>
              </div>

              <div
                className="lg:col-span-5 rounded-xl border border-stone-200 overflow-hidden flex flex-col justify-between"
                style={{ backgroundColor: surface }}
              >
                {coverSrc && (
                  <div className="h-48 overflow-hidden bg-stone-200">
                    <img
                      src={coverSrc}
                      alt={org.nameNe}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-6 space-y-3">
                  <h2 className="text-sm font-semibold text-stone-900">
                    पोर्टल सारांश तथा प्रमुख अभिलेख
                  </h2>
                  <div className="grid grid-cols-3 gap-4 pt-2 border-t border-stone-200/80 text-center">
                    <div>
                      <div
                        className="text-2xl font-bold font-mono tabular-nums"
                        style={{ color: primary }}
                      >
                        {articles.length}
                      </div>
                      <div className="text-xs text-stone-500">समाचार/विचार</div>
                    </div>
                    <div>
                      <div
                        className="text-2xl font-bold font-mono tabular-nums"
                        style={{ color: primary }}
                      >
                        {publications.length}
                      </div>
                      <div className="text-xs text-stone-500">प्रकाशन</div>
                    </div>
                    <div>
                      <div
                        className="text-2xl font-bold font-mono tabular-nums"
                        style={{ color: primary }}
                      >
                        {archives.length}
                      </div>
                      <div className="text-xs text-stone-500">अभिलेख</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (templateId === 'editorial_story') {
      // Template 3: Warm archival paper broadsheet editorial (Bhumi Adhikar)
      return (
        <section
          className="border-b border-stone-300/70"
          style={{ backgroundColor: surface }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="text-center max-w-4xl mx-auto pb-8 border-b border-stone-300">
              <p
                className="text-xs uppercase tracking-[0.18em] font-semibold mb-3"
                style={{ color: accent }}
              >
                {displayHost} · {org.shortTag}
              </p>
              <h1
                className="text-3xl sm:text-5xl font-bold leading-tight text-balance"
                style={{ color: primary }}
              >
                {org.portalLayout.heroHeadlineNe || org.nameNe}
              </h1>
              <p className="mt-4 text-base sm:text-lg text-stone-700 leading-relaxed max-w-2xl mx-auto">
                {org.portalLayout.heroSubheadlineNe || org.descriptionNe}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm">
                <button
                  type="button"
                  onClick={() => navigate('archive')}
                  className="px-5 py-2.5 rounded-md text-white font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                  style={{ backgroundColor: primary }}
                >
                  {org.portalLayout.primaryCtaLabelNe || 'भूमि अभिलेख हेर्नुहोस्'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('gallery')}
                  className="px-5 py-2.5 rounded-md border border-stone-400 text-stone-800 font-medium hover:bg-white/70 transition-colors cursor-pointer"
                >
                  {org.portalLayout.secondaryCtaLabelNe || 'फोटो ग्यालरी'}
                </button>
              </div>
            </div>

            {coverSrc && (
              <figure className="mt-8">
                <div className="aspect-[21/9] rounded-lg overflow-hidden bg-stone-200 border border-stone-300/60">
                  <img
                    src={coverSrc}
                    alt={org.nameNe}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <figcaption className="mt-2.5 text-xs text-stone-600 text-center">
                  {org.taglineNe || org.nameNe}
                </figcaption>
              </figure>
            )}
          </div>
        </section>
      );
    }

    // Template 4: Bold dark charcoal & crimson action layout (Peoples Force Nepal)
    return (
      <section className="relative bg-stone-950 text-white overflow-hidden">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            background: `radial-gradient(circle at 80% 25%, ${accent}, transparent 55%)`,
          }}
          aria-hidden="true"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p
                className="text-xs font-semibold tracking-wider"
                style={{ color: accent }}
              >
                {displayHost} · {org.shortTag}
              </p>
              <h1 className="text-3xl sm:text-5xl font-bold leading-tight text-balance">
                {org.portalLayout.heroHeadlineNe || org.nameNe}
              </h1>
              <p className="text-base text-stone-300 leading-relaxed">
                {org.portalLayout.heroSubheadlineNe || org.descriptionNe}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('news')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-white font-semibold text-sm transition-opacity hover:opacity-90 cursor-pointer"
                  style={{ backgroundColor: accent }}
                >
                  {org.portalLayout.primaryCtaLabelNe || 'अभियान तथा अपडेट'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('contact')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-stone-700 text-stone-100 font-medium text-sm hover:bg-stone-900 transition-colors cursor-pointer"
                >
                  {org.portalLayout.secondaryCtaLabelNe || 'सम्पर्क / सहभागिता'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              {coverSrc && (
                <div className="aspect-[16/10] rounded-xl overflow-hidden border border-stone-800 bg-stone-900">
                  <img
                    src={coverSrc}
                    alt={org.nameNe}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  };

  const renderArticleCard = (article: PortalArticle) => (
    <article
      key={article.id}
      className="bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col hover:border-stone-300 transition-colors"
    >
      {article.coverUrl && (
        <div className="aspect-[16/10] bg-stone-100 overflow-hidden">
          <img
            src={sanitizeSafeUrl(article.coverUrl, '')}
            alt={article.titleNe}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <div className="p-5 flex-1 flex flex-col">
        <div className="text-xs text-stone-500 flex items-center gap-2">
          <span className="font-semibold" style={{ color: primary }}>
            {ARTICLE_TYPE_LABEL[article.type] || article.type}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{article.publishedAt}</span>
        </div>
        <h3 className="mt-2 text-lg font-bold text-stone-900 leading-snug">
          {article.titleNe}
        </h3>
        <p className="mt-2 text-sm text-stone-600 leading-relaxed flex-1">
          {article.summaryNe}
        </p>
        <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
          <span className="text-xs text-stone-500">{article.author}</span>
          <button
            type="button"
            onClick={() => {
              setSelectedArticle(article);
              setActiveSection('news');
            }}
            className="text-xs font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
            style={{ color: primary }}
          >
            विस्तारमा पढ्नुहोस्
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </article>
  );

  const renderHomeContent = () => (
    <>
      {renderHero()}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        {/* Latest News */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-stone-200 mb-6">
            <div>
              <p className="text-xs font-medium text-stone-500">
                {displayHost} · आधिकारिक अपडेट
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-stone-900">
                समाचार तथा गतिविधि
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('news')}
              className="text-sm font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
              style={{ color: primary }}
            >
              सबै समाचार हेर्नुहोस्
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          {articles.length === 0 ? (
            <div className="py-10 text-center bg-white border border-stone-200 rounded-xl text-sm text-stone-500">
              यस पोर्टलका समाचारहरू केन्द्रीय CMS बाट थपिँदैछन्।
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {articles.slice(0, 3).map(renderArticleCard)}
            </div>
          )}
        </section>

        {/* Objectives */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-medium text-stone-500">परिचय र प्राथमिकता</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-900">
              संगठनको उद्देश्य र कार्यदिशा
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              {org.descriptionNe}
            </p>
            <button
              type="button"
              onClick={() => navigate('about')}
              className="text-sm font-semibold inline-flex items-center gap-1 hover:underline pt-1 cursor-pointer"
              style={{ color: primary }}
            >
              पूर्ण परिचय पढ्नुहोस्
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="lg:col-span-8 divide-y divide-stone-200 border-t border-b border-stone-200">
            {org.objectives.map((obj) => (
              <div key={obj.number} className="py-5 flex gap-5">
                <span
                  className="text-lg font-bold font-mono tabular-nums shrink-0 pt-0.5"
                  style={{ color: primary }}
                >
                  {obj.number}
                </span>
                <div>
                  <h3 className="text-base font-bold text-stone-900">{obj.title}</h3>
                  <p className="mt-1 text-sm text-stone-600 leading-relaxed">
                    {obj.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Historical Archive Preview */}
        {archives.length > 0 && (
          <section>
            <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-stone-200 mb-6">
              <div>
                <p className="text-xs font-medium text-stone-500">इतिहास संरक्षण</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-stone-900">
                  ऐतिहासिक अभिलेख र माइलस्टोन
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('archive')}
                className="text-sm font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
                style={{ color: primary }}
              >
                पूर्ण अभिलेख हेर्नुहोस्
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {archives.slice(0, 2).map((arc) => (
                <div
                  key={arc.id}
                  className="bg-white border border-stone-200 rounded-xl p-6 flex flex-col gap-3"
                >
                  <div className="text-xs text-stone-500 flex items-center gap-2">
                    <span className="font-semibold tabular-nums" style={{ color: primary }}>
                      {arc.eventDateBs || arc.year}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{MILESTONE_LABEL[arc.milestoneType] || arc.milestoneType}</span>
                    {arc.district && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{arc.district}</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-stone-900">{arc.titleNe}</h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    {arc.descriptionNe}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Gallery Preview */}
        {galleryItems.length > 0 && (
          <section>
            <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-stone-200 mb-6">
              <div>
                <p className="text-xs font-medium text-stone-500">दृश्य संग्रह</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-stone-900">
                  फोटो तथा भिडियो ग्यालरी
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('gallery')}
                className="text-sm font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
                style={{ color: primary }}
              >
                सबै ग्यालरी हेर्नुहोस्
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {galleryItems.slice(0, 3).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  className="group text-left bg-white border border-stone-200 rounded-xl overflow-hidden cursor-pointer"
                >
                  <div className="aspect-[4/3] bg-stone-100 overflow-hidden">
                    <img
                      src={sanitizeSafeUrl(item.thumbnailUrl || item.url, '')}
                      alt={item.titleNe}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-3">
                    <div className="text-sm font-semibold text-stone-900 truncate">
                      {item.titleNe}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );

  const renderAbout = () => (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="pb-6 border-b border-stone-200">
        <p className="text-xs font-medium text-stone-500 mb-2">{displayHost} · परिचय</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-stone-900">{org.nameNe}</h1>
        <p className="mt-1 text-sm text-stone-500">{org.nameEn}</p>
      </div>
      <div className="prose prose-stone max-w-none space-y-4">
        <p className="text-lg font-medium text-stone-800 leading-relaxed">
          {org.descriptionNe}
        </p>
        {org.descriptionDetails.map((para, idx) => (
          <p key={idx} className="text-base text-stone-700 leading-relaxed">
            {para}
          </p>
        ))}
      </div>
      <div className="pt-6 border-t border-stone-200">
        <h2 className="text-2xl font-bold text-stone-900 mb-5">प्रमुख उद्देश्यहरू</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {org.objectives.map((obj) => (
            <div key={obj.number} className="bg-white border border-stone-200 rounded-xl p-5">
              <div className="text-sm font-mono font-bold mb-2" style={{ color: primary }}>
                {obj.number}
              </div>
              <h3 className="font-bold text-stone-900">{obj.title}</h3>
              <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                {obj.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderNews = () => (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {selectedArticle ? (
        <article className="max-w-3xl mx-auto bg-white border border-stone-200 rounded-xl p-6 sm:p-10 space-y-6">
          <button
            type="button"
            onClick={() => setSelectedArticle(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            सबै समाचारमा फर्कनुहोस्
          </button>
          <div className="text-xs text-stone-500 flex flex-wrap items-center gap-2">
            <span className="font-semibold" style={{ color: primary }}>
              {ARTICLE_TYPE_LABEL[selectedArticle.type] || selectedArticle.type}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{selectedArticle.publishedAt}</span>
            <span aria-hidden="true">·</span>
            <span>{selectedArticle.author}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold text-stone-900 leading-tight">
            {selectedArticle.titleNe}
          </h1>
          {selectedArticle.coverUrl && (
            <div className="aspect-[16/9] rounded-lg overflow-hidden bg-stone-100">
              <img
                src={sanitizeSafeUrl(selectedArticle.coverUrl, '')}
                alt={selectedArticle.titleNe}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <p className="text-lg text-stone-700 leading-relaxed font-medium">
            {selectedArticle.summaryNe}
          </p>
          <div className="text-base text-stone-800 leading-loose whitespace-pre-line border-t border-stone-200 pt-6">
            {selectedArticle.bodyNe}
          </div>
        </article>
      ) : (
        <>
          <div className="pb-4 border-b border-stone-200">
            <p className="text-xs font-medium text-stone-500">{org.nameNe}</p>
            <h1 className="text-3xl font-bold text-stone-900">समाचार तथा गतिविधि</h1>
          </div>
          {articles.length === 0 ? (
            <div className="py-14 text-center bg-white border border-stone-200 rounded-xl text-sm text-stone-500">
              हाल यस पोर्टलमा प्रकाशित समाचार उपलब्ध छैन। केन्द्रीय CMS बाट थप्न सकिन्छ।
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {articles.map(renderArticleCard)}
            </div>
          )}
        </>
      )}
    </div>
  );

  const renderArchive = () => (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <p className="text-xs font-medium text-stone-500">इतिहास तथा दस्तावेज</p>
          <h1 className="text-3xl font-bold text-stone-900">ऐतिहासिक अभिलेख</h1>
        </div>
        {archiveYears.length > 0 && (
          <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setArchiveYearFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                archiveYearFilter === 'all' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
              }`}
            >
              सबै वर्ष
            </button>
            {archiveYears.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setArchiveYearFilter(yr)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md tabular-nums cursor-pointer ${
                  archiveYearFilter === yr ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        )}
      </div>

      {filteredArchives.length === 0 ? (
        <div className="py-14 text-center bg-white border border-stone-200 rounded-xl text-sm text-stone-500">
          अभिलेख सामग्री केन्द्रीय CMS बाट थप्न सकिन्छ।
        </div>
      ) : (
        <div className="divide-y divide-stone-200 border-t border-b border-stone-200">
          {filteredArchives.map((item) => (
            <article key={item.id} className="py-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              <div className="md:col-span-3 space-y-1">
                <div className="text-sm font-bold font-mono tabular-nums" style={{ color: primary }}>
                  {item.eventDateBs || item.year}
                </div>
                <div className="text-xs text-stone-500 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  {MILESTONE_LABEL[item.milestoneType] || item.milestoneType}
                </div>
                {item.district && (
                  <div className="text-xs text-stone-500 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    {item.district}{item.province ? `, ${item.province}` : ''}
                  </div>
                )}
              </div>
              <div className="md:col-span-9 space-y-2">
                <h2 className="text-xl font-bold text-stone-900">{item.titleNe}</h2>
                <p className="text-sm text-stone-700 leading-relaxed">{item.descriptionNe}</p>
                {item.documentUrl && (
                  <a
                    href={sanitizeSafeUrl(item.documentUrl, '#')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                    style={{ color: primary }}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    दस्तावेज हेर्नुहोस् / डाउनलोड
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );

  const renderPublications = () => (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="pb-4 border-b border-stone-200">
        <p className="text-xs font-medium text-stone-500">{org.nameNe}</p>
        <h1 className="text-3xl font-bold text-stone-900">प्रकाशन तथा प्रतिवेदन</h1>
      </div>
      {publications.length === 0 ? (
        <div className="py-14 text-center bg-white border border-stone-200 rounded-xl text-sm text-stone-500">
          प्रकाशनहरू केन्द्रीय CMS बाट थप्न सकिन्छ।
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {publications.map((pub) => (
            <article key={pub.id} className="bg-white border border-stone-200 rounded-xl p-6 flex flex-col gap-3">
              <div className="text-xs text-stone-500 flex items-center gap-2">
                <span className="font-semibold" style={{ color: primary }}>
                  {PUB_TYPE_LABEL[pub.type] || pub.type}
                </span>
                {pub.year && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{pub.year}</span>
                  </>
                )}
              </div>
              <h2 className="text-lg font-bold text-stone-900">{pub.titleNe}</h2>
              <p className="text-sm text-stone-600 leading-relaxed flex-1">{pub.summaryNe}</p>
              {pub.fileUrl ? (
                <a
                  href={sanitizeSafeUrl(pub.fileUrl, '#')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
                  style={{ color: primary }}
                >
                  <FileText className="w-4 h-4" />
                  फाइल खोल्नुहोस् / डाउनलोड
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-xs text-stone-400">PDF फाइल चाँडै थपिनेछ</span>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );

  const renderGallery = () => (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="pb-4 border-b border-stone-200">
        <p className="text-xs font-medium text-stone-500">{org.nameNe}</p>
        <h1 className="text-3xl font-bold text-stone-900">फोटो तथा भिडियो ग्यालरी</h1>
      </div>
      {galleryItems.length === 0 ? (
        <div className="py-14 text-center bg-white border border-stone-200 rounded-xl text-sm text-stone-500">
          ग्यालरी सामग्री केन्द्रीय CMS बाट थप्न सकिन्छ।
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {galleryItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxItem(item)}
              className="group text-left bg-white border border-stone-200 rounded-xl overflow-hidden cursor-pointer"
            >
              <div className="aspect-[4/3] bg-stone-100 overflow-hidden relative">
                {item.thumbnailUrl || item.url ? (
                  <img
                    src={sanitizeSafeUrl(item.thumbnailUrl || item.url, '')}
                    alt={item.titleNe}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-stone-400">
                    <ImageIcon className="w-8 h-8" />
                  </div>
                )}
              </div>
              <div className="p-4">
                <div className="text-xs text-stone-500">
                  {item.mediaType === 'video' ? 'भिडियो' : 'फोटो'}
                  {item.date ? ` · ${item.date}` : ''}
                </div>
                <h3 className="mt-1 font-bold text-stone-900">{item.titleNe}</h3>
                {item.captionNe && (
                  <p className="mt-1 text-xs text-stone-600 line-clamp-2">{item.captionNe}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const renderContact = () => (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-5 space-y-5">
        <div>
          <p className="text-xs font-medium text-stone-500">{displayHost}</p>
          <h1 className="text-3xl font-bold text-stone-900">सम्पर्क गर्नुहोस्</h1>
          <p className="mt-2 text-sm text-stone-600 leading-relaxed">
            {org.nameNe} सँग समन्वय, सूचना वा ऐक्यबद्धताका लागि सीधा सन्देश पठाउनुहोस्।
          </p>
        </div>
        <div className="space-y-3 pt-4 border-t border-stone-200 text-sm text-stone-700">
          {org.contact.office && (
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 mt-0.5 shrink-0" style={{ color: primary }} />
              <span>{org.contact.office}</span>
            </div>
          )}
          {org.contact.phone && (
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 shrink-0" style={{ color: primary }} />
              <span className="tabular-nums">{org.contact.phone}</span>
            </div>
          )}
          {org.contact.email && (
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 shrink-0" style={{ color: primary }} />
              <span>{org.contact.email}</span>
            </div>
          )}
          {org.contact.facebookUrl && (
            <a
              href={sanitizeSafeUrl(org.contact.facebookUrl, '#')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 font-semibold hover:underline pt-1"
              style={{ color: primary }}
            >
              <Globe className="w-4 h-4" />
              आधिकारिक Facebook पेज
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 sm:p-8">
        {submitDoneRef ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-600" />
            <h2 className="text-xl font-bold text-stone-900">सन्देश सफलतापूर्वक सुरक्षित भयो</h2>
            <p className="text-sm text-stone-600">
              तपाईंको सन्दर्भ नम्बर:{' '}
              <span className="font-mono font-semibold text-stone-900">{submitDoneRef}</span>
            </p>
            <button
              type="button"
              onClick={() => setSubmitDoneRef(null)}
              className="mt-2 px-4 py-2 rounded-lg border border-stone-300 text-sm font-medium text-stone-800 cursor-pointer"
            >
              अर्को सन्देश पठाउनुहोस्
            </button>
          </div>
        ) : (
          <form onSubmit={handleContactSubmit} className="space-y-4">
            <h2 className="text-lg font-bold text-stone-900">
              संगठन सचिवालयलाई सन्देश पठाउनुहोस्
            </h2>
            {submitError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {submitError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-stone-700">पूरा नाम *</span>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-stone-700">फोन वा इमेल *</span>
                <input
                  type="text"
                  value={senderContact}
                  onChange={(e) => setSenderContact(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-stone-700">जिल्ला</span>
              <input
                type="text"
                value={senderDistrict}
                onChange={(e) => setSenderDistrict(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-stone-700">सन्देश *</span>
              <textarea
                rows={4}
                value={senderMessage}
                onChange={(e) => setSenderMessage(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-white font-semibold text-sm disabled:opacity-60 cursor-pointer"
              style={{ backgroundColor: primary }}
            >
              <Send className="w-4 h-4" />
              {submitting ? 'पठाउँदै...' : 'सन्देश पठाउनुहोस्'}
            </button>
          </form>
        )}
      </div>
    </div>
  );

  return (
    <div
      className={`min-h-screen flex flex-col text-stone-900 ${fontClass}`}
      style={{ ...cssVars, backgroundColor: surface }}
    >
      {/* Top affiliation bar linking back to UPRF Nepal hub */}
      <div className="bg-stone-900 text-stone-200 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            संयुक्त जनअधिकार मोर्चा, नेपाल (UPRF Nepal) मुख्य पोर्टल
          </button>
          <span className="hidden sm:inline text-stone-400 font-mono text-[11px] truncate">
            {displayHost}
          </span>
        </div>
      </div>

      {/* Distinct Organization Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
          >
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0 overflow-hidden"
              style={{ backgroundColor: primary }}
            >
              {org.branding.logoUrl ? (
                <img
                  src={sanitizeSafeUrl(org.branding.logoUrl, '/images/uprf-nepal-logo.png')}
                  alt={org.nameNe}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 object-contain"
                />
              ) : (
                org.branding.initials
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-bold text-stone-900 truncate leading-tight">
                {org.nameNe}
              </div>
              <div className="text-[11px] text-stone-500 truncate hidden sm:block">
                {org.shortTag}
              </div>
            </div>
          </button>

          <nav className="hidden lg:flex items-center gap-5" aria-label="संगठन मेनु">
            {navItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    active ? 'text-stone-900 font-semibold' : 'text-stone-600 border-transparent hover:text-stone-900'
                  }`}
                  style={active ? { borderColor: primary } : undefined}
                >
                  {item.labelNe}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg text-stone-700 hover:bg-stone-100 cursor-pointer"
            aria-label="मेनु खोल्नुहोस्"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-stone-200 px-4 py-3 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                  activeSection === item.id ? 'bg-stone-100 text-stone-900 font-semibold' : 'text-stone-700'
                }`}
              >
                {item.labelNe}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Main Portal Body */}
      <main className="flex-1">
        {activeSection === 'home' && renderHomeContent()}
        {activeSection === 'about' && renderAbout()}
        {activeSection === 'news' && renderNews()}
        {activeSection === 'archive' && renderArchive()}
        {activeSection === 'publications' && renderPublications()}
        {activeSection === 'gallery' && renderGallery()}
        {activeSection === 'contact' && renderContact()}
      </main>

      {/* Portal Footer with Sister Organizations */}
      <footer className="bg-stone-950 text-stone-300 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="text-base font-bold text-white">{org.nameNe}</div>
            <p className="text-xs text-stone-400 leading-relaxed">{org.taglineNe || org.descriptionNe}</p>
            <div className="text-xs font-mono text-stone-500">{displayHost}</div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-white mb-2">पोर्टल खण्डहरू</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className="text-left text-stone-400 hover:text-white cursor-pointer"
                >
                  {item.labelNe}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-white mb-2">
              सहकार्यशील जनसंगठन पोर्टलहरू
            </div>
            <div className="space-y-1.5 text-xs">
              {sisterOrgs.map((sister) => (
                <a
                  key={sister.id}
                  href={buildPortalUrl(sister.subdomain, '/')}
                  onClick={(e) => {
                    if (onSwitchOrg) {
                      e.preventDefault();
                      onSwitchOrg(sister.subdomain);
                    }
                  }}
                  className="block text-stone-400 hover:text-white transition-colors"
                >
                  {sister.nameNe} →
                </a>
              ))}
            </div>
          </div>
        </div>
        <div className="border-t border-stone-800 py-4 text-center text-xs text-stone-500">
          © {new Date().getFullYear()} {org.nameNe} · संयुक्त जनअधिकार मोर्चा, नेपाल (UPRF Nepal) साझा डिजिटल प्लेटफर्म
        </div>
      </footer>

      {/* Gallery Lightbox */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxItem(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="max-w-4xl w-full bg-stone-900 rounded-xl overflow-hidden border border-stone-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-stone-800">
              <div className="text-sm font-semibold text-white truncate">{lightboxItem.titleNe}</div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="p-1.5 rounded text-stone-400 hover:text-white cursor-pointer"
                aria-label="बन्द गर्नुहोस्"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[75vh] overflow-hidden">
              <img
                src={sanitizeSafeUrl(lightboxItem.url || lightboxItem.thumbnailUrl, '')}
                alt={lightboxItem.titleNe}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
            {lightboxItem.captionNe && (
              <p className="p-4 text-xs text-stone-300 leading-relaxed">{lightboxItem.captionNe}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
