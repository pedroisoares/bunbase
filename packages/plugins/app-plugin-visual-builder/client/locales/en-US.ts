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
      readOwn: 'View own',
      updateOwn: 'Edit own',
      deleteOwn: 'Delete own',
    },
    fieldActions: {
      read: 'View',
      update: 'Edit',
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
      documents: 'Documents',
      forms: 'Public forms',
      templates: 'Templates',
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
    renameField: 'Rename {{title}}',
    loadFailed: 'This table could not be loaded. It may have been deleted.',
  },
  fields: {
    restricted: 'Restricted field',
    restrictedHint:
      'Only the roles granted it in Roles and permissions › Builder tables see or change this field.',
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
    user: 'User (person responsible)',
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
  rename: {
    title: 'Rename the field «{{title}}»',
    description:
      'Changes the internal name of the field. Its values stay, and the pages, rules and documents of the builder that use it follow the new name.',
    current: 'Current name:',
    name: 'New name',
    warning:
      'Only for development and testing. In a system in use, create a new field and move the data instead.',
    save: 'Rename',
    done: 'The field is now called {{name}}.',
    updated:
      'Also updated: {{pages}} pages, {{rules}} rules, {{documents}} documents, {{forms}} public forms, {{templates}} templates, {{behaviours}} field settings, {{history}} history entries and {{files}} files.',
    notUpdated: 'Still uses the old name, change it by hand:',
    leftovers: {
      restrictedGrants:
        'The permissions of the roles on this restricted field: grant them again.',
      outsideBuilder:
        'Anything outside the builder: API integrations, CSV files kept for import, systems exported earlier.',
    },
    close: 'Close',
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
  empty: {
    button: 'Empty table',
    title: 'Empty the table {{title}}?',
    warning:
      'Every record of the table is deleted from the database, with its history and files. The table, its fields, pages, rules and documents stay. This cannot be undone.',
    records_one: '{{count}} record will be deleted.',
    records_other: '{{count}} records will be deleted.',
    restartsIds: 'The next record gets id 1 again.',
    keepsIds:
      'On this database the ids do not start over: the next record keeps counting from the last id.',
    linked:
      'Records of other tables link to these, so the table cannot be emptied:',
    linkedItem: '{{table}} · {{field}}: {{n}}',
    linkedHint:
      'Empty those tables first, or clear those fields in their records.',
    confirm: 'Empty permanently',
    done_one: '{{count}} record deleted.',
    done_other: '{{count}} records deleted.',
    idsRestarted: 'The next record gets id 1.',
    idsKept: 'The ids keep counting from the last one.',
  },
  actions: {
    cancel: 'Cancel',
    save: 'Save',
    close: 'Close',
  },
  errors: {
    TEMPLATE_EXISTS: 'A template with this name already exists.',
    TEMPLATE_NOT_FOUND: 'The template no longer exists.',
    BATCH_UNIQUE_FIELD:
      'A unique field cannot take the same value in several records.',
    FIELD_IN_FORMULA:
      'Other calculated fields read this field: change their formulas first.',
    TABLE_RECORDS_LINKED:
      'Records of other tables link to the records of this table. Empty those tables first, or clear those fields in their records.',
    DOCUMENT_EXISTS: 'A document with this name already exists.',
    DOCUMENT_NOT_FOUND: 'The document no longer exists.',
    FORM_EXISTS: 'A public form with this name already exists.',
    FORM_NOT_FOUND: 'The form no longer exists or is closed.',
    CHALLENGE_FAILED: 'The form could not be verified. Send it again.',
    TOO_MANY_SUBMISSIONS:
      'This form has received too many submissions. Try again later.',
    SUBMISSION_TOO_LARGE: 'The form is too large to send.',
    NOT_RECORD_OWNER: 'You may change only the records you created.',
    FIELD_NOT_CHANGEABLE: 'You may not change this field.',
    FILE_TOO_LARGE: 'The file is larger than the file storage allows.',
    FILES_UNAVAILABLE:
      'This application stores no files. Ask an administrator to set up file storage.',
    TOO_MANY_FILES: 'This field already holds as many files as it can (20).',
    INVALID_FILE: 'The file could not be read. Choose it again.',
    FILE_NOT_FOUND: 'This file no longer exists.',
    EXPORT_TOO_LARGE:
      'More than 50,000 records meet the list. Narrow it with a search or a condition before exporting.',
    NOT_IN_TRASH: 'This record is no longer in the trash.',
    TRASH_NOT_ALLOWED:
      'Only who reads every record of this table may see its trash.',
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
    FIELD_RENAME_DISABLED:
      'Renaming fields is switched off in this application. It is allowed only in development or testing, with visualBuilder.allowFieldRename in config.yml.',
    UNRESTRICTED_REQUIRED: 'Only the root administrator may rename fields.',
    CHOICES_REMOVED:
      'Existing choices cannot be removed, because records may use them.',
    CONFIRMATION_REQUIRED: 'Type the exact name to confirm.',
    INVALID_INPUT:
      'Some values are not valid. Check the names, titles and choices.',
    AUTHORIZATION_DENIED: 'You do not have «Visual builder · Manage tables».',
    unknown: 'Something went wrong. Try again.',
    server: 'The server failed unexpectedly (HTTP {{status}}).',
    requestId:
      'Give an administrator this code, which finds the cause in the server log: {{requestId}}.',
    noResponse: 'The server did not answer. Check your connection.',
    violations: {
      formula:
        'A formula must read fields this one can use, call known functions with the right values, and give what the field holds; it cannot read itself, and calculated fields cannot read each other in a circle. A required or unique field is not calculated.',
      sequence:
        'Numbering works only on a unique text field, with a prefix of at most 20 letters, digits, spaces or - / . _ # and 1 to 10 digits; it takes no format or default value.',
      defaultValue:
        'The default value does not fit the field: check its kind, format and choices. Unique and link fields take none.',
      format: 'Only a text field takes a format.',
      requiredWhen:
        '“Required only while another field holds a value” works only on a field that is not always required and holds a value.',
      requiredWhenField:
        'Choose another field of this table for the condition: text, choice, number, yes or no, or date.',
      requiredWhenEquals:
        'The condition’s value does not fit the field it compares: choose one of its choices or a valid value.',
      transitions: 'The states name a choice the field does not have.',
      choices: 'Only a choice field has choices.',
      indexed: 'This field cannot take an index.',
    },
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
  exportCsv: {
    button: 'Export CSV',
    busy: 'Exporting…',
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
    replace: 'Empty the table before importing',
    replaceHint:
      'Deletes the records it holds, with their history and files, and imports the file in their place, so the ids start again at 1. If the file has a problem, nothing is deleted.',
    submitReplace_one: 'Empty and import {{count}} record',
    submitReplace_other: 'Empty and import {{count}} records',
    problems: {
      userNotFound: 'No user has this name, user name or e-mail.',
      userAmbiguous:
        'More than one user has this name; use their user name or e-mail.',
      format: 'Not written in the field’s format.',
      missingColumn: 'The file has no column for this required field.',
      columnNameMismatch:
        'This column is named differently from this field and would be ignored; rename it to the field’s title or remove it.',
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
      user: 'the name, user name or e-mail of a user',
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
    someone: 'Someone',
    personSearch: 'Search people for {{field}}',
    personSearchPlaceholder: 'Name, user name or e-mail…',
    peopleUnavailable: '— Your role cannot choose people —',
    nobody: '— Nobody —',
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
      'The record goes to the trash, where whoever reads every record of the table can restore it. Its files and comments are deleted.',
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
    formula: 'Calculated field',
    formulaOn: 'Calculate this field with a formula',
    formulaExpression: 'Formula',
    formulaFields: 'Fields the formula can read',
    formulaInvalid: 'The formula cannot be used:',
    formulaValid: 'The formula gives a {{type}}.',
    formulaHelp: 'What a formula can use',
    formulaSyntax:
      '{field} reads a field; numbers, "text", TRUE and FALSE; + - * /, & joins texts, = <> < <= > >= compare; for example IF({urgent}, "High", "Normal") or DAYS({closedOn}, {openedOn}).',
    formulaHint:
      'The value is worked out whenever a record is saved, and for every record as soon as the formula is saved; nobody types it. There is no TODAY(): a stored value would go stale.',
    formulaTypes: {
      number: 'number',
      text: 'text',
      boolean: 'yes or no',
      date: 'date',
    },
    sequence: 'Automatic numbering',
    sequenceOn: 'Number new records automatically (protocol)',
    sequencePrefix: 'Prefix',
    sequenceDigits: 'Digits',
    sequenceYearly: 'Start again at 1 each year, with the year in the number',
    sequenceExample: 'The first number will look like',
    sequenceHint:
      'Each new record gets the next number when it is saved; nobody types or changes it. Numbers records already hold are skipped, and a number is never given twice. Emptying the table starts again at 1.',
    defaultValue: 'Default value',
    defaultOn: 'Fill new records with a value',
    default_today: 'The day the record is created',
    default_now: 'The moment the record is created',
    defaultFixed: 'A fixed value',
    defaultHint:
      'Fills the field of each new record created without it, in forms, the API, CSV import and rules. Saved records keep their values.',
    format: 'Format',
    formatAny: 'Any text',
    formatHint:
      'Values must be written in this format. Records already saved keep their values until the field is changed.',
    formats: {
      email: 'E-mail',
      phone: 'Telephone',
      url: 'Web address (http or https)',
      cpf: 'CPF',
      cnpj: 'CNPJ',
      cpfCnpj: 'CPF or CNPJ',
      cep: 'CEP',
    },
    formatInvalid: {
      email: 'Not a valid e-mail address.',
      phone: 'Not a valid telephone number: 8 to 15 digits.',
      url: 'Not a web address starting with http:// or https://.',
      cpf: 'Not a valid CPF.',
      cnpj: 'Not a valid CNPJ.',
      cpfCnpj: 'Not a valid CPF or CNPJ.',
      cep: 'Not a CEP as 00000-000.',
    },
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
    addUpdate: 'Change the linked record',
    update: 'Change the linked record',
    via: 'Through the link',
    chooseLink: 'Choose a link field…',
    updateHint:
      'Changed once the change is saved, as a person would change it: it must still meet its table’s requirements and states, and does not set off rules of its own.',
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
      keep: 'Keep as it is',
    },
  },
  rules: {
    placeholders: {
      noField:
        '{{placeholder}}: «{{table}}» has no field named “{{field}}”. Write the field’s name, not its title.',
      noLink:
        '{{placeholder}}: «{{table}}» has no link field named “{{field}}”. Before the dot, write the name of a link field, not its title.',
      noLinkedField:
        '{{placeholder}}: «{{table}}», which «{{link}}» links to, has no field named “{{field}}”. Write the field’s name, not its title.',
    },
    where: {
      line: '{{where}}: {{description}}',
      action: 'Action {{number}} ({{kind}})',
      actionField: 'Action {{number}} ({{kind}}), field «{{field}}»',
      condition: 'Condition',
      schedule: 'Schedule',
      recipients: 'Who is notified',
      message: 'Message',
      page: 'Page to open',
      other: '{{path}}',
    },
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
    mentionName: 'Mentioned in a comment',
    mentionTrigger:
      'A comment on a record of a builder table mentions a person with @.',
    mentionRecipients:
      'The people the comment mentions who may read the table; never its author.',
    mentionBusinessRule:
      'Sent once per comment, quoting its first 200 characters.',
    mentionLanguagePolicy:
      'In the person’s language, English or Portuguese; the comment is quoted as written.',
    assignmentName: 'Record assigned to you',
    assignmentTrigger:
      'A change puts a person in a user field of a builder table’s record, such as the person a ticket is assigned to.',
    assignmentRecipients:
      'The person the field comes to hold, if they may read the table; never the person who made the change.',
    assignmentBusinessRule:
      'Sent once each time the field comes to hold someone else.',
    assignmentLanguagePolicy:
      'In the person’s language, English or Portuguese; the table and field keep their titles.',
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
      author: 'The comment’s author',
      excerpt: 'The comment, as text',
      table: 'The table',
      field: 'The user field',
      record: 'The record, by number and name',
      by: 'Who made the change',
      title: "The rule's title, with the record's values",
      body: "The rule's text, with the record's values",
    },
  },
  blocks: {
    groupRows: 'Group rows by',
    groupRowsHint:
      'The records are listed in a group per choice, each with how many it holds and its totals.',
    noGroups: 'No groups',
    noDateField: 'The table has no date field to place records by yet.',
    dateField: 'Days by',
    dateFieldHint:
      'A date, or date and time, field: each record shows on its day, and moving it to another day changes it (a date and time keeps its time).',
    noChoiceField: 'The table has no choice field to group by yet.',
    groupBy: 'Columns by',
    groupByHint:
      'A choice field: each choice is a column, and moving a card changes it as its states allow.',
    filter: 'Show only the records that',
    filterHint:
      'Every record this block lists meets these conditions, whatever view or search the person chooses, such as only the open tickets. It is not a permission: use the roles for that.',
    readOnly: 'Keep {{field}} from being changed here',
    opens: 'Clicking a row opens',
    opensNothing: 'Nothing: the row is selected',
    opensHint:
      'A page of this table, on the clicked record: its details and related blocks show that record.',
    editInPlace: 'Edit on the block itself, not in a dialog',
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
    fieldsHint: 'Shown in this order; the arrows move a field.',
    otherFields: 'Other fields',
    fieldUp: 'Move {{field}} up',
    fieldDown: 'Move {{field}} down',
    width: 'Width',
    widths: {
      w12: 'Whole row',
      w9: 'Three quarters',
      w8: 'Two thirds',
      w6: 'Half',
      w4: 'One third',
      w3: 'One quarter',
    },
    columns: 'Field columns',
    columnCounts: {
      c1: '1 column',
      c2: '2 columns',
      c3: '3 columns',
      c4: '4 columns',
    },
    fieldSpan: 'Columns {{field}} takes',
    spanCounts: {
      s1: '1 col.',
      s2: '2 col.',
      s3: '3 col.',
      s4: '4 col.',
    },
    colorsOf: 'Colours of {{field}}',
    colorOf: 'Colour of {{value}} in {{field}}',
    noColor: 'No colour',
    colorNames: {
      gray: 'Grey',
      red: 'Red',
      orange: 'Orange',
      yellow: 'Yellow',
      green: 'Green',
      blue: 'Blue',
      purple: 'Purple',
    },
    counts: 'Show how many records each view holds',
    kinds: {
      chart: 'Chart',
      calendar: 'Calendar',
      kanban: 'Kanban',
      related: 'Related records',
      table: 'Table',
      form: 'Form',
      details: 'Details',
    },
    hints: {
      chart:
        'A total of the records, as one number or a bar per choice; charts side by side make a dashboard',
      calendar:
        'The records on a month calendar by a date; drag a record to another day to change it',
      kanban:
        'The records as cards in a column per choice; drag a card to change it',
      related:
        'Lists the records of another table that link to the selected record',
      table: 'Lists the records; a row can be selected',
      form: 'Adds a record',
      details: 'Shows the record selected in the table',
    },
  },
  tabs: {
    label: 'Page tabs',
    drag: 'Drag onto another tab to change the order',
    moveLeft: 'Move this tab left',
    moveRight: 'Move this tab right',
    blockTab: 'Tab',
    noTab: 'No tab: shows on every tab',
    blockTabHint: 'Blocks with the same tab show together under it.',
    rename: 'Rename this tab',
    add: 'New tab',
    newName: 'Tab {{number}}',
    empty: 'This tab has no blocks yet.',
  },
  buttons: {
    title: 'Buttons',
    hint: "Each button sets fields of the record shown, such as its status. The table's rules then run as for any change.",
    noFields: 'The table has no choice or yes or no field for a button to set.',
    label: 'Button {{index}}',
    buttonTitle: 'Title of button {{index}}',
    titlePlaceholder: 'Such as Return to level 0',
    untitled: 'Untitled button',
    color: 'Colour of {{button}}',
    colors: {
      default: 'Default',
      green: 'Green',
      yellow: 'Yellow',
      red: 'Red',
    },
    remove: 'Remove {{button}}',
    sets: 'Sets {{field}} to',
    value: 'Value {{button}} sets {{field}} to',
    removeField: 'Stop {{button}} setting {{field}}',
    addField: 'Another field {{button}} sets',
    addFieldOption: '+ Set another field',
    add: 'Add button',
    untitledProblem: 'Give every button a title.',
  },
  designer: {
    wide: 'Full width',
    drag: 'Drag the {{kind}} block',
    edit: 'Edit page',
    editOnPage: 'Edit on the page',
    editing: 'Editing this page',
    hint: 'What you see is what people will see once you save.',
    addHere: 'Add a block here',
    chooseKind: 'Choose the kind of block',
    full: 'A page holds at most 10 blocks.',
    configure: 'Configure the {{kind}} block',
    configureShort: 'Configure',
    blockInvalid: 'Needs attention',
    settings: 'Block settings',
    settingsOf: '{{kind}} block',
    pickBlock: 'Click a block to configure it.',
    descriptionPlaceholder: 'No description',
    relatedAfterSave: 'This block shows its records once the page is saved.',
    formPreview: 'The form adds nothing while the page is being edited.',
    detailsSample:
      "Sample: record {{id}}, the newest. Opened from a table row, the page shows that row's record.",
    detailsNoRecord:
      'No records yet: the fields show their values once the table has one.',
  },
  openPages: {
    editInPlace: 'Changing record {{id}}',
    recordNotFound: 'This record address is not valid.',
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
  totals: {
    title: 'Totals',
    hint: 'Shown under the column, over every record the list holds with its search and conditions.',
    none: 'No total',
    of: 'Total of {{field}}',
    all: 'All groups',
    kinds: {
      sum: 'Σ',
      avg: 'Avg.',
      min: 'Min.',
      max: 'Max.',
      count: 'Count',
    },
    names: {
      sum: 'Sum',
      avg: 'Average',
      min: 'Lowest',
      max: 'Highest',
      count: 'Count of values',
    },
  },
  rowColors: {
    title: 'Row colours',
    hint: 'Colours the rows whose record meets every condition, such as red while the deadline is before today. The first that matches wins.',
    color: 'Colour',
    remove: 'Remove this colour',
    add: 'Add a row colour',
  },
  conditions: {
    today: 'today',
    me: 'Me (whoever is signed in)',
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
    levels: {
      none: 'No',
      own: 'Own only',
      all: 'All',
    },
    levelsHint:
      '«Own only» reaches the records the person created. A record created by a rule, or before the builder kept its creator, has no owner.',
    fieldsTitle: 'Restricted fields',
    fieldsDescription:
      'Only the roles ticked here see or change these fields, whatever they may do with the table.',
    field: 'Field',
    droppedField: '{{name}} (deleted field)',
    title: 'Builder tables',
    description:
      'What this role may do with the records of the tables built in the visual builder. Building tables is granted apart, under Visual builder.',
    everyTable: 'Every table',
    everyTableHint: 'Includes the tables created later.',
    droppedTable: '{{name}} (deleted table)',
    table: 'Table',
  },
  export: {
    listFormatLeftOut:
      'The page {{page}} groups its records, shows totals or colours rows in {{blocks}} table block(s); the exported pages list the records without them.',
    formulasLeftOut:
      'The calculated fields of «{{table}}» ({{fields}}) are exported with their values but are not worked out by the generated code.',
    chartsLeftOut:
      'The page {{page}} shows {{blocks}} chart block(s), which the exported page leaves out.',
    calendarAsTable:
      'The page {{page}} shows {{blocks}} calendar block(s), exported as table blocks.',
    kanbanAsTable:
      'The page {{page}} shows {{blocks}} kanban block(s), exported as table blocks.',
    usersAsText:
      'The user fields of «{{table}}» ({{fields}}) become plain text holding the user’s id; the generated code neither checks the user nor notifies them.',
    documentsLeftOut:
      '{{documents}} printable document(s) of these tables are not exported.',
    publicFormsLeftOut:
      '{{forms}} public form(s) of these tables are not exported.',
    restrictedLeftOut:
      'Some fields of «{{table}}» ({{fields}}) are restricted; the generated code lets everyone who reads the table see them, and keeps no history.',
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
    filterLeftOut:
      'The page "{{page}}" lists only some records in its table blocks; the exported page lists them all.',
    viewsLeftOut:
      'The page {{page}} has saved views ({{views}}), a search and column ordering, which are not exported.',
    relatedLeftOut:
      'The page {{page}} lists related records in {{blocks}} block(s), which are not exported.',
  },
  comments: {
    title: 'Comments',
    new: 'New comment',
    placeholder: 'Write a comment… Use Mention to notify someone.',
    send: 'Comment',
    failed: 'The comment could not be saved.',
    delete: 'Delete comment',
    empty: 'No comments yet.',
    loadFailed: 'The comments could not be loaded.',
    earlier_one: 'Show {{count}} earlier comment',
    earlier_other: 'Show {{count}} earlier comments',
    mention: 'Mention',
    mentionSearch: 'Search a person to mention',
    mentionChoose: '— Choose whom to mention —',
    mentionNone: '— Nobody found who reads this table —',
    mentionUnavailable: '— People cannot be listed —',
  },
  charts: {
    noField:
      'This chart shows a field you cannot see, or one that no longer exists.',
    recordCount: 'Number of records',
    type: 'Show as',
    measure: 'Total',
    barsBy: 'A bar per choice of',
    types: {
      number: 'One number',
      bars: 'Bars',
    },
    totals: {
      sum: 'Sum of {{field}}',
      avg: 'Average of {{field}}',
      min: 'Lowest {{field}}',
      max: 'Highest {{field}}',
      count: 'Records with {{field}}',
    },
  },
  calendar: {
    noField:
      'This calendar places its records by a field you cannot see, or one that no longer exists.',
    previous: 'Previous month',
    next: 'Next month',
    today: 'Today',
    add: 'Add a record on {{day}}',
    more_one:
      '{{count}} more record this month is not shown; narrow the block with conditions.',
    more_other:
      '{{count}} more records this month are not shown; narrow the block with conditions.',
  },
  kanban: {
    noField:
      'This kanban groups by a field you cannot see, or one that no longer exists.',
    noValue: 'No value',
    more_one: '{{count}} more card',
    more_other: '{{count}} more cards',
    moveTo: 'Move record {{id}} to',
    moveToPlaceholder: 'Move to…',
  },
  templates: {
    title: 'Record templates',
    new: 'New template',
    description:
      'Values a new record of this table may start from, such as a recurring ticket or a standard order. Whoever may create records chooses one in the new record form; it fills in only the fields they may change, and the record is checked as usual when saved.',
    empty: 'No templates yet.',
    edit: 'Edit template «{{title}}»',
    delete: 'Delete template «{{title}}»',
    fieldsHint:
      'Tick the fields the template fills in. Files, numbered, calculated and unique fields cannot be part of a template.',
    fill: 'Fill in «{{field}}»',
    startFrom: 'Start from template',
    none: 'No template',
  },
  batch: {
    select: 'Select record {{id}}',
    selectPage: 'Select every record on this page',
    selected_one: '{{count}} selected',
    selected_other: '{{count}} selected',
    edit: 'Edit selected',
    clear: 'Clear selection',
    title_one: 'Edit {{count}} record',
    title_other: 'Edit {{count}} records',
    description:
      'Tick the fields to change and fill them in; the other fields stay as each record has them. Each record is changed as if it were edited alone, with its history and rules.',
    change: 'Change «{{field}}»',
    chooseField: 'Tick at least one field to change.',
    noFields: 'None of the fields can be changed in several records at once.',
    apply_one: 'Apply to {{count}} record',
    apply_other: 'Apply to {{count}} records',
    updated_one: '{{count}} record changed.',
    updated_other: '{{count}} records changed.',
    failed_one: '{{count}} record was not changed:',
    failed_other: '{{count}} records were not changed:',
  },
  trash: {
    button: 'Trash',
    title: 'Trash of {{table}}',
    description:
      'Deleted records, last deleted first. Restoring one brings it back with the values it had, checked against the table as it is now; its files and comments do not come back.',
    empty: 'The trash is empty.',
    deletedBy: 'Deleted by {{who}} · {{when}}',
    restore: 'Restore',
    newId: 'Restored as record {{id}}, because another record now has its id.',
  },
  history: {
    title: 'History',
    byRule: 'Rule «{{rule}}»',
    bySystem: 'System',
    loadFailed: 'The history could not be loaded.',
    empty: 'No changes recorded yet.',
    events: {
      created: 'created the record',
      updated: 'changed',
      deleted: 'deleted the record',
      restored: 'restored the record',
    },
    fromTo: '{{from}} → {{to}}',
    more_one: 'Show {{count}} more change',
    more_other: 'Show {{count}} more changes',
  },
  publicForms: {
    title: 'Public forms',
    new: 'New public form',
    description:
      'Forms anyone may fill in without signing in, such as a support request or a sign-up, each adding a record to this table. Share the address; the visitor sees only the form, never the records.',
    empty: 'No public forms yet.',
    off: 'Closed',
    usage_one:
      '{{count}} submission in the last day · at most {{daily}} a day and {{hourly}} an hour from one sender',
    usage_other:
      '{{count}} submissions in the last day · at most {{daily}} a day and {{hourly}} an hour from one sender',
    copy: 'Copy the address of «{{title}}»',
    openForm: 'Open «{{title}}»',
    edit: 'Edit public form «{{title}}»',
    delete: 'Delete public form «{{title}}»',
    guards:
      'The browser solves a short challenge before sending, instead of a captcha, and the form refuses senders over its limits.',
    intro: 'Text above the fields',
    fields: 'Fields to fill in',
    unreachable:
      'No public form can add records to this table: it requires fields a visitor cannot fill in ({{fields}}). Give them a default value or make them optional.',
    required: 'required',
    fieldsHint:
      'Only text, number, yes/no, date and choice fields that are not restricted can be filled in by a visitor. Required fields are always included.',
    message: 'Message after sending',
    thanks: 'Thank you! We received your submission.',
    hourly: 'Submissions an hour from one sender',
    daily: 'Submissions a day in all',
    enabled: 'Accept submissions',
    closed: 'This form is not available.',
    loading: 'Loading the form…',
    fillIn: 'Fill in the highlighted fields.',
    sending: 'Sending…',
    send: 'Send',
  },
  documents: {
    title: 'Documents',
    description:
      'Documents a record of this table prints, such as a work order or a receipt, filled with its values. Whoever reads a record may print it, and sees only the fields they may read.',
    new: 'New document',
    edit: 'Edit «{{title}}»',
    delete: 'Delete «{{title}}»',
    empty: 'No documents yet.',
    body: 'Text',
    insert: 'Insert',
    chooseField: 'Choose a field…',
    today: 'Today’s date',
    syntax:
      'Write {{field}} for a value of the record, # or ## at the start of a line for a heading, **words** for bold, and --- for a line.',
    preview: 'Preview',
    print: 'Print',
    printRecord: 'Print record {{id}}',
    printTitle: 'Print record {{id}}',
    document: 'Document',
  },
};

/**
 * English is the source of truth for this plugin's locale shape.
 */
export type VisualBuilderResource = LocaleResource<typeof enUS>;

export default enUS;
