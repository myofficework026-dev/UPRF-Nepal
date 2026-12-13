import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import type { PublicPost } from '../services/publicSiteContent';
import { usePublicLang } from './PublicLangContext';

interface NewsArticleReaderProps {
  post: PublicPost;
  allPosts: PublicPost[];
  onClose: () => void;
  onSelectPost: (postId: string) => void;
  onCopyLink: (post: PublicPost) => void;
  copiedPostId: string | null;
  copyErrorPostId: string | null;
}

type FontScale = 'sm' | 'md' | 'lg';

function estimateReadingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

function formatPublishedDate(
  iso: string | undefined,
  lang: 'ne' | 'en'
): string | null {
  if (!iso) return null;
  try {
    const parsed = iso.length === 10 ? new Date(`${iso}T00:00:00`) : new Date(iso);
    if (Number.isNaN(parsed.getTime())) return iso;
    return parsed.toLocaleDateString(lang === 'ne' ? 'ne-NP' : 'en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export const NewsArticleReader: React.FC<NewsArticleReaderProps> = ({
  post,
  allPosts,
  onClose,
  onSelectPost,
  onCopyLink,
  copiedPostId,
  copyErrorPostId,
}) => {
  const { lang, tr, trVar, trCategory } = usePublicLang();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [readProgress, setReadProgress] = useState(0);
  const [fontScale, setFontScale] = useState<FontScale>('md');
  const [imageFailed, setImageFailed] = useState(false);

  // Reset scroll, image error, and progress bar whenever switching articles.
  useEffect(() => {
    setImageFailed(false);
    setReadProgress(0);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [post.id]);

  // Lock background document scroll while the full-screen reader is open.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Keyboard shortcuts: Escape closes reader; Left/Right switch adjacent stories.
  const currentIndex = useMemo(
    () => allPosts.findIndex((item) => item.id === post.id),
    [allPosts, post.id]
  );
  const prevPost = currentIndex > 0 ? allPosts[currentIndex - 1] : null;
  const nextPost =
    currentIndex >= 0 && currentIndex < allPosts.length - 1
      ? allPosts[currentIndex + 1]
      : null;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (event.key === 'ArrowLeft' && prevPost) {
        onSelectPost(prevPost.id);
      } else if (event.key === 'ArrowRight' && nextPost) {
        onSelectPost(nextPost.id);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose, onSelectPost, prevPost, nextPost]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    if (max <= 0) {
      setReadProgress(100);
      return;
    }
    setReadProgress(Math.min(100, Math.max(0, (el.scrollTop / max) * 100)));
  };

  const readingMinutes = useMemo(
    () => estimateReadingMinutes(`${post.summary} ${post.body}`),
    [post.summary, post.body]
  );

  const publishedDate = useMemo(
    () => formatPublishedDate(post.eventDate || post.createdAt, lang),
    [post.eventDate, post.createdAt, lang]
  );

  const paragraphs = useMemo(() => {
    const raw = (post.body || '').trim();
    if (!raw) return [];
    return raw
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .filter(Boolean);
  }, [post.body]);

  const relatedPosts = useMemo(
    () => allPosts.filter((item) => item.id !== post.id).slice(0, 6),
    [allPosts, post.id]
  );

  const fontSizeClass =
    fontScale === 'sm'
      ? 'text-[15.5px] leading-[1.85]'
      : fontScale === 'lg'
        ? 'text-[19px] sm:text-[20px] leading-[2.0]'
        : 'text-[17px] sm:text-[18px] leading-[1.95]';

  const isCopied = copiedPostId === post.id;
  const isCopyError = copyErrorPostId === post.id;

  const validSourceUrl =
    post.sourceUrl && /^https?:\/\//i.test(post.sourceUrl.trim())
      ? post.sourceUrl.trim()
      : null;

  return createPortal(
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      role="dialog"
      aria-modal="true"
      aria-labelledby="uprf-reader-title"
      className="uprf-news-reader fixed inset-0 z-[100002] overflow-y-auto bg-[#FBF9F5] text-stone-900"
    >
      {/* Sticky Top Broadsheet Reader Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-[#FBF9F5]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 transition-colors hover:border-[#991B1B] hover:text-[#991B1B] whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tr('newsBackToList')}</span>
            </button>

            <div className="hidden min-w-0 items-center gap-2.5 md:flex">
              <span className="h-4 w-px bg-stone-300" aria-hidden="true" />
              <span className="truncate text-xs font-semibold text-stone-500">
                {post.title}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Font size selector */}
            <div
              role="group"
              aria-label={tr('newsTextSize')}
              className="hidden items-center rounded-lg border border-stone-300 bg-white p-0.5 sm:inline-flex"
            >
              {([
                ['sm', lang === 'ne' ? 'अ-' : 'A-'],
                ['md', lang === 'ne' ? 'अ' : 'A'],
                ['lg', lang === 'ne' ? 'अ+' : 'A+'],
              ] as const).map(([scale, label]) => (
                <button
                  key={scale}
                  type="button"
                  onClick={() => setFontScale(scale)}
                  aria-pressed={fontScale === scale}
                  className={`min-h-[30px] rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    fontScale === scale
                      ? 'bg-[#991B1B] text-white'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onCopyLink(post)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 transition-colors hover:border-[#991B1B] hover:text-[#991B1B] whitespace-nowrap"
            >
              {isCopied ? (
                <Check className="h-3.5 w-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {isCopied
                  ? tr('newsLinkCopied')
                  : isCopyError
                    ? tr('newsLinkCopyFailed')
                    : tr('newsCopyLink')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="hidden min-h-[40px] items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 transition-colors hover:border-[#991B1B] hover:text-[#991B1B] sm:inline-flex whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{tr('newsPrint')}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={tr('menuClose')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-700 transition-colors hover:border-[#991B1B] hover:bg-[#991B1B] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Reading Depth Progress Bar */}
        <div className="h-[3px] w-full bg-stone-200/80" aria-hidden="true">
          <div
            className="h-full bg-[#B91C1C] transition-[width] duration-150 ease-out"
            style={{ width: `${readProgress}%` }}
          />
        </div>
      </header>

      {/* Main Broadsheet Reading Canvas */}
      <article className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:py-14">
        {/* Centered Headline Header */}
        <header className="mx-auto max-w-4xl border-b border-stone-300 pb-8">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold tracking-wide text-[#991B1B]">
            <span>{trCategory(post.category)}</span>
            {post.featured && (
              <>
                <span className="text-stone-400" aria-hidden="true">·</span>
                <span className="text-amber-800">{tr('newsFeatured')}</span>
              </>
            )}
            {publishedDate && (
              <>
                <span className="text-stone-400" aria-hidden="true">·</span>
                <span className="font-normal text-stone-600">
                  {tr('newsPublishedLabel')}: {publishedDate}
                </span>
              </>
            )}
            <span className="text-stone-400" aria-hidden="true">·</span>
            <span className="font-normal text-stone-600">
              {trVar('newsReadingTime', { n: readingMinutes })}
            </span>
          </div>

          <h1
            id="uprf-reader-title"
            style={{ textWrap: 'balance' }}
            className="mt-4 font-display text-2xl font-bold leading-[1.28] tracking-tight text-stone-950 sm:text-4xl lg:text-[2.65rem]"
          >
            {post.title}
          </h1>

          {post.summary && (
            <p className="mt-5 max-w-3xl text-base leading-[1.75] text-stone-700 sm:text-xl">
              {post.summary}
            </p>
          )}

          {post.sourceLabel && (
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-stone-600">
              <Share2 className="h-3.5 w-3.5 text-[#991B1B]" aria-hidden="true" />
              <span className="font-semibold text-stone-700">{tr('newsSourceLabel')}:</span>
              {validSourceUrl ? (
                <a
                  href={validSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#991B1B] underline underline-offset-4 hover:text-[#7F1D1D]"
                >
                  <span>{post.sourceLabel}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              ) : (
                <span className="font-medium text-stone-800">{post.sourceLabel}</span>
              )}
            </div>
          )}
        </header>

        {/* Featured Editorial Photo */}
        {post.imageUrl && !imageFailed && (
          <figure className="mx-auto mt-8 max-w-4xl">
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
              <img
                src={post.imageUrl}
                alt={post.title}
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="max-h-[540px] w-full object-cover"
              />
            </div>
            <figcaption className="mt-2.5 text-xs italic text-stone-500">
              {post.title}
            </figcaption>
          </figure>
        )}

        {/* Asymmetric 2-Column Editorial Canvas (Body + Margin Rail) */}
        <div className="mx-auto mt-10 grid max-w-5xl gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Primary Reading Column (Optimal 65ch Measure) */}
          <div className="lg:col-span-8">
            <div className={`max-w-[68ch] space-y-6 text-stone-800 ${fontSizeClass}`}>
              {paragraphs.length > 0 ? (
                paragraphs.map((paragraph, index) => (
                  <p key={index} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))
              ) : (
                <p className="text-stone-600">{post.summary}</p>
              )}
            </div>

            {/* Bottom Article Navigation (Prev / Next Story) */}
            {(prevPost || nextPost) && (
              <nav
                aria-label={tr('newsMoreStories')}
                className="mt-12 grid gap-4 border-t border-stone-300 pt-8 sm:grid-cols-2"
              >
                <div>
                  {prevPost && (
                    <button
                      type="button"
                      onClick={() => onSelectPost(prevPost.id)}
                      className="group flex w-full flex-col items-start rounded-xl border border-stone-200 bg-white p-4 text-left transition-colors hover:border-[#991B1B]"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#991B1B]">
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{tr('newsPrevArticle')}</span>
                      </span>
                      <span className="mt-1.5 line-clamp-2 font-display text-sm font-bold text-stone-900 group-hover:text-[#991B1B]">
                        {prevPost.title}
                      </span>
                    </button>
                  )}
                </div>

                <div>
                  {nextPost && (
                    <button
                      type="button"
                      onClick={() => onSelectPost(nextPost.id)}
                      className="group flex w-full flex-col items-end rounded-xl border border-stone-200 bg-white p-4 text-right transition-colors hover:border-[#991B1B]"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#991B1B]">
                        <span>{tr('newsNextArticle')}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="mt-1.5 line-clamp-2 font-display text-sm font-bold text-stone-900 group-hover:text-[#991B1B]">
                        {nextPost.title}
                      </span>
                    </button>
                  )}
                </div>
              </nav>
            )}
          </div>

          {/* Right Margin Rail: More Stories */}
          {relatedPosts.length > 0 && (
            <aside className="lg:col-span-4">
              <div className="sticky top-24 border-t border-stone-300 pt-5 lg:border-t-0 lg:border-l lg:border-stone-200 lg:pl-8 lg:pt-0">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-stone-900">
                  {tr('newsMoreStories')}
                </h2>

                <div className="mt-4 divide-y divide-stone-200">
                  {relatedPosts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectPost(item.id)}
                      className="group flex w-full items-start gap-3 py-3.5 text-left transition-colors"
                    >
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt=""
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-14 w-16 shrink-0 rounded-md object-cover border border-stone-200"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-[#991B1B]">
                          {trCategory(item.category)}
                        </p>
                        <p className="mt-0.5 line-clamp-2 font-display text-sm font-bold leading-snug text-stone-900 group-hover:text-[#991B1B]">
                          {item.title}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
      </article>
    </div>,
    document.body
  );
};
