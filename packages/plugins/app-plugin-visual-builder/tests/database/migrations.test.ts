import path from 'node:path';

import { describeMigration } from '@nocobase/app-testing/server';

describeMigration('202612010010_visual_builder_create_pages', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderPages').toExist();
    await expectCollection('visualBuilderPages').toHaveField('blocks', {
      type: 'json',
      nullable: false,
    });
    await expectCollection('visualBuilderPages').toHaveField('builderTable', {
      type: 'string',
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderPages').not.toExist();
  },
});
