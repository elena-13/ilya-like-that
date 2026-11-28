import { execSync } from 'node:child_process';
import { test, expect, type Page } from '@playwright/test';

import { loginAs, userA } from './helpers/auth';

// Match the gifts created by scripts/seed-e2e.ts.
const GIFT = 'E2E Test Gift';
const SPARE_GIFT = 'E2E Spare Gift';
const BOOKED_GIFT = 'E2E Booked Gift';

// Gift titles in the order the grid shows them.
async function gridOrder(page: Page): Promise<string[]> {
  const cards = page.getByTestId('wishlist-grid').getByRole('article');
  await expect(cards.first()).toBeVisible();
  return cards.evaluateAll((els) => els.map((el) => el.getAttribute('aria-label') ?? ''));
}

test.describe('wishlist order on the home page', () => {
  test.beforeEach(() => {
    execSync('npm run seed:e2e', { stdio: 'inherit' });
  });

  test('available gifts come first, then booked ones', async ({ page }) => {
    await page.goto('/');
    const order = await gridOrder(page);

    expect(order).toHaveLength(3);
    expect(order.at(-1)).toBe(BOOKED_GIFT);
  });

  test('booked gifts carry on the last row of available ones', async ({ page }) => {
    // Desktop Chrome is wider than lg, so the grid has 4 columns.
    await page.goto('/');
    const grid = page.getByTestId('wishlist-grid');
    const firstBox = await grid.getByRole('article').first().boundingBox();
    const bookedBox = await grid.getByRole('article', { name: BOOKED_GIFT }).boundingBox();

    // Same row as the available gifts, not a new block below them.
    expect(Math.abs(bookedBox!.y - firstBox!.y)).toBeLessThan(50);
  });

  test('a gift booked from the card stays in place until the page reloads', async ({
    page,
    context,
  }) => {
    await loginAs(context, userA);
    await page.goto('/');
    const before = await gridOrder(page);
    // Book the first card: the other available gift comes after it, so a
    // re-sort would always move it. (The order comes from ids, which change
    // with every seed, so the first card is not always the same gift.)
    const [first, second] = before;
    expect([first, second].sort()).toEqual([GIFT, SPARE_GIFT].sort());

    const card = page.getByRole('article', { name: first });
    await card.hover();
    await card.getByRole('button', { name: 'Book', exact: true }).click();
    await expect(card.getByText('your gift').filter({ visible: true })).toBeVisible();

    // That was only the optimistic update. Wait until the server has re-rendered
    // the page with fresh data, where the gift is booked.
    await expect(card).toHaveAttribute('data-server-status', 'booked');

    // The card must not move even though the fresh data says it's booked.
    expect(await gridOrder(page)).toEqual(before);

    // On the next visit it goes after the gifts that are still available.
    await page.reload();
    const after = await gridOrder(page);
    expect(after[0]).toBe(second);
    expect(after.slice(1).sort()).toEqual([BOOKED_GIFT, first].sort());
  });
});
