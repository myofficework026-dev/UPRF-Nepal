import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUp } from 'lucide-react';
import { usePublicLang } from './PublicLangContext';

/**
 * Fixed widgets (scroll progress bar, back-to-top) rendered through a portal
 * to <body> so page-entrance transforms can never become their containing
 * block and clip them.
 */

export const ScrollProgressBar: React.FC = () => {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = barRef.current;
      if (!el) return;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      el.style.transform = `scaleX(${progress})`;
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return createPortal(
    <div className="uprf-scroll-progress" aria-hidden="true">
      <div className="uprf-scroll-progress-bar" ref={barRef} />
    </div>,
    document.body
  );
};

export const BackToTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const { tr } = usePublicLang();

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        setVisible(window.scrollY > 620);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  if (!visible) return null;

  return createPortal(
    <button
      type="button"
      className="uprf-back-top"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={tr('backToTop')}
      title={tr('backToTop')}
    >
      <ArrowUp className="h-5 w-5" aria-hidden="true" />
    </button>,
    document.body
  );
};

/**
 * Animated number counter that starts when scrolled into view.
 * Renders digits in the active public language (Nepali numerals for `ne`).
 */
export const CountUp: React.FC<{
  value: number;
  locale?: string;
  duration?: number;
  suffix?: string;
}> = ({ value, locale = 'ne-NP', duration = 1500, suffix = '' }) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (
      reduce ||
      typeof window.IntersectionObserver !== 'function' ||
      !Number.isFinite(value)
    ) {
      setDisplay(value);
      return;
    }

    let raf = 0;
    let started = false;

    const run = () => {
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        setDisplay(Math.round(value * eased));
        if (p < 1) raf = window.requestAnimationFrame(tick);
      };
      raf = window.requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !started) {
            started = true;
            run();
            observer.disconnect();
          }
        });
      },
      { threshold: 0.4 }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className="uprf-count-up tabular-nums">
      {display.toLocaleString(locale)}
      {suffix}
    </span>
  );
};
