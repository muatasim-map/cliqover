'use client';

import { useRef, useState } from 'react';
import { PORTFOLIO_PROJECTS } from '@/lib/portfolio-projects';

export default function PortfolioCover({ slug }: { slug: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [previewActive, setPreviewActive] = useState(false);

  const playPreview = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!previewActive) setPreviewActive(true);
    const v = videoRef.current;
    if (!v) return;
    v.play().catch(() => {});
  };

  const pausePreview = () => {
    const v = videoRef.current;
    if (!v) return;
    v.pause();
  };

  if (slug === 'district1') {
    return (
      <div className="pcover pcover--district1" onMouseEnter={playPreview} onMouseLeave={pausePreview}>
        <div className="p1__grid" />
        <div className="pcover__layer p1__arena">
          <img src="/images/portfolio-lab/district1/desktop-home.png" alt="District 1 stadium hero" loading="lazy" decoding="async" />
        </div>
        <div className="pcover__layer pcover__phone p1__phone">
          <div className="pcover__phone-screen">
            <img src="/images/portfolio-lab/district1/mobile-court.png" alt="District 1 court map UI" loading="lazy" decoding="async" />
            {previewActive && (
              <video ref={videoRef} className="pcover__video" src="/images/portfolio-lab/district1/preview.mp4" autoPlay muted loop playsInline preload="none" />
            )}
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'arkan') {
    return (
      <div className="pcover pcover--arkan" onMouseEnter={playPreview} onMouseLeave={pausePreview}>
        <div className="pcover__layer p2__rail" />
        <div className="pcover__layer p2__desktop">
          <img src="/images/portfolio-lab/projects/arkan-desktop.webp" alt="Arkan Tech desktop interface" loading="lazy" decoding="async" />
          {previewActive && (
            <video ref={videoRef} className="pcover__video" src="/images/portfolio-lab/projects/arkan-preview.mp4" autoPlay muted loop playsInline preload="none" />
          )}
        </div>
        <div className="pcover__layer p2__mobile">
          <img src="/images/portfolio-lab/projects/arkan-mobile.webp" alt="Arkan Tech mobile interface" loading="lazy" decoding="async" />
        </div>
      </div>
    );
  }

  if (slug === 'precisign') {
    return (
      <div className="pcover pcover--precisign">
        <div className="pcover__layer p3__paper" aria-hidden="true">
          <div className="p3__lines">
            <span />
            <span />
            <span />
          </div>
          <svg className="p3__sig" viewBox="0 0 140 44">
            <path d="M8 32 C22 10, 34 34, 48 22 C60 12, 74 36, 92 18 C104 8, 118 28, 132 20" />
          </svg>
        </div>
        <div className="pcover__layer p3__ui">
          <img src="/images/portfolio-lab/projects/precisign-desktop.png" alt="PreciSign enterprise dashboard" loading="lazy" decoding="async" />
        </div>
      </div>
    );
  }

  if (slug === 'azmeel') {
    return (
      <div className="pcover pcover--azmeel">
        <div className="pcover__layer p4__cloud" />
        <div className="pcover__layer p4__window">
          <img src="/images/portfolio-lab/projects/azmeel-desktop.webp" alt="Azmeel Travels cabin window view" loading="lazy" decoding="async" />
        </div>
        <div className="pcover__layer p4__card">
          <img src="/images/portfolio-lab/projects/azmeel-mobile.webp" alt="Azmeel Travels mobile experience" loading="lazy" decoding="async" />
        </div>
      </div>
    );
  }

  if (slug === 'deenflix') {
    return (
      <div className="pcover pcover--deenflix" onMouseEnter={playPreview} onMouseLeave={pausePreview}>
        <div className="pcover__layer p5__wall">
          <img src="/images/portfolio-lab/projects/deenflix-desktop.webp" alt="Deenflix streaming interface" loading="lazy" decoding="async" />
          {previewActive && (
            <video ref={videoRef} className="pcover__video" src="/images/portfolio-lab/projects/deenflix-preview.mp4" autoPlay muted loop playsInline preload="none" />
          )}
        </div>
        <div className="pcover__layer p5__mobile">
          <img src="/images/portfolio-lab/projects/deenflix-mobile.webp" alt="Deenflix mobile app" loading="lazy" decoding="async" />
        </div>
      </div>
    );
  }

  if (slug === 'blindbuy') {
    return (
      <div className="pcover pcover--blindbuy" onMouseEnter={playPreview} onMouseLeave={pausePreview}>
        <div className="pcover__layer p6__ring" />
        <div className="pcover__layer p6__canvas">
          <img src="/images/portfolio-lab/projects/blindbuy-desktop.png" alt="Blind Buy desktop experience" loading="lazy" decoding="async" />
          {previewActive && (
            <video ref={videoRef} className="pcover__video" src="/images/portfolio-lab/projects/blindbuy-preview.mp4" autoPlay muted loop playsInline preload="none" />
          )}
        </div>
        <div className="pcover__layer p6__strip">
          <img src="/images/portfolio-lab/projects/blindbuy-mobile.png" alt="Blind Buy mobile showcase" loading="lazy" decoding="async" />
        </div>
      </div>
    );
  }

  if (slug !== 'sehrifinder') {
    const project = PORTFOLIO_PROJECTS.find((item) => item.slug === slug);
    const [desktop, phone] = project?.sources ?? [];
    return (
      <div className="pcover pcover--auto" style={{ background: project?.background }}>
        {desktop && (
          <div className="pcover__layer pauto__desktop">
            <img src={desktop.src} alt={desktop.alt} loading="lazy" decoding="async" />
          </div>
        )}
        {phone && (
          <div className="pcover__layer pcover__phone pauto__phone">
            <div className="pcover__phone-screen">
              <img src={phone.src} alt={phone.alt} loading="lazy" decoding="async" />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="pcover pcover--sehrifinder" onMouseEnter={playPreview} onMouseLeave={pausePreview}>
      <div className="pcover__layer p7__desktop">
        <img src="/images/portfolio-lab/projects/sehri-desktop.webp" alt="Sehri Finder desktop" loading="lazy" decoding="async" />
      </div>
      <div className="pcover__layer pcover__phone p7__phone">
        <div className="pcover__phone-screen">
          <img src="/images/portfolio-lab/projects/sehri-mobile.webp" alt="Sehri Finder mobile discovery" loading="lazy" decoding="async" />
          {previewActive && (
            <video ref={videoRef} className="pcover__video" src="/images/portfolio-lab/projects/sehri-preview.mp4" autoPlay muted loop playsInline preload="none" />
          )}
        </div>
      </div>
    </div>
  );
}
