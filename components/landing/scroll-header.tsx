'use client';

import { useEffect, useState } from 'react';

/** Sets data-scrolled once the page moves, so the flat header can turn into a floating pill. */
export function ScrollHeader({ className, children }: { className: string; children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return <header data-scrolled={scrolled || undefined} className={className}>{children}</header>;
}
