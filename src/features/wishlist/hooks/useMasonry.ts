import { useLayoutEffect, useRef } from 'react';

/** Height of one grid row track: cards span as many as they need. */
const ROW_UNIT = 4;

/**
 * Masonry on top of a CSS grid: each child spans as many thin rows as it is
 * tall, so the grid's own auto-placement drops every card into the first free
 * spot, which sits under the shortest card above it. No holes, and the DOM
 * (and tab) order stays the reading order.
 *
 * Until it has measured the cards (on the server, before hydration) the grid
 * stays a plain grid with normal rows.
 */
export function useMasonry<T extends HTMLElement>(deps: unknown[]) {
  const ref = useRef<T>(null);

  useLayoutEffect(() => {
    const grid = ref.current;
    if (!grid) return;

    const cells = Array.from(grid.children) as HTMLElement[];

    const layout = () => {
      for (const cell of cells) {
        // offsetHeight ignores the cards' tilt, unlike getBoundingClientRect.
        const span = Math.ceil(cell.offsetHeight / ROW_UNIT);
        cell.style.gridRowEnd = `span ${span}`;
      }
      grid.style.gridAutoRows = `${ROW_UNIT}px`;
    };

    layout();
    // Images loading, booking labels and column count changes all resize cards.
    const observer = new ResizeObserver(layout);
    for (const cell of cells) observer.observe(cell);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return ref;
}
