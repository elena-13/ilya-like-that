import { execSync } from 'node:child_process';
import { test, expect, type Page } from '@playwright/test';

import { loginAs, userA } from './helpers/auth';

// Match the gifts created by scripts/seed-e2e.ts.
const AVAILABLE_GIFT = 'E2E Test Gift';
const BOOKED_GIFT = 'E2E Booked Gift';

function blocks(page: Page) {
  return {
    available: page.getByTestId('wishlist-available'),
    booked: page.getByTestId('wishlist-booked'),
  };
}

test.describe('wishlist order on the home page', () => {
  test.beforeEach(() => {
    execSync('npm run seed:e2e', { stdio: 'inherit' });
  });

  test('available gifts come first, booked ones below them', async ({ page }) => {
    await page.goto('/');
    const { available, booked } = blocks(page);

    await expect(available.getByRole('article', { name: AVAILABLE_GIFT })).toBeVisible();
    await expect(booked.getByRole('article', { name: BOOKED_GIFT })).toBeVisible();
    await expect(available.getByRole('article', { name: BOOKED_GIFT })).toHaveCount(0);

    // Below, not beside: the booked block starts after the available one ends.
    const availableBox = await available.boundingBox();
    const bookedBox = await booked.boundingBox();
    expect(availableBox && bookedBox).toBeTruthy();
    expect(bookedBox!.y).toBeGreaterThanOrEqual(availableBox!.y + availableBox!.height);
  });

  test('a gift booked from the card stays in place until the page reloads', async ({
    page,
    context,
  }) => {
    await loginAs(context, userA);
    await page.goto('/');
    const { available, booked } = blocks(page);

    const card = available.getByRole('article', { name: AVAILABLE_GIFT });
    await card.hover();
    await card.getByRole('button', { name: 'Book', exact: true }).click();
    await expect(card.getByText('your gift').filter({ visible: true })).toBeVisible();

    // That was only the optimistic update. Wait until the server has re-rendered
    // the page with fresh data, where the gift is booked.
    await expect(page.getByRole('article', { name: AVAILABLE_GIFT })).toHaveAttribute(
      'data-server-status',
      'booked',
    );

    // The card must not jump away even though the fresh data says it's booked.
    await expect(available.getByRole('article', { name: AVAILABLE_GIFT })).toBeVisible();
    await expect(booked.getByRole('article', { name: AVAILABLE_GIFT })).toHaveCount(0);

    // On the next visit it is sorted with the other booked gifts.
    await page.reload();
    await expect(booked.getByRole('article', { name: AVAILABLE_GIFT })).toBeVisible();
    await expect(available).toHaveCount(0);
  });
});
