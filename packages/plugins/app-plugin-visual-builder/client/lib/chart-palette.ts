import { useEffect, useState } from 'react';

import type { ChartPalette } from './chart.js';

/**
 * A colour of the theme as `rgb()`, which ECharts can blend for hovering and shading: the theme writes its colours as
 * `oklch()`, which ECharts does not read, so a canvas paints one pixel in it and reads the pixel back.
 */
function resolve(css: string, fallback: string, alpha = 1): string {
  if (typeof document === 'undefined') return fallback;
  const probe = document.createElement('span');
  probe.style.color = css;
  probe.style.display = 'none';
  document.body.append(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  let rgb: [number, number, number] | null = null;
  // A colour of the theme may be see-through, such as a dark theme's borders: its own alpha is kept.
  let own = 1;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (context && computed) {
      context.fillStyle = computed;
      context.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(
        0,
        0,
        1,
        1,
      ).data;
      if (a > 0) {
        rgb = [r, g, b];
        own = Math.round((a / 255) * 100) / 100;
      }
    }
  } catch {
    rgb = null;
  }
  if (!rgb) {
    const match = /rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(computed);
    if (!match) return fallback;
    rgb = [Number(match[1]), Number(match[2]), Number(match[3])];
  }
  const opacity = Math.round(alpha * own * 100) / 100;
  return opacity < 1
    ? `rgba(${rgb.join(', ')}, ${String(opacity)})`
    : `rgb(${rgb.join(', ')})`;
}

/** `color` laid over `surface` at `share`, as a solid `rgb()`; `color` itself when either is not one. */
function over(color: string, surface: string, share: number): string {
  const parse = (text: string) =>
    /rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(text)?.slice(1).map(Number);
  const top = parse(color);
  const bottom = parse(surface);
  if (!top || !bottom) return color;
  return `rgb(${top
    .map((channel, index) =>
      Math.round(channel * share + (bottom[index] ?? 0) * (1 - share)),
    )
    .join(', ')})`;
}

/** The chart colours of the application's theme as it is now, light or dark. */
export function readPalette(): ChartPalette {
  const series = [1, 2, 3, 4, 5].map((slot, index) =>
    resolve(
      `var(--chart-${String(slot)})`,
      ['#257de0', '#f47230', '#00b894', '#f2a600', '#6a4ce2'][index],
    ),
  );
  const surface = resolve('var(--card)', '#ffffff');
  return {
    series,
    muted: resolve('var(--muted-foreground)', '#8a8a8a', 0.55),
    text: resolve('var(--foreground)', '#191919'),
    mutedText: resolve('var(--muted-foreground)', '#666666'),
    grid: resolve('var(--border)', '#e5e5e5'),
    surface,
    tint: over(series[0] ?? '', surface, 0.1),
  };
}

/** The theme's chart colours, read again when the theme changes between light and dark. */
export function usePalette(): ChartPalette {
  const [palette, setPalette] = useState(readPalette);
  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setPalette(readPalette()));
    observer.observe(root, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-theme'],
    });
    return () => observer.disconnect();
  }, []);
  return palette;
}
