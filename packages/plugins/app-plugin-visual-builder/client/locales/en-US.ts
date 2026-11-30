import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  nav: {
    visualBuilder: 'Visual builder',
    visualBuilderDescription:
      'Build tables, pages and rules without code or AI.',
  },
  access: {
    section: 'Visual builder',
    settings: {
      studio: 'Visual builder',
    },
    actions: {
      use: 'Use',
      manage: 'Manage tables',
    },
  },
  page: {
    title: 'Visual builder',
    description:
      'Build systems through the interface, without code and without AI. The AI assistant stays the default way to build; the visual builder is for teams that have no access to AI.',
    restricted:
      'Only people an administrator granted «Visual builder · Use» see this page. Grant it to the IT systems team and to technical users who design systems, never to every member.',
    loading: 'Loading…',
    loadFailed: 'Your permissions could not be loaded.',
  },
  permissions: {
    title: 'Your permissions',
    use: 'Use',
    useGranted: 'You can open the visual builder.',
    manage: 'Manage tables',
    manageGranted: 'You can create, change and delete the builder’s tables.',
    manageMissing:
      'You can see the builder’s tables but not change them. Ask an administrator for «Visual builder · Manage tables».',
  },
  tables: {
    title: 'Builder tables',
    empty: 'No tables yet',
    emptyDescription:
      'Tables created in the visual builder will be listed here. They are kept apart from the tables the application’s code defines.',
  },
};

/**
 * English is the source of truth for this plugin's locale shape.
 */
export type VisualBuilderResource = LocaleResource<typeof enUS>;

export default enUS;
