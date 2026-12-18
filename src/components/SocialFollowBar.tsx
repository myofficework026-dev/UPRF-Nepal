import React from 'react';
import { sanitizeSafeUrl } from '../services/cmsMedia';

/* ============================================================================
 *  EASY-TO-EDIT SOCIAL MEDIA LINKS
 *  Paste your official UPRF Nepal profile URLs below.
 * ========================================================================== */
export interface SocialLinkItem {
  id: 'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'x';
  name: string;
  url: string;
  /** Brand color shown when hovering the icon on its warm off-white hover plate */
  hoverColor: string;
  enabled?: boolean;
}

export const socialLinks: SocialLinkItem[] = [
  {
    id: 'facebook',
    name: 'Facebook',
    url: 'https://www.facebook.com/UPRFNepalOfficial',
    hoverColor: '#1877F2',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    url: 'https://www.instagram.com/uprfnepal',
    hoverColor: '#E1306C',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    url: 'https://www.tiktok.com/@uprfnepal',
    hoverColor: '#111317',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    url: 'https://www.youtube.com/@uprfnepal',
    hoverColor: '#DC2626',
  },
  {
    id: 'x',
    name: 'X (Twitter)',
    url: 'https://x.com/uprfnepal',
    hoverColor: '#111317',
  },
];

function renderSocialIcon(id: SocialLinkItem['id'], className: string) {
  switch (id) {
    case 'facebook':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
          aria-hidden="true"
        >
          <path d="M13.5 21v-7.6h2.55l.38-2.96H13.5V8.55c0-.86.24-1.44 1.47-1.44h1.57V4.46c-.27-.04-1.2-.12-2.29-.12-2.27 0-3.82 1.38-3.82 3.92v2.18H7.87v2.96h2.56V21h3.07Z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <rect width="18" height="18" x="3" y="3" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
          aria-hidden="true"
        >
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.3 0 .59.05.86.13V8.97a6.34 6.34 0 0 0-.86-.06A6.33 6.33 0 0 0 3.16 15.2a6.33 6.33 0 0 0 6.33 6.33 6.33 6.33 0 0 0 6.34-6.33V8.69a8.18 8.18 0 0 0 4.76 1.52V6.76c-.34 0-.67-.03-1-.07Z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
          aria-hidden="true"
        >
          <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.94C17.93 4.8 12 4.8 12 4.8s-5.93 0-7.64.45a2.75 2.75 0 0 0-1.94 1.94A28.7 28.7 0 0 0 2 12a28.7 28.7 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.94c1.71.45 7.64.45 7.64.45s5.93 0 7.64-.45a2.75 2.75 0 0 0 1.94-1.94A28.7 28.7 0 0 0 22 12a28.7 28.7 0 0 0-.42-4.81ZM10 15.1V8.9L15.4 12 10 15.1Z" />
        </svg>
      );
    case 'x':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
          aria-hidden="true"
        >
          <path d="M18.24 3H21.5l-7.12 8.14L22.75 21h-6.56l-5.14-6.72L5.17 21H1.9l7.61-8.7L1.5 3h6.72l4.64 6.13L18.24 3Zm-1.15 16.14h1.81L7.23 4.77H5.29l11.8 14.37Z" />
        </svg>
      );
  }
}

export interface SocialFollowBarProps {
  links?: SocialLinkItem[];
  variant?: 'header' | 'drawer';
  lang?: 'en' | 'ne';
}

export const SocialFollowBar: React.FC<SocialFollowBarProps> = ({
  links = socialLinks,
  variant = 'header',
  lang = 'en',
}) => {
  const activeLinks = links
    .map((item) => ({
      ...item,
      safeUrl: sanitizeSafeUrl(item.url, ''),
    }))
    .filter((item) => item.enabled !== false && Boolean(item.safeUrl));
  if (activeLinks.length === 0) return null;

  const isDrawer = variant === 'drawer';
  const labelText = lang === 'ne' ? 'हामीलाई पछ्याउनुहोस्:' : 'Follow Us:';

  return (
    <div
      className={
        isDrawer
          ? 'flex flex-col gap-2.5'
          : 'inline-flex items-center gap-2'
      }
      aria-label="UPRF Nepal social media links"
    >
      <span
        className={
          isDrawer
            ? 'text-[11px] font-bold uppercase tracking-[0.14em] text-red-100/90'
            : 'hidden md:inline text-[11px] font-semibold tracking-wide text-white/85 whitespace-nowrap'
        }
      >
        {labelText}
      </span>

      <div className={isDrawer ? 'flex flex-wrap items-center gap-2' : 'flex items-center gap-1'}>
        {activeLinks.map((item) => (
          <a
            key={item.id}
            href={item.safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${item.name} — UPRF Nepal`}
            className={`group relative inline-flex items-center justify-center rounded-md transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fde047] ${
              isDrawer
                ? 'h-9 w-9 border border-white/20 bg-white/10 text-white hover:-translate-y-0.5 hover:scale-105 hover:border-[#FAF8F5] hover:bg-[#FAF8F5]'
                : 'h-7 w-7 text-white/90 hover:-translate-y-0.5 hover:scale-110 hover:bg-[#FAF8F5] hover:shadow-xs'
            }`}
            style={
              {
                '--uprf-social-hover': item.hoverColor,
              } as React.CSSProperties
            }
          >
            <span className="transition-colors duration-200 group-hover:text-[color:var(--uprf-social-hover)] group-focus-visible:text-[color:var(--uprf-social-hover)]">
              {renderSocialIcon(
                item.id,
                isDrawer ? 'h-4 w-4' : 'h-3.5 w-3.5'
              )}
            </span>

            {/* Soft tooltip showing platform name */}
            <span
              role="tooltip"
              className={`pointer-events-none absolute left-1/2 z-[80] -translate-x-1/2 whitespace-nowrap rounded-md border border-white/15 bg-[#111317] px-2 py-1 text-[10px] font-semibold tracking-wide text-[#FAF8F5] opacity-0 shadow-lg transition-all duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 ${
                isDrawer
                  ? 'bottom-full mb-2 translate-y-1 group-hover:translate-y-0 group-focus-visible:translate-y-0'
                  : 'top-full mt-2 -translate-y-1 group-hover:translate-y-0 group-focus-visible:translate-y-0'
              }`}
            >
              {item.name}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
};

export default SocialFollowBar;
