import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Handshake,
  MapPin,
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
  const [selectedOrgId, setSelectedOrgId] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');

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

  return (
    <section
      id="archive"
      className="py-16 sm:py-20 bg-[#FAF8F5] border-t border-stone-200"
      aria-labelledby="archive-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-stone-300">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#991b1b] mb-2">
              इतिहास संरक्षण · साझा दस्तावेज
            </p>
            <h2
              id="archive-heading"
              className="text-2xl sm:text-4xl font-bold text-stone-900 leading-tight"
            >
              आन्दोलनहरूको इतिहास तथा अभिलेख
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-stone-600 leading-relaxed">
              विभिन्न जनआन्दोलनका मुख्य संघर्ष, ध्यानाकर्षण, सहमति र ऐतिहासिक माइलस्टोनहरूको
              कालक्रमानुसार सुरक्षित डिजिटल अभिलेख।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedOrgId}
              onChange={(e) => setSelectedOrgId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs sm:text-sm text-stone-800"
              aria-label="जनसंगठन छान्नुहोस्"
            >
              <option value="all">सबै जनसंगठन</option>
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.nameNe}
                </option>
              ))}
            </select>
            {years.length > 0 && (
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs sm:text-sm text-stone-800 tabular-nums"
                aria-label="वर्ष छान्नुहोस्"
              >
                <option value="all">सबै वर्ष</option>
                {years.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center bg-white border border-stone-200 rounded-xl text-sm text-stone-500">
            छानिएको फिल्टरअनुसार हाल अभिलेख भेटिएन।
          </div>
        ) : (
          <div className="divide-y divide-stone-300/80 border-b border-stone-300/80">
            {filtered.map((item) => {
              const owner = orgMap.get(item.ownerOrgId);
              return (
                <article
                  key={item.id}
                  className="py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                >
                  <div className="lg:col-span-3 space-y-1.5">
                    <div className="text-base font-bold font-mono tabular-nums text-[#991b1b]">
                      {item.eventDateBs || item.year}
                    </div>
                    <div className="text-xs text-stone-600 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-stone-400" />
                      {MILESTONE_LABEL[item.milestoneType] || item.milestoneType}
                    </div>
                    {item.district && (
                      <div className="text-xs text-stone-500 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-stone-400" />
                        {item.district}
                        {item.province ? `, ${item.province}` : ''}
                      </div>
                    )}
                    {owner && (
                      <a
                        href={buildPortalUrl(owner.subdomain, '/')}
                        onClick={(e) => {
                          if (onOpenOrgPortal) {
                            e.preventDefault();
                            onOpenOrgPortal(owner.subdomain);
                          }
                        }}
                        className="inline-block text-xs font-semibold pt-1 hover:underline"
                        style={{ color: owner.branding.primaryColor }}
                      >
                        {owner.nameNe} →
                      </a>
                    )}
                  </div>

                  <div className="lg:col-span-6 space-y-2">
                    <h3 className="text-xl font-bold text-stone-900 leading-snug">
                      {item.titleNe}
                    </h3>
                    <p className="text-sm text-stone-700 leading-relaxed">
                      {item.descriptionNe}
                    </p>
                    {item.documentUrl && (
                      <a
                        href={sanitizeSafeUrl(item.documentUrl, '#')}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#991b1b] hover:underline pt-1"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        ऐतिहासिक दस्तावेज हेर्नुहोस्
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {item.mediaUrl && (
                    <div className="lg:col-span-3">
                      <div className="aspect-[16/10] rounded-lg overflow-hidden bg-stone-200 border border-stone-200">
                        <img
                          src={sanitizeSafeUrl(item.mediaUrl, '')}
                          alt={item.titleNe}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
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
      className="py-16 sm:py-20 bg-white border-t border-stone-200"
      aria-labelledby="solidarity-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-wider text-[#991b1b] mb-2">
            संयुक्त अभियान · साझा आवाज
          </p>
          <h2
            id="solidarity-heading"
            className="text-2xl sm:text-4xl font-bold text-stone-900 leading-tight"
          >
            ऐक्यबद्धता तथा सहकार्य
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-stone-600 leading-relaxed">
            आबद्ध जनसंगठनहरूबीच आपसी ऐक्यबद्धता, साझा अभियान तथा भविष्यमा सहकार्य गर्न चाहने
            नयाँ अभियान वा नागरिक समूहहरूका लागि खुला समन्वय मञ्च।
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {campaigns.map((camp) => (
            <article
              key={camp.id}
              className="border border-stone-200 rounded-xl overflow-hidden bg-[#FAF8F5] flex flex-col"
            >
              {camp.coverUrl && (
                <div className="aspect-[16/8] bg-stone-200 overflow-hidden">
                  <img
                    src={sanitizeSafeUrl(camp.coverUrl, '')}
                    alt={camp.titleNe}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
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
            </article>
          ))}
        </div>

        {/* Open solidarity / affiliation request form */}
        <div className="rounded-xl border border-stone-200 bg-stone-900 text-white p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-2xl font-bold">
              ऐक्यबद्धता जनाउनुहोस् वा सहकार्यको प्रस्ताव पठाउनुहोस्
            </h3>
            <p className="text-sm text-stone-300 leading-relaxed">
              कुनै जनसंगठन, नागरिक अभियान, अनुसन्धान समूह वा व्यक्तिले साझा मञ्चसँग
              आबद्ध हुन वा ऐक्यबद्धता सहकार्य गर्न चाहे यहाँबाट सीधा सन्देश पठाउन सक्नुहुन्छ।
            </p>
          </div>
          <div className="lg:col-span-7">
            {doneRef ? (
              <div className="bg-stone-800 rounded-xl p-6 text-center space-y-2">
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
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                {error && (
                  <div className="text-xs text-amber-300">{error}</div>
                )}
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
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
