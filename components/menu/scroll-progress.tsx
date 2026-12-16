'use client';

import { useEffect, useRef } from 'react';

/** How far the guest has scrolled. Replaces the browser scroll bar, which globals.css hides. */
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const { scrollHeight, clientHeight, scrollTop } = document.documentElement;
      const room = scrollHeight - clientHeight;
      const done = room > 0 ? Math.min(1, Math.max(0, scrollTop / room)) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${done})`;
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', queue, { passive: true });
    // Searching or filtering changes the page height without a scroll.
    const resized = new ResizeObserver(queue);
    resized.observe(document.body);
    return () => {
      window.removeEventListener('scroll', queue);
      resized.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div className="h-[3px] bg-line" aria-hidden="true">
      <div ref={bar} className="h-full origin-left bg-[color:var(--theme-text)]" style={{ transform: 'scaleX(0)' }} />
    </div>
  );
}
