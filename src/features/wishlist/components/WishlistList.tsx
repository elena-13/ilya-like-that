'use client';

import { useState } from 'react';

import WishlistItemCard from './WishlistItemCard';

import type { WishlistItem } from '@/payload-types';
import { WishlistEmptyState } from './WishlistEmptyState';
import { mixOrder } from '../utils/mixOrder';
import { useMasonry } from '../hooks/useMasonry';

type WishlistListProps = {
  items: WishlistItem[];
};

const isBooked = (item: WishlistItem) => item.status === 'booked';

export default function WishlistList({ items }: WishlistListProps) {
  // Which gifts count as available is decided once, when the page loads.
  // Booking re-renders the page with fresh data, and moving the card then
  // would yank it away right under the guest's finger.
  const [availableOnLoad] = useState(
    () => new Set(items.filter((item) => !isBooked(item)).map((item) => item.id)),
  );

  // Available gifts first, then booked ones, in one flow: booked gifts carry
  // on the last row of available ones. Each group keeps the collage mix.
  const mixed = mixOrder(items);
  const rest = mixed.filter((item) => !availableOnLoad.has(item.id));
  const sorted = [
    ...mixed.filter((item) => availableOnLoad.has(item.id)),
    // Gifts added after the page loaded are placed by their own status.
    ...rest.filter((item) => !isBooked(item)),
    ...rest.filter(isBooked),
  ];
  const gridRef = useMasonry<HTMLDivElement>([sorted.map((item) => item.id).join()]);

  if (items.length === 0) return <WishlistEmptyState />;

  return (
    <div
      ref={gridRef}
      data-testid="wishlist-grid"
      // A grid, not CSS columns: columns fill top to bottom and balance their
      // heights, so a few gifts ended up stacked 2-1-2-1 instead of in one row.
      // useMasonry packs it like Pinterest, without holes under short cards.
      // items-start matters: a stretched cell would measure its span, not itself.
      className="grid grid-cols-1 items-start gap-x-8 pt-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {sorted.map((item) => (
        <div key={item.id}>
          <WishlistItemCard item={item} />
        </div>
      ))}
    </div>
  );
}
