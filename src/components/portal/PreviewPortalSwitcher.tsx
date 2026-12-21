import React from 'react';
import { Globe, Layers, Lock } from 'lucide-react';
import type { OrganizationPortalRecord } from '../../types/multiTenant';
import { getDisplaySubdomain, isPreviewDeployment } from '../../services/tenantResolver';

interface Props {
  organizations: OrganizationPortalRecord[];
  activeMode: 'hub' | 'org' | 'cms';
  activeSubdomain?: string | null;
  onSelectHub: () => void;
  onSelectOrg: (subdomain: string) => void;
  onSelectCms: () => void;
}

/**
 * Shown only on preview/dev hosts (localhost, *.run.app, *.web.app)
 * so admins can test all real subdomain portals before connecting DNS.
 * Hidden automatically once running on uprfnepal.org or *.uprfnepal.org.
 */
export const PreviewPortalSwitcher: React.FC<Props> = ({
  organizations,
  activeMode,
  activeSubdomain,
  onSelectHub,
  onSelectOrg,
  onSelectCms,
}) => {
  if (!isPreviewDeployment()) return null;

  return (
    <div
      className="bg-stone-950 text-stone-200 border-b border-stone-800"
      aria-label="पोर्टल प्रिव्यू स्विचर"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-400 whitespace-nowrap shrink-0 pr-2 border-r border-stone-800">
          <Layers className="w-3.5 h-3.5 text-amber-400" />
          पोर्टल प्रिव्यू:
        </span>

        <button
          type="button"
          onClick={onSelectHub}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            activeMode === 'hub'
              ? 'bg-red-700 text-white'
              : 'text-stone-300 hover:text-white hover:bg-stone-800'
          }`}
        >
          <Globe className="w-3 h-3" />
          uprfnepal.org
        </button>

        {organizations.map((org) => {
          const isCurrent = activeMode === 'org' && activeSubdomain === org.subdomain;
          return (
            <button
              key={org.id}
              type="button"
              onClick={() => onSelectOrg(org.subdomain)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isCurrent
                  ? 'text-white'
                  : 'text-stone-300 hover:text-white hover:bg-stone-800'
              }`}
              style={isCurrent ? { backgroundColor: org.branding.primaryColor } : undefined}
              title={org.nameNe}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: isCurrent ? '#ffffff' : org.branding.primaryColor }}
                aria-hidden="true"
              />
              {getDisplaySubdomain(org.subdomain).replace('.uprfnepal.org', '')}
            </button>
          );
        })}

        <button
          type="button"
          onClick={onSelectCms}
          className={`ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            activeMode === 'cms'
              ? 'bg-amber-600 text-white'
              : 'text-stone-300 hover:text-white hover:bg-stone-800'
          }`}
        >
          <Lock className="w-3 h-3" />
          CMS
        </button>
      </div>
    </div>
  );
};
