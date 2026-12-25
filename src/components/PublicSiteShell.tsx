import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, ChevronDown, Languages, Lock, Menu, Search, X } from "lucide-react";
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
  DEFAULT_ORGANIZATIONS,
  DEFAULT_ORG_LOGO_MAP,
} from "../data/defaultPortalRegistry";
import {
  DEFAULT_SITE_THEME,
  getPublicThemeCssVars,
  type SiteThemeConfig,
} from "../data/siteTheme";
import { sanitizeSafeUrl } from "../services/cmsMedia";
import type { OrganizationPortalRecord } from "../types/multiTenant";
import {
  buildPortalUrl,
  isPreviewDeployment,
} from "../services/tenantResolver";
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

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileOrgsOpen, setMobileOrgsOpen] = useState(false);
  const [desktopDropdownOpen, setDesktopDropdownOpen] = useState(false);
  const [searchBarOpen, setSearchBarOpen] = useState(false);
  const [headerSearchQuery, setHeaderSearchQuery] = useState("");
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});
  const navAreaRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const isPreview = isPreviewDeployment();
  const activeHomepage = homepage ?? HOMEPAGE_CONTENT;
  const activeOrgs =
    organizations && organizations.length > 0
      ? organizations
      : CONSTITUENT_ORGANIZATIONS;
  const portalList = useMemo(
    () =>
      portalOrganizations && portalOrganizations.length > 0
        ? portalOrganizations
        : DEFAULT_ORGANIZATIONS,
    [portalOrganizations]
  );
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
        navAreaRef.current &&
        !navAreaRef.current.contains(e.target as Node)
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

  const handleOpenSubdomain = (
    e: React.MouseEvent<HTMLAnchorElement>,
    portal: OrganizationPortalRecord
  ) => {
    setDesktopDropdownOpen(false);
    setMobileMenuOpen(false);
    setMobileOrgsOpen(false);
    if (isPreview) {
      e.preventDefault();
      if (onOpenOrgPortal) {
        onOpenOrgPortal(portal.subdomain);
      } else {
        handleChooseOrg(portal.slug);
      }
    }
  };

  const getPortalLogoSrc = (portal: OrganizationPortalRecord): string => {
    if (failedLogos[portal.id]) return "";
    const candidate =
      portal.branding.logoUrl || DEFAULT_ORG_LOGO_MAP[portal.slug] || "";
    return sanitizeSafeUrl(candidate, "");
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

        {/* Tier 2: Heading Banner Image + Centered Brand Emblem & Title */}
        <div className="uprf-tier-brand">
          <img
            src="/assets/aistudio/Gemini_Generated_Image__1__87b4092a.jpeg"
            alt=""
            aria-hidden="true"
            className="uprf-tier-brand-bg"
          />
          <div className="uprf-tier-brand-scrim" aria-hidden="true" />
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
        <div ref={navAreaRef} className="uprf-tier-nav relative">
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

                {/* जनसंगठनहरू Subdomain Panel Toggle */}
                <button
                  type="button"
                  onClick={() => setDesktopDropdownOpen((prev) => !prev)}
                  aria-expanded={desktopDropdownOpen}
                  aria-controls="uprf-orgs-mega-panel"
                  className={`uprf-nav-link ${desktopDropdownOpen ? "is-active" : ""}`}
                >
                  <span>{navOrgsLabel}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      desktopDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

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
              {visibleSubnav.map((item) =>
                item.id === "organizations" ? (
                  <button
                    key={item.id}
                    type="button"
                    aria-expanded={desktopDropdownOpen}
                    aria-controls="uprf-orgs-mega-panel"
                    onClick={() => setDesktopDropdownOpen((prev) => !prev)}
                    className={`uprf-subnav-link inline-flex items-center gap-1 ${
                      desktopDropdownOpen ? "!text-yellow-300 !border-b-yellow-300 bg-black/20" : ""
                    }`}
                  >
                    <span>{tr(item.key)}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        desktopDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavSection(item.id)}
                    className="uprf-subnav-link"
                  >
                    {tr(item.key)}
                  </button>
                )
              )}
            </div>
          </nav>

          {/* 4-in-a-row Subdomain Portal Panel anchored below navigation bar */}
          <AnimatePresence>
            {desktopDropdownOpen && (
              <motion.div
                id="uprf-orgs-mega-panel"
                role="region"
                aria-label={tr("navOrgsHint")}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="absolute left-0 right-0 top-full z-[70] border-b border-zinc-200 bg-white text-zinc-900 shadow-2xl"
              >
                <div className="mx-auto max-w-[1240px] px-4 py-4 sm:px-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-2.5">
                    <div>
                      <p className="text-xs font-bold text-zinc-900">
                        {lang === "en"
                          ? "Affiliated Organization Subdomain Portals"
                          : "आबद्ध जनसंगठनका अलग Subdomain पोर्टलहरू"}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {lang === "en"
                          ? "Select any organization below to open its dedicated portal path."
                          : "आफ्नो लोगो र छुट्टै ठेगानासहितको पोर्टल खोल्न तलको जनसंगठनमा क्लिक गर्नुहोस्।"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleNavSection("organizations")}
                        className="rounded-md border border-zinc-200 px-2.5 py-1 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950 cursor-pointer"
                      >
                        {lang === "en" ? "View section →" : "सबै परिचय हेर्नुहोस् →"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDesktopDropdownOpen(false)}
                        aria-label={tr("menuClose")}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {portalList.map((portal) => {
                      const logoSrc = getPortalLogoSrc(portal);
                      const accent = portal.branding.primaryColor || "#991b1b";
                      return (
                        <a
                          key={portal.id}
                          href={buildPortalUrl(portal.subdomain, "/")}
                          onClick={(e) => handleOpenSubdomain(e, portal)}
                          className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-zinc-200 bg-white p-3.5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2"
                          style={{
                            borderTopWidth: "3px",
                            borderTopColor: accent,
                          }}
                        >
                          <div className="flex items-start gap-3">
                            <span
                              className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 text-xs font-extrabold shadow-xs ring-2"
                              style={{
                                color: accent,
                                borderColor: accent,
                                ["--tw-ring-color" as string]: `${accent}33`,
                              }}
                            >
                              {logoSrc ? (
                                <img
                                  src={logoSrc}
                                  alt={`${portal.nameNe} logo`}
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setFailedLogos((prev) => ({
                                      ...prev,
                                      [portal.id]: true,
                                    }))
                                  }
                                  className="h-full w-full rounded-full object-cover"
                                />
                              ) : (
                                portal.branding.initials
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <span
                                className="block text-sm font-bold leading-snug line-clamp-2 group-hover:underline"
                                style={{ color: accent }}
                              >
                                {lang === "en" && portal.nameEn
                                  ? portal.nameEn
                                  : portal.nameNe}
                              </span>
                              <span className="mt-0.5 block truncate text-[11px] font-medium text-zinc-500">
                                {lang === "en" ? portal.nameNe : portal.shortTag}
                              </span>
                            </div>
                          </div>
                          <div className="mt-3 flex items-center justify-end border-t border-zinc-100 pt-2">
                            <span
                              className="inline-flex items-center gap-1 text-[11px] font-semibold transition-transform duration-200 group-hover:translate-x-0.5"
                              style={{ color: accent }}
                            >
                              <span>{lang === "en" ? "Open portal" : "पोर्टल खोल्नुहोस्"}</span>
                              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            </span>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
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
                  {visibleSubnav.map((item) =>
                    item.id === "organizations" ? (
                      <div key={item.id} className="w-full">
                        <button
                          type="button"
                          aria-expanded={mobileOrgsOpen}
                          onClick={() => setMobileOrgsOpen((prev) => !prev)}
                          className="flex w-full items-center justify-between"
                        >
                          <span>{tr(item.key)}</span>
                          <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${
                              mobileOrgsOpen ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        {mobileOrgsOpen && (
                          <div className="mt-1 mb-2 space-y-1.5 rounded-lg bg-black/25 p-2">
                            {portalList.map((portal) => {
                              const logoSrc = getPortalLogoSrc(portal);
                              const accent = portal.branding.primaryColor || "#ffffff";
                              return (
                                <a
                                  key={portal.id}
                                  href={buildPortalUrl(portal.subdomain, "/")}
                                  onClick={(e) => handleOpenSubdomain(e, portal)}
                                  className="flex items-center gap-2.5 rounded-lg bg-white/95 px-2.5 py-2 text-left text-zinc-900 shadow-xs"
                                >
                                  <span
                                    className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 text-[10px] font-bold ring-1 ring-zinc-200"
                                    style={{ color: accent }}
                                  >
                                    {logoSrc ? (
                                      <img
                                        src={logoSrc}
                                        alt=""
                                        referrerPolicy="no-referrer"
                                        onError={() =>
                                          setFailedLogos((prev) => ({
                                            ...prev,
                                            [portal.id]: true,
                                          }))
                                        }
                                        className="h-full w-full rounded-full object-cover"
                                      />
                                    ) : (
                                      portal.branding.initials
                                    )}
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span
                                      className="block truncate text-xs font-bold"
                                      style={{ color: accent }}
                                    >
                                      {lang === "en" && portal.nameEn
                                        ? portal.nameEn
                                        : portal.nameNe}
                                    </span>
                                  </span>
                                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                                </a>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ) : (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavSection(item.id)}
                      >
                        {tr(item.key)}
                      </button>
                    )
                  )}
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
