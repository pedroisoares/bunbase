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

describeMigration('202612010020_visual_builder_create_rules', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderRules').toExist();
    await expectCollection('visualBuilderRules').toHaveField('recipients', {
      type: 'json',
      nullable: false,
    });
    await expectCollection('visualBuilderRules').toHaveField('condition', {
      type: 'json',
      nullable: true,
    });
    await expectCollection('visualBuilderRules').toHaveField('enabled', {
      type: 'boolean',
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderRules').not.toExist();
  },
});

describeMigration('202612010030_visual_builder_create_files', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderFiles').toExist();
    await expectCollection('visualBuilderFiles').toHaveField('recordId', {
      type: 'integer',
      nullable: false,
    });
    await expectCollection('visualBuilderFiles').toHaveField('size', {
      type: 'bigInt',
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderFiles').not.toExist();
  },
});

describeMigration('202612010040_visual_builder_create_field_behaviours', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderFieldBehaviours').toExist();
    await expectCollection('visualBuilderFieldBehaviours').toHaveField(
      'transitions',
      { type: 'json', nullable: true },
    );
    await expectCollection('visualBuilderFieldBehaviours').toHaveField(
      'requiredWhen',
      { type: 'json', nullable: true },
    );
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderFieldBehaviours').not.toExist();
  },
});

describeMigration('202612010050_visual_builder_add_rule_actions', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderRules').toHaveField('actions', {
      type: 'json',
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderRules').toExist();
    await expectCollection('visualBuilderRules').not.toHaveField('actions');
  },
});

describeMigration('202612010060_visual_builder_add_rule_schedules', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderRules').toHaveField('schedule', {
      type: 'json',
      nullable: true,
    });
    await expectCollection('visualBuilderRules').toHaveField('lastRunAt', {
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderRules').not.toHaveField('schedule');
    await expectCollection('visualBuilderRules').not.toHaveField('lastRunAt');
  },
});

describeMigration('202612010070_visual_builder_create_record_changes', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderRecordChanges').toExist();
    await expectCollection('visualBuilderRecordChanges').toHaveField(
      'changes',
      { type: 'json', nullable: false },
    );
    await expectCollection('visualBuilderRecordChanges').toHaveField(
      'actorId',
      { nullable: true },
    );
    await expectCollection('visualBuilderFieldBehaviours').toHaveField(
      'restricted',
      { type: 'boolean', nullable: true },
    );
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderRecordChanges').not.toExist();
    await expectCollection('visualBuilderFieldBehaviours').not.toHaveField(
      'restricted',
    );
  },
});

describeMigration('202612010080_visual_builder_create_documents', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderDocuments').toExist();
    await expectCollection('visualBuilderDocuments').toHaveField('body', {
      type: 'text',
      nullable: false,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderDocuments').not.toExist();
  },
});

describeMigration('202612010090_visual_builder_add_page_width', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderPages').toHaveField('wide', {
      type: 'boolean',
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderPages').toExist();
    await expectCollection('visualBuilderPages').not.toHaveField('wide');
  },
});

describeMigration('202612010100_visual_builder_add_field_formats', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderFieldBehaviours').toHaveField(
      'format',
      { type: 'string', nullable: true },
    );
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderFieldBehaviours').toExist();
    await expectCollection('visualBuilderFieldBehaviours').not.toHaveField(
      'format',
    );
  },
});

describeMigration('202612010110_visual_builder_add_field_defaults', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderFieldBehaviours').toHaveField(
      'defaultValue',
      { type: 'json', nullable: true },
    );
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderFieldBehaviours').toExist();
    await expectCollection('visualBuilderFieldBehaviours').not.toHaveField(
      'defaultValue',
    );
  },
});

describeMigration('202612010120_visual_builder_add_field_sequences', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderFieldBehaviours').toHaveField(
      'sequence',
      { type: 'json', nullable: true },
    );
    await expectCollection('visualBuilderSequences').toExist();
    await expectCollection('visualBuilderSequences').toHaveField('last', {
      nullable: false,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderSequences').not.toExist();
    await expectCollection('visualBuilderFieldBehaviours').not.toHaveField(
      'sequence',
    );
  },
});

describeMigration('202612010130_visual_builder_create_comments', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderComments').toExist();
    await expectCollection('visualBuilderComments').toHaveField('body', {
      nullable: false,
    });
    await expectCollection('visualBuilderComments').toHaveField('authorId', {
      nullable: false,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderComments').not.toExist();
  },
});

describeMigration('202612010140_visual_builder_add_field_formulas', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderFieldBehaviours').toHaveField(
      'formula',
      { type: 'json', nullable: true },
    );
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderFieldBehaviours').not.toHaveField(
      'formula',
    );
  },
});

describeMigration('202612010150_visual_builder_create_templates', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderTemplates').toExist();
    await expectCollection('visualBuilderTemplates').toHaveField('values', {
      type: 'json',
      nullable: false,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderTemplates').not.toExist();
  },
});

describeMigration('202612010160_visual_builder_create_public_forms', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderPublicForms').toExist();
    await expectCollection('visualBuilderPublicForms').toHaveField('fields', {
      type: 'json',
      nullable: false,
    });
    await expectCollection('visualBuilderFormSubmissions').toExist();
    await expectCollection('visualBuilderFormSubmissions').toHaveField(
      'challenge',
      { nullable: false },
    );
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderFormSubmissions').not.toExist();
    await expectCollection('visualBuilderPublicForms').not.toExist();
  },
});

describeMigration('202612010170_visual_builder_create_webhooks', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderWebhooks').toExist();
    await expectCollection('visualBuilderWebhooks').toHaveField('events', {
      type: 'json',
      nullable: false,
    });
    await expectCollection('visualBuilderWebhookDeliveries').toExist();
    await expectCollection('visualBuilderWebhookDeliveries').toHaveField(
      'status',
      { nullable: true },
    );
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderWebhookDeliveries').not.toExist();
    await expectCollection('visualBuilderWebhooks').not.toExist();
  },
});

describeMigration('202612010180_visual_builder_add_field_limits', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderFieldBehaviours').toHaveField(
      'limits',
      { type: 'json', nullable: true },
    );
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderFieldBehaviours').not.toHaveField(
      'limits',
    );
  },
});

describeMigration('202612100100_visual_builder_create_external_tables', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderExternalTables').toExist();
    await expectCollection('visualBuilderExternalTables').toHaveField(
      'definition',
      { type: 'json', nullable: false },
    );
    await expectCollection('visualBuilderExternalTables').toHaveField(
      'physicalTable',
      { type: 'string', nullable: false },
    );
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderExternalTables').not.toExist();
  },
});

describeMigration('202612100200_visual_builder_create_external_changes', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderExternalChanges').toExist();
    await expectCollection('visualBuilderExternalChanges').toHaveField(
      'recordKey',
      { type: 'string', nullable: false },
    );
    await expectCollection('visualBuilderExternalChanges').toHaveField(
      'valuesBefore',
      { type: 'json', nullable: true },
    );
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderExternalChanges').not.toExist();
  },
});

describeMigration('202612100300_visual_builder_create_external_sources', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('visualBuilderExternalSources').toExist();
    await expectCollection('visualBuilderExternalSources').toHaveField(
      'passwordSealed',
      { type: 'text', nullable: false },
    );
    await expectCollection('visualBuilderExternalSources').toHaveField(
      'writable',
      { type: 'boolean', nullable: false },
    );
  },
  down: async ({ expectCollection }) => {
    await expectCollection('visualBuilderExternalSources').not.toExist();
  },
});
