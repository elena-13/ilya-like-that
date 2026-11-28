import { getPayload } from 'payload';
import config from '@payload-config';

// Fixed data the e2e tests rely on. Tests look the gift up by this title.
export const E2E_GIFT_TITLE = 'E2E Test Gift';
export const E2E_PRIVATE_GIFT_TITLE = 'E2E Private Gift';
export const E2E_BOOKED_GIFT_TITLE = 'E2E Booked Gift';
export const E2E_SPARE_GIFT_TITLE = 'E2E Spare Gift';

const payload = await getPayload({ config });

// Safety net: never wipe a database that isn't the e2e one.
if (!process.env.DATABASE_URI?.includes('_e2e')) {
  console.error('Refusing to seed: DATABASE_URI is not an e2e database.');
  process.exit(1);
}

// Start from a clean state so every run sees the same data.
await payload.delete({
  collection: 'wishlist-items',
  where: { id: { exists: true } },
});

await payload.create({
  collection: 'wishlist-items',
  data: {
    title: E2E_GIFT_TITLE,
    brand: 'E2E Brand',
    status: 'available',
    version: 1,
  },
});

// A second available gift, so tests can tell available-first order apart.
await payload.create({
  collection: 'wishlist-items',
  data: {
    title: E2E_SPARE_GIFT_TITLE,
    brand: 'E2E Brand',
    status: 'available',
    version: 1,
  },
});

// Already booked by someone else: the home page lists it after the available ones.
await payload.create({
  collection: 'wishlist-items',
  data: {
    title: E2E_BOOKED_GIFT_TITLE,
    brand: 'E2E Brand',
    status: 'booked',
    bookedBy: 'someone-else@e2e.test',
    version: 2,
  },
});

// Admin-only item: guests must never see it.
await payload.create({
  collection: 'wishlist-items',
  data: {
    title: E2E_PRIVATE_GIFT_TITLE,
    status: 'available',
    version: 1,
    isPrivate: true,
  },
});

console.log(
  `Seeded "${E2E_GIFT_TITLE}", "${E2E_SPARE_GIFT_TITLE}", "${E2E_BOOKED_GIFT_TITLE}" and "${E2E_PRIVATE_GIFT_TITLE}"`,
);

// Payload keeps the DB pool open, so exit explicitly.
process.exit(0);
