import React, { useRef } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';

export const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface ScrollProgressProps {
  color?: string;
}

/**
 * Thin GPU-accelerated reading progress bar pinned to the top edge of the viewport.
 */
export const PortalScrollProgressBar: React.FC<ScrollProgressProps> = ({
  color = '#B3140A',
}) => {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  if (prefersReduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-[70] h-[2.5px] origin-left pointer-events-none"
      style={{
        scaleX,
        backgroundColor: color,
      }}
    />
  );
};

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

/**
 * Scroll-reveal container animating compositor-only transform + opacity once on entry.
 */
export const RevealBlock: React.FC<RevealProps> = ({
  children,
  className = '',
  delay = 0,
  y = 18,
}) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.55, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface HeadlineProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  as?: 'h1' | 'h2' | 'h3';
  delay?: number;
}

/**
 * Masked editorial typography entrance that preserves text-wrap balance and legibility.
 */
export const AnimatedHeadline: React.FC<HeadlineProps> = ({
  children,
  className = '',
  style,
  as = 'h1',
  delay = 0.06,
}) => {
  const prefersReduced = useReducedMotion();
  const Tag = as;

  if (prefersReduced) {
    return (
      <Tag className={className} style={{ textWrap: 'balance', ...style }}>
        {children}
      </Tag>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, delay, ease: EDITORIAL_EASE }}
    >
      <Tag className={className} style={{ textWrap: 'balance', ...style }}>
        {children}
      </Tag>
    </motion.div>
  );
};

interface ParallaxFrameProps {
  children: React.ReactNode;
  className?: string;
  offset?: number;
}

/**
 * Gentle desktop scroll-linked parallax wrapper using transform only (zero layout thrash).
 */
export const ParallaxFrame: React.FC<ParallaxFrameProps> = ({
  children,
  className = '',
  offset = 24,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.04, 1.0, 1.03]);

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <motion.div
        style={{ y, scale }}
        className="w-full h-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
};

interface HeroBackdropProps {
  src: string;
  alt: string;
  imgClassName?: string;
}

/**
 * Full-bleed cinematic hero background with subtle initial settle and scroll parallax.
 */
export const CinematicHeroImage: React.FC<HeroBackdropProps> = ({
  src,
  alt,
  imgClassName = 'w-full h-full object-cover',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const scale = useTransform(scrollYProgress, [0, 1], [1.02, 1.08]);

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden pointer-events-none">
      {prefersReduced ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className={imgClassName}
        />
      ) : (
        <motion.img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          initial={{ scale: 1.07, opacity: 0.7 }}
          animate={{ scale: 1.02, opacity: 1 }}
          transition={{ duration: 0.95, ease: EDITORIAL_EASE }}
          style={{ y, scale }}
          className={`${imgClassName} will-change-transform`}
        />
      )}
    </div>
  );
};
