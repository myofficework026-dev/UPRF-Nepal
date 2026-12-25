import React from 'react';
import type { OrganizationPortalRecord } from '../../types/multiTenant';
import {
  buildPortalUrl,
  isPreviewDeployment,
} from '../../services/tenantResolver';
import { sanitizeSafeUrl } from '../../services/cmsMedia';

interface Props {
  organizations: OrganizationPortalRecord[];
  activeMode: 'hub' | 'org' | 'cms';
  activeSubdomain?: string | null;
  onSelectHub: () => void;
  onSelectOrg: (subdomain: string) => void;
}

const SHORT_LABEL_MAP: Record<string, string> = {
  meterbyaj: 'मिटरब्याज आन्दोलन',
  bittiya: 'वित्तीय न्याय',
  bhumi: 'भूमि अधिकार',
  peoplesforce: 'Peoples Force',
};

function getShortPortalLabel(org: OrganizationPortalRecord): string {
  const mapped = SHORT_LABEL_MAP[org.subdomain.toLowerCase()];
  if (mapped) return mapped;
  return org.shortTag || org.nameNe;
}

/**
 * Official multi-portal navigation bar connecting the main UPRF Nepal hub
 * with every affiliated organization subdomain portal, each showing its own
 * distinct emblem logo. Works with real subdomain URLs in production and
 * seamless SPA switching on preview/local hosts.
 */
export const PreviewPortalSwitcher: React.FC<Props> = ({
  organizations,
  activeMode,
  activeSubdomain,
  onSelectHub,
  onSelectOrg,
}) => {
  const isPreview = isPreviewDeployment();
  const hubActive = activeMode === 'hub';

  return (
    <nav
      className="bg-stone-950 text-stone-100 border-b border-white/10 relative z-[65]"
      aria-label="UPRF नेपाल तथा आबद्ध जनसंगठन पोर्टल नेभिगेसन"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-stretch gap-1 overflow-x-auto no-scrollbar py-1">
          <a
            href={buildPortalUrl('hub', '/')}
            onClick={(e) => {
              if (isPreview) {
                e.preventDefault();
                onSelectHub();
              }
            }}
            aria-current={hubActive ? 'page' : undefined}
            className={`group relative inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              hubActive
                ? 'bg-red-800/90 text-white'
                : 'text-stone-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <span className="h-6 w-6 rounded-full bg-white p-0.5 flex items-center justify-center overflow-hidden shrink-0 ring-1 ring-white/25">
              <img
                src="/images/uprf-nepal-logo.png"
                alt=""
                className="h-full w-full object-contain"
              />
            </span>
            <span>UPRF नेपाल</span>
            {hubActive && (
              <span
                className="absolute left-3 right-3 -bottom-1 h-0.5 rounded-full bg-amber-300"
                aria-hidden="true"
              />
            )}
          </a>

          <span
            className="my-2 w-px bg-white/15 shrink-0 mx-0.5"
            aria-hidden="true"
          />

          {organizations.map((org) => {
            const isCurrent =
              activeMode === 'org' &&
              activeSubdomain?.toLowerCase() === org.subdomain.toLowerCase();
            const safeLogo = sanitizeSafeUrl(org.branding.logoUrl, '');

            return (
              <a
                key={org.id}
                href={buildPortalUrl(org.subdomain, '/')}
                onClick={(e) => {
                  if (isPreview) {
                    e.preventDefault();
                    onSelectOrg(org.subdomain);
                  }
                }}
                aria-current={isCurrent ? 'page' : undefined}
                title={`${org.nameNe} (${org.subdomain}.uprfnepal.org)`}
                className={`group relative inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isCurrent
                    ? 'text-white'
                    : 'text-stone-300 hover:text-white hover:bg-white/10'
                }`}
                style={
                  isCurrent
                    ? { backgroundColor: org.branding.primaryColor }
                    : undefined
                }
              >
                <span
                  className="h-6 w-6 rounded-full bg-white p-0.5 flex items-center justify-center overflow-hidden shrink-0 ring-1 ring-white/30 text-[10px] font-bold"
                  style={{ color: org.branding.primaryColor }}
                >
                  {safeLogo ? (
                    <img
                      src={safeLogo}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    org.branding.initials
                  )}
                </span>
                <span>{getShortPortalLabel(org)}</span>
                {isCurrent && (
                  <span
                    className="absolute left-3 right-3 -bottom-1 h-0.5 rounded-full bg-white"
                    aria-hidden="true"
                  />
                )}
              </a>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
