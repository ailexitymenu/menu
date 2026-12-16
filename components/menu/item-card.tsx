import { Sparkles } from 'lucide-react';
import Image from 'next/image';
import { memo } from 'react';
import { rupees } from '@/lib/format';
import type { Item } from '@/lib/types';
import { DietMark } from '../icons';

export const BLUR =
  'data:image/gif;base64,R0lGODlhAQABAIAAAOTk5AAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==';

export const ItemCard = memo(function ItemCard({ item, eager }: { item: Item; eager: boolean }) {
  const soldOut = !item.is_available;
  return (
    <li className="flex gap-5 border-t border-line py-5">
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <DietMark veg={item.is_veg} />
          {item.is_special && (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-ink">
              <Sparkles className="h-3 w-3" aria-hidden="true" /> Special
            </span>
          )}
          {soldOut && (
            <span className="rounded-full bg-mist px-2 py-0.5 text-xs font-semibold text-ink-soft">Sold out</span>
          )}
        </div>
        <h3 className={`break-words text-[1.0625rem] font-semibold leading-snug ${soldOut ? 'text-neutral-500' : ''}`}>{item.name}</h3>
        <p className={`mt-0.5 font-semibold tabular-nums ${soldOut ? 'text-neutral-500' : 'text-[color:var(--theme-text)]'}`}>
          {rupees(item.price)}
        </p>
        {item.description && (
          <p className={`mt-1.5 break-words text-sm leading-relaxed ${soldOut ? 'text-neutral-500' : 'text-ink-soft'}`}>{item.description}</p>
        )}
      </div>
      {item.image_url && (
        <Image
          src={item.image_url}
          alt={item.name}
          width={112}
          height={112}
          sizes="112px"
          placeholder="blur"
          blurDataURL={BLUR}
          priority={eager}
          className={`h-28 w-28 shrink-0 object-cover ${soldOut ? 'opacity-50 grayscale' : ''}`}
        />
      )}
    </li>
  );
});
