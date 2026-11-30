import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  nav: {
    visualBuilder: 'Visual builder',
    visualBuilderDescription:
      'Build tables, pages and rules without code or AI.',
  },
  access: {
    tableActions: {
      read: 'View',
      create: 'Create',
      update: 'Edit',
      delete: 'Delete',
    },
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
    tableTitle: 'Title',
    tableName: 'Name',
    description: 'Description',
    new: 'New table',
    loadFailed: 'The tables could not be loaded.',
  },
  table: {
    tabs: {
      fields: 'Fields',
      records: 'Records',
    },
    systemTitles: {
      id: 'ID',
      createdAt: 'Created at',
      updatedAt: 'Updated at',
    },
    physical: 'database table {{tableName}}',
    edit: 'Edit',
    drop: 'Delete table',
    fields: 'Fields',
    addField: 'Add field',
    system: 'Automatic',
    actions: 'Actions',
    editField: 'Edit {{title}}',
    dropField: 'Delete {{title}}',
    loadFailed: 'This table could not be loaded. It may have been deleted.',
  },
  fields: {
    new: 'New field',
    title: 'Title',
    kind: 'Type',
    name: 'Name',
    nameHint:
      'Starts with a lowercase letter; letters and digits only. It cannot be changed later.',
    required: 'Required',
    optionalWhenAdded:
      'A field added to an existing table is optional, because the records already in it have no value for it.',
    remove: 'Remove field',
    choices: 'Choices',
    choicesHint:
      'One choice per line. Choices can be added later but never removed.',
  },
  kinds: {
    text: 'Short text',
    longText: 'Long text',
    integer: 'Whole number',
    decimal: 'Decimal number',
    boolean: 'Yes / no',
    date: 'Date',
    datetime: 'Date and time',
    choice: 'Choice',
  },
  create: {
    title: 'New table',
    description:
      'The table is created in the database as soon as you confirm. You can add fields later.',
    fields: 'Fields',
    systemFields:
      'Every table also gets an id, a creation date and an update date, filled in automatically.',
    addField: 'Add another field',
    submit: 'Create table',
  },
  addField: {
    title: 'Add a field to {{table}}',
    submit: 'Add field',
  },
  edit: {
    title: 'Edit {{title}}',
    choicesKept: 'Keep every existing choice; you can only add new ones.',
  },
  drop: {
    tableTitle: 'Delete the table {{title}}?',
    fieldTitle: 'Delete the field {{title}}?',
    tableWarning:
      'The table and every record in it are deleted from the database. This cannot be undone.',
    fieldWarning:
      'The field and its value in every record are deleted from the database. This cannot be undone.',
    records_one: '{{count}} record will lose this data.',
    records_other: '{{count}} records will lose this data.',
    typeName: 'Type {{name}} to confirm',
    confirm: 'Delete permanently',
  },
  actions: {
    cancel: 'Cancel',
    save: 'Save',
  },
  errors: {
    RECORD_NOT_FOUND: 'This record no longer exists.',
    TABLE_EXISTS: 'A table with this name already exists.',
    FIELD_EXISTS: 'This table already has a field with this name.',
    CHOICES_REMOVED:
      'Existing choices cannot be removed, because records may use them.',
    CONFIRMATION_REQUIRED: 'Type the exact name to confirm.',
    INVALID_INPUT:
      'Some values are not valid. Check the names, titles and choices.',
    AUTHORIZATION_DENIED: 'You do not have «Visual builder · Manage tables».',
    unknown: 'Something went wrong. Try again.',
  },
  records: {
    none: '— None —',
    editTitle: 'Edit record {{id}}',
    newTitle: 'New record in {{table}}',
    invalid: 'Check these fields: {{fields}}.',
    deleteTitle: 'Delete record {{id}}',
    deleteWarning:
      'The record is deleted from the database. This cannot be undone.',
    delete: 'Delete',
    yes: 'Yes',
    no: 'No',
    noAccess: 'Your role cannot see these records',
    noAccessDescription:
      'Building a table does not grant access to its data. An administrator grants it per table in Roles and permissions › a role › Builder tables.',
    loadFailed: 'The records could not be loaded.',
    count_one: '{{count}} record',
    count_other: '{{count}} records',
    new: 'New record',
    empty: 'No records yet.',
    previous: 'Previous',
    next: 'Next',
    page: 'Page {{page}} of {{pages}}',
  },
  roleTab: {
    title: 'Builder tables',
    description:
      'What this role may do with the records of the tables built in the visual builder. Building tables is granted apart, under Visual builder.',
    everyTable: 'Every table',
    everyTableHint: 'Includes the tables created later.',
    droppedTable: '{{name}} (deleted table)',
    table: 'Table',
  },
};

/**
 * English is the source of truth for this plugin's locale shape.
 */
export type VisualBuilderResource = LocaleResource<typeof enUS>;

export default enUS;
