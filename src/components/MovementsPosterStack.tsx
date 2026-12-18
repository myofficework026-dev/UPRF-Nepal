import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  GripHorizontal,
  Pause,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type PanInfo,
} from 'motion/react';

/* ============================================================================
 *  EASY-TO-EDIT DATA ARRAY
 *  Swap titles, category tags, summaries, image URLs, or target slugs below.
 * ========================================================================== */
export interface MovementPoster {
  id: string;
  category: string;
  categoryNe: string;
  title: string;
  titleNe: string;
  summary: string;
  summaryNe: string;
  demand: string;
  demandNe: string;
  imageUrl: string;
  imageAlt: string;
  accentColor: string;
  /** Optional route identifier (e.g., organization slug) for your app router */
  targetSlug?: string;
}

export const MOVEMENTS_POSTERS: MovementPoster[] = [
  {
    id: 'social-justice-usury',
    category: 'Social Justice',
    categoryNe: 'सामाजिक न्याय',
    title: 'Ending Usury & Forged Debt Bonds Across Nepal',
    titleNe: 'मिटरब्याज र जाली तमसुक विरुद्ध न्याय अभियान',
    summary:
      'Standing beside rural farmers and working families trapped by illegal compound interest and coerced land deeds across the Terai and hills. Our front documents victim cases and mobilizes collective legal action to reclaim seized homes.',
    summaryNe:
      'चक्रवृद्धि ब्याज र फर्जी तमसुकका कारण घर–खेत गुमाउन बाध्य किसान र श्रमिक परिवारको पक्षमा संगठित संघर्ष। मोर्चाले पीडितको अभिलेखीकरण र कानुनी सहजीकरणमार्फत न्याय दिलाउन नेतृत्व गर्दछ।',
    demand: 'Cancel forged debt deeds and restore seized land titles to families.',
    demandNe: 'जाली तमसुक खारेजी र हडपिएको लालपुर्जा पीडित परिवारलाई फिर्ता।',
    imageUrl: '/images/organizations/meterbyaj.jpg',
    imageAlt: 'Community march in Nepal demanding justice against usury exploitation',
    accentColor: '#b91c1c',
    targetSlug: 'meter-byaj-andolan',
  },
  {
    id: 'financial-justice',
    category: 'Economic Rights',
    categoryNe: 'आर्थिक अधिकार',
    title: 'Shielding Families from Predatory Lending Traps',
    titleNe: 'वित्तीय शोषण र ऋणको पासोबाट श्रमिक संरक्षण',
    summary:
      'Hidden surcharges, overlapping high-interest loans, and coercive collection practices have pushed thousands of households into crisis. We campaign for transparent credit rules, fair restructuring, and borrower dignity.',
    summaryNe:
      'अनुचित शुल्क, बहु–ऋणको दबाब र अमानवीय असुलीले न्यून आय भएका परिवार थलिएका छन्। पारदर्शी वित्तीय नीति, न्यायपूर्ण ऋण पुनर्संरचना र पीडित सुरक्षाका लागि हाम्रो अभियान केन्द्रित छ।',
    demand: 'Enforce fair interest caps and humane debt restructuring mechanisms.',
    demandNe: 'पारदर्शी ऋण प्रणाली, न्यायपूर्ण ब्याजदर र पीडित परिवारको सामाजिक सुरक्षा।',
    imageUrl: '/images/organizations/financial-exploitation.jpg',
    imageAlt: 'Citizens reviewing financial records at a community rights gathering',
    accentColor: '#991b1b',
    targetSlug: 'bittiya-shoshan-andolan',
  },
  {
    id: 'land-reform',
    category: 'Land & Housing',
    categoryNe: 'भूमि र आवास अधिकार',
    title: 'Secure Land Ownership for Landless Tillers',
    titleNe: 'भूमिहीन र जोताहा किसानका लागि सुरक्षित लालपुर्जा',
    summary:
      'Generations of agricultural workers and informal settlers still face the daily threat of forced eviction without secure deeds. We advocate for scientific land reform and permanent housing rights for the families who work the soil.',
    summaryNe:
      'पुस्तौँदेखि जमिन जोत्ने किसान, मोही र सुकुम्बासी परिवार अझै उठीबासको त्रासमा छन्। वास्तविक भूमिहीनलाई स्थायी लालपुर्जा र सुरक्षित बसोबास दिलाउन भूमि अधिकार आन्दोलन निरन्तर छ।',
    demand: 'Halt forced evictions and issue land titles to actual cultivators.',
    demandNe: 'जबर्जस्ती उठीबास तत्काल रोकी जोताहा किसान र भूमिहीनलाई लालपुर्जा वितरण।',
    imageUrl: '/images/organizations/land-rights.jpg',
    imageAlt: 'Nepali farmers standing in agricultural fields advocating land rights',
    accentColor: '#b45309',
    targetSlug: 'bhumi-adhikar-andolan',
  },
  {
    id: 'youth-education-reform',
    category: 'Youth & Education Reform',
    categoryNe: 'युवा तथा शिक्षा सुधार',
    title: 'Public Education Quality & Dignified Youth Jobs',
    titleNe: 'गुणस्तरीय सार्वजनिक शिक्षा र देशभित्रै युवा रोजगारी',
    summary:
      'Rising living costs and commercialization of education force Nepali youth into precarious migration abroad. We unite students and young workers for accessible public schools, skill opportunities, and corruption-free governance.',
    summaryNe:
      'शिक्षाको व्यापारीकरण र रोजगारीको अभावले नेपाली युवा जनशक्ति विदेशिन बाध्य छ। सर्वसुलभ सार्वजनिक शिक्षा, सीपमूलक अवसर र जवाफदेही सुशासनका लागि युवा शक्ति संगठित भइरहेको छ।',
    demand: 'Invest in free quality public education and local youth employment.',
    demandNe: 'निःशुल्क तथा गुणस्तरीय सार्वजनिक शिक्षा र स्वदेशमै मर्यादित रोजगारी।',
    imageUrl: '/images/organizations/peoples-force.jpg',
    imageAlt: 'Nepali youth and civic activists rallying together for social reform',
    accentColor: '#7f1d1d',
    targetSlug: 'peoples-force-nepal',
  },
];

export interface MovementsPosterStackProps {
  posters?: MovementPoster[];
  lang?: 'en' | 'ne';
  autoPlayMs?: number;
  onReadMore?: (poster: MovementPoster) => boolean | void;
}

const FALLBACK_SVG_ILLUSTRATION = (
  <svg
    viewBox="0 0 320 220"
    className="h-full w-full"
    fill="none"
    aria-hidden="true"
  >
    <rect width="320" height="220" fill="#18181b" />
    <circle cx="255" cy="52" r="78" fill="#991b1b" fillOpacity="0.28" />
    <circle cx="65" cy="185" r="72" fill="#d4a017" fillOpacity="0.16" />
    <path
      d="M24 176 L108 106 L166 150 L226 88 L298 176 Z"
      fill="#27272a"
      stroke="#f59e0b"
      strokeOpacity="0.35"
      strokeWidth="1.5"
    />
    <circle cx="160" cy="84" r="24" stroke="#ef4444" strokeWidth="2.5" />
    <path
      d="M148 84 H172 M160 72 V96"
      stroke="#fde047"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
  </svg>
);

export const MovementsPosterStack: React.FC<MovementsPosterStackProps> = ({
  posters = MOVEMENTS_POSTERS,
  lang = 'en',
  autoPlayMs = 5500,
  onReadMore,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isHovered, setIsHovered] = useState(false);
  const [isPausedManual, setIsPausedManual] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [modalPoster, setModalPoster] = useState<MovementPoster | null>(null);

  const count = posters.length;
  const isPaused = isHovered || isPausedManual || Boolean(modalPoster);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goTo = useCallback(
    (index: number) => {
      if (index === activeIndex || index < 0 || index >= count) return;
      setDirection(index > activeIndex ? 1 : -1);
      setActiveIndex(index);
    },
    [activeIndex, count]
  );

  // Auto-play timer that pauses smoothly on hover, focus, or open modal
  useEffect(() => {
    if (isPaused || count <= 1 || prefersReducedMotion) return;
    const timer = window.setInterval(goNext, autoPlayMs);
    return () => window.clearInterval(timer);
  }, [isPaused, count, autoPlayMs, goNext, prefersReducedMotion]);

  // Escape key closes built-in Read More preview modal
  useEffect(() => {
    if (!modalPoster) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalPoster(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [modalPoster]);

  // Motion value for tactile mouse-drag / touch-swipe tilt feedback
  const dragX = useMotionValue(0);
  const dragRotate = useTransform(dragX, [-220, 0, 220], [-8, 0, 8]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    dragX.set(0);
    if (info.offset.x < -70 || info.velocity.x < -420) {
      goNext();
    } else if (info.offset.x > 70 || info.velocity.x > 420) {
      goPrev();
    }
  };

  const handleReadMoreClick = (
    e: React.MouseEvent,
    poster: MovementPoster
  ) => {
    e.stopPropagation();
    if (onReadMore) {
      const handled = onReadMore(poster);
      if (handled !== false) return;
    }
    setModalPoster(poster);
  };

  if (count === 0) return null;

  const safeActiveIndex = activeIndex % count;

  // Build ordered stack slots (0 = front active poster, 1..3 = stacked behind)
  const visibleDepth = Math.min(count, 4);
  const stackedItems = Array.from({ length: visibleDepth }, (_, offset) => {
    const index = (safeActiveIndex + offset) % count;
    return { poster: posters[index], index, offset };
  }).reverse(); // Render back-to-front so front card sits naturally on top

  const activePoster = posters[safeActiveIndex];
  const counterLabel = `${String(safeActiveIndex + 1).padStart(2, '0')} / ${String(
    count
  ).padStart(2, '0')}`;

  return (
    <div
      className="relative mt-10 border-t border-zinc-200/90 pt-8 sm:mt-12 sm:pt-10"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Section Header + Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#B91C1C]">
            <Sparkles className="h-3.5 w-3.5 text-[#d4a017]" aria-hidden="true" />
            <span>
              {lang === 'ne'
                ? 'आन्दोलन र प्रमुख मुद्दाहरू'
                : 'Movements & Issues'}
            </span>
          </p>
          <h2
            style={{ textWrap: 'balance' }}
            className="mt-1.5 font-display text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl"
          >
            {lang === 'ne'
              ? 'जनअधिकार र सामाजिक न्यायका पोस्टरहरू'
              : 'Interactive Poster Stack: People’s Struggles in Nepal'}
          </h2>
        </div>

        {/* Sleek Navigation Arrows + Autoplay Pause Button */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="mr-1 font-mono text-xs font-bold tabular-nums text-zinc-500">
            {counterLabel}
          </span>
          <button
            type="button"
            onClick={() => setIsPausedManual((p) => !p)}
            aria-label={
              isPausedManual
                ? lang === 'ne'
                  ? 'स्लाइड सुचारु गर्नुहोस्'
                  : 'Resume autoplay'
                : lang === 'ne'
                  ? 'स्लाइड रोक्नुहोस्'
                  : 'Pause autoplay'
            }
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-zinc-900 hover:text-zinc-950"
          >
            {isPaused ? (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={goPrev}
            aria-label={lang === 'ne' ? 'अघिल्लो पोस्टर' : 'Previous poster'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-800 transition-colors hover:border-[#B91C1C] hover:bg-[#B91C1C] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label={lang === 'ne' ? 'अर्को पोस्टर' : 'Next poster'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-900 bg-zinc-900 text-white transition-colors hover:border-[#B91C1C] hover:bg-[#B91C1C]"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Poster Stack Stage */}
      <div className="relative mt-6">
        <div className="relative min-h-[470px] sm:min-h-[340px] md:min-h-[320px]">
          <AnimatePresence initial={false} custom={direction}>
            {stackedItems.map(({ poster, index, offset }) => {
              const isFront = offset === 0;
              const category =
                lang === 'ne' ? poster.categoryNe : poster.category;
              const title = lang === 'ne' ? poster.titleNe : poster.title;
              const summary =
                lang === 'ne' ? poster.summaryNe : poster.summary;
              const demand = lang === 'ne' ? poster.demandNe : poster.demand;
              const hasImg =
                Boolean(poster.imageUrl) && !brokenImages[poster.id];

              const restScale = 1 - offset * 0.04;
              const restY = offset * 12;
              const restX = offset * 8;
              const restRotate = offset === 0 ? 0 : offset % 2 === 1 ? 1.4 : -1.2;

              return (
                <motion.article
                  key={`${poster.id}-${index}`}
                  custom={direction}
                  style={{
                    zIndex: visibleDepth - offset,
                    x: isFront ? dragX : restX,
                    rotate: isFront ? dragRotate : restRotate,
                    transformOrigin: 'center bottom',
                  }}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : isFront
                        ? {
                            scale: 0.94,
                            y: 16,
                            opacity: 0.7,
                          }
                        : {
                            scale: restScale - 0.03,
                            y: restY + 10,
                            opacity: 0,
                          }
                  }
                  animate={{
                    scale: restScale,
                    y: restY,
                    x: isFront ? 0 : restX,
                    rotate: restRotate,
                    opacity: isFront ? 1 : Math.max(0.45, 1 - offset * 0.22),
                  }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : {
                          x: direction > 0 ? -240 : 240,
                          opacity: 0,
                          scale: 0.92,
                          rotate: direction > 0 ? -9 : 9,
                          transition: { duration: 0.26, ease: 'easeIn' },
                        }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.12 }
                      : {
                          type: 'spring',
                          stiffness: 270,
                          damping: 26,
                          mass: 0.9,
                        }
                  }
                  drag={isFront && !prefersReducedMotion ? 'x' : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.42}
                  onDragEnd={isFront ? handleDragEnd : undefined}
                  whileDrag={{ cursor: 'grabbing', scale: 1.01 }}
                  onClick={isFront ? goNext : undefined}
                  className={`absolute inset-0 overflow-hidden rounded-2xl border shadow-xl ${
                    isFront
                      ? 'cursor-grab border-zinc-800 bg-[#14161b] text-[#FAF8F5] shadow-[0_24px_54px_-16px_rgba(17,19,23,0.45)] active:cursor-grabbing'
                      : 'pointer-events-none border-zinc-700/70 bg-[#1c1f26] text-zinc-300 shadow-lg'
                  }`}
                >
                  {/* Top Crimson-to-Gold Editorial Accent Bar */}
                  <div
                    className="h-1 w-full"
                    style={{
                      background: `linear-gradient(90deg, ${poster.accentColor} 0%, #dc2626 55%, #d4a017 100%)`,
                    }}
                    aria-hidden="true"
                  />

                  <div className="grid h-[calc(100%-4px)] grid-cols-1 sm:grid-cols-12">
                    {/* Poster Visual Panel */}
                    <div className="relative h-44 overflow-hidden bg-zinc-900 sm:col-span-5 sm:h-full">
                      {hasImg ? (
                        <img
                          src={poster.imageUrl}
                          alt={poster.imageAlt}
                          draggable={false}
                          loading="eager"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [poster.id]: true,
                            }))
                          }
                          className="h-full w-full select-none object-cover object-center"
                        />
                      ) : (
                        FALLBACK_SVG_ILLUSTRATION
                      )}

                      <div
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14161b] via-black/30 to-transparent sm:bg-gradient-to-r sm:from-transparent sm:via-black/15 sm:to-[#14161b]"
                        aria-hidden="true"
                      />

                      <div className="absolute bottom-3 left-4 flex items-center gap-1.5 text-[10px] font-medium text-zinc-200/90 sm:bottom-4">
                        <GripHorizontal
                          className="h-3.5 w-3.5 text-amber-300"
                          aria-hidden="true"
                        />
                        <span>
                          {lang === 'ne'
                            ? 'तान्नुहोस् वा थिच्नुहोस्'
                            : 'Drag or tap card'}
                        </span>
                      </div>
                    </div>

                    {/* Poster Editorial Copy Panel */}
                    <div className="relative flex flex-col justify-between p-5 sm:col-span-7 sm:p-7">
                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-amber-300">
                            <span
                              className="inline-block h-2 w-2 rounded-xs bg-[#ef4444]"
                              aria-hidden="true"
                            />
                            <span>{category}</span>
                          </span>
                          <span className="font-mono text-xs font-bold tabular-nums text-zinc-400">
                            {String(index + 1).padStart(2, '0')} /{' '}
                            {String(count).padStart(2, '0')}
                          </span>
                        </div>

                        <h3
                          style={{ textWrap: 'balance' }}
                          className="mt-2.5 font-display text-lg font-bold leading-snug text-[#FAF8F5] sm:text-xl lg:text-[1.45rem]"
                        >
                          {title}
                        </h3>

                        <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                          {summary}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5">
                        <p className="min-w-0 flex-1 truncate text-[11px] font-medium text-zinc-400">
                          <span className="font-semibold text-amber-300">
                            {lang === 'ne' ? 'माग: ' : 'Demand: '}
                          </span>
                          {demand}
                        </p>

                        <button
                          type="button"
                          onClick={(e) => handleReadMoreClick(e, poster)}
                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#B91C1C] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#dc2626]"
                        >
                          <span>
                            {lang === 'ne' ? 'थप पढ्नुहोस्' : 'Read More'}
                          </span>
                          <ArrowRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Bottom Progress Bar & Interactive Dot Indicators */}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="flex items-center gap-2"
            role="tablist"
            aria-label={
              lang === 'ne' ? 'पोस्टर छनोट' : 'Select movement poster'
            }
          >
            {posters.map((poster, idx) => {
              const isActive = idx === safeActiveIndex;
              return (
                <button
                  key={poster.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`${
                    lang === 'ne' ? poster.titleNe : poster.title
                  } (${idx + 1}/${count})`}
                  onClick={() => goTo(idx)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isActive
                      ? 'w-8 bg-[#B91C1C]'
                      : 'w-2 bg-zinc-300 hover:bg-zinc-500'
                  }`}
                />
              );
            })}
          </div>

          {/* Smooth Auto-Play Progress Track (pauses cleanly on hover) */}
          <div className="flex items-center gap-3 sm:w-64">
            <span className="truncate text-[11px] font-medium text-zinc-500">
              {lang === 'ne' ? activePoster.categoryNe : activePoster.category}
            </span>
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-zinc-200">
              {!prefersReducedMotion && !isPaused ? (
                <motion.div
                  key={`progress-${safeActiveIndex}-${isPaused}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{
                    duration: autoPlayMs / 1000,
                    ease: 'linear',
                  }}
                  style={{ transformOrigin: 'left center' }}
                  className="h-full w-full bg-gradient-to-r from-[#991b1b] to-[#d4a017]"
                />
              ) : (
                <div
                  className="h-full w-full bg-zinc-400"
                  style={{ opacity: isPaused ? 0.5 : 1 }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Standalone Built-In Poster Reader Modal (used when no custom onReadMore handler is passed) */}
      <AnimatePresence>
        {modalPoster && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={
              lang === 'ne' ? modalPoster.titleNe : modalPoster.title
            }
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalPoster(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-800 bg-[#14161b] text-[#FAF8F5] shadow-2xl"
            >
              <div className="h-1 w-full bg-gradient-to-r from-[#991b1b] to-[#d4a017]" />
              <div className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">
                      {lang === 'ne'
                        ? modalPoster.categoryNe
                        : modalPoster.category}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-bold text-white">
                      {lang === 'ne'
                        ? modalPoster.titleNe
                        : modalPoster.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalPoster(null)}
                    aria-label={lang === 'ne' ? 'बन्द गर्नुहोस्' : 'Close'}
                    className="rounded-lg border border-white/15 p-2 text-zinc-300 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-zinc-300">
                  {lang === 'ne'
                    ? modalPoster.summaryNe
                    : modalPoster.summary}
                </p>
                <div className="mt-4 border-t border-white/10 pt-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    {lang === 'ne' ? 'मुख्य माग' : 'Key Demand'}
                  </p>
                  <p className="mt-1 text-sm font-medium text-white">
                    {lang === 'ne' ? modalPoster.demandNe : modalPoster.demand}
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MovementsPosterStack;
