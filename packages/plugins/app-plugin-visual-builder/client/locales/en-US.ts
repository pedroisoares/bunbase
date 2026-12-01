import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  nav: {
    pages: 'Pages',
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
    linksTo: 'Links to {{table}}',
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
    attachmentHint:
      'Holds files; never required. Files are added when the record is saved.',
    indexed: 'Fast search',
    indexedHint:
      'Keeps an index so that filtering and ordering by this field stay fast on large tables.',
    unique: 'Unique',
    target: 'Links to',
    chooseTarget: '— Choose a table —',
    targetHint:
      'Each record picks one record of that table, shown by its first short text field.',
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
    link: 'Link to a table',
    text: 'Short text',
    longText: 'Long text',
    integer: 'Whole number',
    decimal: 'Decimal number',
    boolean: 'Yes / no',
    date: 'Date',
    datetime: 'Date and time',
    choice: 'Choice',
    attachment: 'Attachments (files)',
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
    close: 'Close',
  },
  errors: {
    FILE_TOO_LARGE: 'The file is larger than the file storage allows.',
    FILES_UNAVAILABLE:
      'This application stores no files. Ask an administrator to set up file storage.',
    TOO_MANY_FILES: 'This field already holds as many files as it can (20).',
    INVALID_FILE: 'The file could not be read. Choose it again.',
    FILE_NOT_FOUND: 'This file no longer exists.',
    IMPORT_TOO_LARGE: 'The file is too large to import (at most 20 MB).',
    LINK_TARGET_NOT_EXPORTED: 'Export the tables these fields link to as well.',
    TABLE_LINKED:
      'Other tables link to this one. Delete their link fields first.',
    RECORD_LINKED: 'Other records link to this one, so it cannot be deleted.',
    VALUES_NOT_UNIQUE:
      'Some records already repeat a value, so the field cannot be unique.',
    PAGE_EXISTS: 'A page with this name already exists.',
    PAGE_NOT_FOUND: 'This page no longer exists.',
    RULE_EXISTS: 'A rule with this name already exists.',
    RULE_NOT_FOUND: 'This rule no longer exists.',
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
  files: {
    usage: 'Visual builder attachments',
    count_one: '{{count}} file',
    count_other: '{{count}} files',
    download: 'Download {{name}}',
    remove: 'Remove {{name}}',
    openFailed: 'The file could not be opened.',
    add: 'Add files',
    uploading: 'Sending files…',
    afterSave: 'Sent when you save.',
    notAllStored:
      'Record {{id}} was saved, but some files were not. Add them again here.',
  },
  import: {
    button: 'Import CSV',
    title: 'Import into {{table}}',
    description:
      'Adds a record for each row of a CSV file whose first row names the fields, at most {{max}} rows. Every row is added, or none.',
    choose: 'Choose CSV file',
    chooseAnother: 'Choose another file',
    template: 'Download template',
    formats:
      'Columns are matched to fields by title. Dates as 31/12/2026, numbers as 1.234,56 or 1234.56, yes or no as yes/no, and a link by the name of the record.',
    checking: 'Checking the file…',
    importing: 'Importing…',
    done_one: '{{count}} record imported.',
    done_other: '{{count}} records imported.',
    rows_one: 'The file has {{count}} row.',
    rows_other: 'The file has {{count}} rows.',
    columns: 'Columns',
    ignored: 'ignored',
    problemsTitle_one: '{{count}} cell cannot be imported',
    problemsTitle_other: '{{count}} cells cannot be imported',
    line: 'Line',
    field: 'Field',
    value: 'Value',
    problem: 'Problem',
    moreProblems_one: 'And {{count}} more.',
    moreProblems_other: 'And {{count}} more.',
    fixAndRetry: 'Nothing was imported. Correct the file and choose it again.',
    close: 'Close',
    submit_one: 'Import {{count}} record',
    submit_other: 'Import {{count}} records',
    problems: {
      missingColumn: 'The file has no column for this required field.',
      required: 'A value is required.',
      invalid: 'Expected {{expected}}.',
      tooLong: 'Too long for this field.',
      unknownChoice: 'Not one of the field’s choices.',
      linkNotFound: 'No record of the linked table has this name.',
      linkAmbiguous:
        'More than one record of the linked table has this name; use #id.',
      repeatedInFile: 'Repeats a value of another row; this field is unique.',
      alreadyExists:
        'Another record already holds this value; this field is unique.',
    },
    expected: {
      text: 'text',
      longText: 'text',
      integer: 'a whole number',
      decimal: 'a number, such as 1234.56',
      boolean: 'yes or no',
      date: 'a date, such as 31/12/2026',
      datetime: 'a date and time, such as 31/12/2026 14:30',
      choice: 'one of the choices',
      link: 'the name of a record',
      attachment: 'nothing',
    },
  },
  records: {
    search: 'Search records',
    searchPlaceholder: 'Search…',
    sortBy: 'Order by {{field}}',
    linkSearch: 'Search {{field}}',
    linkSearchPlaceholder: 'Search…',
    linkUnavailable: '— Your role cannot see that table —',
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
  pages: {
    heading: 'Pages',
    new: 'New page',
    empty: 'No pages yet',
    emptyDescription:
      'A page shows a table to the people who use the system, through blocks: a table of records, a form and the details of a record.',
    loadFailed: 'The pages could not be loaded.',
    createTitle: 'New page',
    createDescription:
      "Choose the table the page shows. It starts with the table's records and a form that adds one; change its blocks next.",
    pageTitle: 'Title',
    pageName: 'Name',
    nameHint: 'Camel case, used in the page address; it does not change.',
    table: 'Table',
    chooseTable: 'Choose a table',
    noTables: 'Create a table first: every page shows one.',
    create: 'Create page',
    showsTable: 'shows {{table}}',
    open: 'Open page',
    delete: 'Delete page',
    deleteTitle: 'Delete the page {{title}}?',
    deleteWarning:
      'The page goes away for everyone. Its table and records stay as they are.',
    saved: 'Page saved.',
    tableMissing:
      'The table this page shows no longer exists. Delete the page, or create the table again.',
  },
  behaviour: {
    states: 'States',
    limitChanges: 'Limit the changes between choices',
    statesHint:
      'Tick the choices a record may change to from each choice. A choice with nothing ticked is final: a record that holds it keeps it. A new record may start with any choice.',
    from: 'From → to',
    final: 'final',
    allow: 'Allow from {{from}} to {{to}}',
    requiredWhen: 'Required sometimes',
    onlyWhen: 'Required only while another field holds a value',
  },
  ruleActions: {
    setHintScheduled:
      'Saved in each record the rule acts on, without setting off other rules.',
    addEmail: 'Send an e-mail',
    email: 'Send an e-mail',
    emailTo: 'To',
    emailInvalid: 'Not e-mail addresses: {{addresses}}',
    emailFields: 'And the addresses in the fields:',
    emailSubject: 'Subject',
    emailBody: 'Text',
    emailHint:
      'Sent once the change is saved, through the e-mail channel of the notification settings. Write {{example}} to show a value of the record.',
    title: 'Actions',
    hint: 'What the rule does to records besides notifying.',
    addSet: 'Fill a field',
    addCreate: 'Add a record',
    set: 'Fill a field of the record',
    create: 'Add a record to a table',
    field: 'Field to fill',
    table: 'Table',
    remove: 'Remove action',
    sourceOf: 'Where {{field}} takes its value from',
    valueOf: 'Value of {{field}}',
    templatePlaceholder: 'Text, with fields such as {{example}}',
    setHint:
      'Filled in as part of the same change, before the record is checked and saved.',
    createHint:
      'Added once the change is saved. The new record does not set off rules of its own.',
    deletedHint:
      'A deleted record has no fields to fill; remove this action or choose another event.',
    sources: {
      value: 'A value',
      template: 'Text with fields',
      field: 'The value of a field',
      now: 'The moment the rule fires',
      record: 'The record that set off the rule',
      skip: 'Leave empty',
    },
  },
  rules: {
    notify: 'Notify people',
    heading: 'Rules',
    new: 'New rule',
    empty: 'No rules yet',
    emptyDescription:
      'A rule notifies people when a record of a table is created, changed or deleted, for example «when a request is approved, notify the loans team».',
    loadFailed: 'The rules could not be loaded.',
    createTitle: 'New rule',
    editTitle: 'Edit the rule {{title}}',
    createDescription:
      "Only the people who may see the table's records receive it, and never the person who made the change. Each person chooses push and email for rules in their notification settings.",
    ruleTitle: 'Title',
    ruleName: 'Name',
    when: 'When',
    table: 'Table',
    event: 'A record is',
    events: {
      created: 'created',
      updated: 'changed',
      deleted: 'deleted',
      scheduled: 'checked on a schedule',
    },
    summary: {
      created: 'When a record of {{table}} is created',
      updated: 'When a record of {{table}} is changed',
      deleted: 'When a record of {{table}} is deleted',
      scheduled: 'On a schedule, for the records of {{table}}',
    },
    onlyWhen: 'Only when a field has a value',
    conditionField: 'Field',
    chooseField: 'Choose a field',
    conditionValue: 'Value',
    becomesHint:
      'A change notifies when the record comes to have this value, not on every later change while it keeps it.',
    recipients: 'Notify',
    recipientsHint:
      "Roles reach everyone the role is assigned to. Whoever may not see the table's records is left out.",
    roles: 'Roles',
    people: 'People',
    searchPeople: 'Search people by name or email',
    noPeople: 'No one matches.',
    removePerson: 'Remove {{name}}',
    message: 'Message',
    messageHint:
      'Write {{example}} to show a value of the record, or click a field below to add it.',
    messageTitle: 'Notification title',
    messageBody: 'Text (optional)',
    insertField: 'Add a field:',
    page: 'Page the notification opens',
    noPage: 'No page',
    enabled: 'Rule switched on',
    off: 'Off',
    create: 'Create rule',
    save: 'Save rule',
    delete: 'Delete rule',
    confirmDelete: 'Delete for good',
    deleteWarning:
      'The rule is deleted and notifies no one again. Click again to confirm.',
  },
  schedule: {
    every: 'Repeat',
    weekday: 'On',
    day: 'Day of the month',
    minute: 'Minutes past the hour',
    at: 'At',
    timezone: 'Times in {{timezone}}.',
    next: 'Next run: {{at}}.',
    last: 'Last run: {{at}}.',
    dated: 'Only records whose date…',
    dateField: 'Date',
    dateIs: 'Is',
    days: 'Days',
    hint: 'Each run acts on every record that meets the conditions, at most 500, and starts up to 5 minutes after the time.',
    runNow: 'Run now',
    runNowHint: 'Runs the rule once now, without changing its schedule.',
    ran_one: 'Ran on {{count}} record.',
    ran_other: 'Ran on {{count}} records.',
    periods: {
      hour: 'Every hour',
      day: 'Every day',
      week: 'Every week',
      month: 'Every month',
    },
    relations: {
      olderThan: 'passed more than',
      within: 'falls within the next',
    },
    dateHints: {
      olderThan:
        'For example: opened more than 2 days ago. With 0, every date that has already passed.',
      within: 'For example: due within the next 3 days, today included.',
    },
  },
  ruleKind: {
    contributor: 'Visual builder',
    category: 'Rules',
    name: 'Rule',
    trigger:
      'A rule of the visual builder fires: a record of its table is created, changed or deleted, and meets its condition.',
    recipients:
      'The roles and people the rule names who may read the table; never the person who made the change.',
    businessRule:
      'Sent once per change. A change rule with a condition fires when the record comes to meet it.',
    languagePolicy:
      'Worded by whoever made the rule, in the language they wrote it in.',
    variables: {
      title: "The rule's title, with the record's values",
      body: "The rule's text, with the record's values",
    },
  },
  blocks: {
    relatedVia: 'Records of',
    relatedOption: '{{table}} (by {{field}})',
    noLinks: 'No table links to this one yet.',
    heading: 'Blocks',
    description:
      "The page shows its blocks from top to bottom. What each person can do in them follows their role's grants on the table.",
    label: 'Block {{index}}: {{kind}}',
    moveUp: 'Move the {{kind}} block up',
    moveDown: 'Move the {{kind}} block down',
    remove: 'Remove the {{kind}} block',
    title: 'Heading',
    titlePlaceholder: 'No heading',
    fields: 'Fields shown',
    required: '(required)',
    add: 'Add a block:',
    noFields: 'Choose at least one field.',
    missingRequired: 'A form must offer every required field.',
    kinds: {
      related: 'Related records',
      table: 'Table',
      form: 'Form',
      details: 'Details',
    },
    hints: {
      related:
        'Lists the records of another table that link to the selected record',
      table: 'Lists the records; a row can be selected',
      form: 'Adds a record',
      details: 'Shows the record selected in the table',
    },
  },
  openPages: {
    addRelated: 'Add',
    title: 'Pages',
    description: 'The pages your team set up for its systems.',
    loadFailed: 'The pages could not be loaded.',
    empty: 'No pages for you yet',
    emptyDescription:
      'Pages appear here once an administrator gives your role access to the table they show.',
    notFound: 'This page does not exist.',
    noAccess: 'Your role cannot open this page',
    noAccessDescription:
      'An administrator gives access to the table the page shows in Roles and permissions › a role › Builder tables.',
    formTitle: 'New record',
    formNoAccess: 'Your role cannot add records here.',
    submit: 'Add',
    created: 'Record {{id}} added.',
    detailsTitle: 'Details',
    selectRecord: 'Select a row in the table to see its details.',
    edit: 'Edit',
  },
  conditions: {
    button: 'Filter',
    clear: 'Clear filters',
    add: 'Add condition',
    remove: 'Remove condition',
    field: 'Field',
    operator: 'Comparison',
    value: 'Value',
    chooseValue: '— Choose —',
    buttonCount_one: 'Filter ({{count}})',
    buttonCount_other: 'Filter ({{count}})',
    ops: {
      eq: 'is',
      ne: 'is not',
      contains: 'contains',
      notContains: 'does not contain',
      gt: 'is greater than',
      gte: 'is at least',
      lt: 'is less than',
      lte: 'is at most',
      empty: 'is empty',
      notEmpty: 'is filled',
    },
    dateOps: {
      eq: 'is on',
      ne: 'is not on',
      gt: 'is after',
      gte: 'is on or after',
      lt: 'is before',
      lte: 'is on or before',
    },
  },
  views: {
    label: 'Views',
    all: 'All',
    title: 'Saved views',
    hint: 'Tabs above the table, each listing the records that meet its conditions, in its order.',
    name: 'View name',
    namePlaceholder: 'Such as Open',
    remove: 'Remove view {{title}}',
    sortField: 'Order',
    newestFirst: 'Newest first',
    sortBy: 'By {{field}}',
    sortDirection: 'Direction',
    ascending: 'Ascending',
    descending: 'Descending',
    add: 'Add view',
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
  export: {
    behavioursLeftOut:
      'Some fields of «{{table}}» ({{fields}}) allow only some changes or are required under a condition; the generated code does not check this.',
    attachmentsLeftOut:
      'The attachment fields of «{{table}}» ({{fields}}) and their files are not exported.',
    heading: 'Export to code',
    open: 'Export…',
    summary:
      'Write the tables and the pages that show them as TypeScript for an application made from the default template, so a system that grew can move to the code path, with or without AI, without being rebuilt.',
    title: 'Export to code',
    description:
      'The download holds a migration per table, a records API with its permissions, and the pages. Nothing changes here until a developer adds the files to the application and runs its migrations.',
    sectionTitle: 'Section title',
    sectionTitleHint:
      'The title of the section the tables get in Roles and permissions, such as Loans.',
    module: 'Module name',
    moduleHint:
      'Camel case. Names the folders, the API path (/api/{module}) and the section in the role editor.',
    tables: 'Tables',
    tablesHint:
      'The pages that show the chosen tables go with them. Rules are not exported.',
    noTables: 'There are no tables to export yet.',
    download: 'Download',
    done: '{{files}} files downloaded as {{file}}.',
    next: 'Unzip it at the application root and follow {{guide}} inside: it lists the lines to add, the migration to run and the grants to give. Once the migration runs, the builder no longer lists these tables, so delete their pages and rules here.',
    rulesLeftOut:
      '{{rules}} rule(s) on these tables are not exported: the code sends no notifications.',
    fieldsLeftOut:
      'The page {{page}} shows fields its table no longer has ({{fields}}); they are left out.',
    viewsLeftOut:
      'The page {{page}} has saved views ({{views}}), a search and column ordering, which are not exported.',
    relatedLeftOut:
      'The page {{page}} lists related records in {{blocks}} block(s), which are not exported.',
  },
};

/**
 * English is the source of truth for this plugin's locale shape.
 */
export type VisualBuilderResource = LocaleResource<typeof enUS>;

export default enUS;
