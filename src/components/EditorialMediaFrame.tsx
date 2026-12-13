import React, { useEffect, useState } from 'react';
import { HOMEPAGE_CONTENT } from '../data/homepageContent';

interface EditorialMediaFrameProps {
  src: string;
  alt: string;
  caption?: string;
  className?: string;
  fit?: 'cover' | 'contain';
}

export const EditorialMediaFrame: React.FC<EditorialMediaFrameProps> = ({
  src,
  alt,
  caption,
  className = '',
  fit = 'cover',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div
      className={`relative overflow-hidden rounded-xl ${
        fit === 'contain' ? 'bg-[#fcead1]' : 'bg-zinc-900'
      } ${className}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full ${
            fit === 'contain' ? 'object-contain p-2' : 'object-cover'
          } object-center transition-transform duration-500`}
        />
      ) : (
        <div className="flex h-full min-h-[260px] w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-[#2a0c0e] to-zinc-950 p-8 text-center text-zinc-200">
          <img
            src={HOMEPAGE_CONTENT.organization.logoSrc}
            alt={HOMEPAGE_CONTENT.organization.nameNe}
            className="h-14 w-14 rounded-lg opacity-90"
          />
          <p className="mt-4 text-sm font-medium text-zinc-200">{alt}</p>
        </div>
      )}
      {caption && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-5 pb-4 pt-10">
          <p className="text-xs font-medium leading-relaxed text-zinc-100 sm:text-sm">
            {caption}
          </p>
        </div>
      )}
    </div>
  );
};
