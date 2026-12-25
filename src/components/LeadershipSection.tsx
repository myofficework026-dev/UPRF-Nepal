import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Search,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PROVINCE_ORDER, type LeaderProfile } from '../data/publicContent';
import { sanitizeSafeUrl } from '../services/cmsMedia';
import { usePublicLang } from './PublicLangContext';

interface LeadershipSectionProps {
  leaders: LeaderProfile[];
}

function getLeaderInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'UP';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`;
}

export const LeadershipSection: React.FC<LeadershipSectionProps> = ({
  leaders,
}) => {
  const { tr, trVar } = usePublicLang();
  const prefersReducedMotion = useReducedMotion();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCommittee, setSelectedCommittee] = useState('all');
  const [selectedProvince, setSelectedProvince] = useState('all');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [activeLeader, setActiveLeader] = useState<LeaderProfile | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);

  const committees = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    leaders.forEach((leader) => {
      const value = leader.committee.trim();
      if (value && !seen.has(value)) {
        seen.add(value);
        list.push(value);
      }
    });
    return list;
  }, [leaders]);

  const activeProvinces = useMemo(
    () =>
      PROVINCE_ORDER.filter((province) =>
        leaders.some((leader) => leader.province === province)
      ),
    [leaders]
  );

  const hasFeatured = useMemo(
    () => leaders.some((leader) => leader.featured),
    [leaders]
  );

  const filteredLeaders = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase();
    return leaders.filter((leader) => {
      if (featuredOnly && !leader.featured) return false;
      if (
        selectedCommittee !== 'all' &&
        leader.committee.trim() !== selectedCommittee
      ) {
        return false;
      }
      if (selectedProvince !== 'all' && leader.province !== selectedProvince) {
        return false;
      }
      if (!q) return true;
      return [
        leader.name,
        leader.nameEn,
        leader.role,
        leader.committee,
        leader.district,
        leader.province,
        leader.bio,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLocaleLowerCase().includes(q));
    });
  }, [leaders, searchQuery, selectedCommittee, selectedProvince, featuredOnly]);

  const activeIndex = useMemo(() => {
    if (!activeLeader) return -1;
    return filteredLeaders.findIndex((item) => item.id === activeLeader.id);
  }, [activeLeader, filteredLeaders]);

  const stepLeader = useCallback(
    (direction: -1 | 1) => {
      if (filteredLeaders.length <= 1 || activeIndex === -1) return;
      const nextIndex =
        (activeIndex + direction + filteredLeaders.length) %
        filteredLeaders.length;
      setActiveLeader(filteredLeaders[nextIndex]);
      setCopiedPhone(null);
    },
    [activeIndex, filteredLeaders]
  );

  useEffect(() => {
    if (!activeLeader) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveLeader(null);
      } else if (e.key === 'ArrowLeft') {
        stepLeader(-1);
      } else if (e.key === 'ArrowRight') {
        stepLeader(1);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeLeader, stepLeader]);

  const openProfile = (leader: LeaderProfile) => {
    setCopiedPhone(null);
    setActiveLeader(leader);
  };

  const handleCopyPhone = async (phone: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(phone);
      }
      setCopiedPhone(phone);
      window.setTimeout(() => {
        setCopiedPhone((current) => (current === phone ? null : current));
      }, 2200);
    } catch {
      // Clipboard unavailable in this context; tel: link remains active.
    }
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedCommittee !== 'all' ||
    selectedProvince !== 'all' ||
    featuredOnly;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCommittee('all');
    setSelectedProvince('all');
    setFeaturedOnly(false);
  };

  const activeSocial = activeLeader?.socialUrl
    ? sanitizeSafeUrl(activeLeader.socialUrl, '')
    : '';
  const activeLocation = activeLeader
    ? [activeLeader.district, activeLeader.province].filter(Boolean).join(' · ')
    : '';
  const activeHasPhoto =
    Boolean(activeLeader?.photoUrl) &&
    Boolean(activeLeader && !brokenImages[activeLeader.id]);

  return (
    <section
      id="leadership"
      data-section-id="leadership"
      className="scroll-mt-16 border-t border-zinc-200 bg-gradient-to-b from-white via-zinc-50/40 to-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="uprf-kicker">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tr('leadershipKicker')}</span>
            </p>
            <h2
              style={{ textWrap: 'balance' }}
              className="mt-2 font-display text-2xl font-bold leading-snug text-zinc-950 sm:text-3xl"
            >
              {tr('leadershipHeading')}
            </h2>
            <span
              className="mt-3 block h-[2px] w-14 bg-gradient-to-r from-[#B3140A] to-[#d4a017]"
              aria-hidden="true"
            />
            <p className="mt-3.5 text-sm leading-[1.75] text-zinc-600 sm:text-base">
              {tr('leadershipLead')}
            </p>
          </div>
          {leaders.length > 0 && (
            <p className="text-xs font-bold tracking-wide text-zinc-500">
              {trVar('leadershipCountLabel', { n: filteredLeaders.length })}
            </p>
          )}
        </div>

        {leaders.length === 0 ? (
          <div className="mt-8 rounded-xl border border-zinc-200 bg-zinc-50 p-8 text-center">
            <p className="text-sm text-zinc-600">{tr('leadershipEmpty')}</p>
          </div>
        ) : (
          <>
            {/* Search & Quick Filter Bar */}
            <div className="mt-8 space-y-3 rounded-xl border border-zinc-200/90 bg-zinc-50/90 p-4 shadow-xs">
              <div className="grid gap-3 md:grid-cols-12">
                <div className="relative md:col-span-6">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={tr('leadershipSearchPlaceholder')}
                    aria-label={tr('leadershipSearchPlaceholder')}
                    className="h-11 w-full rounded-lg border border-zinc-300 bg-white pl-10 pr-3.5 text-sm text-zinc-900 transition-colors focus:border-[#B3140A] focus:outline-none"
                  />
                </div>

                {activeProvinces.length > 0 && (
                  <div className="md:col-span-3">
                    <select
                      value={selectedProvince}
                      onChange={(e) => setSelectedProvince(e.target.value)}
                      aria-label={tr('leadershipAllProvinces')}
                      className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 transition-colors focus:border-[#B3140A] focus:outline-none"
                    >
                      <option value="all">
                        {tr('leadershipAllProvinces')}
                      </option>
                      {activeProvinces.map((province) => (
                        <option key={province} value={province}>
                          {province}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {hasFeatured && (
                  <div className="flex items-center md:col-span-3">
                    <button
                      type="button"
                      onClick={() => setFeaturedOnly((prev) => !prev)}
                      aria-pressed={featuredOnly}
                      className={`h-11 w-full whitespace-nowrap rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                        featuredOnly
                          ? 'border-[#B3140A] bg-[#B3140A] text-white'
                          : 'border-zinc-300 bg-white text-zinc-800 hover:border-zinc-900'
                      }`}
                    >
                      {tr('leadershipFeaturedOnly')}
                    </button>
                  </div>
                )}
              </div>

              {committees.length > 1 && (
                <div
                  role="tablist"
                  aria-label={tr('leadershipAllCommittees')}
                  className="flex flex-wrap gap-2 pt-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={selectedCommittee === 'all'}
                    onClick={() => setSelectedCommittee('all')}
                    className={`min-h-[36px] whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selectedCommittee === 'all'
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-900'
                    }`}
                  >
                    {tr('leadershipAllCommittees')}
                  </button>
                  {committees.map((committee) => {
                    const active = selectedCommittee === committee;
                    return (
                      <button
                        key={committee}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedCommittee(committee)}
                        className={`min-h-[36px] whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-zinc-900 bg-zinc-900 text-white'
                            : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-900'
                        }`}
                      >
                        {committee}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Leaders Grid */}
            {filteredLeaders.length === 0 ? (
              <div className="mt-8 rounded-xl border border-zinc-200 bg-zinc-50 p-8 text-center">
                <p className="text-sm text-zinc-600">
                  {tr('leadershipNoMatches')}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-4 inline-flex min-h-[38px] items-center whitespace-nowrap rounded-lg border border-zinc-900 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 transition-colors hover:bg-zinc-900 hover:text-white"
                  >
                    {tr('leadershipResetFilters')}
                  </button>
                )}
              </div>
            ) : (
              <div className="uprf-leadership-grid mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence initial={false}>
                  {filteredLeaders.map((leader, idx) => {
                    const hasPhoto =
                      Boolean(leader.photoUrl) && !brokenImages[leader.id];
                    const safeSocial = leader.socialUrl
                      ? sanitizeSafeUrl(leader.socialUrl, '')
                      : '';
                    const locationText = [leader.district, leader.province]
                      .filter(Boolean)
                      .join(' · ');

                    return (
                      <motion.article
                        key={leader.id}
                        layout={!prefersReducedMotion}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { opacity: 0, y: 18 }
                        }
                        whileInView={{ opacity: 1, y: 0 }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.97 }
                        }
                        viewport={{ once: true, amount: 0.1 }}
                        transition={{
                          duration: prefersReducedMotion ? 0.01 : 0.42,
                          delay: prefersReducedMotion
                            ? 0
                            : Math.min(idx * 0.05, 0.3),
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        onClick={() => openProfile(leader)}
                        className="uprf-leadership-card group flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-zinc-200 bg-white"
                      >
                        <div>
                          <div className="uprf-leadership-photo relative aspect-[4/3] w-full overflow-hidden border-b border-zinc-100 bg-[#16181d]">
                            {hasPhoto ? (
                              <img
                                src={leader.photoUrl}
                                alt={leader.name}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setBrokenImages((prev) => ({
                                    ...prev,
                                    [leader.id]: true,
                                  }))
                                }
                                className="h-full w-full object-cover object-top"
                              />
                            ) : (
                              <div
                                className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1d181c] via-[#2b171b] to-[#121317]"
                                aria-hidden="true"
                              >
                                <div
                                  className="pointer-events-none absolute inset-0 opacity-60"
                                  style={{
                                    background:
                                      'radial-gradient(circle at 50% 42%, rgba(212, 160, 23, 0.16), transparent 62%)',
                                  }}
                                />
                                <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-amber-200/25 bg-black/25 shadow-inner transition-transform duration-300 group-hover:scale-105">
                                  <span className="font-display text-2xl font-bold tracking-wider text-amber-100">
                                    {getLeaderInitials(leader.name)}
                                  </span>
                                </div>
                              </div>
                            )}

                            {/* Measured bottom contrast scrim for readable location/featured metadata */}
                            {(leader.featured || locationText) && (
                              <div
                                className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-4 pb-3 pt-10"
                                aria-hidden="true"
                              >
                                {locationText ? (
                                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-100">
                                    <MapPin className="h-3 w-3 shrink-0 text-amber-300" />
                                    <span className="truncate">
                                      {locationText}
                                    </span>
                                  </span>
                                ) : (
                                  <span />
                                )}
                                {leader.featured && (
                                  <span className="shrink-0 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300">
                                    {tr('leadershipFeaturedLabel')}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="p-5 sm:p-6">
                            <p className="text-xs font-semibold tracking-wide text-[#B3140A]">
                              <span>{leader.role}</span>
                              {leader.committee && (
                                <>
                                  <span
                                    className="text-zinc-300"
                                    aria-hidden="true"
                                  >
                                    {' '}
                                    ·{' '}
                                  </span>
                                  <span className="text-zinc-600">
                                    {leader.committee}
                                  </span>
                                </>
                              )}
                            </p>

                            <h3 className="mt-2 font-display text-lg font-bold text-zinc-950 transition-colors duration-200 group-hover:text-[#B3140A]">
                              {leader.name}
                            </h3>
                            {leader.nameEn && (
                              <p className="text-xs font-medium text-zinc-500">
                                {leader.nameEn}
                              </p>
                            )}

                            {leader.bio && (
                              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-zinc-600">
                                {leader.bio}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 bg-zinc-50/75 px-5 py-3.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openProfile(leader);
                            }}
                            className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-[#B3140A] transition-colors group-hover:text-[#B3140A]"
                          >
                            <span className="decoration-[#B3140A]/40 underline-offset-4 group-hover:underline">
                              {tr('leadershipViewProfile')}
                            </span>
                            <ArrowRight
                              className="uprf-leadership-read-arrow h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </button>

                          <div className="flex items-center gap-2">
                            {leader.phone && (
                              <a
                                href={`tel:${leader.phone.replace(/\s+/g, '')}`}
                                onClick={(e) => e.stopPropagation()}
                                aria-label={leader.phone}
                                title={leader.phone}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700 transition-colors hover:border-[#B3140A] hover:text-[#B3140A]"
                              >
                                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            )}
                            {leader.email && (
                              <a
                                href={`mailto:${leader.email}`}
                                onClick={(e) => e.stopPropagation()}
                                aria-label={leader.email}
                                title={leader.email}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700 transition-colors hover:border-[#B3140A] hover:text-[#B3140A]"
                              >
                                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            )}
                            {safeSocial && (
                              <a
                                href={safeSocial}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                aria-label={tr('leadershipSocialLink')}
                                title={tr('leadershipSocialLink')}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700 transition-colors hover:border-[#B3140A] hover:text-[#B3140A]"
                              >
                                <ExternalLink
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </a>
                            )}
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </>
        )}
      </div>

      {/* Stylish Editorial Leader Detail Reader Modal */}
      <AnimatePresence>
        {activeLeader && (
          <motion.div
            key="leader-reader-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={activeLeader.name}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.22 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/75 p-3 backdrop-blur-sm sm:p-6"
            onClick={() => setActiveLeader(null)}
          >
            <motion.div
              key="leader-reader-panel"
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: 20, scale: 0.97 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 12, scale: 0.98 }
              }
              transition={{
                duration: prefersReducedMotion ? 0.01 : 0.28,
                ease: [0.22, 1, 0.36, 1],
              }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-2xl"
            >
              {/* Top Crimson-to-Gold Institutional Hairline */}
              <div
                className="h-1 w-full shrink-0 bg-gradient-to-r from-[#B3140A] via-[#B3140A] to-[#d4a017]"
                aria-hidden="true"
              />

              <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-12 md:overflow-hidden">
                {/* Left Column: Portrait & Structured Identity */}
                <div className="flex flex-col justify-between bg-[#16181d] text-white md:col-span-5">
                  <div>
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#121317] md:aspect-[4/4.3]">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={activeLeader.id}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 1 }
                              : { opacity: 0, scale: 1.03 }
                          }
                          animate={{ opacity: 1, scale: 1 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0 }
                          }
                          transition={{
                            duration: prefersReducedMotion ? 0.01 : 0.26,
                          }}
                          className="h-full w-full"
                        >
                          {activeHasPhoto ? (
                            <img
                              src={activeLeader.photoUrl}
                              alt={activeLeader.name}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenImages((prev) => ({
                                  ...prev,
                                  [activeLeader.id]: true,
                                }))
                              }
                              className="h-full w-full object-cover object-top"
                            />
                          ) : (
                            <div
                              className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1d181c] via-[#2c161b] to-[#121317]"
                              aria-hidden="true"
                            >
                              <div
                                className="pointer-events-none absolute inset-0"
                                style={{
                                  background:
                                    'radial-gradient(circle at 50% 42%, rgba(212, 160, 23, 0.18), transparent 64%)',
                                }}
                              />
                              <div className="relative flex h-28 w-28 items-center justify-center rounded-full border border-amber-200/30 bg-black/30">
                                <span className="font-display text-3xl font-bold tracking-wider text-amber-100">
                                  {getLeaderInitials(activeLeader.name)}
                                </span>
                              </div>
                            </div>
                          )}
                        </motion.div>
                      </AnimatePresence>

                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#16181d] via-[#16181d]/55 to-transparent"
                        aria-hidden="true"
                      />
                      {activeLeader.featured && (
                        <p className="absolute bottom-3 left-5 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">
                          {tr('leadershipFeaturedLabel')}
                        </p>
                      )}
                    </div>

                    <dl className="divide-y divide-white/10 border-t border-white/10 px-5 py-3 text-left">
                      <div className="py-2.5">
                        <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                          {tr('leadershipRoleLabel')}
                        </dt>
                        <dd className="mt-0.5 text-sm font-medium text-zinc-100">
                          {activeLeader.role}
                        </dd>
                      </div>

                      {activeLeader.committee && (
                        <div className="py-2.5">
                          <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                            {tr('leadershipCommitteeLabel')}
                          </dt>
                          <dd className="mt-0.5 text-sm font-medium text-zinc-100">
                            {activeLeader.committee}
                          </dd>
                        </div>
                      )}

                      {activeLocation && (
                        <div className="py-2.5">
                          <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                            {tr('leadershipLocationLabel')}
                          </dt>
                          <dd className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-100">
                            <MapPin
                              className="h-3.5 w-3.5 shrink-0 text-amber-300"
                              aria-hidden="true"
                            />
                            <span>{activeLocation}</span>
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  {filteredLeaders.length > 1 && (
                    <div className="flex items-center justify-between border-t border-white/10 bg-black/25 px-4 py-3">
                      <button
                        type="button"
                        onClick={() => stepLeader(-1)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold text-zinc-200 transition-colors hover:bg-white/10 hover:text-white"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{tr('leadershipPrevLeader')}</span>
                      </button>

                      <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                        {activeIndex + 1} / {filteredLeaders.length}
                      </span>

                      <button
                        type="button"
                        onClick={() => stepLeader(1)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold text-zinc-200 transition-colors hover:bg-white/10 hover:text-white"
                      >
                        <span>{tr('leadershipNextLeader')}</span>
                        <ArrowRight
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  )}
                </div>

                {/* Right Column: Editorial Biography & Direct Contact */}
                <div className="flex min-h-0 flex-col justify-between bg-white md:col-span-7">
                  <div className="flex-1 overflow-y-auto p-6 sm:p-8">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B3140A]">
                          {activeLeader.committee || tr('leadershipKicker')}
                        </p>
                        <h3
                          style={{ textWrap: 'balance' }}
                          className="mt-1.5 font-display text-2xl font-bold leading-snug text-zinc-950 sm:text-[1.75rem]"
                        >
                          {activeLeader.name}
                        </h3>
                        {activeLeader.nameEn && (
                          <p className="mt-0.5 text-sm font-medium text-zinc-500">
                            {activeLeader.nameEn}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveLeader(null)}
                        aria-label={tr('leadershipCloseProfile')}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-zinc-900 hover:bg-zinc-900 hover:text-white"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <span
                      className="mt-4 block h-[2px] w-12 bg-gradient-to-r from-[#B3140A] to-[#d4a017]"
                      aria-hidden="true"
                    />

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeLeader.id}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { opacity: 0, y: 8 }
                        }
                        animate={{ opacity: 1, y: 0 }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, y: -6 }
                        }
                        transition={{
                          duration: prefersReducedMotion ? 0.01 : 0.22,
                        }}
                        className="mt-6"
                      >
                        <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                          {tr('leadershipBiographyHeading')}
                        </h4>
                        {activeLeader.bio ? (
                          <p
                            className={`mt-3 max-w-prose whitespace-pre-wrap text-[15px] leading-[1.85] text-zinc-700 ${
                              activeLeader.bio.trim().length >= 40
                                ? 'first-letter:float-left first-letter:mr-2.5 first-letter:mt-1 first-letter:font-display first-letter:text-4xl first-letter:font-bold first-letter:leading-none first-letter:text-[#B3140A]'
                                : ''
                            }`}
                          >
                            {activeLeader.bio}
                          </p>
                        ) : (
                          <p className="mt-3 max-w-prose text-sm leading-relaxed text-zinc-500">
                            {tr('leadershipNoBio')}
                          </p>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {(activeLeader.phone ||
                    activeLeader.email ||
                    activeSocial) && (
                    <div className="border-t border-zinc-200 bg-zinc-50/80 px-6 py-4 sm:px-8">
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                        {tr('leadershipContactHeading')}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {activeLeader.phone && (
                          <div className="inline-flex items-stretch overflow-hidden rounded-lg border border-zinc-200 bg-white">
                            <a
                              href={`tel:${activeLeader.phone.replace(/\s+/g, '')}`}
                              className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 hover:text-[#B3140A]"
                            >
                              <Phone
                                className="h-3.5 w-3.5 text-[#B3140A]"
                                aria-hidden="true"
                              />
                              <span>{activeLeader.phone}</span>
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyPhone(activeLeader.phone)
                              }
                              aria-label={tr('leadershipCopyPhone')}
                              title={tr('leadershipCopyPhone')}
                              className="inline-flex items-center gap-1 border-l border-zinc-200 px-2.5 py-2 text-[11px] font-semibold text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                            >
                              {copiedPhone === activeLeader.phone ? (
                                <>
                                  <Check
                                    className="h-3.5 w-3.5 text-emerald-600"
                                    aria-hidden="true"
                                  />
                                  <span className="text-emerald-700">
                                    {tr('leadershipCopied')}
                                  </span>
                                </>
                              ) : (
                                <Copy
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          </div>
                        )}

                        {activeLeader.email && (
                          <a
                            href={`mailto:${activeLeader.email}`}
                            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:border-[#B3140A] hover:text-[#B3140A]"
                          >
                            <Mail
                              className="h-3.5 w-3.5 text-[#B3140A]"
                              aria-hidden="true"
                            />
                            <span>{activeLeader.email}</span>
                          </a>
                        )}

                        {activeSocial && (
                          <a
                            href={activeSocial}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:border-[#B3140A] hover:text-[#B3140A]"
                          >
                            <ExternalLink
                              className="h-3.5 w-3.5 text-[#B3140A]"
                              aria-hidden="true"
                            />
                            <span>{tr('leadershipSocialLink')}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
