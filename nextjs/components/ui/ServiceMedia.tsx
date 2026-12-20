import type { ReactNode } from 'react';

export type ServiceMediaConfig =
  | {
      kind: 'image';
      src: string;
      alt: string;
      compactSrc?: string;
      width?: number;
      height?: number;
    }
  | {
      kind: 'video';
      src: string;
      poster?: string;
      ariaLabel: string;
    }
  | {
      kind: 'interactive';
      ariaLabel: string;
      render: () => ReactNode;
    };

/** Configurable media slot for service cards: supports images, videos, and future interactive experiences. */
export default function ServiceMedia({ media }: { media: ServiceMediaConfig }) {
  return (
    <div className="service__media" data-8b-motion="iris" data-8b-enter="86%">
      {media.kind === 'image' && (
        <picture>
          {media.compactSrc && <source media="(max-width: 600px) and (max-resolution: 2dppx)" srcSet={media.compactSrc} />}
        <img
          src={media.src}
          width={media.width ?? 1200}
          height={media.height ?? 900}
          alt={media.alt}
          loading="lazy" decoding="async"
        />
        </picture>
      )}
      {media.kind === 'video' && (
        <video
          src={media.src}
          poster={media.poster}
          aria-label={media.ariaLabel}
          autoPlay
          muted
          loop
          playsInline
        />
      )}
      {media.kind === 'interactive' && (
        <div className="service__interactive" role="region" aria-label={media.ariaLabel}>
          {media.render()}
        </div>
      )}
    </div>
  );
}
