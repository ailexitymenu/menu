'use client';

import { Search, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MenuCategory } from '@/lib/types';
import { DietMark } from '../icons';
import { ItemCard } from './item-card';
import { ScrollProgress } from './scroll-progress';

const STICKY_OFFSET = 88;
const normalise = (text: string) => text.normalize('NFKD').toLowerCase();

export function MenuBrowser({ categories }: { categories: MenuCategory[] }) {
  const [query, setQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [active, setActive] = useState(categories[0]?.id ?? '');
  const tabs = useRef<HTMLDivElement>(null);
  const lockUntil = useRef(0);

  const visible = useMemo(() => {
    const words = normalise(query).split(/\s+/).filter(Boolean);
    return categories
      .map((category) => ({
        ...category,
        items: category.items.filter((item) => {
          if (vegOnly && !item.is_veg) return false;
          const text = normalise(`${item.name} ${item.description ?? ''} ${category.name}`);
          return words.every((word) => text.includes(word));
        }),
      }))
      .filter((category) => category.items.length > 0);
  }, [categories, query, vegOnly]);

  // Scroll-spy: the active tab is the last section whose heading has reached the sticky bar.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      if (Date.now() < lockUntil.current) return;
      let current = visible[0]?.id ?? '';
      for (const { id } of visible) {
        const top = document.getElementById(`cat-${id}`)?.getBoundingClientRect().top;
        if (top !== undefined && top <= STICKY_OFFSET) current = id;
      }
      // A short last section cannot reach the bar, so the end of the page counts as being in it.
      const { scrollHeight, clientHeight, scrollTop } = document.documentElement;
      if (scrollTop > 0 && scrollTop + clientHeight >= scrollHeight - 2) current = visible.at(-1)?.id ?? current;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [visible]);

  useEffect(() => {
    const bar = tabs.current;
    const tab = bar?.querySelector<HTMLElement>('[aria-current]');
    if (bar && tab) bar.scrollTo({ left: tab.offsetLeft - (bar.clientWidth - tab.clientWidth) / 2 });
  }, [active]);

  const jumpTo = useCallback((event: React.MouseEvent, id: string) => {
    event.preventDefault();
    // Short last sections never reach the top, so trust the tap over the scroll position for a moment.
    lockUntil.current = Date.now() + 900;
    setActive(id);
    document.getElementById(`cat-${id}`)?.scrollIntoView();
  }, []);

  const clear = () => {
    setQuery('');
    setVegOnly(false);
  };

  return (
    <>
      <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 pb-1 pt-4">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dishes"
            aria-label="Search dishes"
            className="field pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-0 top-0 grid h-11 w-11 place-items-center text-ink-soft">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={vegOnly}
          onClick={() => setVegOnly((v) => !v)}
          className={`flex min-h-[2.75rem] shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors ${
            vegOnly ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink'
          }`}
        >
          <DietMark veg /> Veg only
        </button>
      </div>

      <nav aria-label="Menu categories" className="sticky top-0 z-10 bg-white/95 backdrop-blur">
        <div ref={tabs} className="no-scrollbar relative mx-auto flex max-w-3xl gap-7 overflow-x-auto scroll-smooth px-4">
          {visible.map(({ id, name }) => (
            <a
              key={id}
              href={`#cat-${id}`}
              onClick={(e) => jumpTo(e, id)}
              aria-current={active === id ? 'true' : undefined}
              className={`flex min-h-[3rem] shrink-0 items-center text-[0.9375rem] font-semibold transition-colors ${
                active === id ? 'text-ink' : 'text-neutral-500 hover:text-ink'
              }`}
            >
              {name}
            </a>
          ))}
        </div>
        <ScrollProgress />
      </nav>

      <main className="mx-auto max-w-3xl px-4 pb-10">
        <p role="status" className="sr-only">
          {query || vegOnly ? `${visible.reduce((n, c) => n + c.items.length, 0)} dishes found` : ''}
        </p>
        {visible.map((category, c) => (
          <section key={category.id} id={`cat-${category.id}`} aria-labelledby={`title-${category.id}`} className="scroll-mt-12 pt-10">
            <h2 id={`title-${category.id}`} className="display mb-4 text-[2.5rem]">{category.name}</h2>
            <ul className="grid gap-x-10 sm:grid-cols-2">
              {category.items.map((item, i) => (
                <ItemCard key={item.id} item={item} eager={c === 0 && i < 2} />
              ))}
            </ul>
          </section>
        ))}
        {visible.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-lg font-semibold">
              {categories.length === 0 ? 'This menu is being prepared' : 'No dishes match'}
            </p>
            <p className="mt-1 text-sm text-ink-soft">
              {categories.length === 0 ? 'Please check back soon or ask the staff.' : 'Try another word or turn off the veg filter.'}
            </p>
            {categories.length > 0 && (
              <button type="button" onClick={clear} className="btn-outline mt-5">Show the full menu</button>
            )}
          </div>
        )}
      </main>
    </>
  );
}
