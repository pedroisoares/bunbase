import { z } from 'zod';

import type { VisualBuilderMe } from '../../shared/access.js';

export const MeSchema: z.ZodType<VisualBuilderMe> = z
  .object({
    manageTables: z.boolean().meta({
      description:
        'Whether the caller holds the `manage` action of the `visualBuilder.studio` settings item, and so may create, alter and drop the tables the builder owns.',
    }),
  })
  .meta({ ref: 'VisualBuilderMe' });
