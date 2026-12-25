'use client';

import { useEffect } from 'react';

const SECTIONS = ['capabilities', 'work', 'again'];

/** Fetches and decodes the pictures of the heavy sections, one at a time, while they are still two screens away. */
export default function ScrollAhead() {
  useEffect(() => {
    let disposed = false;
    let queue = Promise.resolve();
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        entry.target.querySelectorAll('img').forEach((img) => {
          queue = queue.then(() => {
            if (disposed) return;
            img.loading = 'eager';
            return img.decode().catch(() => {});
          });
        });
      }),
      { rootMargin: '200% 0px' }
    );
    SECTIONS.forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => { disposed = true; observer.disconnect(); };
  }, []);
  return null;
}
