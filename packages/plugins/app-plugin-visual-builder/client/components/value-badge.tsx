import type { ReactElement, ReactNode } from 'react';

import type { BadgeColor } from '../../shared/pages.js';
import { badgeClasses } from '../lib/page-grid.js';

/** A value shown as a coloured badge, as a block's `colors` set it. */
export function ValueBadge(props: {
  readonly color: BadgeColor;
  readonly children: ReactNode;
}): ReactElement {
  const classes = badgeClasses(props.color);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${classes.badge}`}
    >
      <span aria-hidden className={`size-2 rounded-full ${classes.dot}`} />
      {props.children}
    </span>
  );
}
