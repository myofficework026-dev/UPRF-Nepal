import React from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, MapPin, Shield } from 'lucide-react';
import type {
  ConstituentOrganization,
  OrganizationSlug,
} from '../data/organizationsContent';
import { sanitizeSafeUrl } from '../services/cmsMedia';
import { DEFAULT_ORG_LOGO_MAP } from '../data/defaultPortalRegistry';
import { EditorialMediaFrame } from './EditorialMediaFrame';

interface OrganizationDetailPageProps {
  organization: ConstituentOrganization;
  organizations: ConstituentOrganization[];
  onBackHome: () => void;
  onSelectOrganization: (slug: OrganizationSlug) => void;
}

export const OrganizationDetailPage: React.FC<OrganizationDetailPageProps> = ({
  organization,
  organizations,
  onBackHome,
  onSelectOrganization,
}) => {
  const otherOrganizations = organizations.filter(
    (item) => item.slug !== organization.slug
  );
  const safeFacebookUrl = sanitizeSafeUrl(organization.facebookUrl, '#top');

  return (
    <div>
      {/* Breadcrumb & Back Navigation */}
      <div className="border-b border-zinc-200 bg-zinc-50">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600">
            <button
              type="button"
              onClick={onBackHome}
              className="font-medium hover:text-[#B3140A]"
            >
              गृहपृष्ठ
            </button>
            <span aria-hidden="true">/</span>
            <span>संगठनहरू</span>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-zinc-950">
              {organization.name}
            </span>
          </div>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-zinc-700 hover:text-[#B3140A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>गृहपृष्ठमा फर्कनुहोस्</span>
          </button>
        </div>
      </div>

      {/* Organization Hero & Banner */}
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-stretch lg:gap-12 lg:px-8">
          <div className="flex flex-col justify-center lg:col-span-6">
            <div className="flex items-center gap-3">
              {DEFAULT_ORG_LOGO_MAP[organization.slug] && (
                <span className="h-14 w-14 shrink-0 rounded-full bg-white ring-1 ring-zinc-200 overflow-hidden p-0.5 shadow-sm">
                  <img
                    src={DEFAULT_ORG_LOGO_MAP[organization.slug]}
                    alt={`${organization.name} Logo`}
                    className="h-full w-full rounded-full object-cover"
                  />
                </span>
              )}
              <p className="text-xs font-semibold tracking-wide text-[#B3140A]">
                {organization.shortTag} · संयुक्त जनअधिकार मोर्चा सम्बद्ध संगठन
              </p>
            </div>
            <h1
              style={{ textWrap: 'balance' }}
              className="mt-3 font-display text-2xl font-bold leading-snug tracking-tight text-zinc-950 sm:text-4xl"
            >
              {organization.name}
            </h1>
            <p className="mt-2 text-xs font-medium text-zinc-500 sm:text-sm">
              {organization.englishSubtitle}
            </p>

            <p className="mt-5 text-base leading-[1.75] text-zinc-800 sm:text-lg">
              {organization.introLead}
            </p>

            <div className="mt-4 space-y-3 text-sm leading-[1.75] text-zinc-600 sm:text-base">
              {organization.introDetails.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <a
                href={safeFacebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="uprf-btn-primary inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#B3140A] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B3140A] whitespace-nowrap"
              >
                <span>आधिकारिक Facebook पेज</span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>

              <a
                href="#org-campaigns"
                className="uprf-btn-secondary inline-flex min-h-[46px] items-center justify-center rounded-lg border border-zinc-900 bg-white px-5 py-3 text-sm font-semibold text-zinc-900 transition-colors hover:bg-zinc-900 hover:text-white whitespace-nowrap"
              >
                गतिविधि र अभियान
              </a>
            </div>

            <p className="mt-4 text-xs text-zinc-500">
              आधिकारिक Facebook लिङ्क:{' '}
              <a
                href={safeFacebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-zinc-700 underline underline-offset-2 hover:text-[#B3140A] break-all"
              >
                {organization.facebookUrl}
              </a>
            </p>
          </div>

          <div className="lg:col-span-6">
            <EditorialMediaFrame
              src={organization.bannerImageSrc}
              alt={organization.bannerImageAlt}
              caption={organization.name}
              className="h-full min-h-[260px] sm:min-h-[360px] lg:min-h-[440px] border border-zinc-200"
            />
          </div>
        </div>
      </section>

      {/* Organization Objectives (Dark Charcoal Contrast Section) */}
      <section className="bg-[#111317] py-14 text-zinc-100 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="lg:col-span-4">
            <p className="text-xs font-semibold tracking-wide text-[#F87171]">
              संगठनका उद्देश्यहरू
            </p>
            <h2
              style={{ textWrap: 'balance' }}
              className="mt-2 font-display text-2xl font-bold leading-snug text-white sm:text-3xl"
            >
              मुख्य लक्ष्य र कार्यदिशा
            </h2>
            <p className="mt-4 text-xs leading-relaxed text-zinc-400 sm:text-sm">
              {organization.editableStatusNote}
            </p>
          </div>

          <div className="space-y-4 lg:col-span-8">
            {organization.objectives.map((obj) => (
              <article
                key={obj.number}
                className="rounded-xl border border-zinc-800 bg-[#181B20] p-6"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:gap-6">
                  <span className="font-mono text-2xl font-bold text-[#EF4444] tabular-nums shrink-0">
                    {obj.number}.
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-bold text-white">
                      {obj.title}
                    </h3>
                    <p className="mt-2 text-sm leading-[1.75] text-zinc-300">
                      {obj.description}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Activities & Campaigns + Official Contact */}
      <section
        id="org-campaigns"
        className="border-t border-zinc-200 bg-white py-14 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold tracking-wide text-[#B3140A]">
                गतिविधि तथा अभियानहरू
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold text-zinc-950 sm:text-3xl">
                संगठनात्मक अभियान र जनकार्यक्रम
              </h2>
              <p className="mt-2 text-sm text-zinc-600">
                तलका कार्यक्रम विवरणहरू संगठनको वास्तविक कार्यतालिका अनुसार सहजै अद्यावधिक गर्न मिल्ने ढाँचामा छन्।
              </p>

              <div className="mt-6 space-y-4">
                {organization.campaigns.map((camp) => (
                  <article
                    key={camp.id}
                    className="rounded-xl border border-zinc-200 bg-white p-6"
                  >
                    <p className="text-xs font-semibold text-[#B3140A]">
                      {camp.categoryLabel} · सम्पादनयोग्य विवरण
                    </p>
                    <h3 className="mt-1.5 font-display text-lg font-bold text-zinc-950">
                      {camp.title}
                    </h3>
                    <p className="mt-2 text-sm leading-[1.7] text-zinc-600">
                      {camp.summary}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-zinc-100 pt-3 text-xs text-zinc-500">
                      <span>{camp.schedulePlaceholder}</span>
                      <span aria-hidden="true">/</span>
                      <span>{camp.locationPlaceholder}</span>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 sm:p-7">
                <p className="text-xs font-semibold text-[#B3140A]">
                  संगठन सम्पर्क तथा आधिकारिक लिङ्क
                </p>
                <h3 className="mt-1.5 font-display text-xl font-bold text-zinc-950">
                  {organization.name}
                </h3>

                <div className="mt-5 divide-y divide-zinc-200 border-y border-zinc-200 text-sm">
                  <div className="py-3.5">
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500">
                      <MapPin className="h-3.5 w-3.5 text-[#B3140A]" aria-hidden="true" />
                      <span>कार्यालय / समन्वय स्थान</span>
                    </p>
                    <p className="mt-1 font-medium text-zinc-900">
                      {organization.contactPlaceholder.office}
                    </p>
                  </div>
                  <div className="py-3.5">
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500">
                      <Shield className="h-3.5 w-3.5 text-[#B3140A]" aria-hidden="true" />
                      <span>सम्पर्क सचिवालय</span>
                    </p>
                    <p className="mt-1 font-medium text-zinc-900">
                      {organization.contactPlaceholder.coordinator}
                    </p>
                  </div>
                  <div className="py-3.5">
                    <p className="text-xs font-medium text-zinc-500">
                      प्रत्यक्ष सम्पर्क माध्यम
                    </p>
                    <p className="mt-1 font-medium text-zinc-900">
                      {organization.contactPlaceholder.emailOrPhone}
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <a
                    href={safeFacebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="uprf-btn-primary inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#B3140A] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B3140A]"
                  >
                    <span>आधिकारिक Facebook पेज</span>
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Other Constituent Organizations */}
      <section className="border-t border-zinc-200 bg-zinc-50 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-xl font-bold text-zinc-950">
            मोर्चाअन्तर्गतका अन्य संगठनहरू
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {otherOrganizations.map((other) => (
              <article
                key={other.slug}
                className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5"
              >
                <div>
                  <p className="text-xs font-semibold text-[#B3140A]">
                    {other.shortTag}
                  </p>
                  <h3 className="mt-1.5 font-display text-base font-bold leading-snug text-zinc-950">
                    {other.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-600 line-clamp-3">
                    {other.introLead}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onSelectOrganization(other.slug)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-900 hover:text-[#B3140A]"
                  >
                    <span>पृष्ठ हेर्नुहोस्</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <a
                    href={sanitizeSafeUrl(other.facebookUrl, '#top')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#B3140A] hover:underline"
                  >
                    <span>Facebook</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
