import { useEffect, useRef, useState } from 'react';

export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(
  options?: { threshold?: number; rootMargin?: string; once?: boolean }
) {
  const { threshold = 0.15, rootMargin = '0px 0px -60px 0px', once = true } = options || {};
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setVisible(false);
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin, once]);

  return { ref, visible };
}

/**
 * Selectors that get scroll-reveal behaviour. `:where()` in the stylesheet
 * keeps the base hidden state at zero specificity so `.is-visible` always
 * wins and no-JS / reduced-motion users are unaffected.
 */
export const REVEAL_SELECTOR = [
  '.uprf-reveal',
  '.uprf-editorial-post-grid > article',
  '.uprf-gallery-grid > figure',
  '.uprf-publications-grid > article',
  '.uprf-directory-grid > article',
  '.uprf-events-list > article',
  '.uprf-principle-card',
  '.uprf-statement-card',
  '.uprf-campaign-org',
  '.uprf-org-card',
  '.uprf-stat-card',
  '.uprf-activity-list > article',
  '.uprf-objective-list > article',
].join(',');

/**
 * Bulk variant: adds `.is-visible` to every reveal target as it enters the
 * viewport. Re-runs whenever `key` changes (page navigation, CMS content
 * load) so freshly shown sections are picked up. Already-revealed elements
 * keep their state — no re-animation when navigating back.
 */
export function useScrollRevealAll(key: string): void {
  useEffect(() => {
    const revealAll = () => {
      document
        .querySelectorAll<HTMLElement>(`${REVEAL_SELECTOR}:not(.is-visible)`)
        .forEach((el) => el.classList.add('is-visible'));
    };

    if (
      typeof window.IntersectionObserver !== 'function' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      revealAll();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -36px 0px' }
    );

    const observeAll = () => {
      document
        .querySelectorAll<HTMLElement>(`${REVEAL_SELECTOR}:not(.is-visible)`)
        .forEach((el) => observer.observe(el));
    };

    observeAll();
    // Router effects un-hide sections right after render; scan again.
    const timer = window.setTimeout(observeAll, 180);

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [key]);
}
