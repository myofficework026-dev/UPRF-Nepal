import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
  Share2,
  Shield,
} from 'lucide-react';
import { type ActivityCategory } from '../data/homepageContent';
import {
  DEFAULT_PUBLIC_SITE_CONTENT,
  getPublicSiteContent,
} from '../services/publicSiteContent';
import {
  type OrganizationSlug,
} from '../data/organizationsContent';
import { EditorialMediaFrame } from './EditorialMediaFrame';
import { PublicSiteShell } from './PublicSiteShell';
import { OrganizationDetailPage } from './OrganizationDetailPage';

const organizationCardImages: Record<string, string> = {
  'meter-byaj-andolan': '/images/organizations/meterbyaj.jpg',
  'bittiya-shoshan-andolan': '/images/organizations/financial-exploitation.jpg',
  'bhumi-adhikar-andolan': '/images/organizations/land-rights.jpg',
  'peoples-force-nepal': '/images/organizations/peoples-force.jpg',
};

export interface HomeLandingPageProps {
  activeOrgSlug: OrganizationSlug | null;
  onSelectOrganization: (slug: OrganizationSlug | null) => void;
  onOpenStaffAccess: () => void;
}

export const HomeLandingPage: React.FC<HomeLandingPageProps> = ({
  activeOrgSlug,
  onSelectOrganization,
  onOpenStaffAccess,
}) => {
  const [selectedCategory, setSelectedCategory] =
    useState<ActivityCategory>('all');

  const [currentPublicPage, setCurrentPublicPage] = useState(() => {
    const hash = window.location.hash;
    return hash.startsWith('#page/') ? hash.replace('#page/', '') : 'home';
  });

  useEffect(() => {
    const syncPage = () => {
      const hash = window.location.hash;
      setCurrentPublicPage(
        hash.startsWith('#page/') ? hash.replace('#page/', '') : 'home'
      );
    };
    window.addEventListener('hashchange', syncPage);
    window.addEventListener('popstate', syncPage);
    return () => {
      window.removeEventListener('hashchange', syncPage);
      window.removeEventListener('popstate', syncPage);
    };
  }, []);

  useEffect(() => {
    const root = document.getElementById('top');
    if (!root || activeOrgSlug) return;

    const sections = Array.from(root.children).filter(
      (node): node is HTMLElement => node instanceof HTMLElement &&
        node.tagName.toLowerCase() === 'section'
    );

    sections.forEach((section) => {
      section.hidden = true;
    });

    const show = (id: string) => {
      const section = root.querySelector<HTMLElement>(`#${id}`);
      if (section) {
        section.hidden = false;
        if (id === 'about' && section.nextElementSibling instanceof HTMLElement &&
            section.nextElementSibling.tagName.toLowerCase() === 'section') {
          section.nextElementSibling.hidden = false;
        }
      }
    };

    if (currentPublicPage === 'home') {
      if (sections[0]) sections[0].hidden = false;
    } else if (['about', 'organizations', 'activities', 'contact',
                'public-updates', 'public-pages'].includes(currentPublicPage)) {
      show(currentPublicPage);
    } else {
      if (sections[0]) sections[0].hidden = false;
    }

    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [currentPublicPage, activeOrgSlug]);
  const [siteContent, setSiteContent] = useState(DEFAULT_PUBLIC_SITE_CONTENT);

  useEffect(() => {
    let active = true;
    getPublicSiteContent().then((content) => {
      if (active) setSiteContent(content);
    });
    return () => { active = false; };
  }, []);

  // Contact form state with validation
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

  const { organization, hero, about, objectives, activities, contact } =
    siteContent.homepage;

  const activeOrganization = siteContent.organizations.find(
    (item) => item.slug === activeOrgSlug
  ) ?? null;

  const [uprfNewsSearch, setUprfNewsSearch] = useState('');
  const [uprfNewsCategory, setUprfNewsCategory] = useState('all');
  const [uprfNewsPage, setUprfNewsPage] = useState(1);
  const UPRF_NEWS_PER_PAGE = 6;

  const publishedPosts = siteContent.posts.filter(
    (post) => post.status === 'published'
  );

  const uprfNewsCategories = Array.from(
    new Set(publishedPosts.map((post) => post.category))
  );

  const uprfFilteredPosts = publishedPosts.filter((post) => {
    const query = uprfNewsSearch.trim().toLocaleLowerCase();
    const matchesSearch =
      !query ||
      [post.title, post.summary, post.body, post.category]
        .filter(Boolean)
        .some((value) => String(value).toLocaleLowerCase().includes(query));

    const matchesCategory =
      uprfNewsCategory === 'all' || post.category === uprfNewsCategory;

    return matchesSearch && matchesCategory;
  });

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

  const handleNavigateHomeSection = (sectionId?: string) => {
    onSelectOrganization(null);
    const page = !sectionId || sectionId === 'top' ? 'home' : sectionId;
    setCurrentPublicPage(page);
    window.location.hash = page === 'home' ? 'top' : `page/${page}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectOrgFromView = (slug: OrganizationSlug) => {
    onSelectOrganization(slug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContactSubmit = (e: React.FormEvent) => {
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

  return (
    <PublicSiteShell
      activeOrgSlug={activeOrgSlug}
      onNavigateHomeSection={handleNavigateHomeSection}
      onSelectOrganization={handleSelectOrgFromView}
      onOpenStaffAccess={onOpenStaffAccess}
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
          <section className="relative overflow-hidden bg-white">
            <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-stretch lg:gap-12 lg:px-8 lg:py-20">
              <div className="flex flex-col justify-center lg:col-span-6">
                <div className="flex items-center gap-3.5">
                  <img
                    src={organization.logoSrc}
                    alt={organization.shortMark}
                    className="h-12 w-12 rounded-xl object-cover shrink-0"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#B91C1C]">
                      {organization.nameNe}
                    </p>
                    <p className="text-xs font-medium text-zinc-500">
                      {organization.nameEn}
                    </p>
                  </div>
                </div>

                <h1
                  style={{ textWrap: 'balance' }}
                  className="mt-6 font-display text-3xl font-bold leading-[1.22] tracking-tight text-zinc-950 sm:text-4xl lg:text-[2.85rem]"
                >
                  {organization.heroHeadline}
                </h1>

                <p className="mt-5 max-w-2xl text-base leading-[1.75] text-zinc-700 sm:text-lg">
                  {organization.introLead}
                </p>
                <p className="mt-3 max-w-2xl text-sm leading-[1.7] text-zinc-600 sm:text-base">
                  {organization.introSecondary}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <a
                    href="#about"
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#B91C1C] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#991B1B] whitespace-nowrap"
                  >
                    <span>{hero.primaryCta}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                  <a
                    href="#contact"
                    className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-zinc-900 bg-white px-6 py-3 text-sm font-semibold text-zinc-900 transition-colors hover:bg-zinc-900 hover:text-white whitespace-nowrap"
                  >
                    {hero.secondaryCta}
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <EditorialMediaFrame
                  src={organization.heroImageSrc}
                  alt={organization.heroImageAlt}
                  caption="नेपालका आर्थिक, सामाजिक तथा राजनीतिक संघर्षहरूलाई एकीकृत गर्दै श्रमजीवी जनताको अधिकार, न्याय र मुक्तिको यात्रा।"
                  className="h-full min-h-[280px] sm:min-h-[380px] lg:min-h-[460px] border border-zinc-200"
                />
              </div>
            </div>
          </section>

          {/* 2. हाम्रो परिचय (About Us) */}
          <section
            id="about"
            className="scroll-mt-16 border-t border-zinc-200 bg-zinc-50 py-16 sm:py-20 lg:py-24"
          >
            <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-stretch lg:gap-14 lg:px-8">
              <div className="lg:col-span-5">
                <EditorialMediaFrame
                  src={organization.aboutImageSrc}
                  alt={organization.aboutImageAlt}
                  className="h-full min-h-[260px] sm:min-h-[340px] border border-zinc-200"
                />
              </div>

              <div className="flex flex-col justify-between gap-8 lg:col-span-7">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#B91C1C]">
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

          {/* 3. हाम्रो उद्देश्य (Dark Obsidian Contrast Section) */}
          <section
            id="objectives"
            className="scroll-mt-16 bg-[#111317] py-16 text-zinc-100 sm:py-20 lg:py-24"
          >
            <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
              <div className="lg:col-span-4">
                <p className="text-xs font-semibold tracking-wide text-[#F87171]">
                  {objectives.kicker}
                </p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="mt-2 font-display text-2xl font-bold leading-snug text-white sm:text-3xl"
                >
                  {objectives.heading}
                </h2>
                <p className="mt-4 text-sm leading-[1.75] text-zinc-300 sm:text-base">
                  {objectives.lead}
                </p>
              </div>

              <div className="space-y-4 lg:col-span-8">
                {objectives.items.map((obj) => (
                  <article
                    key={obj.number}
                    className="rounded-xl border border-zinc-800 bg-[#181B20] p-6 sm:p-7"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:gap-6">
                      <span className="font-mono text-2xl font-bold text-[#EF4444] tabular-nums shrink-0">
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

          {/* 4. सम्बद्ध संगठनहरू (4 Constituent Organizations Overview) */}
          <section
            id="organizations"
            className="scroll-mt-16 border-t border-zinc-200 bg-zinc-50 py-16 sm:py-20"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-wide text-[#B91C1C]">
                  संगठनहरू
                </p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="mt-2 font-display text-2xl font-bold leading-snug text-zinc-950 sm:text-3xl"
                >
                  संयुक्त जनअधिकार मोर्चा सम्बद्ध चार संगठनहरू
                </h2>
                <p className="mt-3 text-sm leading-[1.75] text-zinc-600 sm:text-base">
                  किसान, मजदुर, भूमिहीन तथा श्रमजीवी जनताको अधिकार र न्यायका लागि क्रियाशील घटक संगठनहरूको विस्तृत परिचय र आधिकारिक Facebook पेज।
                </p>
              </div>

              <div className="mt-8 grid gap-6 md:grid-cols-2">
                {siteContent.organizations.map((org, idx) => (
                  <article
                    key={org.slug}
                    className={`uprf-org-card uprf-org-card--${org.slug} flex flex-col justify-between overflow-hidden rounded-2xl border bg-white`}
                  >
                    <div>
                      <div className="uprf-org-card-media aspect-[16/9] w-full overflow-hidden">
                        <img
                          src={organizationCardImages[org.slug] ?? org.bannerImageSrc}
                          alt={org.bannerImageAlt}
                          referrerPolicy="no-referrer"
                          className="uprf-org-card-image h-full w-full object-contain object-center p-5 sm:p-7"
                        />
                      </div>
                      <div className="uprf-org-card-content p-6 sm:p-7">
                        <p className="text-xs font-medium text-zinc-500">
                          <span className="font-mono font-semibold text-[#B91C1C]">
                            0{idx + 1}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{org.shortTag}</span>
                        </p>
                        <h3 className="uprf-org-card-title mt-2 font-display text-xl font-black leading-snug text-zinc-950 sm:text-2xl">
                          {org.name}
                        </h3>
                        <p className="mt-2 text-sm leading-[1.7] text-zinc-600">
                          {org.introLead}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 px-6 py-4 bg-zinc-50/60">
                      <button
                        type="button"
                        onClick={() => handleSelectOrgFromView(org.slug)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B91C1C] whitespace-nowrap"
                      >
                        <span>संगठन पृष्ठ हेर्नुहोस्</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <a
                        href={org.facebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] whitespace-nowrap"
                      >
                        <span>आधिकारिक Facebook पेज</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* 5. हाम्रा गतिविधिहरू (Our Activities — Editable Non-Fabricated Program Slots) */}
          <section
            id="activities"
            className="scroll-mt-16 border-t border-zinc-200 bg-white py-16 sm:py-20 lg:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <p className="text-xs font-semibold tracking-wide text-[#B91C1C]">
                    {activities.kicker}
                  </p>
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
                            ? 'bg-[#B91C1C] text-white'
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
                    src={organization.activitiesImageSrc}
                    alt={organization.activitiesImageAlt}
                    caption="सार्वजनिक संवाद, अधिकार सचेतना र स्थानीय तहमा न्यायिक सहजीकरण कार्यक्रम।"
                    className="h-full min-h-[260px] sm:min-h-[340px] border border-zinc-200"
                  />
                </div>

                <div className="space-y-4 lg:col-span-7">
                  {filteredActivities.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-xl border border-zinc-200 bg-white p-6 transition-colors hover:border-zinc-300"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-500">
                        <span className="font-semibold text-[#B91C1C]">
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

          {/* 6. सम्पर्क तथा सूचना (Contact & Official Information) */}
          <section id="public-updates" className="bg-white py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-8">
                <p className="text-sm font-semibold text-[#B91C1C]">ताजा जानकारी</p>
                <h2 className="mt-2 text-3xl font-bold text-slate-900">समाचार, सूचना तथा कार्यक्रम</h2>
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
                    placeholder="समाचार, शीर्षक वा शब्द खोज्नुहोस्..."
                    aria-label="समाचार खोज्नुहोस्"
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
                    सबै सामग्री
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
                      {category.replace('_', ' ')}
                    </button>
                  ))}
                </div>
                <p className="uprf-news-result-count">
                  जम्मा {uprfFilteredPosts.length} सामग्री
                </p>
              </div>
              <div className="uprf-editorial-layout">
                <div className="uprf-editorial-main">
                  {uprfFilteredPosts.length === 0 ? (
                    <p className="text-sm text-slate-500">हाल कुनै नयाँ सामग्री प्रकाशित गरिएको छैन।</p>
                  ) : (
                    <div className="uprf-editorial-post-grid">
                      {uprfVisiblePosts.map((post) => (
                        <article key={post.id} id={`post-${post.id}`} className="uprf-editorial-post-card overflow-hidden rounded-xl border border-slate-200 bg-white">
                          {post.imageUrl && (
                            <img src={post.imageUrl} alt={post.title} className="h-48 w-full object-cover" loading="lazy" />
                          )}
                          <div className="space-y-3 p-5">
                            <p className="text-xs font-semibold uppercase text-[#B91C1C]">{post.category.replace('_', ' ')}</p>
                            <h3 className="text-lg font-bold text-slate-900">{post.title}</h3>
                            {post.summary && <p className="text-sm text-slate-600">{post.summary}</p>}
                            <details className="uprf-article-details text-sm text-slate-700">
                              <summary className="cursor-pointer font-semibold text-[#1e3a5f]">पूरा विवरण पढ्नुहोस्</summary>
                              <div className="uprf-article-body mt-4">
                                <p className="whitespace-pre-wrap">{post.body}</p>
                              </div>
                            </details>
                            <div className="uprf-article-actions">
                              <button
                                type="button"
                                onClick={() => {
                                  const url = `${window.location.origin}${window.location.pathname}#post-${post.id}`;
                                  if (navigator.clipboard?.writeText) {
                                    navigator.clipboard.writeText(url).then(
                                      () => window.alert('समाचारको लिंक प्रतिलिपि भयो।'),
                                      () => window.alert('लिंक प्रतिलिपि हुन सकेन।')
                                    );
                                  } else {
                                    window.prompt('समाचारको लिंक प्रतिलिपि गर्नुहोस्:', url);
                                  }
                                }}
                              >
                                लिंक प्रतिलिपि गर्नुहोस्
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                <aside className="uprf-editorial-sidebar">
                  <div className="uprf-editorial-sidebar-block">
                    <h3>हालै प्रकाशित</h3>
                    {publishedPosts.length > 0 ? (
                      <ul>
                        {publishedPosts.slice(0, 6).map((post) => (
                          <li key={`recent-${post.id}`}>
                            <a href={`#post-${post.id}`}>{post.title}</a>
                            <span>{post.category.replace('_', ' ')}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>नयाँ सामग्री प्रकाशित भएपछि यहाँ देखिनेछ।</p>
                    )}
                  </div>
                  <div className="uprf-editorial-sidebar-block">
                    <h3>विषयगत क्षेत्र</h3>
                    <ul>
                      <li><a href="#about">हाम्रो विचार र उद्देश्य</a></li>
                      <li><a href="#activities">आन्दोलन तथा संघर्ष</a></li>
                      <li><a href="#organizations">सम्बद्ध संगठनहरू</a></li>
                      <li><a href="#public-pages">प्रकाशन तथा दस्तावेज</a></li>
                      <li><a href="#contact">सम्पर्क तथा सूचना</a></li>
                    </ul>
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
                    ← अघिल्लो
                  </button>
                  <span>
                    पृष्ठ {uprfCurrentNewsPage} / {uprfNewsTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={uprfCurrentNewsPage >= uprfNewsTotalPages}
                    onClick={() => setUprfNewsPage((page) => Math.min(uprfNewsTotalPages, page + 1))}
                  >
                    पछिल्लो →
                  </button>
                </nav>
              )}
            </div>
          </section>

          {publishedPages.length > 0 && (
            <section id="public-pages" className="bg-slate-50 py-14">
              <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                <h2 className="text-2xl font-bold text-slate-900">थप जानकारी</h2>
                {publishedPages.map((page) => (
                  <article key={page.id} id={`page-${page.slug}`} className="rounded-xl border border-slate-200 bg-white p-6">
                    <h3 className="mb-3 text-xl font-bold text-slate-900">{page.title}</h3>
                    <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">{page.body}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          <section
            id="contact"
            className="scroll-mt-16 border-t border-zinc-200 bg-zinc-50 py-16 sm:py-20 lg:py-24"
          >
            <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
              <div className="space-y-8 lg:col-span-5">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#B91C1C]">
                    {contact.kicker}
                  </p>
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
                            className="h-3.5 w-3.5 text-[#B91C1C]"
                            aria-hidden="true"
                          />
                        )}
                        {item.id === 'phone' && (
                          <Phone
                            className="h-3.5 w-3.5 text-[#B91C1C]"
                            aria-hidden="true"
                          />
                        )}
                        {item.id === 'email' && (
                          <Mail
                            className="h-3.5 w-3.5 text-[#B91C1C]"
                            aria-hidden="true"
                          />
                        )}
                        {item.id === 'hours' && (
                          <Shield
                            className="h-3.5 w-3.5 text-[#B91C1C]"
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
                    {contact.socialLinks.map((soc) => (
                      <div key={soc.id} className="py-3 first:pt-1 last:pb-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500">
                            {soc.id === 'website' ? (
                              <Globe
                                className="h-3.5 w-3.5 text-[#B91C1C]"
                                aria-hidden="true"
                              />
                            ) : (
                              <Share2
                                className="h-3.5 w-3.5 text-[#B91C1C]"
                                aria-hidden="true"
                              />
                            )}
                            {soc.label}
                          </span>
                          <ExternalLink
                            className="h-3.5 w-3.5 text-zinc-400"
                            aria-hidden="true"
                          />
                        </div>
                        <p className="mt-1 text-sm font-medium text-zinc-900 break-words">
                          {soc.value}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {soc.placeholderNote}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Interactive Validated Inquiry Form */}
              <div className="lg:col-span-7">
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
                            पूरा नाम <span className="text-[#B91C1C]">*</span>
                          </label>
                          <input
                            id="contact-name"
                            type="text"
                            value={senderName}
                            onChange={(e) => setSenderName(e.target.value)}
                            placeholder="तपाईंको पूरा नाम"
                            className="mt-1.5 w-full min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-[#B91C1C] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="contact-info"
                            className="block text-xs font-semibold text-zinc-800"
                          >
                            फोन नम्बर वा इमेल{' '}
                            <span className="text-[#B91C1C]">*</span>
                          </label>
                          <input
                            id="contact-info"
                            type="text"
                            value={senderContact}
                            onChange={(e) => setSenderContact(e.target.value)}
                            placeholder="+977-98XXXXXXXX वा email@example.com"
                            className="mt-1.5 w-full min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-[#B91C1C] focus:outline-none"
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
                          className="mt-1.5 w-full min-h-[44px] rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-[#B91C1C] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="contact-message"
                          className="block text-xs font-semibold text-zinc-800"
                        >
                          सन्देश वा विषय{' '}
                          <span className="text-[#B91C1C]">*</span>
                        </label>
                        <textarea
                          id="contact-message"
                          rows={4}
                          value={senderMessage}
                          onChange={(e) => setSenderMessage(e.target.value)}
                          placeholder="तपाईंको विषय, सुझाव वा सम्पर्क प्रयोजन स्पष्ट लेख्नुहोस्..."
                          className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#B91C1C] focus:outline-none"
                        />
                      </div>

                      <div className="pt-1">
                        <button
                          type="submit"
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#B91C1C] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#991B1B] whitespace-nowrap"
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
        </div>
      )}
    </PublicSiteShell>
  );
};
