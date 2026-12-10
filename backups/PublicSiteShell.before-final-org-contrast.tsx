import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Lock, Menu, Search, X } from "lucide-react";
import { HOMEPAGE_CONTENT } from "../data/homepageContent";
import {
  CONSTITUENT_ORGANIZATIONS,
  type OrganizationSlug,
} from "../data/organizationsContent";

interface PublicSiteShellProps {
  activeOrgSlug: OrganizationSlug | null;
  onNavigateHomeSection: (sectionId?: string) => void;
  onSelectOrganization: (slug: OrganizationSlug) => void;
  onOpenStaffAccess: () => void;
  children: React.ReactNode;
}

export const PublicSiteShell: React.FC<PublicSiteShellProps> = ({
  activeOrgSlug,
  onNavigateHomeSection,
  onSelectOrganization,
  onOpenStaffAccess,
  children,
}) => {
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
  const [mobileOrgAccordionOpen, setMobileOrgAccordionOpen] = useState(false);
  const [searchBarOpen, setSearchBarOpen] = useState(false);
  const [headerSearchQuery, setHeaderSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const { organization, footer } = HOMEPAGE_CONTENT;

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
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

  const handleNavSection = (sectionId?: string) => {
    setDesktopDropdownOpen(false);
    setMobileMenuOpen(false);
    onNavigateHomeSection(sectionId);
  };

  const handleChooseOrg = (slug: OrganizationSlug) => {
    setDesktopDropdownOpen(false);
    setMobileOrgAccordionOpen(false);
    setMobileMenuOpen(false);
    onSelectOrganization(slug);
  };

  const handleDiscreetLogin = () => {
    setDesktopDropdownOpen(false);
    setMobileMenuOpen(false);
    onOpenStaffAccess();
  };

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchBarOpen(false);
    setMobileMenuOpen(false);
    onNavigateHomeSection("public-updates");
  };

  return (
    <div className="min-h-screen bg-white text-zinc-900">
      <header className="uprf-smart-header">
        {/* Tier 1: Slogan Strip */}
        <div className="uprf-tier-slogan">
          <div className="uprf-tier-slogan-inner">
            <span>जनअधिकार, सामाजिक न्याय र श्रमजीवी वर्गको मुक्ति।</span>
            <button
              type="button"
              onClick={handleDiscreetLogin}
              className="hidden sm:inline-flex items-center gap-1 text-[11px] text-white/85 hover:text-white"
            >
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>आन्तरिक प्रवेश</span>
            </button>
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
                <img src="/images/uprf-nepal-logo.png" alt="UPRF Nepal Logo" />
              </span>
              <span className="uprf-center-titles">
                <span className="uprf-center-title-ne">{organization.nameNe}</span>
                <span className="uprf-center-title-en">{organization.nameEn}</span>
              </span>
            </button>
          </div>
        </div>

        {/* Tier 3: Crimson Navigation Bar */}
        <div className="uprf-tier-nav">
          <div className="uprf-tier-nav-inner">
            <div className="flex items-center gap-3 min-w-0">
              <button type="button" onClick={() => handleNavSection("top")} aria-label="गृहपृष्ठ" className="shrink-0">
                <img src="/images/uprf-nepal-logo.png" alt="" className="uprf-nav-mini-logo" />
              </button>

              <nav aria-label="मुख्य नेभिगेसन" className="hidden lg:flex uprf-nav-links">
                <button type="button" onClick={() => handleNavSection("about")} className="uprf-nav-link">
                  हाम्रो बारेमा
                </button>
                <button type="button" onClick={() => handleNavSection("public-updates")} className="uprf-nav-link">
                  गतिविधि
                </button>

                {/* संगठन Dropdown */}
                <div ref={dropdownRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setDesktopDropdownOpen((prev) => !prev)}
                    className="uprf-nav-link"
                  >
                    <span>संगठन</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                  {desktopDropdownOpen && (
                    <div className="absolute left-0 top-full z-50 mt-1.5 w-[380px] max-w-[calc(100vw-2rem)] rounded-lg border border-gray-300 bg-white p-3 shadow-xl"
                      style={{ backgroundColor: "#ffffff", color: "#111827", opacity: 1 }} >
                      <div className="px-3 py-1.5 border-b border-zinc-100">
                        <p className="text-[11px] font-semibold text-zinc-500">सम्बद्ध चार जनसंगठनहरू</p>
                      </div>
                      <div className="mt-2 space-y-2">
                        {CONSTITUENT_ORGANIZATIONS.map((org) => {
                          const colors = {
                            "meter-byaj-andolan": {
                              badge: "bg-red-100 text-red-700 ring-red-200",
                              name: "text-red-700",
                              hover: "hover:bg-red-50"
                            },
                            "bittiya-shoshan-andolan": {
                              badge: "bg-blue-100 text-blue-700 ring-blue-200",
                              name: "text-blue-700",
                              hover: "hover:bg-blue-50"
                            },
                            "bhumi-adhikar-andolan": {
                              badge: "bg-green-100 text-green-700 ring-green-200",
                              name: "text-green-700",
                              hover: "hover:bg-green-50"
                            },
                            "peoples-force-nepal": {
                              badge: "bg-purple-100 text-purple-700 ring-purple-200",
                              name: "text-purple-700",
                              hover: "hover:bg-purple-50"
                            }
                          };
                          const color = colors[org.slug];

                          return (
                            <button
                              key={org.slug}
                              type="button"
                              onClick={() => handleChooseOrg(org.slug)}
                              className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-all duration-200"
                              style={{
                                color: org.slug === "meter-byaj-andolan" ? "#b91c1c" :
                                  org.slug === "bittiya-shoshan-andolan" ? "#1d4ed8" :
                                  org.slug === "bhumi-adhikar-andolan" ? "#15803d" : "#7e22ce",
                                backgroundColor: org.slug === "meter-byaj-andolan" ? "#fef2f2" :
                                  org.slug === "bittiya-shoshan-andolan" ? "#eff6ff" :
                                  org.slug === "bhumi-adhikar-andolan" ? "#f0fdf4" : "#faf5ff"
                              }}
                            >
                              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ring-1 ${color.badge}`}>
                                {org.slug === "meter-byaj-andolan" ? "मि" :
                                 org.slug === "bittiya-shoshan-andolan" ? "वि" :
                                 org.slug === "bhumi-adhikar-andolan" ? "भू" : "PF"}
                              </span>
                              <span
                                className="text-sm font-bold leading-6"
                                style={{
                                  color: org.slug === "meter-byaj-andolan" ? "#b91c1c" :
                                    org.slug === "bittiya-shoshan-andolan" ? "#1d4ed8" :
                                    org.slug === "bhumi-adhikar-andolan" ? "#15803d" : "#7e22ce",
                                  display: "block",
                                  opacity: 1
                                }}
                              >
                                {org.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <button type="button" onClick={() => handleNavSection("objectives")} className="uprf-nav-link">
                  विचार र सिद्धान्त
                </button>
                <button type="button" onClick={() => handleNavSection("public-pages")} className="uprf-nav-link">
                  दस्तावेज
                </button>
                <button type="button" onClick={() => handleNavSection("contact")} className="uprf-nav-link">
                  सम्पर्क
                </button>
              </nav>
            </div>

            <div className="uprf-nav-actions">
              <button type="button" onClick={() => handleNavSection("contact")} className="uprf-nav-outline-btn hidden sm:inline-flex">
                सदस्यता समन्वय
              </button>
              <button type="button" onClick={() => setSearchBarOpen((prev) => !prev)} className="uprf-nav-search-btn">
                <Search className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded border border-white/40 text-white"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {searchBarOpen && (
            <div className="border-t border-white/15 bg-[#8f0000] px-4 py-2.5">
              <form onSubmit={handleQuickSearchSubmit} className="mx-auto flex max-w-2xl items-center gap-2">
                <input
                  type="search"
                  value={headerSearchQuery}
                  onChange={(e) => setHeaderSearchQuery(e.target.value)}
                  placeholder="समाचार वा दस्तावेज खोज्नुहोस्..."
                  className="h-9 w-full rounded bg-white px-3 text-sm text-zinc-900"
                  autoFocus
                />
                <button type="submit" className="h-9 rounded bg-zinc-950 px-4 text-xs font-semibold text-white">
                  खोज्नुहोस्
                </button>
              </form>
            </div>
          )}
        </div>

        {mobileMenuOpen && (
          <div className="uprf-mobile-drawer-layer lg:hidden">
            <button
              type="button"
              aria-label="मेनु बन्द गर्नुहोस्"
              className="uprf-mobile-drawer-overlay"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="uprf-mobile-drawer" aria-label="मुख्य नेभिगेसन">
              <div className="uprf-mobile-drawer-heading">
                <div>
                  <p className="text-xs font-semibold tracking-widest text-red-200">UPRF NEPAL</p>
                  <h2 className="mt-1 text-lg font-bold text-white">मुख्य मेनु</h2>
                </div>
                <button
                  type="button"
                  aria-label="मेनु बन्द गर्नुहोस्"
                  onClick={() => setMobileMenuOpen(false)}
                  className="uprf-mobile-drawer-close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="uprf-mobile-drawer-links">
                <button type="button" onClick={() => { handleNavSection("top"); setMobileMenuOpen(false); }}>गृहपृष्ठ</button>
                <button type="button" onClick={() => { handleNavSection("about"); setMobileMenuOpen(false); }}>हाम्रो बारेमा</button>
                <button type="button" onClick={() => { handleNavSection("public-updates"); setMobileMenuOpen(false); }}>समाचार तथा गतिविधि</button>
                <button type="button" onClick={() => { handleNavSection("objectives"); setMobileMenuOpen(false); }}>विचार र सिद्धान्त</button>
                <button type="button" onClick={() => { handleNavSection("public-pages"); setMobileMenuOpen(false); }}>दस्तावेज</button>
                <button type="button" onClick={() => { handleNavSection("contact"); setMobileMenuOpen(false); }}>सम्पर्क</button>
              </nav>
              <div className="uprf-mobile-drawer-footer">
                जनअधिकार · एकता · मुक्ति
              </div>
            </aside>
          </div>
        )}
      </header>

      <main>{children}</main>

      <footer className="border-t-4 border-[#c20000] bg-[#0B0C0F] text-zinc-300">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3.5">
              <img src="/images/uprf-nepal-logo.png" alt="UPRF Nepal" className="uprf-footer-main-logo" />
              <div>
                <p className="font-display text-base font-bold text-white">संयुक्त जनअधिकार मोर्चा, नेपाल — जनअधिकार · एकता · मुक्ति</p>
                <p className="text-xs text-zinc-400">{footer.tagline}</p>
              </div>
            </div>
            <p className="text-xs text-zinc-500">{footer.copyright}</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
