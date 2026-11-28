'use client';

import { useState } from 'react';

import WishlistItemCard from './WishlistItemCard';

import type { WishlistItem } from '@/payload-types';
import { WishlistEmptyState } from './WishlistEmptyState';
import { mixOrder } from '../utils/mixOrder';

type WishlistListProps = {
  items: WishlistItem[];
};

const isBooked = (item: WishlistItem) => item.status === 'booked';

function Columns({ items, testId }: { items: WishlistItem[]; testId: string }) {
  return (
    <div
      data-testid={testId}
      // A grid, not CSS columns: columns fill top to bottom and balance their
      // heights, so a few gifts ended up stacked 2-1-2-1 instead of in one row.
      className="grid grid-cols-1 items-start gap-x-8 pt-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <WishlistItemCard key={item.id} item={item} />
      ))}
    </div>
  );
}

export default function WishlistList({ items }: WishlistListProps) {
  // Which gifts go in the "available" block is decided once, when the page
  // loads. Booking re-renders the page with fresh data, and moving the card
  // then would yank it away right under the guest's finger.
  const [availableOnLoad] = useState(
    () => new Set(items.filter((item) => !isBooked(item)).map((item) => item.id)),
  );

  // Two separate blocks, not one sorted list, so booked gifts always start on
  // a new row instead of filling the gaps after the last available ones.
  const mixed = mixOrder(items);
  const available = mixed.filter((item) => availableOnLoad.has(item.id));
  // Gifts added after the page loaded land here too, by their own status.
  const rest = mixed.filter((item) => !availableOnLoad.has(item.id));
  const late = rest.filter((item) => !isBooked(item));
  const booked = rest.filter(isBooked);

  if (items.length === 0) return <WishlistEmptyState />;

  return (
    <div className="flex flex-col gap-8">
      {available.length + late.length > 0 && (
        <Columns testId="wishlist-available" items={[...available, ...late]} />
      )}
      {booked.length > 0 && <Columns testId="wishlist-booked" items={booked} />}
    </div>
  );
}
