import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileText,
  Handshake,
  MapPin,
  RotateCcw,
  Send,
} from 'lucide-react';
import type {
  OrganizationPortalRecord,
  PortalArchiveItem,
  SolidarityCampaign,
} from '../../types/multiTenant';
import {
  buildPortalUrl,
  getDisplaySubdomain,
} from '../../services/tenantResolver';
import { submitPublicContactToFirestore } from '../../services/multiTenantStore';
import { sanitizeSafeUrl } from '../../services/cmsMedia';
import { EDITORIAL_EASE, RevealBlock } from '../motion/MotionPrimitives';

const MILESTONE_LABEL: Record<PortalArchiveItem['milestoneType'], string> = {
  movement: 'आन्दोलन',
  agreement: 'सहमति',
  memorandum: 'ध्यानाकर्षण',
  rally: 'जनप्रदर्शन',
  assembly: 'भेला / सभा',
  report: 'प्रतिवेदन',
};

const SOLIDARITY_STATUS_LABEL: Record<SolidarityCampaign['status'], string> = {
  active: 'सक्रिय अभियान',
  upcoming: 'आगामी',
  completed: 'सम्पन्न',
};

interface ArchiveSectionProps {
  archives: PortalArchiveItem[];
  organizations: OrganizationPortalRecord[];
  onOpenOrgPortal?: (subdomain: string) => void;
}

export const MovementArchiveSection: React.FC<ArchiveSectionProps> = ({
  archives,
  organizations,
  onOpenOrgPortal,
}) => {
  const prefersReduced = useReducedMotion();
  const [selectedOrgId, setSelectedOrgId] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const orgMap = useMemo(
    () => new Map(organizations.map((o) => [o.id, o])),
    [organizations]
  );

  const years = useMemo(
    () => Array.from(new Set(archives.map((a) => a.year).filter(Boolean))).sort().reverse(),
    [archives]
  );

  const filtered = useMemo(
    () =>
      archives.filter((item) => {
        if (selectedOrgId !== 'all' && item.ownerOrgId !== selectedOrgId) return false;
        if (selectedYear !== 'all' && item.year !== selectedYear) return false;
        return true;
      }),
    [archives, selectedOrgId, selectedYear]
  );

  const hasFilters = selectedOrgId !== 'all' || selectedYear !== 'all';

  return (
    <section
      id="archive"
      className="py-16 sm:py-22 bg-[#FAF8F5] border-t border-stone-200 overflow-hidden"
      aria-labelledby="archive-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <RevealBlock className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-stone-300">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#991b1b] mb-2">
              इतिहास संरक्षण · साझा दस्तावेज
            </p>
            <h2
              id="archive-heading"
              className="text-2xl sm:text-4xl font-bold text-stone-900 leading-tight"
              style={{ textWrap: 'balance' }}
            >
              आन्दोलनहरूको इतिहास तथा अभिलेख
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-stone-600 leading-relaxed">
              विभिन्न जनआन्दोलनका मुख्य संघर्ष, ध्यानाकर्षण, सहमति र ऐतिहासिक माइलस्टोनहरूको
              कालक्रमानुसार सुरक्षित डिजिटल अभिलेख। विस्तृत विवरण हेर्न कुनै पनि घटनामा क्लिक गर्नुहोस्।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedOrgId}
              onChange={(e) => setSelectedOrgId(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-stone-300 bg-white text-xs sm:text-sm text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#991b1b]/30"
              aria-label="जनसंगठन छान्नुहोस्"
            >
              <option value="all">सबै जनसंगठन</option>
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.nameNe}
                </option>
              ))}
            </select>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedOrgId('all');
                  setSelectedYear('all');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                फिल्टर हटाउनुहोस्
              </button>
            )}
          </div>
        </RevealBlock>

        {/* Animated sliding year selector */}
        {years.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-200/70 rounded-xl w-fit">
            {['all', ...years].map((yr) => {
              const active = selectedYear === yr;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setSelectedYear(yr)}
                  className={`relative px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors tabular-nums cursor-pointer whitespace-nowrap ${
                    active ? 'text-stone-950 font-semibold' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="hub-archive-year-pill"
                      transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                      className="absolute inset-0 rounded-lg bg-white shadow-xs"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{yr === 'all' ? 'सबै वर्ष' : yr}</span>
                </button>
              );
            })}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="py-12 text-center bg-white border border-stone-200 rounded-xl text-sm text-stone-500">
            छानिएको फिल्टरअनुसार हाल अभिलेख भेटिएन।
          </div>
        ) : (
          <div className="relative pl-6 sm:pl-9">
            {/* Chronological hairline timeline rail */}
            <div
              className="absolute left-[7px] sm:left-[11px] top-3 bottom-3 w-px bg-stone-300"
              aria-hidden="true"
            />
            <div className="space-y-6">
              <AnimatePresence mode="popLayout">
                {filtered.map((item, idx) => {
                  const owner = orgMap.get(item.ownerOrgId);
                  const isExpanded = expandedId === item.id;
                  const nodeColor = owner?.branding.primaryColor || '#991b1b';

                  return (
                    <motion.article
                      key={item.id}
                      layout={!prefersReduced}
                      initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? undefined : { opacity: 0, y: -10 }}
                      viewport={{ once: true, amount: 0.12 }}
                      transition={{
                        duration: 0.4,
                        delay: Math.min(idx * 0.05, 0.2),
                        ease: EDITORIAL_EASE,
                      }}
                      className="relative"
                    >
                      {/* Timeline node marker */}
                      <span
                        aria-hidden="true"
                        className="absolute -left-6 sm:-left-9 top-6 w-3.5 h-3.5 rounded-full border-2 border-[#FAF8F5] transition-transform duration-200"
                        style={{
                          backgroundColor: nodeColor,
                          transform: isExpanded ? 'scale(1.25)' : 'scale(1)',
                        }}
                      />

                      <div
                        className={`rounded-xl border bg-white transition-all duration-200 ${
                          isExpanded
                            ? 'border-stone-400 shadow-sm'
                            : 'border-stone-200 hover:border-stone-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : item.id)}
                          aria-expanded={isExpanded}
                          className="w-full text-left p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start cursor-pointer"
                        >
                          <div className="lg:col-span-3 space-y-1">
                            <div
                              className="text-base font-bold font-mono tabular-nums"
                              style={{ color: nodeColor }}
                            >
                              {item.eventDateBs || item.year}
                            </div>
                            <div className="text-xs text-stone-600 flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                              <span>{MILESTONE_LABEL[item.milestoneType] || item.milestoneType}</span>
                            </div>
                            {item.district && (
                              <div className="text-xs text-stone-500 flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                                <span>
                                  {item.district}
                                  {item.province ? `, ${item.province}` : ''}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="lg:col-span-8 space-y-1.5">
                            <h3 className="text-lg sm:text-xl font-bold text-stone-900 leading-snug">
                              {item.titleNe}
                            </h3>
                            <p
                              className={`text-sm text-stone-600 leading-relaxed ${
                                isExpanded ? '' : 'line-clamp-2'
                              }`}
                            >
                              {item.descriptionNe}
                            </p>
                          </div>

                          <div className="lg:col-span-1 flex lg:justify-end items-center">
                            <span
                              className={`inline-flex items-center justify-center w-8 h-8 rounded-full border border-stone-200 text-stone-600 transition-transform duration-200 ${
                                isExpanded ? 'rotate-180 bg-stone-100' : ''
                              }`}
                            >
                              <ChevronDown className="w-4 h-4" />
                            </span>
                          </div>
                        </button>

                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.div
                              key="details"
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                              className="overflow-hidden border-t border-stone-200/80"
                            >
                              <div className="p-5 sm:p-6 pt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start bg-stone-50/70 rounded-b-xl">
                                <div className="lg:col-span-8 space-y-3">
                                  <div className="text-xs text-stone-500 flex flex-wrap items-center gap-2 tabular-nums">
                                    {item.eventDateAd && <span>अंग्रेजी मिति: {item.eventDateAd}</span>}
                                    {item.eventDateAd && item.eventDateBs && <span aria-hidden="true">·</span>}
                                    {item.eventDateBs && <span>नेपाली मिति: {item.eventDateBs}</span>}
                                  </div>
                                  <p className="text-sm text-stone-800 leading-relaxed whitespace-pre-line">
                                    {item.descriptionNe}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-4 pt-2">
                                    {owner && (
                                      <a
                                        href={buildPortalUrl(owner.subdomain, '/')}
                                        onClick={(e) => {
                                          if (onOpenOrgPortal) {
                                            e.preventDefault();
                                            onOpenOrgPortal(owner.subdomain);
                                          }
                                        }}
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                                        style={{ color: nodeColor }}
                                      >
                                        {owner.nameNe} पोर्टलमा जानुहोस्
                                        <ArrowRight className="w-3.5 h-3.5" />
                                      </a>
                                    )}
                                    {item.documentUrl && (
                                      <a
                                        href={sanitizeSafeUrl(item.documentUrl, '#')}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-800 hover:underline"
                                      >
                                        <FileText className="w-3.5 h-3.5" />
                                        ऐतिहासिक दस्तावेज खोल्नुहोस्
                                        <ExternalLink className="w-3 h-3" />
                                      </a>
                                    )}
                                  </div>
                                </div>

                                {item.mediaUrl && (
                                  <div className="lg:col-span-4">
                                    <div className="aspect-[16/10] rounded-lg overflow-hidden bg-stone-200 border border-stone-200">
                                      <img
                                        src={sanitizeSafeUrl(item.mediaUrl, '')}
                                        alt={item.titleNe}
                                        loading="lazy"
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

interface SolidaritySectionProps {
  campaigns: SolidarityCampaign[];
  organizations: OrganizationPortalRecord[];
  onOpenOrgPortal?: (subdomain: string) => void;
}

export const SolidarityCollaborationSection: React.FC<SolidaritySectionProps> = ({
  campaigns,
  organizations,
  onOpenOrgPortal,
}) => {
  const prefersReduced = useReducedMotion();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [orgOrDistrict, setOrgOrDistrict] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [doneRef, setDoneRef] = useState<string | null>(null);
  const [error, setError] = useState('');

  const orgMap = useMemo(
    () => new Map(organizations.map((o) => [o.id, o])),
    [organizations]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2 || contact.trim().length < 6) {
      setError('कृपया मान्य नाम र सम्पर्क विवरण प्रविष्ट गर्नुहोस्।');
      return;
    }
    setSubmitting(true);
    try {
      const saved = await submitPublicContactToFirestore({
        type: 'solidarity',
        targetOrgId: 'uprf-hub',
        name,
        contact,
        district: orgOrDistrict,
        province: '',
        interest: 'ऐक्यबद्धता तथा सहकार्य',
        message: message || 'ऐक्यबद्धता तथा सहकार्य प्रस्ताव।',
      });
      setDoneRef(saved.id);
      setName('');
      setContact('');
      setOrgOrDistrict('');
      setMessage('');
    } catch {
      setError('अनुरोध पठाउन अस्थायी समस्या आयो। कृपया पुनः प्रयास गर्नुहोस्।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="solidarity"
      className="py-16 sm:py-22 bg-white border-t border-stone-200 overflow-hidden"
      aria-labelledby="solidarity-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <RevealBlock className="max-w-3xl">
          <p className="text-xs font-semibold tracking-wider text-[#991b1b] mb-2">
            संयुक्त अभियान · साझा आवाज
          </p>
          <h2
            id="solidarity-heading"
            className="text-2xl sm:text-4xl font-bold text-stone-900 leading-tight"
            style={{ textWrap: 'balance' }}
          >
            ऐक्यबद्धता तथा सहकार्य
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-stone-600 leading-relaxed">
            आबद्ध जनसंगठनहरूबीच आपसी ऐक्यबद्धता, साझा अभियान तथा भविष्यमा सहकार्य गर्न चाहने
            नयाँ अभियान वा नागरिक समूहहरूका लागि खुला समन्वय मञ्च।
          </p>
        </RevealBlock>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {campaigns.map((camp, idx) => (
            <motion.article
              key={camp.id}
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.14 }}
              transition={{
                duration: 0.48,
                delay: Math.min(idx * 0.08, 0.24),
                ease: EDITORIAL_EASE,
              }}
              whileHover={prefersReduced ? undefined : { y: -3 }}
              className="group border border-stone-200 hover:border-stone-300 rounded-xl overflow-hidden bg-[#FAF8F5] flex flex-col transition-colors duration-200"
            >
              {camp.coverUrl && (
                <div className="aspect-[16/8] bg-stone-200 overflow-hidden">
                  <img
                    src={sanitizeSafeUrl(camp.coverUrl, '')}
                    alt={camp.titleNe}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                </div>
              )}
              <div className="p-6 flex-1 flex flex-col gap-3">
                <div className="text-xs text-stone-500 flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#991b1b]">
                    {SOLIDARITY_STATUS_LABEL[camp.status] || camp.status}
                  </span>
                  {camp.location && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{camp.location}</span>
                    </>
                  )}
                  {camp.dateLabel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{camp.dateLabel}</span>
                    </>
                  )}
                </div>
                <h3 className="text-xl font-bold text-stone-900 leading-snug">
                  {camp.titleNe}
                </h3>
                <p className="text-sm text-stone-700 leading-relaxed flex-1">
                  {camp.summaryNe}
                </p>

                <div className="pt-4 border-t border-stone-200 space-y-2">
                  <div className="text-xs text-stone-500 flex items-center gap-1.5">
                    <Handshake className="w-3.5 h-3.5 text-[#991b1b]" />
                    सहभागी जनसंगठनहरू:
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {camp.participatingOrgIds.map((oid) => {
                      const org = orgMap.get(oid);
                      if (!org) return null;
                      return (
                        <a
                          key={oid}
                          href={buildPortalUrl(org.subdomain, '/')}
                          onClick={(e) => {
                            if (onOpenOrgPortal) {
                              e.preventDefault();
                              onOpenOrgPortal(org.subdomain);
                            }
                          }}
                          className="text-xs font-semibold hover:underline inline-flex items-center gap-1"
                          style={{ color: org.branding.primaryColor }}
                          title={getDisplaySubdomain(org.subdomain)}
                        >
                          {org.nameNe}
                          <ArrowRight className="w-3 h-3" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        {/* Open solidarity / affiliation request form */}
        <RevealBlock className="rounded-xl border border-stone-200 bg-stone-900 text-white p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-2xl font-bold" style={{ textWrap: 'balance' }}>
              ऐक्यबद्धता जनाउनुहोस् वा सहकार्यको प्रस्ताव पठाउनुहोस्
            </h3>
            <p className="text-sm text-stone-300 leading-relaxed">
              कुनै जनसंगठन, नागरिक अभियान, अनुसन्धान समूह वा व्यक्तिले साझा मञ्चसँग
              आबद्ध हुन वा ऐक्यबद्धता सहकार्य गर्न चाहे यहाँबाट सीधा सन्देश पठाउन सक्नुहुन्छ।
            </p>
          </div>
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              {doneRef ? (
                <motion.div
                  key="done"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="bg-stone-800 rounded-xl p-6 text-center space-y-2"
                >
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <div className="font-bold">ऐक्यबद्धता अनुरोध दर्ता भयो</div>
                  <div className="text-xs text-stone-300">
                    सन्दर्भ नम्बर: <span className="font-mono text-white">{doneRef}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDoneRef(null)}
                    className="text-xs text-amber-300 hover:underline pt-2 cursor-pointer"
                  >
                    नयाँ अनुरोध पठाउनुहोस्
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onSubmit={handleSubmit}
                  className="space-y-3"
                >
                  {error && <div className="text-xs text-amber-300">{error}</div>}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="तपाईंको नाम / संयोजक *"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-lg bg-stone-800 border border-stone-700 text-sm text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <input
                      type="text"
                      placeholder="फोन वा इमेल *"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-lg bg-stone-800 border border-stone-700 text-sm text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="संगठनको नाम / जिल्ला"
                    value={orgOrDistrict}
                    onChange={(e) => setOrgOrDistrict(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-stone-800 border border-stone-700 text-sm text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <textarea
                    rows={2}
                    placeholder="सहकार्य वा ऐक्यबद्धताको विषय..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-stone-800 border border-stone-700 text-sm text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    {submitting ? 'पठाउँदै...' : 'ऐक्यबद्धता अनुरोध पठाउनुहोस्'}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
};
