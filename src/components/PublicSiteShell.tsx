import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Languages, Lock, Menu, Search, X } from "lucide-react";
import {
  HOMEPAGE_CONTENT,
  type HomepageContentConfig,
} from "../data/homepageContent";
import {
  CONSTITUENT_ORGANIZATIONS,
  type ConstituentOrganization,
  type OrganizationSlug,
} from "../data/organizationsContent";
import {
  DEFAULT_SITE_THEME,
  getPublicThemeCssVars,
  type SiteThemeConfig,
} from "../data/siteTheme";
import { sanitizeSafeUrl } from "../services/cmsMedia";
import type { OrganizationPortalRecord } from "../types/multiTenant";
import { getDisplaySubdomain } from "../services/tenantResolver";
import { usePublicLang } from "./PublicLangContext";
import { BackToTopButton, ScrollProgressBar } from "./ScrollEffects";
import { SocialFollowBar, type SocialLinkItem } from "./SocialFollowBar";
import { PWAInstallButton } from "./PWAInstallButton";

interface PublicSiteShellProps {
  activeOrgSlug: OrganizationSlug | null;
  homepage?: HomepageContentConfig;
  organizations?: ConstituentOrganization[];
  portalOrganizations?: OrganizationPortalRecord[];
  headerSocialLinks?: SocialLinkItem[];
  theme?: SiteThemeConfig;
  onNavigateHomeSection: (sectionId?: string) => void;
  onSelectOrganization: (slug: OrganizationSlug) => void;
  onOpenOrgPortal?: (subdomain: string) => void;
  onOpenStaffAccess: () => void;
  onQuickSearch?: (query: string) => void;
  children: React.ReactNode;
}

type SubnavKey =
  | "navHome"
  | "navAbout"
  | "navLeadership"
  | "navObjectives"
  | "navIdeology"
  | "navNews"
  | "navPublications"
  | "navOrgs"
  | "navCampaigns"
  | "navGallery"
  | "navDirectory"
  | "navEvents"
  | "navDocuments"
  | "navArchive"
  | "navSolidarity"
  | "navContact"
  | "navMembership"
  | "navCalendar";

/** Exact 10 core hub sections required for UPRF Nepal main website */
const SUBNAV_SECTIONS: { id: string; key: SubnavKey }[] = [
  { id: "about", key: "navAbout" },
  { id: "ideology", key: "navIdeology" },
  { id: "public-updates", key: "navNews" },
  { id: "publications", key: "navPublications" },
  { id: "organizations", key: "navOrgs" },
  { id: "archive", key: "navArchive" },
  { id: "gallery", key: "navGallery" },
  { id: "solidarity", key: "navSolidarity" },
  { id: "leadership", key: "navLeadership" },
  { id: "contact", key: "navContact" },
];

const ORG_ACCENTS: Record<
  OrganizationSlug,
  { color: string; background: string; badge: string }
> = {
  "meter-byaj-andolan": {
    color: "#b91c1c",
    background: "#fef2f2",
    badge: "bg-red-100 text-red-700 ring-red-200",
  },
  "bittiya-shoshan-andolan": {
    color: "#1d4ed8",
    background: "#eff6ff",
    badge: "bg-blue-100 text-blue-700 ring-blue-200",
  },
  "bhumi-adhikar-andolan": {
    color: "#15803d",
    background: "#f0fdf4",
    badge: "bg-green-100 text-green-700 ring-green-200",
  },
  "peoples-force-nepal": {
    color: "#7e22ce",
    background: "#faf5ff",
    badge: "bg-purple-100 text-purple-700 ring-purple-200",
  },
};

const ShellInner: React.FC<PublicSiteShellProps> = ({
  homepage,
  organizations,
  portalOrganizations,
  headerSocialLinks,
  theme,
  onNavigateHomeSection,
  onSelectOrganization,
  onOpenOrgPortal,
  onOpenStaffAccess,
  onQuickSearch,
  children,
}) => {
  const { lang, toggleLang, tr } = usePublicLang();

  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;
    header.classList.add("uprf-smart-header");
    header.classList.remove("uprf-header-hidden");
    let lastY = window.scrollY;
    const handleScroll = () => {
      const currentY = window.scrollY;
      const difference = currentY - lastY;
      if (currentY < 90) {
        header.classList.remove("uprf-header-hidden");
      } else if (difference > 8) {
        header.classList.add("uprf-header-hidden");
      } else if (difference < -8) {
        header.classList.remove("uprf-header-hidden");
      }
      lastY = currentY;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      header.classList.remove("uprf-header-hidden", "uprf-smart-header");
    };
  }, []);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopDropdownOpen, setDesktopDropdownOpen] = useState(false);
  const [searchBarOpen, setSearchBarOpen] = useState(false);
  const [headerSearchQuery, setHeaderSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const activeHomepage = homepage ?? HOMEPAGE_CONTENT;
  const activeOrgs =
    organizations && organizations.length > 0
      ? organizations
      : CONSTITUENT_ORGANIZATIONS;
  const activeTheme = theme ?? DEFAULT_SITE_THEME;
  const themeVars = useMemo(
    () => getPublicThemeCssVars(activeTheme),
    [activeTheme]
  );

  const hiddenSet = useMemo(
    () => new Set(activeTheme.hiddenSections ?? []),
    [activeTheme.hiddenSections]
  );
  const visibleSubnav = useMemo(
    () => SUBNAV_SECTIONS.filter((item) => !hiddenSet.has(item.id)),
    [hiddenSet]
  );

  const { organization, navigation, footer } = activeHomepage;
  const logoUrl = sanitizeSafeUrl(
    organization.logoSrc,
    HOMEPAGE_CONTENT.organization.logoSrc
  );

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDesktopDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDesktopDropdownOpen(false);
        setMobileMenuOpen(false);
        setSearchBarOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (searchBarOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchBarOpen]);

  const handleNavSection = (sectionId?: string) => {
    setDesktopDropdownOpen(false);
    setMobileMenuOpen(false);
    setSearchBarOpen(false);
    onNavigateHomeSection(sectionId);
  };

  const handleChooseOrg = (slug: OrganizationSlug) => {
    setDesktopDropdownOpen(false);
    setMobileMenuOpen(false);
    onSelectOrganization(slug);
  };

  const handleDiscreetLogin = () => {
    setDesktopDropdownOpen(false);
    setMobileMenuOpen(false);
    setSearchBarOpen(false);
    onOpenStaffAccess();
  };

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchBarOpen(false);
    setMobileMenuOpen(false);
    if (onQuickSearch) {
      onQuickSearch(headerSearchQuery.trim());
    } else {
      onNavigateHomeSection("public-updates");
    }
  };

  const navAboutLabel = lang === "en" ? tr("navAbout") : navigation.about || tr("navAbout");
  const navOrgsLabel = tr("navOrgs");
  const navContactLabel = lang === "en" ? tr("navContact") : navigation.contact || tr("navContact");

  return (
    <div
      className="uprf-public-site min-h-screen"
      style={themeVars}
      data-btn-style={activeTheme.buttonStyle}
      data-card-style={activeTheme.cardStyle}
      data-spacing={activeTheme.sectionSpacing}
      data-radius={activeTheme.borderRadius}
    >
      <ScrollProgressBar />
      <BackToTopButton />

      <header className="uprf-smart-header">
        {/* Tier 1: Slogan Strip */}
        <div className="uprf-tier-slogan">
          <div className="uprf-tier-slogan-inner">
            <span>{tr("slogan")}</span>
            <span className="uprf-tier-slogan-actions">
              <span className="hidden sm:inline-flex items-center gap-2.5">
                <SocialFollowBar
                  variant="header"
                  lang={lang}
                  links={headerSocialLinks}
                />
                <span
                  className="h-3.5 w-px bg-white/25"
                  aria-hidden="true"
                />
              </span>
              <button
                type="button"
                onClick={toggleLang}
                className="uprf-lang-toggle"
                aria-label={`${tr("langToggleLabel")}: ${lang === "ne" ? "English" : "नेपाली"}`}
              >
                <Languages className="h-3 w-3" aria-hidden="true" />
                <span>{lang === "ne" ? "English" : "नेपाली"}</span>
              </button>
              <button
                type="button"
                onClick={handleDiscreetLogin}
                className="uprf-staff-access-link"
              >
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>{tr("staffAccess")}</span>
              </button>
            </span>
          </div>
        </div>

        {/* Tier 2: Centered Brand Emblem + Nepali & English Title */}
        <div className="uprf-tier-brand">
          <div className="uprf-tier-brand-inner">
            <button
              type="button"
              onClick={() => handleNavSection("top")}
              className="uprf-center-brand-btn"
            >
              <span className="uprf-center-logo-wrap">
                <img src={logoUrl} alt={`${organization.shortMark} Logo`} />
              </span>
              <span className="uprf-center-titles">
                <span className="uprf-center-title-ne">
                  {lang === "en" ? organization.nameEn : organization.nameNe}
                </span>
                <span className="uprf-center-title-en">
                  {lang === "en" ? organization.nameNe : organization.nameEn}
                </span>
              </span>
            </button>
          </div>
        </div>

        {/* Tier 3: Primary Navigation Bar */}
        <div className="uprf-tier-nav">
          <div className="uprf-tier-nav-inner">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => handleNavSection("top")}
                aria-label={tr("navHome")}
                className="shrink-0"
              >
                <img src={logoUrl} alt="" className="uprf-nav-mini-logo" />
              </button>

              <nav
                aria-label="मुख्य नेभिगेसन"
                className="hidden lg:flex uprf-nav-links"
              >
                {!hiddenSet.has("about") && (
                  <button
                    type="button"
                    onClick={() => handleNavSection("about")}
                    className="uprf-nav-link"
                  >
                    {navAboutLabel}
                  </button>
                )}
                {!hiddenSet.has("leadership") && (
                  <button
                    type="button"
                    onClick={() => handleNavSection("leadership")}
                    className="uprf-nav-link"
                  >
                    {tr("navLeadership")}
                  </button>
                )}
                {!hiddenSet.has("public-updates") && (
                  <button
                    type="button"
                    onClick={() => handleNavSection("public-updates")}
                    className="uprf-nav-link"
                  >
                    {tr("navNews")}
                  </button>
                )}

                {/* संगठन Dropdown */}
                <div ref={dropdownRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setDesktopDropdownOpen((prev) => !prev)}
                    className="uprf-nav-link"
                  >
                    <span>{navOrgsLabel}</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                  {desktopDropdownOpen && (
                    <div
                      className="absolute left-0 top-full z-50 mt-1.5 w-[380px] max-w-[calc(100vw-2rem)] rounded-lg border border-gray-300 bg-white p-3 shadow-xl"
                      style={{
                        backgroundColor: "#ffffff",
                        color: "#111827",
                        opacity: 1,
                      }}
                    >
                      <div className="px-3 py-1.5 border-b border-zinc-100">
                        <p className="text-[11px] font-semibold text-zinc-500">
                          {tr("navOrgsHint")}
                        </p>
                      </div>
                      <div className="mt-2 space-y-2">
                        {portalOrganizations && portalOrganizations.length > 0
                          ? portalOrganizations.map((portal) => (
                              <button
                                key={portal.id}
                                type="button"
                                onClick={() => {
                                  setDesktopDropdownOpen(false);
                                  if (onOpenOrgPortal) {
                                    onOpenOrgPortal(portal.subdomain);
                                  } else {
                                    handleChooseOrg(portal.slug);
                                  }
                                }}
                                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-zinc-50 border border-zinc-100"
                              >
                                <span
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white"
                                  style={{ backgroundColor: portal.branding.primaryColor }}
                                >
                                  {portal.branding.initials}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span
                                    className="block truncate text-sm font-bold leading-snug"
                                    style={{ color: portal.branding.primaryColor }}
                                  >
                                    {portal.nameNe}
                                  </span>
                                  <span className="block truncate text-[11px] font-mono text-zinc-500">
                                    {getDisplaySubdomain(portal.subdomain)}
                                  </span>
                                </span>
                              </button>
                            ))
                          : activeOrgs.map((org) => {
                              const color = ORG_ACCENTS[org.slug] ?? {
                                color: "#991b1b",
                                background: "#fef2f2",
                                badge: "bg-red-100 text-red-700 ring-red-200",
                              };
                              const fallbackInitials = (org.name || "स")
                                .trim()
                                .slice(0, 2);
                              return (
                                <button
                                  key={org.slug}
                                  type="button"
                                  onClick={() => handleChooseOrg(org.slug)}
                                  className={`uprf-org-item uprf-org-item-${org.slug} flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-all duration-200`}
                                  style={{
                                    color: color.color,
                                    backgroundColor: color.background,
                                  }}
                                >
                                  <span
                                    className={`uprf-org-badge flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ring-1 ${color.badge}`}
                                  >
                                    {fallbackInitials}
                                  </span>
                                  <span
                                    className="uprf-org-name text-sm font-bold leading-6"
                                    style={{
                                      color: color.color,
                                      display: "block",
                                      opacity: 1,
                                    }}
                                  >
                                    {org.name}
                                    <span className="uprf-org-subtitle">
                                      {org.englishSubtitle}
                                    </span>
                                  </span>
                                </button>
                              );
                            })}
                      </div>
                    </div>
                  )}
                </div>

                {!hiddenSet.has("ideology") && (
                  <button
                    type="button"
                    onClick={() => handleNavSection("ideology")}
                    className="uprf-nav-link"
                  >
                    {tr("navIdeology")}
                  </button>
                )}
                {!hiddenSet.has("publications") && (
                  <button
                    type="button"
                    onClick={() => handleNavSection("publications")}
                    className="uprf-nav-link"
                  >
                    {tr("navPublications")}
                  </button>
                )}
                {!hiddenSet.has("contact") && (
                  <button
                    type="button"
                    onClick={() => handleNavSection("contact")}
                    className="uprf-nav-link"
                  >
                    {navContactLabel}
                  </button>
                )}
              </nav>
            </div>

            <div className="uprf-nav-actions">
              {!hiddenSet.has("membership") && (
                <button
                  type="button"
                  onClick={() => handleNavSection("membership")}
                  className="uprf-nav-outline-btn hidden sm:inline-flex"
                >
                  {tr("navMembership")}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchBarOpen((prev) => !prev)}
                className="uprf-nav-search-btn"
                aria-label={tr("searchButton")}
              >
                <Search className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded border border-white/40 text-white"
                aria-label={mobileMenuOpen ? tr("menuClose") : tr("menuOpen")}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {searchBarOpen && (
            <div className="uprf-tier-searchbar border-t border-white/15 px-4 py-2.5">
              <form
                onSubmit={handleQuickSearchSubmit}
                className="mx-auto flex max-w-2xl items-center gap-2"
              >
                <input
                  ref={searchInputRef}
                  type="search"
                  value={headerSearchQuery}
                  onChange={(e) => setHeaderSearchQuery(e.target.value)}
                  placeholder={tr("searchPlaceholder")}
                  className="uprf-header-search-input h-9 w-full rounded bg-white px-3 text-sm text-zinc-900"
                />
                <button
                  type="submit"
                  className="h-9 shrink-0 rounded bg-zinc-950 px-4 text-xs font-semibold text-white"
                >
                  {tr("searchButton")}
                </button>
              </form>
            </div>
          )}

          {/* Section strip */}
          <nav aria-label="सार्वजनिक खण्डहरू" className="uprf-subnav lg:block">
            <div className="uprf-subnav-inner">
              {visibleSubnav.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavSection(item.id)}
                  className="uprf-subnav-link"
                >
                  {tr(item.key)}
                </button>
              ))}
            </div>
          </nav>
        </div>
      </header>

      {createPortal(
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="uprf-mobile-drawer-layer lg:hidden" style={themeVars}>
              <motion.button
                type="button"
                aria-label={tr("menuClose")}
                className="uprf-mobile-drawer-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.aside
                className="uprf-mobile-drawer"
                aria-label={tr("drawerTitle")}
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="uprf-mobile-drawer-heading">
                  <div>
                    <p className="text-xs font-semibold tracking-widest text-red-200">
                      {tr("drawerKicker")}
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-white">
                      {tr("drawerTitle")}
                    </h2>
                  </div>
                  <button
                    type="button"
                    aria-label={tr("menuClose")}
                    onClick={() => setMobileMenuOpen(false)}
                    className="uprf-mobile-drawer-close"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="uprf-mobile-drawer-lang">
                  <button
                    type="button"
                    onClick={toggleLang}
                    className="uprf-lang-toggle uprf-lang-toggle--drawer"
                  >
                    <Languages className="h-3 w-3" aria-hidden="true" />
                    <span>{lang === "ne" ? "English" : "नेपाली"}</span>
                  </button>
                </div>
                <nav className="uprf-mobile-drawer-links">
                  <button
                    type="button"
                    onClick={() => handleNavSection("top")}
                  >
                    {tr("navHome")}
                  </button>
                  {visibleSubnav.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavSection(item.id)}
                    >
                      {tr(item.key)}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleDiscreetLogin}
                    className="uprf-mobile-drawer-staff"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tr("staffAccess")}</span>
                  </button>
                </nav>
                <div className="border-t border-white/15 px-4 py-4">
                  <SocialFollowBar
                    variant="drawer"
                    lang={lang}
                    links={headerSocialLinks}
                  />
                </div>
                <div className="uprf-mobile-drawer-footer">
                  {tr("drawerFooter")}
                </div>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      <main>{children}</main>

      <footer className="uprf-site-footer border-t-4 bg-[#0B0C0F] text-zinc-300">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-md">
              <div className="flex items-center gap-3.5">
                <img
                  src={logoUrl}
                  alt={organization.shortMark}
                  className="uprf-footer-main-logo"
                />
                <div>
                  <p className="font-display text-base font-bold text-white">
                    {lang === "en" ? tr("footerLine") : organization.nameNe}
                  </p>
                  <p className="text-xs text-zinc-400">{footer.tagline}</p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {activeOrgs.map((org) => {
                  const safeFb = sanitizeSafeUrl(org.facebookUrl, "#top");
                  return (
                    <a
                      key={org.slug}
                      href={safeFb}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="uprf-footer-org-chip"
                      title={org.name}
                    >
                      {org.shortTag}
                    </a>
                  );
                })}
              </div>
            </div>

            <div className="uprf-footer-links">
              {visibleSubnav
                .filter((s) =>
                  [
                    "about",
                    "leadership",
                    "ideology",
                    "publications",
                    "directory",
                    "membership",
                    "contact",
                    "calendar",
                  ].includes(s.id)
                )
                .map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleNavSection(s.id)}
                  >
                    {tr(s.key)}
                  </button>
                ))}
            </div>

            <div className="flex flex-col items-start gap-3">
              <PWAInstallButton lang={lang} />
              <p className="text-xs text-zinc-500">{footer.copyright}</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export const PublicSiteShell: React.FC<PublicSiteShellProps> = ShellInner;
