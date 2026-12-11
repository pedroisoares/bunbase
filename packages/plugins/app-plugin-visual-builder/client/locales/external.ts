import type { LocaleResource } from '@nocobase/i18n';

// The strings of the external tables, one object per locale, spread into each locale's resource as `external`.

export const externalEnUS = {
  title: 'External tables',
  empty: 'No external tables yet',
  emptyDescription:
    'Read tables of other databases, as the application configuration declares them, without copying their records.',
  openTitle: 'External tables',
  readOnlyBadge: 'Read-only',
  writableBadge: 'Writable',
  source: '{{table}} in {{connection}}',
  refresh: 'Read the schema again',
  refreshed:
    'The schema was read again. Columns added: {{added}}. Columns removed: {{removed}}.',
  yes: 'Yes',
  no: 'No',
  schemaState: {
    current: 'The schema matches.',
    changed:
      'The table changed in its database since it was added. Read the schema again to show its current columns.',
    missing: 'The table no longer exists in its database.',
    unreachable: 'Its database cannot be reached right now.',
  },
  add: {
    open: 'Add tables',
    title: 'Add external tables',
    step: {
      connection: '1. Choose a database',
      tables: '2. Choose the tables',
      review: '3. Review what was inferred',
    },
    noConnections: 'No external database is available.',
    noConnectionsHint:
      'Declare the connection in the application configuration with schema management set to external, and list it in visualBuilder.externalConnections.',
    search: 'Search tables',
    truncated_one:
      'Showing the first {{count}} table. Search to find the others.',
    truncated_other:
      'Showing the first {{count}} tables. Search to find the others.',
    view: 'View',
    alreadyAdded: 'Already added',
    chosen_one: '{{count}} of at most {{max}} table chosen.',
    chosen_other: '{{count}} of at most {{max}} tables chosen.',
    back: 'Back',
    next: 'Next',
    confirm_one: 'Add {{count}} table',
    confirm_other: 'Add {{count}} tables',
  },
  review: {
    tableTitle: 'Title',
    gaps: 'The database did not report everything about: {{aspects}}. Some rules may be missing.',
    column: 'Column',
    title: 'Title',
    rules: 'Inferred rules',
    restricted: 'Restricted',
    hidden: 'Hidden',
    titleOf: 'Title of {{column}}',
    restrictedOf: 'Restrict {{column}}',
    hiddenOf: 'Hide {{column}}',
    acceptFormat: 'Check as {{format}}',
    acceptBoolean: 'Show as yes or no',
    readOnly:
      'The builder only reads these tables: nothing is written to the external database. A restricted column is seen only by roles granted it.',
    inspecting: 'Reading the schema of {{table}}…',
  },
  readOnly: {
    view: 'A view: its records can only be read.',
    noPrimaryKey:
      'It has no primary key, so its records can only be read and are listed in the database order.',
  },
  gaps: {
    primaryKey: 'primary key',
    uniqueConstraints: 'unique constraints',
    indexes: 'indexes',
    foreignKeys: 'links to other tables',
    checkConstraints: 'value checks',
    comments: 'comments',
  },
  kinds: {
    text: 'Text',
    longText: 'Long text',
    integer: 'Whole number',
    decimal: 'Decimal number',
    boolean: 'Yes or no',
    date: 'Date',
    datetime: 'Date and time',
    choice: 'Choice',
    json: 'JSON',
    other: 'Other',
  },
  rules: {
    primaryKey: 'Primary key',
    generated: 'Filled by the database',
    required: 'Required',
    unique: 'Unique',
    indexed: 'Indexed',
    maxLength_one: 'Up to {{count}} character',
    maxLength_other: 'Up to {{count}} characters',
    maxBytes: 'Up to {{count}} bytes (an accented letter takes two)',
    min: 'At least {{value}}',
    max: 'At most {{value}}',
    default: 'Default {{value}}',
    defaultByDatabase: 'Default set by the database',
    choices_one: '{{count}} choice',
    choices_other: '{{count}} choices',
    link: 'Links to {{table}}',
    restricted: 'Restricted',
  },
  operators: {
    eq: 'is',
    ne: 'is not',
    lt: 'is less than',
    lte: 'is at most',
    gt: 'is greater than',
    gte: 'is at least',
    startsWith: 'starts with',
    empty: 'is empty',
    notEmpty: 'is not empty',
  },
  records: {
    sort: 'Order',
    sortDefault: 'Primary key',
    ascending: '{{field}}, ascending',
    descending: '{{field}}, descending',
    filterField: 'Filter by',
    operator: 'Condition',
    value: 'Value',
    filter: 'Filter',
    clear: 'Clear',
    previous: 'Previous',
    next: 'Next',
    empty: 'The table has no records.',
    noMatches: 'No records match the filter.',
  },
  remove: {
    open: 'Remove',
    title: 'Remove {{title}} from the builder?',
    warning:
      'The builder stops showing it and the roles lose their grants on it. The table and its records stay in the external database.',
    confirm: 'Remove',
  },
  writing: {
    title: 'Writing records',
    on: 'Roles granted create, edit or delete change the records of this table in its database. Every write asks for confirmation and is kept in the history.',
    off: 'The records can only be read.',
    connectionBlocked:
      'The database {{connection}} is not listed in visualBuilder.externalWrites, so its records can only be read.',
    sourceBlocked:
      'The connection {{connection}} does not allow writing, so its records can only be read. Allow it on the connection first.',
    enable: 'Allow writing',
    disable: 'Stop writing',
    confirmTitle: 'Allow writing to {{title}}?',
    confirmDescription:
      'Roles granted create, edit or delete on this table will change its records directly in the database of the system that owns it.',
  },
  write: {
    new: 'New record',
    edit: 'Edit',
    delete: 'Delete',
    review: 'Review and save',
    cancel: 'Cancel',
    empty: '(empty)',
    createTitle: 'New record in {{table}}',
    editTitle: 'Edit {{record}}',
    noChanges: 'Nothing was changed.',
    created: 'The record was created in the external database.',
    updated: 'The record was changed in the external database.',
    deleted: 'The record was deleted from the external database.',
    problems: {
      required: 'Required.',
      integer: 'Enter a whole number.',
      decimal: 'Enter a number.',
      min: 'At least {{value}}.',
      max: 'At most {{value}}.',
      maxLength_one: 'At most {{count}} character.',
      maxLength_other: 'At most {{count}} characters.',
      maxBytes: 'At most {{count}} bytes; an accented letter takes two.',
      json: 'Enter valid JSON.',
    },
    critical: {
      title: 'Critical action: confirm before writing',
      warning:
        'This changes the database of another system directly. It cannot be undone from here, and the system that owns this table may stop working as expected or rely on records it no longer finds.',
      create: 'A record will be created in {{table}} with these values:',
      update: 'The record {{record}} of {{table}} will change:',
      delete:
        'The record {{record}} of {{table}} will be deleted, with every value below:',
      field: 'Field',
      before: 'Before',
      after: 'After',
      acknowledge: 'I understand the risks and want to make this change.',
      confirm: {
        create: 'Create the record',
        update: 'Save the changes',
        delete: 'Delete the record',
      },
    },
  },
  history: {
    tab: 'History',
    empty: 'No record was written through the builder yet.',
    by: 'by {{actor}}',
    actions: {
      create: 'Created {{key}}',
      update: 'Changed {{key}}',
      delete: 'Deleted {{key}}',
    },
  },
  exportLeftOut:
    'The page {{page}} shows {{blocks}} external block(s) that are not exported: their table is no longer registered, or they list records by a restricted or hidden column.',
  exportReadOnly:
    'The external table {{table}} is exported for reading only: the generated code does not write its records, nor limit a role to the records it owns.',
  exportRestricted:
    'The restricted columns of the external table {{table}} ({{fields}}) are not exported.',
  block: {
    table: 'External table',
    via: 'List only the records whose',
    everyRecord: 'Every record',
    match: 'equals, on the record the page shows,',
    viaHint:
      'Only a column the database can look records up by: the primary key or one an index starts with.',
    chooseRecord: 'Choose a record to see its records here.',
    recordFailed: 'The record the page shows could not be read.',
    noValue:
      'The record the page shows has no value to look its records up by.',
    noTables: 'Add an external table in the visual builder first.',
  },
  roleTab: {
    title: 'External tables',
    description:
      'Which external tables the role may read, and which it may write. Writing takes effect only on a table a manager made writable, and always asks for confirmation.',
    every: 'Every external table',
    everyHint: 'Including the tables added later.',
    fieldsDescription:
      'Restricted columns are seen only by the roles granted them.',
  },
  owner: {
    title: 'Record owner',
    off: 'No column says whom a record belongs to, so «Own only» grants reach no record.',
    on: '«{{column}}» holds the {{by}} of the person each record belongs to. «Own only» grants reach the records that name the person, and a record they create names them.',
    column: 'Owner column',
    holds: 'It holds the person’s',
    none: 'None',
    save: 'Save',
    by: {
      id: 'user id',
      username: 'user name',
      email: 'email',
    },
  },
  sources: {
    title: 'External connections',
    add: 'New connection',
    empty: 'No external connections yet.',
    hosts: 'Connections registered here may reach: {{hosts}}.',
    disabled: {
      noHosts:
        'To register connections here, list the servers they may reach in visualBuilder.externalHosts in the application configuration.',
      noSecrets:
        'To register connections here, configure the application secrets: their passwords are kept encrypted.',
    },
    configBadge: 'Configuration file',
    screenBadge: 'Registered here',
    writableBadge: 'Writing allowed',
    edit: 'Edit {{name}}',
    removeOpen: 'Remove {{name}}',
    dialects: {
      mysql: 'MySQL',
      postgres: 'PostgreSQL',
      mssql: 'SQL Server',
      oracle: 'Oracle',
    },
    form: {
      createTitle: 'New external connection',
      editTitle: 'Edit {{name}}',
      description:
        'The database must answer before the connection is saved. The password is kept encrypted and never shown again.',
      name: 'Name',
      nameHint:
        'Letters, digits, _ and -, starting with a letter or _. It cannot be changed later.',
      title: 'Title',
      dialect: 'Database',
      host: 'Server',
      port: 'Port',
      database: 'Database name',
      serviceName: 'Service name',
      username: 'User',
      password: 'Password',
      passwordKeep: 'Leave it empty to keep the saved password.',
      ssl: 'Connect over SSL',
      encrypt: 'Encrypt the connection',
      trustServerCertificate:
        'Trust the server certificate without checking it',
      writable: 'Allow writing to its tables',
      writableHint:
        'Each table still has to be made writable on its own, with its own confirmation.',
      test: 'Test connection',
      testing: 'Testing…',
      tested: 'The database answered.',
      save: 'Save',
      cancel: 'Cancel',
    },
    writing: {
      confirmTitle: 'Allow writing through {{name}}?',
      confirmDescription:
        'The tables of this connection could then be made writable, and the roles granted create, edit or delete would change records directly in that database.',
      confirm: 'Allow writing',
    },
    remove: {
      title: 'Remove the connection {{name}}?',
      warning:
        'The builder forgets it and its saved password. The external database is not touched. Remove its external tables first.',
      confirm: 'Remove',
    },
  },
  errors: {
    EXTERNAL_SOURCES_DISABLED:
      'Connections cannot be registered here until the application configuration allows it.',
    EXTERNAL_HOST_NOT_ALLOWED:
      'That server is not one the application configuration lets connections reach.',
    EXTERNAL_SOURCE_EXISTS: 'A connection with that name already exists.',
    EXTERNAL_SOURCE_NOT_FOUND: 'That connection does not exist.',
    EXTERNAL_SOURCE_LIMIT:
      'The limit of connections registered here was reached.',
    EXTERNAL_SOURCE_UNREACHABLE:
      'The database could not be reached with these settings.',
    EXTERNAL_SOURCE_IN_USE:
      'External tables still use this connection. Remove them first.',
    EXTERNAL_CONNECTION_NOT_FOUND:
      'That database is not available to the builder.',
    EXTERNAL_TABLE_NOT_FOUND: 'That external table does not exist.',
    EXTERNAL_TABLE_EXISTS: 'That table was already added.',
    PHYSICAL_TABLE_NOT_FOUND: 'The table does not exist in its database.',
    EXTERNAL_UNAVAILABLE:
      'The external database cannot be reached. Try again later.',
    EXTERNAL_QUERY_TIMEOUT:
      'The external database took too long to answer. Filter by an indexed field and try again.',
    EXTERNAL_SCHEMA_CHANGED:
      'The table changed in its database. Ask whoever manages the builder to read its schema again.',
    EXTERNAL_WRITES_DISABLED: 'The records of this table cannot be written.',
    EXTERNAL_TABLE_READ_ONLY:
      'A view or a table without a primary key can only be read.',
    EXTERNAL_DUPLICATE:
      'Another record already holds one of these unique values.',
    EXTERNAL_REFERENCE:
      'The record links to a record that does not exist, or other records link to it.',
    EXTERNAL_WRITE_REJECTED: 'The external database refused the values.',
    EXTERNAL_WRITE_ABORTED:
      'The write would have changed more than one record, so nothing was changed.',
    EXTERNAL_RECORD_CHANGED:
      'The record changed since you opened it, in the external system or by someone else. Nothing was saved: open it again to see its current values.',
    INVALID_CURSOR: 'The list changed. Start again from the first page.',
  },
};

export type ExternalStrings = typeof externalEnUS;

/** A translation of the external tables' strings, with the plural forms its language needs. */
export type ExternalLocale = LocaleResource<ExternalStrings>;

export const externalPtBR: ExternalLocale = {
  title: 'Tabelas externas',
  empty: 'Nenhuma tabela externa ainda',
  emptyDescription:
    'Leia tabelas de outros bancos de dados, como a configuração da aplicação os declara, sem copiar os registros.',
  openTitle: 'Tabelas externas',
  readOnlyBadge: 'Somente leitura',
  writableBadge: 'Gravável',
  source: '{{table}} em {{connection}}',
  refresh: 'Ler o esquema de novo',
  refreshed:
    'O esquema foi lido de novo. Colunas adicionadas: {{added}}. Colunas removidas: {{removed}}.',
  yes: 'Sim',
  no: 'Não',
  schemaState: {
    current: 'O esquema confere.',
    changed:
      'A tabela mudou no banco desde que foi adicionada. Leia o esquema de novo para mostrar as colunas atuais.',
    missing: 'A tabela não existe mais no banco.',
    unreachable: 'O banco não pode ser acessado agora.',
  },
  add: {
    open: 'Adicionar tabelas',
    title: 'Adicionar tabelas externas',
    step: {
      connection: '1. Escolha um banco',
      tables: '2. Escolha as tabelas',
      review: '3. Revise o que foi inferido',
    },
    noConnections: 'Nenhum banco externo disponível.',
    noConnectionsHint:
      'Declare a conexão na configuração da aplicação com o gerenciamento de esquema como external e liste-a em visualBuilder.externalConnections.',
    search: 'Buscar tabelas',
    truncated_one:
      'Mostrando a primeira {{count}} tabela. Busque para achar as outras.',
    truncated_other:
      'Mostrando as primeiras {{count}} tabelas. Busque para achar as outras.',
    truncated_many:
      'Mostrando as primeiras {{count}} tabelas. Busque para achar as outras.',
    view: 'Visão',
    alreadyAdded: 'Já adicionada',
    chosen_one: '{{count}} de no máximo {{max}} tabela escolhida.',
    chosen_other: '{{count}} de no máximo {{max}} tabelas escolhidas.',
    chosen_many: '{{count}} de no máximo {{max}} tabelas escolhidas.',
    back: 'Voltar',
    next: 'Avançar',
    confirm_one: 'Adicionar {{count}} tabela',
    confirm_other: 'Adicionar {{count}} tabelas',
    confirm_many: 'Adicionar {{count}} tabelas',
  },
  review: {
    tableTitle: 'Título',
    gaps: 'O banco não informou tudo sobre: {{aspects}}. Algumas regras podem faltar.',
    column: 'Coluna',
    title: 'Título',
    rules: 'Regras inferidas',
    restricted: 'Restrita',
    hidden: 'Oculta',
    titleOf: 'Título de {{column}}',
    restrictedOf: 'Restringir {{column}}',
    hiddenOf: 'Ocultar {{column}}',
    acceptFormat: 'Validar como {{format}}',
    acceptBoolean: 'Mostrar como sim ou não',
    readOnly:
      'O construtor só lê estas tabelas: nada é gravado no banco externo. Uma coluna restrita só é vista pelos papéis que a recebem.',
    inspecting: 'Lendo o esquema de {{table}}…',
  },
  readOnly: {
    view: 'Uma visão: os registros só podem ser lidos.',
    noPrimaryKey:
      'Não tem chave primária, então os registros só podem ser lidos e aparecem na ordem do banco.',
  },
  gaps: {
    primaryKey: 'chave primária',
    uniqueConstraints: 'restrições de unicidade',
    indexes: 'índices',
    foreignKeys: 'ligações com outras tabelas',
    checkConstraints: 'verificações de valores',
    comments: 'comentários',
  },
  kinds: {
    text: 'Texto',
    longText: 'Texto longo',
    integer: 'Número inteiro',
    decimal: 'Número decimal',
    boolean: 'Sim ou não',
    date: 'Data',
    datetime: 'Data e hora',
    choice: 'Escolha',
    json: 'JSON',
    other: 'Outro',
  },
  rules: {
    primaryKey: 'Chave primária',
    generated: 'Preenchido pelo banco',
    required: 'Obrigatório',
    unique: 'Único',
    indexed: 'Indexado',
    maxLength_one: 'Até {{count}} caractere',
    maxLength_other: 'Até {{count}} caracteres',
    maxBytes: 'Até {{count}} bytes (uma letra acentuada ocupa dois)',
    maxLength_many: 'Até {{count}} caracteres',
    min: 'No mínimo {{value}}',
    max: 'No máximo {{value}}',
    default: 'Padrão {{value}}',
    defaultByDatabase: 'Padrão definido pelo banco',
    choices_one: '{{count}} opção',
    choices_other: '{{count}} opções',
    choices_many: '{{count}} opções',
    link: 'Liga a {{table}}',
    restricted: 'Restrita',
  },
  operators: {
    eq: 'é',
    ne: 'não é',
    lt: 'é menor que',
    lte: 'é no máximo',
    gt: 'é maior que',
    gte: 'é no mínimo',
    startsWith: 'começa com',
    empty: 'está vazio',
    notEmpty: 'não está vazio',
  },
  records: {
    sort: 'Ordem',
    sortDefault: 'Chave primária',
    ascending: '{{field}}, crescente',
    descending: '{{field}}, decrescente',
    filterField: 'Filtrar por',
    operator: 'Condição',
    value: 'Valor',
    filter: 'Filtrar',
    clear: 'Limpar',
    previous: 'Anterior',
    next: 'Próxima',
    empty: 'A tabela não tem registros.',
    noMatches: 'Nenhum registro atende ao filtro.',
  },
  remove: {
    open: 'Remover',
    title: 'Remover {{title}} do construtor?',
    warning:
      'O construtor deixa de mostrá-la e os papéis perdem as permissões sobre ela. A tabela e os registros continuam no banco externo.',
    confirm: 'Remover',
  },
  writing: {
    title: 'Gravação de registros',
    on: 'Papéis com permissão de criar, editar ou excluir alteram os registros desta tabela no banco de dados dela. Toda gravação pede confirmação e fica no histórico.',
    off: 'Os registros só podem ser lidos.',
    connectionBlocked:
      'O banco {{connection}} não está em visualBuilder.externalWrites, então seus registros só podem ser lidos.',
    sourceBlocked:
      'A conexão {{connection}} não permite escrita, então seus registros só podem ser lidos. Permita na conexão primeiro.',
    enable: 'Permitir gravação',
    disable: 'Parar gravação',
    confirmTitle: 'Permitir gravação em {{title}}?',
    confirmDescription:
      'Papéis com permissão de criar, editar ou excluir nesta tabela vão alterar os registros diretamente no banco de dados do sistema dono dela.',
  },
  write: {
    new: 'Novo registro',
    edit: 'Editar',
    delete: 'Excluir',
    review: 'Revisar e salvar',
    cancel: 'Cancelar',
    empty: '(vazio)',
    createTitle: 'Novo registro em {{table}}',
    editTitle: 'Editar {{record}}',
    noChanges: 'Nada foi alterado.',
    created: 'O registro foi criado no banco externo.',
    updated: 'O registro foi alterado no banco externo.',
    deleted: 'O registro foi excluído do banco externo.',
    problems: {
      required: 'Obrigatório.',
      integer: 'Informe um número inteiro.',
      decimal: 'Informe um número.',
      min: 'No mínimo {{value}}.',
      max: 'No máximo {{value}}.',
      maxLength_one: 'No máximo {{count}} caractere.',
      maxLength_many: 'No máximo {{count}} caracteres.',
      maxLength_other: 'No máximo {{count}} caracteres.',
      maxBytes: 'No máximo {{count}} bytes; uma letra acentuada ocupa dois.',
      json: 'Informe um JSON válido.',
    },
    critical: {
      title: 'Ação crítica: confirme antes de gravar',
      warning:
        'Esta ação altera diretamente o banco de dados de outro sistema. Ela não pode ser desfeita por aqui, e o sistema dono desta tabela pode deixar de funcionar como esperado ou depender de registros que não vai mais encontrar.',
      create: 'Um registro será criado em {{table}} com estes valores:',
      update: 'O registro {{record}} de {{table}} vai mudar:',
      delete:
        'O registro {{record}} de {{table}} será excluído, com todos os valores abaixo:',
      field: 'Campo',
      before: 'Antes',
      after: 'Depois',
      acknowledge: 'Entendo os riscos e quero fazer esta alteração.',
      confirm: {
        create: 'Criar o registro',
        update: 'Salvar as alterações',
        delete: 'Excluir o registro',
      },
    },
  },
  history: {
    tab: 'Histórico',
    empty: 'Nenhum registro foi gravado pelo construtor ainda.',
    by: 'por {{actor}}',
    actions: {
      create: 'Criou {{key}}',
      update: 'Alterou {{key}}',
      delete: 'Excluiu {{key}}',
    },
  },
  exportLeftOut:
    'A página {{page}} tem {{blocks}} bloco(s) externo(s) que não são exportados: a tabela deles não está mais cadastrada, ou eles listam os registros por uma coluna restrita ou oculta.',
  exportReadOnly:
    'A tabela externa {{table}} é exportada só para leitura: o código gerado não grava os registros dela nem limita um papel aos registros de que é dono.',
  exportRestricted:
    'As colunas restritas da tabela externa {{table}} ({{fields}}) não são exportadas.',
  block: {
    table: 'Tabela externa',
    via: 'Listar só os registros cujo',
    everyRecord: 'Todos os registros',
    match: 'é igual, no registro que a página mostra, a',
    viaHint:
      'Só uma coluna que o banco consegue buscar: a chave primária ou uma que inicia um índice.',
    chooseRecord: 'Escolha um registro para ver os registros dele aqui.',
    recordFailed: 'Não foi possível ler o registro que a página mostra.',
    noValue:
      'O registro que a página mostra não tem valor para buscar os registros dele.',
    noTables: 'Adicione primeiro uma tabela externa no construtor visual.',
  },
  roleTab: {
    title: 'Tabelas externas',
    description:
      'Quais tabelas externas o papel pode ler e quais pode gravar. A gravação só vale numa tabela que um gestor tornou gravável, e sempre pede confirmação.',
    every: 'Todas as tabelas externas',
    everyHint: 'Inclusive as adicionadas depois.',
    fieldsDescription:
      'Colunas restritas só são vistas pelos papéis que as recebem.',
  },
  owner: {
    title: 'Dono do registro',
    off: 'Nenhuma coluna diz a quem pertence cada registro, então as permissões «Só os próprios» não alcançam nenhum registro.',
    on: '«{{column}}» guarda o {{by}} da pessoa dona de cada registro. As permissões «Só os próprios» alcançam os registros que citam a pessoa, e um registro que ela cria a cita.',
    column: 'Coluna do dono',
    holds: 'Ela guarda da pessoa o',
    none: 'Nenhuma',
    save: 'Salvar',
    by: {
      id: 'id de usuário',
      username: 'nome de usuário',
      email: 'e-mail',
    },
  },
  sources: {
    title: 'Conexões externas',
    add: 'Nova conexão',
    empty: 'Nenhuma conexão externa ainda.',
    hosts: 'As conexões cadastradas aqui podem acessar: {{hosts}}.',
    disabled: {
      noHosts:
        'Para cadastrar conexões aqui, liste em visualBuilder.externalHosts, na configuração da aplicação, os servidores que elas podem acessar.',
      noSecrets:
        'Para cadastrar conexões aqui, configure os segredos da aplicação: as senhas são guardadas criptografadas.',
    },
    configBadge: 'Arquivo de configuração',
    screenBadge: 'Cadastrada aqui',
    writableBadge: 'Escrita permitida',
    edit: 'Editar {{name}}',
    removeOpen: 'Remover {{name}}',
    dialects: {
      mysql: 'MySQL',
      postgres: 'PostgreSQL',
      mssql: 'SQL Server',
      oracle: 'Oracle',
    },
    form: {
      createTitle: 'Nova conexão externa',
      editTitle: 'Editar {{name}}',
      description:
        'O banco precisa responder antes de a conexão ser salva. A senha é guardada criptografada e nunca mais é exibida.',
      name: 'Nome',
      nameHint:
        'Letras, números, _ e -, começando por letra ou _. Não pode ser alterado depois.',
      title: 'Título',
      dialect: 'Banco de dados',
      host: 'Servidor',
      port: 'Porta',
      database: 'Nome do banco',
      serviceName: 'Nome do serviço',
      username: 'Usuário',
      password: 'Senha',
      passwordKeep: 'Deixe vazio para manter a senha salva.',
      ssl: 'Conectar com SSL',
      encrypt: 'Criptografar a conexão',
      trustServerCertificate:
        'Confiar no certificado do servidor sem verificá-lo',
      writable: 'Permitir escrita nas suas tabelas',
      writableHint:
        'Cada tabela ainda precisa ser liberada para escrita, com a sua própria confirmação.',
      test: 'Testar conexão',
      testing: 'Testando…',
      tested: 'O banco respondeu.',
      save: 'Salvar',
      cancel: 'Cancelar',
    },
    writing: {
      confirmTitle: 'Permitir escrita pela conexão {{name}}?',
      confirmDescription:
        'As tabelas dessa conexão poderão ser liberadas para escrita, e os perfis com permissão de criar, editar ou excluir alterarão registros diretamente nesse banco.',
      confirm: 'Permitir escrita',
    },
    remove: {
      title: 'Remover a conexão {{name}}?',
      warning:
        'O construtor esquece a conexão e a senha salva. O banco externo não é alterado. Remova antes as tabelas externas dela.',
      confirm: 'Remover',
    },
  },
  errors: {
    EXTERNAL_SOURCES_DISABLED:
      'Não é possível cadastrar conexões aqui até que a configuração da aplicação permita.',
    EXTERNAL_HOST_NOT_ALLOWED:
      'Esse servidor não está entre os que a configuração da aplicação permite acessar.',
    EXTERNAL_SOURCE_EXISTS: 'Já existe uma conexão com esse nome.',
    EXTERNAL_SOURCE_NOT_FOUND: 'Essa conexão não existe.',
    EXTERNAL_SOURCE_LIMIT:
      'O limite de conexões cadastradas aqui foi atingido.',
    EXTERNAL_SOURCE_UNREACHABLE:
      'Não foi possível acessar o banco com essas configurações.',
    EXTERNAL_SOURCE_IN_USE:
      'Tabelas externas ainda usam essa conexão. Remova-as primeiro.',
    EXTERNAL_CONNECTION_NOT_FOUND:
      'Esse banco não está disponível para o construtor.',
    EXTERNAL_TABLE_NOT_FOUND: 'Essa tabela externa não existe.',
    EXTERNAL_TABLE_EXISTS: 'Essa tabela já foi adicionada.',
    PHYSICAL_TABLE_NOT_FOUND: 'A tabela não existe no banco.',
    EXTERNAL_UNAVAILABLE:
      'O banco externo não pode ser acessado. Tente de novo mais tarde.',
    EXTERNAL_QUERY_TIMEOUT:
      'O banco externo demorou demais para responder. Filtre por um campo indexado e tente de novo.',
    EXTERNAL_SCHEMA_CHANGED:
      'A tabela mudou no banco. Peça a quem gerencia o construtor para ler o esquema de novo.',
    EXTERNAL_WRITES_DISABLED:
      'Os registros desta tabela não podem ser gravados.',
    EXTERNAL_TABLE_READ_ONLY:
      'Uma visão ou uma tabela sem chave primária só pode ser lida.',
    EXTERNAL_DUPLICATE: 'Outro registro já tem um destes valores únicos.',
    EXTERNAL_REFERENCE:
      'O registro aponta para um registro que não existe, ou outros registros apontam para ele.',
    EXTERNAL_WRITE_REJECTED: 'O banco externo recusou os valores.',
    EXTERNAL_WRITE_ABORTED:
      'A gravação alteraria mais de um registro, então nada foi alterado.',
    EXTERNAL_RECORD_CHANGED:
      'O registro mudou desde que você o abriu, no sistema externo ou por outra pessoa. Nada foi salvo: abra-o de novo para ver os valores atuais.',
    INVALID_CURSOR: 'A lista mudou. Comece de novo pela primeira página.',
  },
};

export const externalEsES: ExternalLocale = {
  title: 'Tablas externas',
  empty: 'Aún no hay tablas externas',
  emptyDescription:
    'Lea tablas de otras bases de datos, tal como las declara la configuración de la aplicación, sin copiar sus registros.',
  openTitle: 'Tablas externas',
  readOnlyBadge: 'Solo lectura',
  writableBadge: 'Editable',
  source: '{{table}} en {{connection}}',
  refresh: 'Volver a leer el esquema',
  refreshed:
    'Se volvió a leer el esquema. Columnas añadidas: {{added}}. Columnas eliminadas: {{removed}}.',
  yes: 'Sí',
  no: 'No',
  schemaState: {
    current: 'El esquema coincide.',
    changed:
      'La tabla cambió en su base de datos desde que se añadió. Vuelva a leer el esquema para mostrar sus columnas actuales.',
    missing: 'La tabla ya no existe en su base de datos.',
    unreachable: 'Ahora no se puede acceder a su base de datos.',
  },
  add: {
    open: 'Añadir tablas',
    title: 'Añadir tablas externas',
    step: {
      connection: '1. Elija una base de datos',
      tables: '2. Elija las tablas',
      review: '3. Revise lo inferido',
    },
    noConnections: 'No hay ninguna base de datos externa disponible.',
    noConnectionsHint:
      'Declare la conexión en la configuración de la aplicación con la gestión de esquema en external e inclúyala en visualBuilder.externalConnections.',
    search: 'Buscar tablas',
    truncated_one:
      'Se muestra la primera {{count}} tabla. Busque para encontrar las demás.',
    truncated_other:
      'Se muestran las primeras {{count}} tablas. Busque para encontrar las demás.',
    truncated_many:
      'Se muestran las primeras {{count}} tablas. Busque para encontrar las demás.',
    view: 'Vista',
    alreadyAdded: 'Ya añadida',
    chosen_one: '{{count}} de como máximo {{max}} tabla elegida.',
    chosen_other: '{{count}} de como máximo {{max}} tablas elegidas.',
    chosen_many: '{{count}} de como máximo {{max}} tablas elegidas.',
    back: 'Atrás',
    next: 'Siguiente',
    confirm_one: 'Añadir {{count}} tabla',
    confirm_other: 'Añadir {{count}} tablas',
    confirm_many: 'Añadir {{count}} tablas',
  },
  review: {
    tableTitle: 'Título',
    gaps: 'La base de datos no informó todo sobre: {{aspects}}. Pueden faltar algunas reglas.',
    column: 'Columna',
    title: 'Título',
    rules: 'Reglas inferidas',
    restricted: 'Restringida',
    hidden: 'Oculta',
    titleOf: 'Título de {{column}}',
    restrictedOf: 'Restringir {{column}}',
    hiddenOf: 'Ocultar {{column}}',
    acceptFormat: 'Validar como {{format}}',
    acceptBoolean: 'Mostrar como sí o no',
    readOnly:
      'El constructor solo lee estas tablas: no se escribe nada en la base de datos externa. Una columna restringida solo la ven los roles que la tienen concedida.',
    inspecting: 'Leyendo el esquema de {{table}}…',
  },
  readOnly: {
    view: 'Una vista: sus registros solo se pueden leer.',
    noPrimaryKey:
      'No tiene clave primaria, así que sus registros solo se pueden leer y se listan en el orden de la base de datos.',
  },
  gaps: {
    primaryKey: 'clave primaria',
    uniqueConstraints: 'restricciones de unicidad',
    indexes: 'índices',
    foreignKeys: 'vínculos con otras tablas',
    checkConstraints: 'comprobaciones de valores',
    comments: 'comentarios',
  },
  kinds: {
    text: 'Texto',
    longText: 'Texto largo',
    integer: 'Número entero',
    decimal: 'Número decimal',
    boolean: 'Sí o no',
    date: 'Fecha',
    datetime: 'Fecha y hora',
    choice: 'Opción',
    json: 'JSON',
    other: 'Otro',
  },
  rules: {
    primaryKey: 'Clave primaria',
    generated: 'Lo rellena la base de datos',
    required: 'Obligatorio',
    unique: 'Único',
    indexed: 'Indexado',
    maxLength_one: 'Hasta {{count}} carácter',
    maxLength_other: 'Hasta {{count}} caracteres',
    maxBytes: 'Hasta {{count}} bytes (una letra acentuada ocupa dos)',
    maxLength_many: 'Hasta {{count}} caracteres',
    min: 'Como mínimo {{value}}',
    max: 'Como máximo {{value}}',
    default: 'Por defecto {{value}}',
    defaultByDatabase: 'Valor por defecto de la base de datos',
    choices_one: '{{count}} opción',
    choices_other: '{{count}} opciones',
    choices_many: '{{count}} opciones',
    link: 'Enlaza con {{table}}',
    restricted: 'Restringida',
  },
  operators: {
    eq: 'es',
    ne: 'no es',
    lt: 'es menor que',
    lte: 'es como máximo',
    gt: 'es mayor que',
    gte: 'es como mínimo',
    startsWith: 'empieza por',
    empty: 'está vacío',
    notEmpty: 'no está vacío',
  },
  records: {
    sort: 'Orden',
    sortDefault: 'Clave primaria',
    ascending: '{{field}}, ascendente',
    descending: '{{field}}, descendente',
    filterField: 'Filtrar por',
    operator: 'Condición',
    value: 'Valor',
    filter: 'Filtrar',
    clear: 'Borrar',
    previous: 'Anterior',
    next: 'Siguiente',
    empty: 'La tabla no tiene registros.',
    noMatches: 'Ningún registro coincide con el filtro.',
  },
  remove: {
    open: 'Quitar',
    title: '¿Quitar {{title}} del constructor?',
    warning:
      'El constructor deja de mostrarla y los roles pierden sus permisos sobre ella. La tabla y sus registros siguen en la base de datos externa.',
    confirm: 'Quitar',
  },
  writing: {
    title: 'Escritura de registros',
    on: 'Los roles con permiso para crear, editar o eliminar cambian los registros de esta tabla en su base de datos. Cada escritura pide confirmación y queda en el historial.',
    off: 'Los registros solo se pueden leer.',
    connectionBlocked:
      'La base {{connection}} no está en visualBuilder.externalWrites, así que sus registros solo se pueden leer.',
    sourceBlocked:
      'La conexión {{connection}} no permite escribir, así que sus registros solo pueden leerse. Permítelo primero en la conexión.',
    enable: 'Permitir escritura',
    disable: 'Detener escritura',
    confirmTitle: '¿Permitir escritura en {{title}}?',
    confirmDescription:
      'Los roles con permiso para crear, editar o eliminar en esta tabla cambiarán sus registros directamente en la base de datos del sistema al que pertenece.',
  },
  write: {
    new: 'Nuevo registro',
    edit: 'Editar',
    delete: 'Eliminar',
    review: 'Revisar y guardar',
    cancel: 'Cancelar',
    empty: '(vacío)',
    createTitle: 'Nuevo registro en {{table}}',
    editTitle: 'Editar {{record}}',
    noChanges: 'No se cambió nada.',
    created: 'El registro se creó en la base externa.',
    updated: 'El registro se cambió en la base externa.',
    deleted: 'El registro se eliminó de la base externa.',
    problems: {
      required: 'Obligatorio.',
      integer: 'Introduce un número entero.',
      decimal: 'Introduce un número.',
      min: 'Como mínimo {{value}}.',
      max: 'Como máximo {{value}}.',
      maxLength_one: 'Como máximo {{count}} carácter.',
      maxLength_many: 'Como máximo {{count}} caracteres.',
      maxLength_other: 'Como máximo {{count}} caracteres.',
      maxBytes: 'Como máximo {{count}} bytes; una letra acentuada ocupa dos.',
      json: 'Introduce un JSON válido.',
    },
    critical: {
      title: 'Acción crítica: confirma antes de escribir',
      warning:
        'Esto cambia directamente la base de datos de otro sistema. No se puede deshacer desde aquí, y el sistema dueño de esta tabla puede dejar de funcionar como se espera o depender de registros que ya no encuentre.',
      create: 'Se creará un registro en {{table}} con estos valores:',
      update: 'El registro {{record}} de {{table}} cambiará:',
      delete:
        'El registro {{record}} de {{table}} se eliminará, con todos los valores de abajo:',
      field: 'Campo',
      before: 'Antes',
      after: 'Después',
      acknowledge: 'Entiendo los riesgos y quiero hacer este cambio.',
      confirm: {
        create: 'Crear el registro',
        update: 'Guardar los cambios',
        delete: 'Eliminar el registro',
      },
    },
  },
  history: {
    tab: 'Historial',
    empty: 'Todavía no se escribió ningún registro desde el constructor.',
    by: 'por {{actor}}',
    actions: {
      create: 'Creó {{key}}',
      update: 'Cambió {{key}}',
      delete: 'Eliminó {{key}}',
    },
  },
  exportLeftOut:
    'La página {{page}} tiene {{blocks}} bloque(s) externo(s) que no se exportan: su tabla ya no está registrada, o listan los registros por una columna restringida u oculta.',
  exportReadOnly:
    'La tabla externa {{table}} se exporta solo para lectura: el código generado no escribe sus registros ni limita un rol a los registros de los que es dueño.',
  exportRestricted:
    'Las columnas restringidas de la tabla externa {{table}} ({{fields}}) no se exportan.',
  block: {
    table: 'Tabla externa',
    via: 'Listar solo los registros cuyo',
    everyRecord: 'Todos los registros',
    match: 'es igual, en el registro que muestra la página, a',
    viaHint:
      'Solo una columna por la que la base de datos puede buscar: la clave primaria o una con la que empieza un índice.',
    chooseRecord: 'Elija un registro para ver aquí sus registros.',
    recordFailed: 'No se pudo leer el registro que muestra la página.',
    noValue:
      'El registro que muestra la página no tiene valor por el que buscar sus registros.',
    noTables: 'Añada primero una tabla externa en el constructor visual.',
  },
  roleTab: {
    title: 'Tablas externas',
    description:
      'Qué tablas externas puede leer el rol y cuáles puede escribir. La escritura solo tiene efecto en una tabla que un gestor hizo editable, y siempre pide confirmación.',
    every: 'Todas las tablas externas',
    everyHint: 'Incluidas las que se añadan después.',
    fieldsDescription:
      'Las columnas restringidas solo las ven los roles que las tienen concedidas.',
  },
  owner: {
    title: 'Propietario del registro',
    off: 'Ninguna columna indica a quién pertenece cada registro, así que los permisos «Solo los propios» no alcanzan ningún registro.',
    on: '«{{column}}» guarda el {{by}} de la persona a la que pertenece cada registro. Los permisos «Solo los propios» alcanzan los registros que la nombran, y un registro que crea la nombra.',
    column: 'Columna del propietario',
    holds: 'Guarda de la persona su',
    none: 'Ninguna',
    save: 'Guardar',
    by: {
      id: 'id de usuario',
      username: 'nombre de usuario',
      email: 'correo',
    },
  },
  sources: {
    title: 'Conexiones externas',
    add: 'Nueva conexión',
    empty: 'Aún no hay conexiones externas.',
    hosts: 'Las conexiones registradas aquí pueden acceder a: {{hosts}}.',
    disabled: {
      noHosts:
        'Para registrar conexiones aquí, indica en visualBuilder.externalHosts, en la configuración de la aplicación, los servidores a los que pueden acceder.',
      noSecrets:
        'Para registrar conexiones aquí, configura los secretos de la aplicación: las contraseñas se guardan cifradas.',
    },
    configBadge: 'Archivo de configuración',
    screenBadge: 'Registrada aquí',
    writableBadge: 'Escritura permitida',
    edit: 'Editar {{name}}',
    removeOpen: 'Quitar {{name}}',
    dialects: {
      mysql: 'MySQL',
      postgres: 'PostgreSQL',
      mssql: 'SQL Server',
      oracle: 'Oracle',
    },
    form: {
      createTitle: 'Nueva conexión externa',
      editTitle: 'Editar {{name}}',
      description:
        'La base de datos debe responder antes de guardar la conexión. La contraseña se guarda cifrada y no vuelve a mostrarse.',
      name: 'Nombre',
      nameHint:
        'Letras, números, _ y -, empezando por una letra o _. No se puede cambiar después.',
      title: 'Título',
      dialect: 'Base de datos',
      host: 'Servidor',
      port: 'Puerto',
      database: 'Nombre de la base de datos',
      serviceName: 'Nombre del servicio',
      username: 'Usuario',
      password: 'Contraseña',
      passwordKeep: 'Déjala vacía para conservar la contraseña guardada.',
      ssl: 'Conectar por SSL',
      encrypt: 'Cifrar la conexión',
      trustServerCertificate:
        'Confiar en el certificado del servidor sin comprobarlo',
      writable: 'Permitir escribir en sus tablas',
      writableHint:
        'Cada tabla debe habilitarse para escritura por separado, con su propia confirmación.',
      test: 'Probar conexión',
      testing: 'Probando…',
      tested: 'La base de datos respondió.',
      save: 'Guardar',
      cancel: 'Cancelar',
    },
    writing: {
      confirmTitle: '¿Permitir escribir a través de {{name}}?',
      confirmDescription:
        'Las tablas de esta conexión podrían habilitarse para escritura, y los roles con permiso para crear, editar o eliminar cambiarían registros directamente en esa base de datos.',
      confirm: 'Permitir escritura',
    },
    remove: {
      title: '¿Quitar la conexión {{name}}?',
      warning:
        'El constructor la olvida junto con su contraseña guardada. La base de datos externa no se modifica. Quita antes sus tablas externas.',
      confirm: 'Quitar',
    },
  },
  errors: {
    EXTERNAL_SOURCES_DISABLED:
      'No se pueden registrar conexiones aquí hasta que la configuración de la aplicación lo permita.',
    EXTERNAL_HOST_NOT_ALLOWED:
      'Ese servidor no está entre los que la configuración de la aplicación permite alcanzar.',
    EXTERNAL_SOURCE_EXISTS: 'Ya existe una conexión con ese nombre.',
    EXTERNAL_SOURCE_NOT_FOUND: 'Esa conexión no existe.',
    EXTERNAL_SOURCE_LIMIT:
      'Se alcanzó el límite de conexiones registradas aquí.',
    EXTERNAL_SOURCE_UNREACHABLE:
      'No se pudo acceder a la base de datos con estos ajustes.',
    EXTERNAL_SOURCE_IN_USE:
      'Aún hay tablas externas que usan esta conexión. Quítalas primero.',
    EXTERNAL_CONNECTION_NOT_FOUND:
      'Esa base de datos no está disponible para el constructor.',
    EXTERNAL_TABLE_NOT_FOUND: 'Esa tabla externa no existe.',
    EXTERNAL_TABLE_EXISTS: 'Esa tabla ya se añadió.',
    PHYSICAL_TABLE_NOT_FOUND: 'La tabla no existe en su base de datos.',
    EXTERNAL_UNAVAILABLE:
      'No se puede acceder a la base de datos externa. Inténtelo más tarde.',
    EXTERNAL_QUERY_TIMEOUT:
      'La base de datos externa tardó demasiado en responder. Filtre por un campo indexado e inténtelo de nuevo.',
    EXTERNAL_SCHEMA_CHANGED:
      'La tabla cambió en su base de datos. Pida a quien gestiona el constructor que vuelva a leer su esquema.',
    EXTERNAL_WRITES_DISABLED:
      'Los registros de esta tabla no se pueden escribir.',
    EXTERNAL_TABLE_READ_ONLY:
      'Una vista o una tabla sin clave primaria solo se puede leer.',
    EXTERNAL_DUPLICATE: 'Otro registro ya tiene uno de estos valores únicos.',
    EXTERNAL_REFERENCE:
      'El registro apunta a un registro que no existe, u otros registros apuntan a él.',
    EXTERNAL_WRITE_REJECTED: 'La base externa rechazó los valores.',
    EXTERNAL_WRITE_ABORTED:
      'La escritura habría cambiado más de un registro, así que no se cambió nada.',
    EXTERNAL_RECORD_CHANGED:
      'El registro cambió desde que lo abriste, en el sistema externo o por otra persona. No se guardó nada: ábrelo de nuevo para ver sus valores actuales.',
    INVALID_CURSOR: 'La lista cambió. Empiece de nuevo por la primera página.',
  },
};

export const externalFrFR: ExternalLocale = {
  title: 'Tables externes',
  empty: 'Aucune table externe pour le moment',
  emptyDescription:
    'Lisez des tables d’autres bases de données, telles que la configuration de l’application les déclare, sans copier leurs enregistrements.',
  openTitle: 'Tables externes',
  readOnlyBadge: 'Lecture seule',
  writableBadge: 'Modifiable',
  source: '{{table}} dans {{connection}}',
  refresh: 'Relire le schéma',
  refreshed:
    'Le schéma a été relu. Colonnes ajoutées : {{added}}. Colonnes supprimées : {{removed}}.',
  yes: 'Oui',
  no: 'Non',
  schemaState: {
    current: 'Le schéma correspond.',
    changed:
      'La table a changé dans sa base depuis son ajout. Relisez le schéma pour afficher ses colonnes actuelles.',
    missing: 'La table n’existe plus dans sa base.',
    unreachable: 'Sa base de données est injoignable pour le moment.',
  },
  add: {
    open: 'Ajouter des tables',
    title: 'Ajouter des tables externes',
    step: {
      connection: '1. Choisir une base de données',
      tables: '2. Choisir les tables',
      review: '3. Vérifier ce qui a été déduit',
    },
    noConnections: 'Aucune base de données externe n’est disponible.',
    noConnectionsHint:
      'Déclarez la connexion dans la configuration de l’application avec la gestion du schéma sur external, et listez-la dans visualBuilder.externalConnections.',
    search: 'Rechercher des tables',
    truncated_one:
      'Affichage de la première table ({{count}}). Recherchez pour trouver les autres.',
    truncated_other:
      'Affichage des {{count}} premières tables. Recherchez pour trouver les autres.',
    truncated_many:
      'Affichage des {{count}} premières tables. Recherchez pour trouver les autres.',
    view: 'Vue',
    alreadyAdded: 'Déjà ajoutée',
    chosen_one: '{{count}} table choisie sur {{max}} au plus.',
    chosen_other: '{{count}} tables choisies sur {{max}} au plus.',
    chosen_many: '{{count}} tables choisies sur {{max}} au plus.',
    back: 'Retour',
    next: 'Suivant',
    confirm_one: 'Ajouter {{count}} table',
    confirm_other: 'Ajouter {{count}} tables',
    confirm_many: 'Ajouter {{count}} tables',
  },
  review: {
    tableTitle: 'Titre',
    gaps: 'La base n’a pas tout indiqué sur : {{aspects}}. Certaines règles peuvent manquer.',
    column: 'Colonne',
    title: 'Titre',
    rules: 'Règles déduites',
    restricted: 'Restreinte',
    hidden: 'Masquée',
    titleOf: 'Titre de {{column}}',
    restrictedOf: 'Restreindre {{column}}',
    hiddenOf: 'Masquer {{column}}',
    acceptFormat: 'Vérifier comme {{format}}',
    acceptBoolean: 'Afficher comme oui ou non',
    readOnly:
      'Le constructeur ne fait que lire ces tables : rien n’est écrit dans la base externe. Une colonne restreinte n’est vue que par les rôles qui l’ont reçue.',
    inspecting: 'Lecture du schéma de {{table}}…',
  },
  readOnly: {
    view: 'Une vue : ses enregistrements ne peuvent qu’être lus.',
    noPrimaryKey:
      'Elle n’a pas de clé primaire : ses enregistrements ne peuvent qu’être lus et sont listés dans l’ordre de la base.',
  },
  gaps: {
    primaryKey: 'clé primaire',
    uniqueConstraints: 'contraintes d’unicité',
    indexes: 'index',
    foreignKeys: 'liens vers d’autres tables',
    checkConstraints: 'contrôles de valeurs',
    comments: 'commentaires',
  },
  kinds: {
    text: 'Texte',
    longText: 'Texte long',
    integer: 'Nombre entier',
    decimal: 'Nombre décimal',
    boolean: 'Oui ou non',
    date: 'Date',
    datetime: 'Date et heure',
    choice: 'Choix',
    json: 'JSON',
    other: 'Autre',
  },
  rules: {
    primaryKey: 'Clé primaire',
    generated: 'Rempli par la base',
    required: 'Obligatoire',
    unique: 'Unique',
    indexed: 'Indexé',
    maxLength_one: 'Jusqu’à {{count}} caractère',
    maxLength_other: 'Jusqu’à {{count}} caractères',
    maxBytes: 'Jusqu’à {{count}} octets (une lettre accentuée en occupe deux)',
    maxLength_many: 'Jusqu’à {{count}} caractères',
    min: 'Au moins {{value}}',
    max: 'Au plus {{value}}',
    default: 'Par défaut {{value}}',
    defaultByDatabase: 'Valeur par défaut de la base',
    choices_one: '{{count}} choix',
    choices_other: '{{count}} choix',
    choices_many: '{{count}} choix',
    link: 'Lié à {{table}}',
    restricted: 'Restreinte',
  },
  operators: {
    eq: 'est',
    ne: 'n’est pas',
    lt: 'est inférieur à',
    lte: 'est au plus',
    gt: 'est supérieur à',
    gte: 'est au moins',
    startsWith: 'commence par',
    empty: 'est vide',
    notEmpty: 'n’est pas vide',
  },
  records: {
    sort: 'Ordre',
    sortDefault: 'Clé primaire',
    ascending: '{{field}}, croissant',
    descending: '{{field}}, décroissant',
    filterField: 'Filtrer par',
    operator: 'Condition',
    value: 'Valeur',
    filter: 'Filtrer',
    clear: 'Effacer',
    previous: 'Précédent',
    next: 'Suivant',
    empty: 'La table n’a aucun enregistrement.',
    noMatches: 'Aucun enregistrement ne correspond au filtre.',
  },
  remove: {
    open: 'Retirer',
    title: 'Retirer {{title}} du constructeur ?',
    warning:
      'Le constructeur ne l’affiche plus et les rôles perdent leurs droits sur elle. La table et ses enregistrements restent dans la base externe.',
    confirm: 'Retirer',
  },
  writing: {
    title: 'Écriture des enregistrements',
    on: 'Les rôles autorisés à créer, modifier ou supprimer changent les enregistrements de cette table dans sa base de données. Chaque écriture demande une confirmation et reste dans l’historique.',
    off: 'Les enregistrements ne peuvent qu’être lus.',
    connectionBlocked:
      'La base {{connection}} n’est pas listée dans visualBuilder.externalWrites : ses enregistrements ne peuvent qu’être lus.',
    sourceBlocked:
      "La connexion {{connection}} n'autorise pas l'écriture : ses enregistrements ne peuvent qu'être lus. Autorisez-la d'abord sur la connexion.",
    enable: 'Autoriser l’écriture',
    disable: 'Arrêter l’écriture',
    confirmTitle: 'Autoriser l’écriture dans {{title}} ?',
    confirmDescription:
      'Les rôles autorisés à créer, modifier ou supprimer dans cette table changeront ses enregistrements directement dans la base de données du système qui la possède.',
  },
  write: {
    new: 'Nouvel enregistrement',
    edit: 'Modifier',
    delete: 'Supprimer',
    review: 'Vérifier et enregistrer',
    cancel: 'Annuler',
    empty: '(vide)',
    createTitle: 'Nouvel enregistrement dans {{table}}',
    editTitle: 'Modifier {{record}}',
    noChanges: 'Rien n’a changé.',
    created: 'L’enregistrement a été créé dans la base externe.',
    updated: 'L’enregistrement a été modifié dans la base externe.',
    deleted: 'L’enregistrement a été supprimé de la base externe.',
    problems: {
      required: 'Obligatoire.',
      integer: 'Saisissez un nombre entier.',
      decimal: 'Saisissez un nombre.',
      min: 'Au moins {{value}}.',
      max: 'Au plus {{value}}.',
      maxLength_one: 'Au plus {{count}} caractère.',
      maxLength_many: 'Au plus {{count}} caractères.',
      maxLength_other: 'Au plus {{count}} caractères.',
      maxBytes:
        'Au plus {{count}} octets ; une lettre accentuée en occupe deux.',
      json: 'Saisissez un JSON valide.',
    },
    critical: {
      title: 'Action critique : confirmez avant d’écrire',
      warning:
        'Cette action modifie directement la base de données d’un autre système. Elle ne peut pas être annulée ici, et le système propriétaire de cette table peut cesser de fonctionner comme prévu ou dépendre d’enregistrements qu’il ne trouvera plus.',
      create: 'Un enregistrement sera créé dans {{table}} avec ces valeurs :',
      update: 'L’enregistrement {{record}} de {{table}} va changer :',
      delete:
        'L’enregistrement {{record}} de {{table}} sera supprimé, avec toutes les valeurs ci-dessous :',
      field: 'Champ',
      before: 'Avant',
      after: 'Après',
      acknowledge: 'Je comprends les risques et je veux faire ce changement.',
      confirm: {
        create: 'Créer l’enregistrement',
        update: 'Enregistrer les modifications',
        delete: 'Supprimer l’enregistrement',
      },
    },
  },
  history: {
    tab: 'Historique',
    empty: 'Aucun enregistrement n’a encore été écrit depuis le constructeur.',
    by: 'par {{actor}}',
    actions: {
      create: 'A créé {{key}}',
      update: 'A modifié {{key}}',
      delete: 'A supprimé {{key}}',
    },
  },
  exportLeftOut:
    "La page {{page}} contient {{blocks}} bloc(s) externe(s) qui ne sont pas exportés : leur table n'est plus enregistrée, ou ils listent les enregistrements par une colonne restreinte ou masquée.",
  exportReadOnly:
    "La table externe {{table}} est exportée en lecture seule : le code généré n'écrit pas ses enregistrements et ne limite pas un rôle à ceux dont il est propriétaire.",
  exportRestricted:
    'Les colonnes restreintes de la table externe {{table}} ({{fields}}) ne sont pas exportées.',
  block: {
    table: 'Table externe',
    via: 'Ne lister que les enregistrements dont',
    everyRecord: 'Tous les enregistrements',
    match: 'est égal, sur l’enregistrement affiché par la page, à',
    viaHint:
      'Seulement une colonne par laquelle la base peut chercher : la clé primaire ou une colonne qui commence un index.',
    chooseRecord:
      'Choisissez un enregistrement pour voir ici ses enregistrements.',
    recordFailed: 'L’enregistrement affiché par la page n’a pas pu être lu.',
    noValue:
      'L’enregistrement affiché par la page n’a aucune valeur pour chercher ses enregistrements.',
    noTables: 'Ajoutez d’abord une table externe dans le constructeur visuel.',
  },
  roleTab: {
    title: 'Tables externes',
    description:
      'Les tables externes que le rôle peut lire, et celles qu’il peut écrire. L’écriture ne s’applique qu’à une table qu’un gestionnaire a rendue modifiable, et demande toujours une confirmation.',
    every: 'Toutes les tables externes',
    everyHint: 'Y compris celles ajoutées plus tard.',
    fieldsDescription:
      'Les colonnes restreintes ne sont vues que par les rôles qui les ont reçues.',
  },
  owner: {
    title: 'Propriétaire de l’enregistrement',
    off: 'Aucune colonne ne dit à qui appartient chaque enregistrement : les droits « Les siens seulement » n’atteignent donc aucun enregistrement.',
    on: '« {{column}} » contient le {{by}} de la personne à qui appartient chaque enregistrement. Les droits « Les siens seulement » atteignent les enregistrements qui la nomment, et un enregistrement qu’elle crée la nomme.',
    column: 'Colonne du propriétaire',
    holds: 'Elle contient de la personne son',
    none: 'Aucune',
    save: 'Enregistrer',
    by: {
      id: 'identifiant',
      username: 'nom d’utilisateur',
      email: 'e-mail',
    },
  },
  sources: {
    title: 'Connexions externes',
    add: 'Nouvelle connexion',
    empty: 'Aucune connexion externe pour le moment.',
    hosts: 'Les connexions enregistrées ici peuvent joindre : {{hosts}}.',
    disabled: {
      noHosts:
        "Pour enregistrer des connexions ici, indiquez dans visualBuilder.externalHosts, dans la configuration de l'application, les serveurs qu'elles peuvent joindre.",
      noSecrets:
        "Pour enregistrer des connexions ici, configurez les secrets de l'application : les mots de passe sont conservés chiffrés.",
    },
    configBadge: 'Fichier de configuration',
    screenBadge: 'Enregistrée ici',
    writableBadge: 'Écriture autorisée',
    edit: 'Modifier {{name}}',
    removeOpen: 'Retirer {{name}}',
    dialects: {
      mysql: 'MySQL',
      postgres: 'PostgreSQL',
      mssql: 'SQL Server',
      oracle: 'Oracle',
    },
    form: {
      createTitle: 'Nouvelle connexion externe',
      editTitle: 'Modifier {{name}}',
      description:
        "La base de données doit répondre avant que la connexion soit enregistrée. Le mot de passe est conservé chiffré et n'est plus jamais affiché.",
      name: 'Nom',
      nameHint:
        'Lettres, chiffres, _ et -, en commençant par une lettre ou _. Il ne pourra plus être changé.',
      title: 'Titre',
      dialect: 'Base de données',
      host: 'Serveur',
      port: 'Port',
      database: 'Nom de la base',
      serviceName: 'Nom du service',
      username: 'Utilisateur',
      password: 'Mot de passe',
      passwordKeep: 'Laissez vide pour garder le mot de passe enregistré.',
      ssl: 'Se connecter en SSL',
      encrypt: 'Chiffrer la connexion',
      trustServerCertificate:
        'Faire confiance au certificat du serveur sans le vérifier',
      writable: 'Autoriser l’écriture dans ses tables',
      writableHint:
        'Chaque table doit encore être ouverte à l’écriture séparément, avec sa propre confirmation.',
      test: 'Tester la connexion',
      testing: 'Test en cours…',
      tested: 'La base de données a répondu.',
      save: 'Enregistrer',
      cancel: 'Annuler',
    },
    writing: {
      confirmTitle: 'Autoriser l’écriture via {{name}} ?',
      confirmDescription:
        'Les tables de cette connexion pourraient alors être ouvertes à l’écriture, et les rôles autorisés à créer, modifier ou supprimer changeraient des enregistrements directement dans cette base.',
      confirm: 'Autoriser l’écriture',
    },
    remove: {
      title: 'Retirer la connexion {{name}} ?',
      warning:
        "Le constructeur l'oublie, avec son mot de passe enregistré. La base externe n'est pas modifiée. Retirez d'abord ses tables externes.",
      confirm: 'Retirer',
    },
  },
  errors: {
    EXTERNAL_SOURCES_DISABLED:
      "Impossible d'enregistrer des connexions ici tant que la configuration de l'application ne le permet pas.",
    EXTERNAL_HOST_NOT_ALLOWED:
      "Ce serveur ne fait pas partie de ceux que la configuration de l'application permet de joindre.",
    EXTERNAL_SOURCE_EXISTS: 'Une connexion porte déjà ce nom.',
    EXTERNAL_SOURCE_NOT_FOUND: "Cette connexion n'existe pas.",
    EXTERNAL_SOURCE_LIMIT:
      'La limite de connexions enregistrées ici est atteinte.',
    EXTERNAL_SOURCE_UNREACHABLE:
      "La base de données n'a pas pu être jointe avec ces paramètres.",
    EXTERNAL_SOURCE_IN_USE:
      'Des tables externes utilisent encore cette connexion. Retirez-les d’abord.',
    EXTERNAL_CONNECTION_NOT_FOUND:
      'Cette base de données n’est pas disponible pour le constructeur.',
    EXTERNAL_TABLE_NOT_FOUND: 'Cette table externe n’existe pas.',
    EXTERNAL_TABLE_EXISTS: 'Cette table a déjà été ajoutée.',
    PHYSICAL_TABLE_NOT_FOUND: 'La table n’existe pas dans sa base.',
    EXTERNAL_UNAVAILABLE:
      'La base externe est injoignable. Réessayez plus tard.',
    EXTERNAL_QUERY_TIMEOUT:
      'La base externe a mis trop de temps à répondre. Filtrez sur un champ indexé et réessayez.',
    EXTERNAL_SCHEMA_CHANGED:
      'La table a changé dans sa base. Demandez à la personne qui gère le constructeur de relire son schéma.',
    EXTERNAL_WRITES_DISABLED:
      'Les enregistrements de cette table ne peuvent pas être écrits.',
    EXTERNAL_TABLE_READ_ONLY:
      'Une vue ou une table sans clé primaire ne peut qu’être lue.',
    EXTERNAL_DUPLICATE:
      'Un autre enregistrement a déjà l’une de ces valeurs uniques.',
    EXTERNAL_REFERENCE:
      'L’enregistrement renvoie à un enregistrement qui n’existe pas, ou d’autres enregistrements renvoient à lui.',
    EXTERNAL_WRITE_REJECTED: 'La base externe a refusé les valeurs.',
    EXTERNAL_WRITE_ABORTED:
      'L’écriture aurait modifié plus d’un enregistrement : rien n’a été modifié.',
    EXTERNAL_RECORD_CHANGED:
      'L’enregistrement a changé depuis que vous l’avez ouvert, dans le système externe ou par quelqu’un d’autre. Rien n’a été enregistré : rouvrez-le pour voir ses valeurs actuelles.',
    INVALID_CURSOR: 'La liste a changé. Recommencez à la première page.',
  },
};

export const externalDeDE: ExternalLocale = {
  title: 'Externe Tabellen',
  empty: 'Noch keine externen Tabellen',
  emptyDescription:
    'Tabellen anderer Datenbanken lesen, wie die Anwendungskonfiguration sie angibt, ohne ihre Datensätze zu kopieren.',
  openTitle: 'Externe Tabellen',
  readOnlyBadge: 'Nur lesen',
  writableBadge: 'Beschreibbar',
  source: '{{table}} in {{connection}}',
  refresh: 'Schema neu lesen',
  refreshed:
    'Das Schema wurde neu gelesen. Hinzugefügte Spalten: {{added}}. Entfernte Spalten: {{removed}}.',
  yes: 'Ja',
  no: 'Nein',
  schemaState: {
    current: 'Das Schema stimmt überein.',
    changed:
      'Die Tabelle hat sich in ihrer Datenbank geändert, seit sie hinzugefügt wurde. Lesen Sie das Schema neu, um die aktuellen Spalten zu zeigen.',
    missing: 'Die Tabelle existiert in ihrer Datenbank nicht mehr.',
    unreachable: 'Ihre Datenbank ist gerade nicht erreichbar.',
  },
  add: {
    open: 'Tabellen hinzufügen',
    title: 'Externe Tabellen hinzufügen',
    step: {
      connection: '1. Datenbank wählen',
      tables: '2. Tabellen wählen',
      review: '3. Erkanntes prüfen',
    },
    noConnections: 'Keine externe Datenbank verfügbar.',
    noConnectionsHint:
      'Geben Sie die Verbindung in der Anwendungskonfiguration mit der Schemaverwaltung external an und führen Sie sie in visualBuilder.externalConnections auf.',
    search: 'Tabellen suchen',
    truncated_one:
      'Die erste {{count}} Tabelle wird gezeigt. Suchen Sie, um die anderen zu finden.',
    truncated_other:
      'Die ersten {{count}} Tabellen werden gezeigt. Suchen Sie, um die anderen zu finden.',
    view: 'Sicht',
    alreadyAdded: 'Bereits hinzugefügt',
    chosen_one: '{{count}} von höchstens {{max}} Tabellen gewählt.',
    chosen_other: '{{count}} von höchstens {{max}} Tabellen gewählt.',
    back: 'Zurück',
    next: 'Weiter',
    confirm_one: '{{count}} Tabelle hinzufügen',
    confirm_other: '{{count}} Tabellen hinzufügen',
  },
  review: {
    tableTitle: 'Titel',
    gaps: 'Die Datenbank hat nicht alles angegeben über: {{aspects}}. Einige Regeln können fehlen.',
    column: 'Spalte',
    title: 'Titel',
    rules: 'Erkannte Regeln',
    restricted: 'Eingeschränkt',
    hidden: 'Ausgeblendet',
    titleOf: 'Titel von {{column}}',
    restrictedOf: '{{column}} einschränken',
    hiddenOf: '{{column}} ausblenden',
    acceptFormat: 'Als {{format}} prüfen',
    acceptBoolean: 'Als Ja oder Nein zeigen',
    readOnly:
      'Der Baukasten liest diese Tabellen nur: In die externe Datenbank wird nichts geschrieben. Eine eingeschränkte Spalte sehen nur Rollen, denen sie gewährt wurde.',
    inspecting: 'Schema von {{table}} wird gelesen …',
  },
  readOnly: {
    view: 'Eine Sicht: Ihre Datensätze können nur gelesen werden.',
    noPrimaryKey:
      'Sie hat keinen Primärschlüssel, daher können ihre Datensätze nur gelesen werden und erscheinen in der Reihenfolge der Datenbank.',
  },
  gaps: {
    primaryKey: 'Primärschlüssel',
    uniqueConstraints: 'Eindeutigkeitsbedingungen',
    indexes: 'Indizes',
    foreignKeys: 'Verknüpfungen zu anderen Tabellen',
    checkConstraints: 'Wertprüfungen',
    comments: 'Kommentare',
  },
  kinds: {
    text: 'Text',
    longText: 'Langer Text',
    integer: 'Ganzzahl',
    decimal: 'Dezimalzahl',
    boolean: 'Ja oder Nein',
    date: 'Datum',
    datetime: 'Datum und Uhrzeit',
    choice: 'Auswahl',
    json: 'JSON',
    other: 'Sonstiges',
  },
  rules: {
    primaryKey: 'Primärschlüssel',
    generated: 'Von der Datenbank gefüllt',
    required: 'Pflichtfeld',
    unique: 'Eindeutig',
    indexed: 'Indiziert',
    maxLength_one: 'Bis zu {{count}} Zeichen',
    maxLength_other: 'Bis zu {{count}} Zeichen',
    maxBytes: 'Bis zu {{count}} Bytes (ein Umlaut belegt zwei)',
    min: 'Mindestens {{value}}',
    max: 'Höchstens {{value}}',
    default: 'Standard {{value}}',
    defaultByDatabase: 'Standard der Datenbank',
    choices_one: '{{count}} Option',
    choices_other: '{{count}} Optionen',
    link: 'Verknüpft mit {{table}}',
    restricted: 'Eingeschränkt',
  },
  operators: {
    eq: 'ist',
    ne: 'ist nicht',
    lt: 'ist kleiner als',
    lte: 'ist höchstens',
    gt: 'ist größer als',
    gte: 'ist mindestens',
    startsWith: 'beginnt mit',
    empty: 'ist leer',
    notEmpty: 'ist nicht leer',
  },
  records: {
    sort: 'Reihenfolge',
    sortDefault: 'Primärschlüssel',
    ascending: '{{field}}, aufsteigend',
    descending: '{{field}}, absteigend',
    filterField: 'Filtern nach',
    operator: 'Bedingung',
    value: 'Wert',
    filter: 'Filtern',
    clear: 'Zurücksetzen',
    previous: 'Zurück',
    next: 'Weiter',
    empty: 'Die Tabelle hat keine Datensätze.',
    noMatches: 'Kein Datensatz passt zum Filter.',
  },
  remove: {
    open: 'Entfernen',
    title: '{{title}} aus dem Baukasten entfernen?',
    warning:
      'Der Baukasten zeigt sie nicht mehr, und die Rollen verlieren ihre Rechte darauf. Die Tabelle und ihre Datensätze bleiben in der externen Datenbank.',
    confirm: 'Entfernen',
  },
  writing: {
    title: 'Datensätze schreiben',
    on: 'Rollen mit dem Recht zum Erstellen, Bearbeiten oder Löschen ändern die Datensätze dieser Tabelle in ihrer Datenbank. Jeder Schreibvorgang verlangt eine Bestätigung und wird im Verlauf festgehalten.',
    off: 'Die Datensätze können nur gelesen werden.',
    connectionBlocked:
      'Die Datenbank {{connection}} steht nicht in visualBuilder.externalWrites, daher können ihre Datensätze nur gelesen werden.',
    sourceBlocked:
      'Die Verbindung {{connection}} erlaubt kein Schreiben, daher können ihre Datensätze nur gelesen werden. Erlauben Sie es zuerst an der Verbindung.',
    enable: 'Schreiben erlauben',
    disable: 'Schreiben beenden',
    confirmTitle: 'Schreiben in {{title}} erlauben?',
    confirmDescription:
      'Rollen mit dem Recht zum Erstellen, Bearbeiten oder Löschen in dieser Tabelle ändern ihre Datensätze direkt in der Datenbank des Systems, dem sie gehört.',
  },
  write: {
    new: 'Neuer Datensatz',
    edit: 'Bearbeiten',
    delete: 'Löschen',
    review: 'Prüfen und speichern',
    cancel: 'Abbrechen',
    empty: '(leer)',
    createTitle: 'Neuer Datensatz in {{table}}',
    editTitle: '{{record}} bearbeiten',
    noChanges: 'Nichts wurde geändert.',
    created: 'Der Datensatz wurde in der externen Datenbank erstellt.',
    updated: 'Der Datensatz wurde in der externen Datenbank geändert.',
    deleted: 'Der Datensatz wurde aus der externen Datenbank gelöscht.',
    problems: {
      required: 'Pflichtfeld.',
      integer: 'Geben Sie eine ganze Zahl ein.',
      decimal: 'Geben Sie eine Zahl ein.',
      min: 'Mindestens {{value}}.',
      max: 'Höchstens {{value}}.',
      maxLength_one: 'Höchstens {{count}} Zeichen.',
      maxLength_other: 'Höchstens {{count}} Zeichen.',
      maxBytes: 'Höchstens {{count}} Bytes; ein Umlaut belegt zwei.',
      json: 'Geben Sie gültiges JSON ein.',
    },
    critical: {
      title: 'Kritische Aktion: vor dem Schreiben bestätigen',
      warning:
        'Dies ändert die Datenbank eines anderen Systems direkt. Es kann hier nicht rückgängig gemacht werden, und das System, dem diese Tabelle gehört, funktioniert danach womöglich nicht mehr wie erwartet oder vermisst Datensätze, auf die es angewiesen ist.',
      create: 'In {{table}} wird ein Datensatz mit diesen Werten erstellt:',
      update: 'Der Datensatz {{record}} von {{table}} ändert sich:',
      delete:
        'Der Datensatz {{record}} von {{table}} wird mit allen folgenden Werten gelöscht:',
      field: 'Feld',
      before: 'Vorher',
      after: 'Nachher',
      acknowledge:
        'Ich verstehe die Risiken und möchte diese Änderung vornehmen.',
      confirm: {
        create: 'Datensatz erstellen',
        update: 'Änderungen speichern',
        delete: 'Datensatz löschen',
      },
    },
  },
  history: {
    tab: 'Verlauf',
    empty: 'Über den Builder wurde noch kein Datensatz geschrieben.',
    by: 'von {{actor}}',
    actions: {
      create: '{{key}} erstellt',
      update: '{{key}} geändert',
      delete: '{{key}} gelöscht',
    },
  },
  exportLeftOut:
    'Die Seite {{page}} enthält {{blocks}} externe(n) Block/Blöcke, die nicht exportiert werden: Ihre Tabelle ist nicht mehr registriert, oder sie listen Datensätze nach einer eingeschränkten oder ausgeblendeten Spalte.',
  exportReadOnly:
    'Die externe Tabelle {{table}} wird nur zum Lesen exportiert: Der erzeugte Code schreibt ihre Datensätze nicht und beschränkt keine Rolle auf die eigenen Datensätze.',
  exportRestricted:
    'Die eingeschränkten Spalten der externen Tabelle {{table}} ({{fields}}) werden nicht exportiert.',
  block: {
    table: 'Externe Tabelle',
    via: 'Nur die Datensätze zeigen, deren',
    everyRecord: 'Alle Datensätze',
    match: 'gleich ist, beim Datensatz der Seite,',
    viaHint:
      'Nur eine Spalte, nach der die Datenbank suchen kann: der Primärschlüssel oder eine, mit der ein Index beginnt.',
    chooseRecord:
      'Wählen Sie einen Datensatz, um hier seine Datensätze zu sehen.',
    recordFailed: 'Der Datensatz der Seite konnte nicht gelesen werden.',
    noValue:
      'Der Datensatz der Seite hat keinen Wert, nach dem gesucht werden kann.',
    noTables: 'Fügen Sie zuerst im Baukasten eine externe Tabelle hinzu.',
  },
  roleTab: {
    title: 'Externe Tabellen',
    description:
      'Welche externen Tabellen die Rolle lesen und welche sie schreiben darf. Schreiben wirkt nur bei einer Tabelle, die ein Verwalter beschreibbar gemacht hat, und verlangt immer eine Bestätigung.',
    every: 'Alle externen Tabellen',
    everyHint: 'Auch die später hinzugefügten.',
    fieldsDescription:
      'Eingeschränkte Spalten sehen nur Rollen, denen sie gewährt wurden.',
  },
  owner: {
    title: 'Eigentümer des Datensatzes',
    off: 'Keine Spalte sagt, wem ein Datensatz gehört, daher erreichen «Nur eigene»-Rechte keinen Datensatz.',
    on: '«{{column}}» enthält die {{by}} der Person, der jeder Datensatz gehört. «Nur eigene»-Rechte erreichen die Datensätze, die die Person nennen, und ein von ihr angelegter Datensatz nennt sie.',
    column: 'Eigentümerspalte',
    holds: 'Sie enthält von der Person die',
    none: 'Keine',
    save: 'Speichern',
    by: {
      id: 'Benutzer-ID',
      username: 'Benutzername',
      email: 'E-Mail',
    },
  },
  sources: {
    title: 'Externe Verbindungen',
    add: 'Neue Verbindung',
    empty: 'Noch keine externen Verbindungen.',
    hosts: 'Hier registrierte Verbindungen dürfen erreichen: {{hosts}}.',
    disabled: {
      noHosts:
        'Um hier Verbindungen zu registrieren, tragen Sie die erreichbaren Server in visualBuilder.externalHosts in der Anwendungskonfiguration ein.',
      noSecrets:
        'Um hier Verbindungen zu registrieren, konfigurieren Sie die Anwendungsgeheimnisse: Passwörter werden verschlüsselt gespeichert.',
    },
    configBadge: 'Konfigurationsdatei',
    screenBadge: 'Hier registriert',
    writableBadge: 'Schreiben erlaubt',
    edit: '{{name}} bearbeiten',
    removeOpen: '{{name}} entfernen',
    dialects: {
      mysql: 'MySQL',
      postgres: 'PostgreSQL',
      mssql: 'SQL Server',
      oracle: 'Oracle',
    },
    form: {
      createTitle: 'Neue externe Verbindung',
      editTitle: '{{name}} bearbeiten',
      description:
        'Die Datenbank muss antworten, bevor die Verbindung gespeichert wird. Das Passwort wird verschlüsselt gespeichert und nie wieder angezeigt.',
      name: 'Name',
      nameHint:
        'Buchstaben, Ziffern, _ und -, beginnend mit einem Buchstaben oder _. Kann später nicht geändert werden.',
      title: 'Titel',
      dialect: 'Datenbank',
      host: 'Server',
      port: 'Port',
      database: 'Datenbankname',
      serviceName: 'Dienstname',
      username: 'Benutzer',
      password: 'Passwort',
      passwordKeep: 'Leer lassen, um das gespeicherte Passwort zu behalten.',
      ssl: 'Über SSL verbinden',
      encrypt: 'Verbindung verschlüsseln',
      trustServerCertificate: 'Dem Serverzertifikat ohne Prüfung vertrauen',
      writable: 'Schreiben in ihre Tabellen erlauben',
      writableHint:
        'Jede Tabelle muss trotzdem einzeln, mit eigener Bestätigung, zum Schreiben freigegeben werden.',
      test: 'Verbindung testen',
      testing: 'Wird getestet…',
      tested: 'Die Datenbank hat geantwortet.',
      save: 'Speichern',
      cancel: 'Abbrechen',
    },
    writing: {
      confirmTitle: 'Schreiben über {{name}} erlauben?',
      confirmDescription:
        'Die Tabellen dieser Verbindung könnten dann zum Schreiben freigegeben werden, und Rollen mit Erstellen, Bearbeiten oder Löschen würden Datensätze direkt in dieser Datenbank ändern.',
      confirm: 'Schreiben erlauben',
    },
    remove: {
      title: 'Verbindung {{name}} entfernen?',
      warning:
        'Der Builder vergisst sie samt gespeichertem Passwort. Die externe Datenbank bleibt unverändert. Entfernen Sie zuerst ihre externen Tabellen.',
      confirm: 'Entfernen',
    },
  },
  errors: {
    EXTERNAL_SOURCES_DISABLED:
      'Hier können keine Verbindungen registriert werden, solange die Anwendungskonfiguration es nicht erlaubt.',
    EXTERNAL_HOST_NOT_ALLOWED:
      'Dieser Server gehört nicht zu denen, die die Anwendungskonfiguration erlaubt.',
    EXTERNAL_SOURCE_EXISTS:
      'Eine Verbindung mit diesem Namen existiert bereits.',
    EXTERNAL_SOURCE_NOT_FOUND: 'Diese Verbindung existiert nicht.',
    EXTERNAL_SOURCE_LIMIT:
      'Die Höchstzahl hier registrierter Verbindungen ist erreicht.',
    EXTERNAL_SOURCE_UNREACHABLE:
      'Die Datenbank war mit diesen Einstellungen nicht erreichbar.',
    EXTERNAL_SOURCE_IN_USE:
      'Externe Tabellen verwenden diese Verbindung noch. Entfernen Sie sie zuerst.',
    EXTERNAL_CONNECTION_NOT_FOUND:
      'Diese Datenbank steht dem Baukasten nicht zur Verfügung.',
    EXTERNAL_TABLE_NOT_FOUND: 'Diese externe Tabelle existiert nicht.',
    EXTERNAL_TABLE_EXISTS: 'Diese Tabelle wurde bereits hinzugefügt.',
    PHYSICAL_TABLE_NOT_FOUND: 'Die Tabelle existiert in ihrer Datenbank nicht.',
    EXTERNAL_UNAVAILABLE:
      'Die externe Datenbank ist nicht erreichbar. Versuchen Sie es später erneut.',
    EXTERNAL_QUERY_TIMEOUT:
      'Die externe Datenbank hat zu lange gebraucht. Filtern Sie nach einem indizierten Feld und versuchen Sie es erneut.',
    EXTERNAL_SCHEMA_CHANGED:
      'Die Tabelle hat sich in ihrer Datenbank geändert. Bitten Sie die Person, die den Baukasten verwaltet, das Schema neu zu lesen.',
    EXTERNAL_WRITES_DISABLED:
      'Die Datensätze dieser Tabelle können nicht geschrieben werden.',
    EXTERNAL_TABLE_READ_ONLY:
      'Eine Ansicht oder eine Tabelle ohne Primärschlüssel kann nur gelesen werden.',
    EXTERNAL_DUPLICATE:
      'Ein anderer Datensatz hat bereits einen dieser eindeutigen Werte.',
    EXTERNAL_REFERENCE:
      'Der Datensatz verweist auf einen nicht vorhandenen Datensatz, oder andere Datensätze verweisen auf ihn.',
    EXTERNAL_WRITE_REJECTED: 'Die externe Datenbank hat die Werte abgelehnt.',
    EXTERNAL_WRITE_ABORTED:
      'Der Schreibvorgang hätte mehr als einen Datensatz geändert, daher wurde nichts geändert.',
    EXTERNAL_RECORD_CHANGED:
      'Der Datensatz hat sich geändert, seit Sie ihn geöffnet haben, im externen System oder durch jemand anderen. Nichts wurde gespeichert: Öffnen Sie ihn erneut, um die aktuellen Werte zu sehen.',
    INVALID_CURSOR:
      'Die Liste hat sich geändert. Beginnen Sie wieder auf der ersten Seite.',
  },
};

export const externalZhCN: ExternalLocale = {
  title: '外部数据表',
  empty: '还没有外部数据表',
  emptyDescription:
    '读取应用配置中声明的其他数据库的数据表，不复制其中的记录。',
  openTitle: '外部数据表',
  readOnlyBadge: '只读',
  writableBadge: '可写',
  source: '{{connection}} 中的 {{table}}',
  refresh: '重新读取结构',
  refreshed: '已重新读取结构。新增列：{{added}}。移除列：{{removed}}。',
  yes: '是',
  no: '否',
  schemaState: {
    current: '结构一致。',
    changed: '数据表在添加后已在其数据库中变更。请重新读取结构以显示当前的列。',
    missing: '该数据表已不在其数据库中。',
    unreachable: '当前无法连接其数据库。',
  },
  add: {
    open: '添加数据表',
    title: '添加外部数据表',
    step: {
      connection: '1. 选择数据库',
      tables: '2. 选择数据表',
      review: '3. 检查推断结果',
    },
    noConnections: '没有可用的外部数据库。',
    noConnectionsHint:
      '在应用配置中声明该连接并将结构管理设为 external，再将其列入 visualBuilder.externalConnections。',
    search: '搜索数据表',
    truncated_one: '仅显示前 {{count}} 张数据表。请搜索以查找其他数据表。',
    truncated_other: '仅显示前 {{count}} 张数据表。请搜索以查找其他数据表。',
    view: '视图',
    alreadyAdded: '已添加',
    chosen_one: '已选择 {{count}} 张，最多 {{max}} 张。',
    chosen_other: '已选择 {{count}} 张，最多 {{max}} 张。',
    back: '上一步',
    next: '下一步',
    confirm_one: '添加 {{count}} 张数据表',
    confirm_other: '添加 {{count}} 张数据表',
  },
  review: {
    tableTitle: '标题',
    gaps: '数据库未完整报告以下内容：{{aspects}}。部分规则可能缺失。',
    column: '列',
    title: '标题',
    rules: '推断的规则',
    restricted: '受限',
    hidden: '隐藏',
    titleOf: '{{column}} 的标题',
    restrictedOf: '限制 {{column}}',
    hiddenOf: '隐藏 {{column}}',
    acceptFormat: '按 {{format}} 校验',
    acceptBoolean: '显示为是或否',
    readOnly:
      '构建器只读取这些数据表，不会向外部数据库写入任何内容。受限列只有被授予的角色才能看到。',
    inspecting: '正在读取 {{table}} 的结构…',
  },
  readOnly: {
    view: '这是视图：其记录只能读取。',
    noPrimaryKey: '没有主键，因此其记录只能读取，并按数据库的顺序列出。',
  },
  gaps: {
    primaryKey: '主键',
    uniqueConstraints: '唯一约束',
    indexes: '索引',
    foreignKeys: '与其他数据表的关联',
    checkConstraints: '取值检查',
    comments: '注释',
  },
  kinds: {
    text: '文本',
    longText: '长文本',
    integer: '整数',
    decimal: '小数',
    boolean: '是或否',
    date: '日期',
    datetime: '日期时间',
    choice: '选项',
    json: 'JSON',
    other: '其他',
  },
  rules: {
    primaryKey: '主键',
    generated: '由数据库填写',
    required: '必填',
    unique: '唯一',
    indexed: '已索引',
    maxLength_one: '最多 {{count}} 个字符',
    maxLength_other: '最多 {{count}} 个字符',
    maxBytes: '最多 {{count}} 字节（一个汉字占三个）',
    min: '至少 {{value}}',
    max: '至多 {{value}}',
    default: '默认 {{value}}',
    defaultByDatabase: '由数据库设置默认值',
    choices_one: '{{count}} 个选项',
    choices_other: '{{count}} 个选项',
    link: '关联到 {{table}}',
    restricted: '受限',
  },
  operators: {
    eq: '等于',
    ne: '不等于',
    lt: '小于',
    lte: '不大于',
    gt: '大于',
    gte: '不小于',
    startsWith: '开头是',
    empty: '为空',
    notEmpty: '不为空',
  },
  records: {
    sort: '排序',
    sortDefault: '主键',
    ascending: '{{field}}，升序',
    descending: '{{field}}，降序',
    filterField: '筛选字段',
    operator: '条件',
    value: '值',
    filter: '筛选',
    clear: '清除',
    previous: '上一页',
    next: '下一页',
    empty: '该数据表没有记录。',
    noMatches: '没有符合筛选条件的记录。',
  },
  remove: {
    open: '移除',
    title: '从构建器中移除 {{title}}？',
    warning:
      '构建器不再显示它，角色也会失去对它的权限。数据表及其记录仍保留在外部数据库中。',
    confirm: '移除',
  },
  writing: {
    title: '写入记录',
    on: '被授予创建、编辑或删除权限的角色会直接修改此表在其数据库中的记录。每次写入都需要确认，并记录在历史中。',
    off: '记录只能读取。',
    connectionBlocked:
      '数据库 {{connection}} 未列在 visualBuilder.externalWrites 中，因此其记录只能读取。',
    sourceBlocked:
      '连接 {{connection}} 不允许写入，因此其记录只能读取。请先在连接上允许写入。',
    enable: '允许写入',
    disable: '停止写入',
    confirmTitle: '允许写入 {{title}}？',
    confirmDescription:
      '在此表上被授予创建、编辑或删除权限的角色，将直接在拥有它的系统的数据库中修改记录。',
  },
  write: {
    new: '新建记录',
    edit: '编辑',
    delete: '删除',
    review: '检查并保存',
    cancel: '取消',
    empty: '（空）',
    createTitle: '在 {{table}} 中新建记录',
    editTitle: '编辑 {{record}}',
    noChanges: '没有任何更改。',
    created: '记录已在外部数据库中创建。',
    updated: '记录已在外部数据库中修改。',
    deleted: '记录已从外部数据库中删除。',
    problems: {
      required: '必填。',
      integer: '请输入整数。',
      decimal: '请输入数字。',
      min: '至少 {{value}}。',
      max: '最多 {{value}}。',
      maxLength_one: '最多 {{count}} 个字符。',
      maxLength_other: '最多 {{count}} 个字符。',
      maxBytes: '最多 {{count}} 字节；一个汉字占三个。',
      json: '请输入有效的 JSON。',
    },
    critical: {
      title: '关键操作：写入前请确认',
      warning:
        '此操作会直接修改另一个系统的数据库，无法在此撤销。拥有此表的系统可能因此无法按预期运行，或依赖已找不到的记录。',
      create: '将在 {{table}} 中用以下值创建一条记录：',
      update: '{{table}} 的记录 {{record}} 将被修改：',
      delete: '{{table}} 的记录 {{record}} 将被删除，包括以下所有值：',
      field: '字段',
      before: '修改前',
      after: '修改后',
      acknowledge: '我了解风险，并确认要进行此更改。',
      confirm: {
        create: '创建记录',
        update: '保存更改',
        delete: '删除记录',
      },
    },
  },
  history: {
    tab: '历史',
    empty: '尚未通过构建器写入任何记录。',
    by: '由 {{actor}}',
    actions: {
      create: '创建了 {{key}}',
      update: '修改了 {{key}}',
      delete: '删除了 {{key}}',
    },
  },
  exportLeftOut:
    '页面 {{page}} 有 {{blocks}} 个外部区块不会导出：它们的表已不再登记，或按受限或隐藏的列列出记录。',
  exportReadOnly:
    '外部数据表 {{table}} 仅以只读方式导出：生成的代码不会写入其记录，也不会把角色限制在自己拥有的记录上。',
  exportRestricted: '外部数据表 {{table}} 的受限列（{{fields}}）不会导出。',
  block: {
    table: '外部数据表',
    via: '只列出以下列',
    everyRecord: '所有记录',
    match: '等于页面当前记录的',
    viaHint: '只能选择数据库可以快速查找的列：主键或作为索引首列的列。',
    chooseRecord: '选择一条记录以在此查看其相关记录。',
    recordFailed: '无法读取页面当前的记录。',
    noValue: '页面当前记录没有可用于查找的值。',
    noTables: '请先在可视化构建器中添加外部数据表。',
  },
  roleTab: {
    title: '外部数据表',
    description:
      '该角色可以读取哪些外部表，以及可以写入哪些。写入只对管理员设为可写的表生效，并且始终需要确认。',
    every: '所有外部数据表',
    everyHint: '包括之后添加的数据表。',
    fieldsDescription: '受限列只有被授予的角色才能看到。',
  },
  owner: {
    title: '记录所有者',
    off: '没有列说明每条记录属于谁，因此「仅自己的」权限不覆盖任何记录。',
    on: '「{{column}}」保存每条记录所属人员的{{by}}。「仅自己的」权限覆盖写有该人员的记录，其新建的记录也会写上该人员。',
    column: '所有者列',
    holds: '该列保存人员的',
    none: '无',
    save: '保存',
    by: {
      id: '用户 ID',
      username: '用户名',
      email: '邮箱',
    },
  },
  sources: {
    title: '外部连接',
    add: '新建连接',
    empty: '还没有外部连接。',
    hosts: '在此登记的连接可以访问：{{hosts}}。',
    disabled: {
      noHosts:
        '要在此登记连接，请在应用配置的 visualBuilder.externalHosts 中列出它们可以访问的服务器。',
      noSecrets: '要在此登记连接，请配置应用密钥：密码会加密保存。',
    },
    configBadge: '配置文件',
    screenBadge: '在此登记',
    writableBadge: '允许写入',
    edit: '编辑 {{name}}',
    removeOpen: '移除 {{name}}',
    dialects: {
      mysql: 'MySQL',
      postgres: 'PostgreSQL',
      mssql: 'SQL Server',
      oracle: 'Oracle',
    },
    form: {
      createTitle: '新建外部连接',
      editTitle: '编辑 {{name}}',
      description:
        '数据库必须先有响应，连接才会保存。密码加密保存，之后不再显示。',
      name: '名称',
      nameHint: '字母、数字、_ 和 -，以字母或 _ 开头。之后不能修改。',
      title: '标题',
      dialect: '数据库类型',
      host: '服务器',
      port: '端口',
      database: '数据库名',
      serviceName: '服务名',
      username: '用户',
      password: '密码',
      passwordKeep: '留空则保留已保存的密码。',
      ssl: '通过 SSL 连接',
      encrypt: '加密连接',
      trustServerCertificate: '信任服务器证书而不验证',
      writable: '允许写入其表',
      writableHint: '每张表仍需单独开启写入，并各自确认。',
      test: '测试连接',
      testing: '正在测试…',
      tested: '数据库已响应。',
      save: '保存',
      cancel: '取消',
    },
    writing: {
      confirmTitle: '允许通过 {{name}} 写入？',
      confirmDescription:
        '此连接的表随后可以开启写入，被授予创建、编辑或删除权限的角色将直接修改该数据库中的记录。',
      confirm: '允许写入',
    },
    remove: {
      title: '移除连接 {{name}}？',
      warning:
        '构建器会忘记该连接及其保存的密码。外部数据库不受影响。请先移除它的外部表。',
      confirm: '移除',
    },
  },
  errors: {
    EXTERNAL_SOURCES_DISABLED: '在应用配置允许之前，无法在此登记连接。',
    EXTERNAL_HOST_NOT_ALLOWED: '该服务器不在应用配置允许访问的范围内。',
    EXTERNAL_SOURCE_EXISTS: '已存在同名连接。',
    EXTERNAL_SOURCE_NOT_FOUND: '该连接不存在。',
    EXTERNAL_SOURCE_LIMIT: '在此登记的连接数已达上限。',
    EXTERNAL_SOURCE_UNREACHABLE: '使用这些设置无法连接到数据库。',
    EXTERNAL_SOURCE_IN_USE: '仍有外部表在使用此连接。请先移除它们。',
    EXTERNAL_CONNECTION_NOT_FOUND: '构建器无法使用该数据库。',
    EXTERNAL_TABLE_NOT_FOUND: '该外部数据表不存在。',
    EXTERNAL_TABLE_EXISTS: '该数据表已添加。',
    PHYSICAL_TABLE_NOT_FOUND: '该数据表不在其数据库中。',
    EXTERNAL_UNAVAILABLE: '无法连接外部数据库。请稍后重试。',
    EXTERNAL_QUERY_TIMEOUT:
      '外部数据库响应时间过长。请按已索引的字段筛选后重试。',
    EXTERNAL_SCHEMA_CHANGED:
      '数据表已在其数据库中变更。请让管理构建器的人重新读取其结构。',
    EXTERNAL_WRITES_DISABLED: '此表的记录不能写入。',
    EXTERNAL_TABLE_READ_ONLY: '视图或没有主键的表只能读取。',
    EXTERNAL_DUPLICATE: '另一条记录已有这些唯一值之一。',
    EXTERNAL_REFERENCE: '该记录关联了不存在的记录，或有其他记录关联到它。',
    EXTERNAL_WRITE_REJECTED: '外部数据库拒绝了这些值。',
    EXTERNAL_WRITE_ABORTED: '此写入会修改多条记录，因此未做任何修改。',
    EXTERNAL_RECORD_CHANGED:
      '自您打开以来，该记录已在外部系统中或被其他人修改。未保存任何内容：请重新打开以查看当前值。',
    INVALID_CURSOR: '列表已变化。请从第一页重新开始。',
  },
};

export const externalZhTW: ExternalLocale = {
  title: '外部資料表',
  empty: '還沒有外部資料表',
  emptyDescription:
    '讀取應用程式設定中宣告的其他資料庫的資料表，不複製其中的記錄。',
  openTitle: '外部資料表',
  readOnlyBadge: '唯讀',
  writableBadge: '可寫入',
  source: '{{connection}} 中的 {{table}}',
  refresh: '重新讀取結構',
  refreshed: '已重新讀取結構。新增欄：{{added}}。移除欄：{{removed}}。',
  yes: '是',
  no: '否',
  schemaState: {
    current: '結構一致。',
    changed: '資料表在加入後已在其資料庫中變更。請重新讀取結構以顯示目前的欄。',
    missing: '該資料表已不在其資料庫中。',
    unreachable: '目前無法連線其資料庫。',
  },
  add: {
    open: '加入資料表',
    title: '加入外部資料表',
    step: {
      connection: '1. 選擇資料庫',
      tables: '2. 選擇資料表',
      review: '3. 檢查推斷結果',
    },
    noConnections: '沒有可用的外部資料庫。',
    noConnectionsHint:
      '在應用程式設定中宣告該連線並將結構管理設為 external，再將其列入 visualBuilder.externalConnections。',
    search: '搜尋資料表',
    truncated_one: '僅顯示前 {{count}} 張資料表。請搜尋以找到其他資料表。',
    truncated_other: '僅顯示前 {{count}} 張資料表。請搜尋以找到其他資料表。',
    view: '檢視',
    alreadyAdded: '已加入',
    chosen_one: '已選擇 {{count}} 張，最多 {{max}} 張。',
    chosen_other: '已選擇 {{count}} 張，最多 {{max}} 張。',
    back: '上一步',
    next: '下一步',
    confirm_one: '加入 {{count}} 張資料表',
    confirm_other: '加入 {{count}} 張資料表',
  },
  review: {
    tableTitle: '標題',
    gaps: '資料庫未完整回報以下內容：{{aspects}}。部分規則可能缺少。',
    column: '欄',
    title: '標題',
    rules: '推斷的規則',
    restricted: '受限',
    hidden: '隱藏',
    titleOf: '{{column}} 的標題',
    restrictedOf: '限制 {{column}}',
    hiddenOf: '隱藏 {{column}}',
    acceptFormat: '依 {{format}} 驗證',
    acceptBoolean: '顯示為是或否',
    readOnly:
      '建構器只讀取這些資料表，不會寫入外部資料庫。受限欄只有獲得授權的角色才能看到。',
    inspecting: '正在讀取 {{table}} 的結構…',
  },
  readOnly: {
    view: '這是檢視：其記錄只能讀取。',
    noPrimaryKey: '沒有主鍵，因此其記錄只能讀取，並依資料庫的順序列出。',
  },
  gaps: {
    primaryKey: '主鍵',
    uniqueConstraints: '唯一限制',
    indexes: '索引',
    foreignKeys: '與其他資料表的關聯',
    checkConstraints: '值檢查',
    comments: '註解',
  },
  kinds: {
    text: '文字',
    longText: '長文字',
    integer: '整數',
    decimal: '小數',
    boolean: '是或否',
    date: '日期',
    datetime: '日期時間',
    choice: '選項',
    json: 'JSON',
    other: '其他',
  },
  rules: {
    primaryKey: '主鍵',
    generated: '由資料庫填寫',
    required: '必填',
    unique: '唯一',
    indexed: '已索引',
    maxLength_one: '最多 {{count}} 個字元',
    maxLength_other: '最多 {{count}} 個字元',
    maxBytes: '最多 {{count}} 位元組（一個中文字占三個）',
    min: '至少 {{value}}',
    max: '至多 {{value}}',
    default: '預設 {{value}}',
    defaultByDatabase: '由資料庫設定預設值',
    choices_one: '{{count}} 個選項',
    choices_other: '{{count}} 個選項',
    link: '關聯到 {{table}}',
    restricted: '受限',
  },
  operators: {
    eq: '等於',
    ne: '不等於',
    lt: '小於',
    lte: '不大於',
    gt: '大於',
    gte: '不小於',
    startsWith: '開頭是',
    empty: '為空',
    notEmpty: '不為空',
  },
  records: {
    sort: '排序',
    sortDefault: '主鍵',
    ascending: '{{field}}，遞增',
    descending: '{{field}}，遞減',
    filterField: '篩選欄位',
    operator: '條件',
    value: '值',
    filter: '篩選',
    clear: '清除',
    previous: '上一頁',
    next: '下一頁',
    empty: '該資料表沒有記錄。',
    noMatches: '沒有符合篩選條件的記錄。',
  },
  remove: {
    open: '移除',
    title: '從建構器中移除 {{title}}？',
    warning:
      '建構器不再顯示它，角色也會失去對它的權限。資料表及其記錄仍保留在外部資料庫中。',
    confirm: '移除',
  },
  writing: {
    title: '寫入記錄',
    on: '被授予建立、編輯或刪除權限的角色會直接修改此表在其資料庫中的記錄。每次寫入都需要確認，並記錄在歷史中。',
    off: '記錄只能讀取。',
    connectionBlocked:
      '資料庫 {{connection}} 未列在 visualBuilder.externalWrites 中，因此其記錄只能讀取。',
    sourceBlocked:
      '連線 {{connection}} 不允許寫入，因此其記錄只能讀取。請先在連線上允許寫入。',
    enable: '允許寫入',
    disable: '停止寫入',
    confirmTitle: '允許寫入 {{title}}？',
    confirmDescription:
      '在此表上被授予建立、編輯或刪除權限的角色，將直接在擁有它的系統的資料庫中修改記錄。',
  },
  write: {
    new: '新增記錄',
    edit: '編輯',
    delete: '刪除',
    review: '檢查並儲存',
    cancel: '取消',
    empty: '（空）',
    createTitle: '在 {{table}} 中新增記錄',
    editTitle: '編輯 {{record}}',
    noChanges: '沒有任何變更。',
    created: '記錄已在外部資料庫中建立。',
    updated: '記錄已在外部資料庫中修改。',
    deleted: '記錄已從外部資料庫中刪除。',
    problems: {
      required: '必填。',
      integer: '請輸入整數。',
      decimal: '請輸入數字。',
      min: '至少 {{value}}。',
      max: '最多 {{value}}。',
      maxLength_one: '最多 {{count}} 個字元。',
      maxLength_other: '最多 {{count}} 個字元。',
      maxBytes: '最多 {{count}} 位元組；一個中文字占三個。',
      json: '請輸入有效的 JSON。',
    },
    critical: {
      title: '關鍵操作：寫入前請確認',
      warning:
        '此操作會直接修改另一個系統的資料庫，無法在此復原。擁有此表的系統可能因此無法如預期運作，或依賴已找不到的記錄。',
      create: '將在 {{table}} 中以下列值建立一筆記錄：',
      update: '{{table}} 的記錄 {{record}} 將被修改：',
      delete: '{{table}} 的記錄 {{record}} 將被刪除，包括下列所有值：',
      field: '欄位',
      before: '修改前',
      after: '修改後',
      acknowledge: '我了解風險，並確認要進行此變更。',
      confirm: {
        create: '建立記錄',
        update: '儲存變更',
        delete: '刪除記錄',
      },
    },
  },
  history: {
    tab: '歷史',
    empty: '尚未透過建構器寫入任何記錄。',
    by: '由 {{actor}}',
    actions: {
      create: '建立了 {{key}}',
      update: '修改了 {{key}}',
      delete: '刪除了 {{key}}',
    },
  },
  exportLeftOut:
    '頁面 {{page}} 有 {{blocks}} 個外部區塊不會匯出：它們的表已不再登記，或按受限或隱藏的欄列出記錄。',
  exportReadOnly:
    '外部資料表 {{table}} 僅以唯讀方式匯出：產生的程式碼不會寫入其記錄，也不會把角色限制在自己擁有的記錄上。',
  exportRestricted: '外部資料表 {{table}} 的受限欄（{{fields}}）不會匯出。',
  block: {
    table: '外部資料表',
    via: '只列出以下欄',
    everyRecord: '所有記錄',
    match: '等於頁面目前記錄的',
    viaHint: '只能選擇資料庫可以快速查找的欄：主鍵或作為索引首欄的欄。',
    chooseRecord: '選擇一筆記錄以在此檢視其相關記錄。',
    recordFailed: '無法讀取頁面目前的記錄。',
    noValue: '頁面目前記錄沒有可用於查找的值。',
    noTables: '請先在視覺化建構器中加入外部資料表。',
  },
  roleTab: {
    title: '外部資料表',
    description:
      '該角色可以讀取哪些外部表，以及可以寫入哪些。寫入只對管理員設為可寫入的表生效，並且一律需要確認。',
    every: '所有外部資料表',
    everyHint: '包括之後加入的資料表。',
    fieldsDescription: '受限欄只有獲得授權的角色才能看到。',
  },
  owner: {
    title: '記錄擁有者',
    off: '沒有欄位說明每筆記錄屬於誰，因此「僅自己的」權限不涵蓋任何記錄。',
    on: '「{{column}}」保存每筆記錄所屬人員的{{by}}。「僅自己的」權限涵蓋寫有該人員的記錄，其新增的記錄也會寫上該人員。',
    column: '擁有者欄位',
    holds: '該欄位保存人員的',
    none: '無',
    save: '儲存',
    by: {
      id: '使用者 ID',
      username: '使用者名稱',
      email: '電子郵件',
    },
  },
  sources: {
    title: '外部連線',
    add: '新增連線',
    empty: '還沒有外部連線。',
    hosts: '在此登記的連線可以存取：{{hosts}}。',
    disabled: {
      noHosts:
        '要在此登記連線，請在應用設定的 visualBuilder.externalHosts 中列出它們可以存取的伺服器。',
      noSecrets: '要在此登記連線，請設定應用密鑰：密碼會加密保存。',
    },
    configBadge: '設定檔',
    screenBadge: '在此登記',
    writableBadge: '允許寫入',
    edit: '編輯 {{name}}',
    removeOpen: '移除 {{name}}',
    dialects: {
      mysql: 'MySQL',
      postgres: 'PostgreSQL',
      mssql: 'SQL Server',
      oracle: 'Oracle',
    },
    form: {
      createTitle: '新增外部連線',
      editTitle: '編輯 {{name}}',
      description:
        '資料庫必須先有回應，連線才會儲存。密碼加密保存，之後不再顯示。',
      name: '名稱',
      nameHint: '字母、數字、_ 和 -，以字母或 _ 開頭。之後不能修改。',
      title: '標題',
      dialect: '資料庫類型',
      host: '伺服器',
      port: '連接埠',
      database: '資料庫名稱',
      serviceName: '服務名稱',
      username: '使用者',
      password: '密碼',
      passwordKeep: '留空則保留已儲存的密碼。',
      ssl: '透過 SSL 連線',
      encrypt: '加密連線',
      trustServerCertificate: '信任伺服器憑證而不驗證',
      writable: '允許寫入其資料表',
      writableHint: '每張資料表仍需個別開啟寫入，並各自確認。',
      test: '測試連線',
      testing: '正在測試…',
      tested: '資料庫已回應。',
      save: '儲存',
      cancel: '取消',
    },
    writing: {
      confirmTitle: '允許透過 {{name}} 寫入？',
      confirmDescription:
        '此連線的資料表隨後可以開啟寫入，被授予建立、編輯或刪除權限的角色將直接修改該資料庫中的記錄。',
      confirm: '允許寫入',
    },
    remove: {
      title: '移除連線 {{name}}？',
      warning:
        '建構器會忘記該連線及其儲存的密碼。外部資料庫不受影響。請先移除它的外部資料表。',
      confirm: '移除',
    },
  },
  errors: {
    EXTERNAL_SOURCES_DISABLED: '在應用設定允許之前，無法在此登記連線。',
    EXTERNAL_HOST_NOT_ALLOWED: '該伺服器不在應用設定允許存取的範圍內。',
    EXTERNAL_SOURCE_EXISTS: '已存在同名連線。',
    EXTERNAL_SOURCE_NOT_FOUND: '該連線不存在。',
    EXTERNAL_SOURCE_LIMIT: '在此登記的連線數已達上限。',
    EXTERNAL_SOURCE_UNREACHABLE: '使用這些設定無法連線到資料庫。',
    EXTERNAL_SOURCE_IN_USE: '仍有外部資料表在使用此連線。請先移除它們。',
    EXTERNAL_CONNECTION_NOT_FOUND: '建構器無法使用該資料庫。',
    EXTERNAL_TABLE_NOT_FOUND: '該外部資料表不存在。',
    EXTERNAL_TABLE_EXISTS: '該資料表已加入。',
    PHYSICAL_TABLE_NOT_FOUND: '該資料表不在其資料庫中。',
    EXTERNAL_UNAVAILABLE: '無法連線外部資料庫。請稍後再試。',
    EXTERNAL_QUERY_TIMEOUT:
      '外部資料庫回應時間過長。請依已索引的欄位篩選後再試。',
    EXTERNAL_SCHEMA_CHANGED:
      '資料表已在其資料庫中變更。請讓管理建構器的人重新讀取其結構。',
    EXTERNAL_WRITES_DISABLED: '此表的記錄無法寫入。',
    EXTERNAL_TABLE_READ_ONLY: '檢視或沒有主鍵的表只能讀取。',
    EXTERNAL_DUPLICATE: '另一筆記錄已有這些唯一值之一。',
    EXTERNAL_REFERENCE: '該記錄連結到不存在的記錄，或有其他記錄連結到它。',
    EXTERNAL_WRITE_REJECTED: '外部資料庫拒絕了這些值。',
    EXTERNAL_WRITE_ABORTED: '此寫入會修改多筆記錄，因此未做任何修改。',
    EXTERNAL_RECORD_CHANGED:
      '自您開啟以來，該記錄已在外部系統中或被其他人修改。未儲存任何內容：請重新開啟以查看目前的值。',
    INVALID_CURSOR: '清單已變更。請從第一頁重新開始。',
  },
};

export const externalJaJP: ExternalLocale = {
  title: '外部テーブル',
  empty: '外部テーブルはまだありません',
  emptyDescription:
    'アプリケーション設定で宣言した他のデータベースのテーブルを、レコードをコピーせずに読み取ります。',
  openTitle: '外部テーブル',
  readOnlyBadge: '読み取り専用',
  writableBadge: '書き込み可',
  source: '{{connection}} の {{table}}',
  refresh: 'スキーマを再読み込み',
  refreshed:
    'スキーマを再読み込みしました。追加された列：{{added}}。削除された列：{{removed}}。',
  yes: 'はい',
  no: 'いいえ',
  schemaState: {
    current: 'スキーマは一致しています。',
    changed:
      '追加後にテーブルがデータベースで変更されました。現在の列を表示するにはスキーマを再読み込みしてください。',
    missing: 'テーブルはデータベースに存在しなくなりました。',
    unreachable: '現在データベースに接続できません。',
  },
  add: {
    open: 'テーブルを追加',
    title: '外部テーブルを追加',
    step: {
      connection: '1. データベースを選択',
      tables: '2. テーブルを選択',
      review: '3. 推論結果を確認',
    },
    noConnections: '利用できる外部データベースがありません。',
    noConnectionsHint:
      'アプリケーション設定でスキーマ管理を external にして接続を宣言し、visualBuilder.externalConnections に追加してください。',
    search: 'テーブルを検索',
    truncated_one:
      '最初の {{count}} 件のテーブルを表示しています。他のテーブルは検索してください。',
    truncated_other:
      '最初の {{count}} 件のテーブルを表示しています。他のテーブルは検索してください。',
    view: 'ビュー',
    alreadyAdded: '追加済み',
    chosen_one: '{{count}} 件を選択（最大 {{max}} 件）。',
    chosen_other: '{{count}} 件を選択（最大 {{max}} 件）。',
    back: '戻る',
    next: '次へ',
    confirm_one: '{{count}} 件のテーブルを追加',
    confirm_other: '{{count}} 件のテーブルを追加',
  },
  review: {
    tableTitle: 'タイトル',
    gaps: 'データベースから次の情報をすべて取得できませんでした：{{aspects}}。一部のルールが欠けている可能性があります。',
    column: '列',
    title: 'タイトル',
    rules: '推論されたルール',
    restricted: '制限',
    hidden: '非表示',
    titleOf: '{{column}} のタイトル',
    restrictedOf: '{{column}} を制限',
    hiddenOf: '{{column}} を非表示',
    acceptFormat: '{{format}} として検証',
    acceptBoolean: 'はい／いいえで表示',
    readOnly:
      'ビルダーはこれらのテーブルを読み取るだけで、外部データベースには何も書き込みません。制限された列は、付与されたロールだけが閲覧できます。',
    inspecting: '{{table}} のスキーマを読み込み中…',
  },
  readOnly: {
    view: 'ビューです。レコードは読み取りのみ可能です。',
    noPrimaryKey:
      '主キーがないため、レコードは読み取りのみ可能で、データベースの順序で表示されます。',
  },
  gaps: {
    primaryKey: '主キー',
    uniqueConstraints: '一意制約',
    indexes: 'インデックス',
    foreignKeys: '他のテーブルへのリンク',
    checkConstraints: '値のチェック',
    comments: 'コメント',
  },
  kinds: {
    text: 'テキスト',
    longText: '長いテキスト',
    integer: '整数',
    decimal: '小数',
    boolean: 'はい／いいえ',
    date: '日付',
    datetime: '日時',
    choice: '選択肢',
    json: 'JSON',
    other: 'その他',
  },
  rules: {
    primaryKey: '主キー',
    generated: 'データベースが入力',
    required: '必須',
    unique: '一意',
    indexed: 'インデックスあり',
    maxLength_one: '最大 {{count}} 文字',
    maxLength_other: '最大 {{count}} 文字',
    maxBytes: '最大 {{count}} バイト（日本語 1 文字は 3 バイト）',
    min: '{{value}} 以上',
    max: '{{value}} 以下',
    default: '既定値 {{value}}',
    defaultByDatabase: 'データベースが既定値を設定',
    choices_one: '選択肢 {{count}} 件',
    choices_other: '選択肢 {{count}} 件',
    link: '{{table}} にリンク',
    restricted: '制限',
  },
  operators: {
    eq: '等しい',
    ne: '等しくない',
    lt: 'より小さい',
    lte: '以下',
    gt: 'より大きい',
    gte: '以上',
    startsWith: 'で始まる',
    empty: '空',
    notEmpty: '空でない',
  },
  records: {
    sort: '並び順',
    sortDefault: '主キー',
    ascending: '{{field}}（昇順）',
    descending: '{{field}}（降順）',
    filterField: '絞り込む項目',
    operator: '条件',
    value: '値',
    filter: '絞り込む',
    clear: 'クリア',
    previous: '前へ',
    next: '次へ',
    empty: 'このテーブルにはレコードがありません。',
    noMatches: '条件に一致するレコードはありません。',
  },
  remove: {
    open: '削除',
    title: '{{title}} をビルダーから削除しますか？',
    warning:
      'ビルダーに表示されなくなり、ロールはこのテーブルに対する権限を失います。テーブルとレコードは外部データベースに残ります。',
    confirm: '削除',
  },
  writing: {
    title: 'レコードの書き込み',
    on: '作成・編集・削除を許可されたロールは、このテーブルのレコードをそのデータベースで直接変更します。書き込みのたびに確認を求め、履歴に残します。',
    off: 'レコードは読み取りのみです。',
    connectionBlocked:
      'データベース {{connection}} は visualBuilder.externalWrites に含まれていないため、レコードは読み取りのみです。',
    sourceBlocked:
      '接続 {{connection}} は書き込みを許可していないため、レコードは読み取りのみです。先に接続で書き込みを許可してください。',
    enable: '書き込みを許可',
    disable: '書き込みを停止',
    confirmTitle: '{{title}} への書き込みを許可しますか？',
    confirmDescription:
      'このテーブルで作成・編集・削除を許可されたロールは、所有するシステムのデータベースでレコードを直接変更します。',
  },
  write: {
    new: '新しいレコード',
    edit: '編集',
    delete: '削除',
    review: '確認して保存',
    cancel: 'キャンセル',
    empty: '（空）',
    createTitle: '{{table}} の新しいレコード',
    editTitle: '{{record}} を編集',
    noChanges: '変更はありません。',
    created: '外部データベースにレコードを作成しました。',
    updated: '外部データベースのレコードを変更しました。',
    deleted: '外部データベースからレコードを削除しました。',
    problems: {
      required: '必須です。',
      integer: '整数を入力してください。',
      decimal: '数値を入力してください。',
      min: '{{value}} 以上にしてください。',
      max: '{{value}} 以下にしてください。',
      maxLength_one: '{{count}} 文字以内にしてください。',
      maxLength_other: '{{count}} 文字以内にしてください。',
      maxBytes:
        '{{count}} バイト以内にしてください（日本語 1 文字は 3 バイト）。',
      json: '有効な JSON を入力してください。',
    },
    critical: {
      title: '重要な操作：書き込む前に確認してください',
      warning:
        'この操作は別のシステムのデータベースを直接変更します。ここから元に戻すことはできず、このテーブルを所有するシステムが想定どおりに動かなくなったり、見つからなくなったレコードに依存したりするおそれがあります。',
      create: '{{table}} に次の値でレコードを作成します：',
      update: '{{table}} のレコード {{record}} を次のように変更します：',
      delete:
        '{{table}} のレコード {{record}} を、以下のすべての値とともに削除します：',
      field: 'フィールド',
      before: '変更前',
      after: '変更後',
      acknowledge: 'リスクを理解したうえで、この変更を行います。',
      confirm: {
        create: 'レコードを作成',
        update: '変更を保存',
        delete: 'レコードを削除',
      },
    },
  },
  history: {
    tab: '履歴',
    empty: 'ビルダーからはまだレコードが書き込まれていません。',
    by: '{{actor}} による',
    actions: {
      create: '{{key}} を作成',
      update: '{{key}} を変更',
      delete: '{{key}} を削除',
    },
  },
  exportLeftOut:
    'ページ {{page}} の {{blocks}} 個の外部ブロックはエクスポートされません。テーブルが登録されていないか、制限または非表示の列でレコードを絞り込んでいます。',
  exportReadOnly:
    '外部テーブル {{table}} は読み取り専用でエクスポートされます。生成されたコードはレコードを書き込まず、ロールを自分のレコードに限定しません。',
  exportRestricted:
    '外部テーブル {{table}} の制限された列（{{fields}}）はエクスポートされません。',
  block: {
    table: '外部テーブル',
    via: '次の列が一致するレコードだけを表示',
    everyRecord: 'すべてのレコード',
    match: 'ページのレコードの項目',
    viaHint:
      'データベースが検索できる列だけ選べます：主キー、またはインデックスの先頭の列。',
    chooseRecord: 'レコードを選ぶと、ここに関連するレコードが表示されます。',
    recordFailed: 'ページのレコードを読み込めませんでした。',
    noValue: 'ページのレコードに検索に使える値がありません。',
    noTables: 'まずビジュアルビルダーで外部テーブルを追加してください。',
  },
  roleTab: {
    title: '外部テーブル',
    description:
      'このロールが読み取れる外部テーブルと、書き込めるテーブル。書き込みは管理者が書き込み可にしたテーブルでのみ有効で、常に確認を求めます。',
    every: 'すべての外部テーブル',
    everyHint: '後から追加されるテーブルも含みます。',
    fieldsDescription: '制限された列は、付与されたロールだけが閲覧できます。',
  },
  owner: {
    title: 'レコードの所有者',
    off: 'どのレコードが誰のものかを示す列がないため、「自分のもののみ」の権限はどのレコードにも届きません。',
    on: '「{{column}}」には各レコードの所有者の{{by}}が入っています。「自分のもののみ」の権限はその人を示すレコードに届き、その人が作成したレコードにはその人が入ります。',
    column: '所有者の列',
    holds: 'この列に入っているもの',
    none: 'なし',
    save: '保存',
    by: {
      id: 'ユーザー ID',
      username: 'ユーザー名',
      email: 'メールアドレス',
    },
  },
  sources: {
    title: '外部接続',
    add: '新しい接続',
    empty: '外部接続はまだありません。',
    hosts: 'ここで登録した接続が接続できるサーバー：{{hosts}}。',
    disabled: {
      noHosts:
        'ここで接続を登録するには、アプリケーション設定の visualBuilder.externalHosts に接続先サーバーを列挙してください。',
      noSecrets:
        'ここで接続を登録するには、アプリケーションのシークレットを設定してください。パスワードは暗号化して保存されます。',
    },
    configBadge: '設定ファイル',
    screenBadge: 'ここで登録',
    writableBadge: '書き込み許可',
    edit: '{{name}} を編集',
    removeOpen: '{{name}} を削除',
    dialects: {
      mysql: 'MySQL',
      postgres: 'PostgreSQL',
      mssql: 'SQL Server',
      oracle: 'Oracle',
    },
    form: {
      createTitle: '新しい外部接続',
      editTitle: '{{name}} を編集',
      description:
        '接続を保存する前にデータベースの応答が必要です。パスワードは暗号化して保存され、再表示されません。',
      name: '名前',
      nameHint:
        '英字、数字、_、- を使い、英字か _ で始めます。後から変更できません。',
      title: 'タイトル',
      dialect: 'データベース',
      host: 'サーバー',
      port: 'ポート',
      database: 'データベース名',
      serviceName: 'サービス名',
      username: 'ユーザー',
      password: 'パスワード',
      passwordKeep: '空のままにすると保存済みのパスワードを使います。',
      ssl: 'SSL で接続する',
      encrypt: '接続を暗号化する',
      trustServerCertificate: 'サーバー証明書を検証せずに信頼する',
      writable: 'テーブルへの書き込みを許可する',
      writableHint:
        '各テーブルは引き続き個別に、それぞれの確認を経て書き込み可能にする必要があります。',
      test: '接続をテスト',
      testing: 'テスト中…',
      tested: 'データベースが応答しました。',
      save: '保存',
      cancel: 'キャンセル',
    },
    writing: {
      confirmTitle: '{{name}} を通じた書き込みを許可しますか？',
      confirmDescription:
        'この接続のテーブルを書き込み可能にでき、作成・編集・削除を付与されたロールがそのデータベースのレコードを直接変更するようになります。',
      confirm: '書き込みを許可',
    },
    remove: {
      title: '接続 {{name}} を削除しますか？',
      warning:
        'ビルダーは接続と保存済みのパスワードを破棄します。外部データベースは変更されません。先にその外部テーブルを削除してください。',
      confirm: '削除',
    },
  },
  errors: {
    EXTERNAL_SOURCES_DISABLED:
      'アプリケーション設定で許可されるまで、ここで接続を登録できません。',
    EXTERNAL_HOST_NOT_ALLOWED:
      'そのサーバーはアプリケーション設定で接続が許可されていません。',
    EXTERNAL_SOURCE_EXISTS: '同じ名前の接続がすでにあります。',
    EXTERNAL_SOURCE_NOT_FOUND: 'その接続は存在しません。',
    EXTERNAL_SOURCE_LIMIT: 'ここで登録できる接続数の上限に達しました。',
    EXTERNAL_SOURCE_UNREACHABLE:
      'この設定ではデータベースに接続できませんでした。',
    EXTERNAL_SOURCE_IN_USE:
      'この接続を使う外部テーブルがまだあります。先に削除してください。',
    EXTERNAL_CONNECTION_NOT_FOUND:
      'このデータベースはビルダーで利用できません。',
    EXTERNAL_TABLE_NOT_FOUND: 'この外部テーブルは存在しません。',
    EXTERNAL_TABLE_EXISTS: 'このテーブルは既に追加されています。',
    PHYSICAL_TABLE_NOT_FOUND: 'テーブルがデータベースに存在しません。',
    EXTERNAL_UNAVAILABLE:
      '外部データベースに接続できません。後でもう一度お試しください。',
    EXTERNAL_QUERY_TIMEOUT:
      '外部データベースの応答に時間がかかりすぎました。インデックスのある項目で絞り込んでもう一度お試しください。',
    EXTERNAL_SCHEMA_CHANGED:
      'テーブルがデータベースで変更されました。ビルダーの管理者にスキーマの再読み込みを依頼してください。',
    EXTERNAL_WRITES_DISABLED: 'このテーブルのレコードには書き込めません。',
    EXTERNAL_TABLE_READ_ONLY:
      'ビューや主キーのないテーブルは読み取りのみです。',
    EXTERNAL_DUPLICATE:
      '別のレコードがすでにこれらの一意の値のいずれかを持っています。',
    EXTERNAL_REFERENCE:
      'このレコードが存在しないレコードを参照しているか、他のレコードがこのレコードを参照しています。',
    EXTERNAL_WRITE_REJECTED: '外部データベースが値を拒否しました。',
    EXTERNAL_WRITE_ABORTED:
      'この書き込みは複数のレコードを変更するため、何も変更しませんでした。',
    EXTERNAL_RECORD_CHANGED:
      '開いた後に、外部システムまたは他の人によってレコードが変更されました。何も保存していません。もう一度開いて現在の値を確認してください。',
    INVALID_CURSOR: '一覧が変わりました。最初のページからやり直してください。',
  },
};

export const externalViVN: ExternalLocale = {
  title: 'Bảng bên ngoài',
  empty: 'Chưa có bảng bên ngoài',
  emptyDescription:
    'Đọc bảng của các cơ sở dữ liệu khác, như cấu hình ứng dụng khai báo, mà không sao chép bản ghi.',
  openTitle: 'Bảng bên ngoài',
  readOnlyBadge: 'Chỉ đọc',
  writableBadge: 'Có thể ghi',
  source: '{{table}} trong {{connection}}',
  refresh: 'Đọc lại lược đồ',
  refreshed:
    'Đã đọc lại lược đồ. Cột được thêm: {{added}}. Cột bị xóa: {{removed}}.',
  yes: 'Có',
  no: 'Không',
  schemaState: {
    current: 'Lược đồ khớp.',
    changed:
      'Bảng đã thay đổi trong cơ sở dữ liệu kể từ khi được thêm. Hãy đọc lại lược đồ để hiển thị các cột hiện tại.',
    missing: 'Bảng không còn tồn tại trong cơ sở dữ liệu.',
    unreachable: 'Hiện không thể kết nối tới cơ sở dữ liệu.',
  },
  add: {
    open: 'Thêm bảng',
    title: 'Thêm bảng bên ngoài',
    step: {
      connection: '1. Chọn cơ sở dữ liệu',
      tables: '2. Chọn bảng',
      review: '3. Xem lại những gì được suy ra',
    },
    noConnections: 'Không có cơ sở dữ liệu bên ngoài nào.',
    noConnectionsHint:
      'Khai báo kết nối trong cấu hình ứng dụng với chế độ quản lý lược đồ là external và liệt kê nó trong visualBuilder.externalConnections.',
    search: 'Tìm bảng',
    truncated_one:
      'Đang hiển thị {{count}} bảng đầu tiên. Hãy tìm để thấy các bảng khác.',
    truncated_other:
      'Đang hiển thị {{count}} bảng đầu tiên. Hãy tìm để thấy các bảng khác.',
    view: 'Khung nhìn',
    alreadyAdded: 'Đã thêm',
    chosen_one: 'Đã chọn {{count}} trên tối đa {{max}} bảng.',
    chosen_other: 'Đã chọn {{count}} trên tối đa {{max}} bảng.',
    back: 'Quay lại',
    next: 'Tiếp',
    confirm_one: 'Thêm {{count}} bảng',
    confirm_other: 'Thêm {{count}} bảng',
  },
  review: {
    tableTitle: 'Tiêu đề',
    gaps: 'Cơ sở dữ liệu không báo đủ thông tin về: {{aspects}}. Có thể thiếu một số quy tắc.',
    column: 'Cột',
    title: 'Tiêu đề',
    rules: 'Quy tắc suy ra',
    restricted: 'Hạn chế',
    hidden: 'Ẩn',
    titleOf: 'Tiêu đề của {{column}}',
    restrictedOf: 'Hạn chế {{column}}',
    hiddenOf: 'Ẩn {{column}}',
    acceptFormat: 'Kiểm tra theo {{format}}',
    acceptBoolean: 'Hiển thị dạng có hoặc không',
    readOnly:
      'Trình dựng chỉ đọc các bảng này: không ghi gì vào cơ sở dữ liệu bên ngoài. Cột bị hạn chế chỉ các vai trò được cấp mới thấy.',
    inspecting: 'Đang đọc lược đồ của {{table}}…',
  },
  readOnly: {
    view: 'Đây là khung nhìn: bản ghi chỉ có thể đọc.',
    noPrimaryKey:
      'Không có khóa chính nên bản ghi chỉ có thể đọc và được liệt kê theo thứ tự của cơ sở dữ liệu.',
  },
  gaps: {
    primaryKey: 'khóa chính',
    uniqueConstraints: 'ràng buộc duy nhất',
    indexes: 'chỉ mục',
    foreignKeys: 'liên kết tới bảng khác',
    checkConstraints: 'kiểm tra giá trị',
    comments: 'chú thích',
  },
  kinds: {
    text: 'Văn bản',
    longText: 'Văn bản dài',
    integer: 'Số nguyên',
    decimal: 'Số thập phân',
    boolean: 'Có hoặc không',
    date: 'Ngày',
    datetime: 'Ngày giờ',
    choice: 'Lựa chọn',
    json: 'JSON',
    other: 'Khác',
  },
  rules: {
    primaryKey: 'Khóa chính',
    generated: 'Do cơ sở dữ liệu điền',
    required: 'Bắt buộc',
    unique: 'Duy nhất',
    indexed: 'Có chỉ mục',
    maxLength_one: 'Tối đa {{count}} ký tự',
    maxLength_other: 'Tối đa {{count}} ký tự',
    maxBytes: 'Tối đa {{count}} byte (một chữ có dấu chiếm hai)',
    min: 'Ít nhất {{value}}',
    max: 'Nhiều nhất {{value}}',
    default: 'Mặc định {{value}}',
    defaultByDatabase: 'Mặc định do cơ sở dữ liệu đặt',
    choices_one: '{{count}} lựa chọn',
    choices_other: '{{count}} lựa chọn',
    link: 'Liên kết tới {{table}}',
    restricted: 'Hạn chế',
  },
  operators: {
    eq: 'là',
    ne: 'không là',
    lt: 'nhỏ hơn',
    lte: 'tối đa',
    gt: 'lớn hơn',
    gte: 'tối thiểu',
    startsWith: 'bắt đầu bằng',
    empty: 'trống',
    notEmpty: 'không trống',
  },
  records: {
    sort: 'Thứ tự',
    sortDefault: 'Khóa chính',
    ascending: '{{field}}, tăng dần',
    descending: '{{field}}, giảm dần',
    filterField: 'Lọc theo',
    operator: 'Điều kiện',
    value: 'Giá trị',
    filter: 'Lọc',
    clear: 'Xóa lọc',
    previous: 'Trước',
    next: 'Sau',
    empty: 'Bảng không có bản ghi.',
    noMatches: 'Không có bản ghi nào khớp bộ lọc.',
  },
  remove: {
    open: 'Gỡ',
    title: 'Gỡ {{title}} khỏi trình dựng?',
    warning:
      'Trình dựng không còn hiển thị bảng và các vai trò mất quyền trên bảng. Bảng và bản ghi vẫn ở trong cơ sở dữ liệu bên ngoài.',
    confirm: 'Gỡ',
  },
  writing: {
    title: 'Ghi bản ghi',
    on: 'Các vai trò được cấp quyền tạo, sửa hoặc xóa sẽ thay đổi bản ghi của bảng này ngay trong cơ sở dữ liệu của nó. Mỗi lần ghi đều yêu cầu xác nhận và được lưu vào lịch sử.',
    off: 'Các bản ghi chỉ có thể đọc.',
    connectionBlocked:
      'Cơ sở dữ liệu {{connection}} không có trong visualBuilder.externalWrites, nên các bản ghi chỉ có thể đọc.',
    sourceBlocked:
      'Kết nối {{connection}} không cho phép ghi, nên bản ghi của nó chỉ có thể đọc. Hãy cho phép trên kết nối trước.',
    enable: 'Cho phép ghi',
    disable: 'Dừng ghi',
    confirmTitle: 'Cho phép ghi vào {{title}}?',
    confirmDescription:
      'Các vai trò được cấp quyền tạo, sửa hoặc xóa trên bảng này sẽ thay đổi bản ghi trực tiếp trong cơ sở dữ liệu của hệ thống sở hữu nó.',
  },
  write: {
    new: 'Bản ghi mới',
    edit: 'Sửa',
    delete: 'Xóa',
    review: 'Xem lại và lưu',
    cancel: 'Hủy',
    empty: '(trống)',
    createTitle: 'Bản ghi mới trong {{table}}',
    editTitle: 'Sửa {{record}}',
    noChanges: 'Không có gì thay đổi.',
    created: 'Đã tạo bản ghi trong cơ sở dữ liệu ngoài.',
    updated: 'Đã thay đổi bản ghi trong cơ sở dữ liệu ngoài.',
    deleted: 'Đã xóa bản ghi khỏi cơ sở dữ liệu ngoài.',
    problems: {
      required: 'Bắt buộc.',
      integer: 'Nhập một số nguyên.',
      decimal: 'Nhập một số.',
      min: 'Tối thiểu {{value}}.',
      max: 'Tối đa {{value}}.',
      maxLength_one: 'Tối đa {{count}} ký tự.',
      maxLength_other: 'Tối đa {{count}} ký tự.',
      maxBytes: 'Tối đa {{count}} byte; một chữ có dấu chiếm hai.',
      json: 'Nhập JSON hợp lệ.',
    },
    critical: {
      title: 'Thao tác quan trọng: xác nhận trước khi ghi',
      warning:
        'Thao tác này thay đổi trực tiếp cơ sở dữ liệu của một hệ thống khác. Không thể hoàn tác tại đây, và hệ thống sở hữu bảng này có thể không còn hoạt động như mong đợi hoặc phụ thuộc vào những bản ghi không còn tìm thấy.',
      create: 'Một bản ghi sẽ được tạo trong {{table}} với các giá trị sau:',
      update: 'Bản ghi {{record}} của {{table}} sẽ thay đổi:',
      delete:
        'Bản ghi {{record}} của {{table}} sẽ bị xóa, cùng mọi giá trị bên dưới:',
      field: 'Trường',
      before: 'Trước',
      after: 'Sau',
      acknowledge: 'Tôi hiểu các rủi ro và muốn thực hiện thay đổi này.',
      confirm: {
        create: 'Tạo bản ghi',
        update: 'Lưu thay đổi',
        delete: 'Xóa bản ghi',
      },
    },
  },
  history: {
    tab: 'Lịch sử',
    empty: 'Chưa có bản ghi nào được ghi qua trình dựng.',
    by: 'bởi {{actor}}',
    actions: {
      create: 'Đã tạo {{key}}',
      update: 'Đã sửa {{key}}',
      delete: 'Đã xóa {{key}}',
    },
  },
  exportLeftOut:
    'Trang {{page}} có {{blocks}} khối bên ngoài không được xuất: bảng của chúng không còn được đăng ký, hoặc chúng liệt kê bản ghi theo một cột bị hạn chế hoặc bị ẩn.',
  exportReadOnly:
    'Bảng bên ngoài {{table}} chỉ được xuất để đọc: mã được tạo không ghi bản ghi của bảng và không giới hạn vai trò trong các bản ghi mà nó sở hữu.',
  exportRestricted:
    'Các cột bị hạn chế của bảng bên ngoài {{table}} ({{fields}}) không được xuất.',
  block: {
    table: 'Bảng bên ngoài',
    via: 'Chỉ liệt kê bản ghi có cột',
    everyRecord: 'Mọi bản ghi',
    match: 'bằng, trên bản ghi trang đang hiển thị,',
    viaHint:
      'Chỉ cột mà cơ sở dữ liệu tìm nhanh được: khóa chính hoặc cột đứng đầu một chỉ mục.',
    chooseRecord: 'Chọn một bản ghi để xem các bản ghi của nó ở đây.',
    recordFailed: 'Không đọc được bản ghi trang đang hiển thị.',
    noValue: 'Bản ghi trang đang hiển thị không có giá trị để tìm.',
    noTables: 'Hãy thêm một bảng bên ngoài trong trình dựng trước.',
  },
  roleTab: {
    title: 'Bảng bên ngoài',
    description:
      'Vai trò được đọc những bảng ngoài nào và được ghi những bảng nào. Việc ghi chỉ có hiệu lực trên bảng mà người quản lý đã cho phép ghi, và luôn yêu cầu xác nhận.',
    every: 'Mọi bảng bên ngoài',
    everyHint: 'Kể cả các bảng được thêm sau này.',
    fieldsDescription: 'Cột bị hạn chế chỉ các vai trò được cấp mới thấy.',
  },
  owner: {
    title: 'Chủ sở hữu bản ghi',
    off: 'Không có cột nào cho biết bản ghi thuộc về ai, nên quyền «Chỉ của mình» không chạm tới bản ghi nào.',
    on: '«{{column}}» chứa {{by}} của người sở hữu mỗi bản ghi. Quyền «Chỉ của mình» chạm tới các bản ghi ghi tên người đó, và bản ghi họ tạo sẽ ghi tên họ.',
    column: 'Cột chủ sở hữu',
    holds: 'Cột chứa của người đó',
    none: 'Không',
    save: 'Lưu',
    by: {
      id: 'mã người dùng',
      username: 'tên đăng nhập',
      email: 'email',
    },
  },
  sources: {
    title: 'Kết nối ngoài',
    add: 'Kết nối mới',
    empty: 'Chưa có kết nối ngoài nào.',
    hosts: 'Các kết nối đăng ký ở đây có thể truy cập: {{hosts}}.',
    disabled: {
      noHosts:
        'Để đăng ký kết nối ở đây, hãy liệt kê các máy chủ được phép trong visualBuilder.externalHosts của cấu hình ứng dụng.',
      noSecrets:
        'Để đăng ký kết nối ở đây, hãy cấu hình khóa bí mật của ứng dụng: mật khẩu được lưu ở dạng mã hóa.',
    },
    configBadge: 'Tệp cấu hình',
    screenBadge: 'Đăng ký tại đây',
    writableBadge: 'Cho phép ghi',
    edit: 'Sửa {{name}}',
    removeOpen: 'Gỡ {{name}}',
    dialects: {
      mysql: 'MySQL',
      postgres: 'PostgreSQL',
      mssql: 'SQL Server',
      oracle: 'Oracle',
    },
    form: {
      createTitle: 'Kết nối ngoài mới',
      editTitle: 'Sửa {{name}}',
      description:
        'Cơ sở dữ liệu phải phản hồi trước khi kết nối được lưu. Mật khẩu được lưu mã hóa và không bao giờ hiển thị lại.',
      name: 'Tên',
      nameHint:
        'Chữ cái, chữ số, _ và -, bắt đầu bằng chữ cái hoặc _. Không thể đổi sau này.',
      title: 'Tiêu đề',
      dialect: 'Cơ sở dữ liệu',
      host: 'Máy chủ',
      port: 'Cổng',
      database: 'Tên cơ sở dữ liệu',
      serviceName: 'Tên dịch vụ',
      username: 'Người dùng',
      password: 'Mật khẩu',
      passwordKeep: 'Để trống để giữ mật khẩu đã lưu.',
      ssl: 'Kết nối qua SSL',
      encrypt: 'Mã hóa kết nối',
      trustServerCertificate: 'Tin chứng chỉ máy chủ mà không kiểm tra',
      writable: 'Cho phép ghi vào các bảng của nó',
      writableHint: 'Mỗi bảng vẫn phải được bật ghi riêng, với xác nhận riêng.',
      test: 'Kiểm tra kết nối',
      testing: 'Đang kiểm tra…',
      tested: 'Cơ sở dữ liệu đã phản hồi.',
      save: 'Lưu',
      cancel: 'Hủy',
    },
    writing: {
      confirmTitle: 'Cho phép ghi qua {{name}}?',
      confirmDescription:
        'Các bảng của kết nối này khi đó có thể được bật ghi, và các vai trò được cấp quyền tạo, sửa hoặc xóa sẽ thay đổi bản ghi trực tiếp trong cơ sở dữ liệu đó.',
      confirm: 'Cho phép ghi',
    },
    remove: {
      title: 'Gỡ kết nối {{name}}?',
      warning:
        'Trình dựng sẽ quên kết nối và mật khẩu đã lưu. Cơ sở dữ liệu ngoài không bị thay đổi. Hãy gỡ các bảng ngoài của nó trước.',
      confirm: 'Gỡ',
    },
  },
  errors: {
    EXTERNAL_SOURCES_DISABLED:
      'Không thể đăng ký kết nối ở đây cho đến khi cấu hình ứng dụng cho phép.',
    EXTERNAL_HOST_NOT_ALLOWED:
      'Máy chủ đó không nằm trong danh sách cấu hình ứng dụng cho phép.',
    EXTERNAL_SOURCE_EXISTS: 'Đã có kết nối mang tên này.',
    EXTERNAL_SOURCE_NOT_FOUND: 'Kết nối đó không tồn tại.',
    EXTERNAL_SOURCE_LIMIT: 'Đã đạt giới hạn số kết nối đăng ký ở đây.',
    EXTERNAL_SOURCE_UNREACHABLE:
      'Không thể kết nối cơ sở dữ liệu với các thiết lập này.',
    EXTERNAL_SOURCE_IN_USE:
      'Vẫn còn bảng ngoài dùng kết nối này. Hãy gỡ chúng trước.',
    EXTERNAL_CONNECTION_NOT_FOUND:
      'Trình dựng không dùng được cơ sở dữ liệu đó.',
    EXTERNAL_TABLE_NOT_FOUND: 'Bảng bên ngoài đó không tồn tại.',
    EXTERNAL_TABLE_EXISTS: 'Bảng đó đã được thêm.',
    PHYSICAL_TABLE_NOT_FOUND: 'Bảng không tồn tại trong cơ sở dữ liệu.',
    EXTERNAL_UNAVAILABLE:
      'Không thể kết nối tới cơ sở dữ liệu bên ngoài. Hãy thử lại sau.',
    EXTERNAL_QUERY_TIMEOUT:
      'Cơ sở dữ liệu bên ngoài phản hồi quá lâu. Hãy lọc theo một trường có chỉ mục rồi thử lại.',
    EXTERNAL_SCHEMA_CHANGED:
      'Bảng đã thay đổi trong cơ sở dữ liệu. Hãy nhờ người quản lý trình dựng đọc lại lược đồ.',
    EXTERNAL_WRITES_DISABLED: 'Không thể ghi bản ghi của bảng này.',
    EXTERNAL_TABLE_READ_ONLY:
      'Một view hoặc bảng không có khóa chính chỉ có thể đọc.',
    EXTERNAL_DUPLICATE:
      'Một bản ghi khác đã có một trong các giá trị duy nhất này.',
    EXTERNAL_REFERENCE:
      'Bản ghi liên kết tới một bản ghi không tồn tại, hoặc các bản ghi khác liên kết tới nó.',
    EXTERNAL_WRITE_REJECTED: 'Cơ sở dữ liệu ngoài đã từ chối các giá trị.',
    EXTERNAL_WRITE_ABORTED:
      'Lần ghi này sẽ thay đổi nhiều hơn một bản ghi, nên không có gì được thay đổi.',
    EXTERNAL_RECORD_CHANGED:
      'Bản ghi đã thay đổi kể từ khi bạn mở, trong hệ thống ngoài hoặc bởi người khác. Chưa có gì được lưu: hãy mở lại để xem giá trị hiện tại.',
    INVALID_CURSOR: 'Danh sách đã thay đổi. Hãy bắt đầu lại từ trang đầu.',
  },
};

export const externalIdID: ExternalLocale = {
  title: 'Tabel eksternal',
  empty: 'Belum ada tabel eksternal',
  emptyDescription:
    'Baca tabel dari basis data lain, seperti yang dinyatakan konfigurasi aplikasi, tanpa menyalin catatannya.',
  openTitle: 'Tabel eksternal',
  readOnlyBadge: 'Hanya baca',
  writableBadge: 'Dapat ditulis',
  source: '{{table}} di {{connection}}',
  refresh: 'Baca ulang skema',
  refreshed:
    'Skema sudah dibaca ulang. Kolom ditambahkan: {{added}}. Kolom dihapus: {{removed}}.',
  yes: 'Ya',
  no: 'Tidak',
  schemaState: {
    current: 'Skema cocok.',
    changed:
      'Tabel berubah di basis datanya sejak ditambahkan. Baca ulang skema untuk menampilkan kolomnya saat ini.',
    missing: 'Tabel sudah tidak ada di basis datanya.',
    unreachable: 'Basis datanya tidak dapat dijangkau saat ini.',
  },
  add: {
    open: 'Tambah tabel',
    title: 'Tambah tabel eksternal',
    step: {
      connection: '1. Pilih basis data',
      tables: '2. Pilih tabel',
      review: '3. Tinjau hasil penyimpulan',
    },
    noConnections: 'Tidak ada basis data eksternal yang tersedia.',
    noConnectionsHint:
      'Nyatakan koneksi di konfigurasi aplikasi dengan pengelolaan skema external, lalu cantumkan di visualBuilder.externalConnections.',
    search: 'Cari tabel',
    truncated_one:
      'Menampilkan {{count}} tabel pertama. Cari untuk menemukan yang lain.',
    truncated_other:
      'Menampilkan {{count}} tabel pertama. Cari untuk menemukan yang lain.',
    view: 'View',
    alreadyAdded: 'Sudah ditambahkan',
    chosen_one: '{{count}} dari paling banyak {{max}} tabel dipilih.',
    chosen_other: '{{count}} dari paling banyak {{max}} tabel dipilih.',
    back: 'Kembali',
    next: 'Lanjut',
    confirm_one: 'Tambah {{count}} tabel',
    confirm_other: 'Tambah {{count}} tabel',
  },
  review: {
    tableTitle: 'Judul',
    gaps: 'Basis data tidak melaporkan semuanya tentang: {{aspects}}. Beberapa aturan mungkin tidak ada.',
    column: 'Kolom',
    title: 'Judul',
    rules: 'Aturan yang disimpulkan',
    restricted: 'Dibatasi',
    hidden: 'Disembunyikan',
    titleOf: 'Judul {{column}}',
    restrictedOf: 'Batasi {{column}}',
    hiddenOf: 'Sembunyikan {{column}}',
    acceptFormat: 'Periksa sebagai {{format}}',
    acceptBoolean: 'Tampilkan sebagai ya atau tidak',
    readOnly:
      'Pembangun hanya membaca tabel ini: tidak ada yang ditulis ke basis data eksternal. Kolom yang dibatasi hanya terlihat oleh peran yang diberi akses.',
    inspecting: 'Membaca skema {{table}}…',
  },
  readOnly: {
    view: 'Sebuah view: catatannya hanya dapat dibaca.',
    noPrimaryKey:
      'Tidak memiliki kunci utama, sehingga catatannya hanya dapat dibaca dan ditampilkan sesuai urutan basis data.',
  },
  gaps: {
    primaryKey: 'kunci utama',
    uniqueConstraints: 'batasan unik',
    indexes: 'indeks',
    foreignKeys: 'tautan ke tabel lain',
    checkConstraints: 'pemeriksaan nilai',
    comments: 'komentar',
  },
  kinds: {
    text: 'Teks',
    longText: 'Teks panjang',
    integer: 'Bilangan bulat',
    decimal: 'Bilangan desimal',
    boolean: 'Ya atau tidak',
    date: 'Tanggal',
    datetime: 'Tanggal dan waktu',
    choice: 'Pilihan',
    json: 'JSON',
    other: 'Lainnya',
  },
  rules: {
    primaryKey: 'Kunci utama',
    generated: 'Diisi oleh basis data',
    required: 'Wajib',
    unique: 'Unik',
    indexed: 'Terindeks',
    maxLength_one: 'Hingga {{count}} karakter',
    maxLength_other: 'Hingga {{count}} karakter',
    maxBytes: 'Hingga {{count}} byte (huruf beraksen memakai dua)',
    min: 'Minimal {{value}}',
    max: 'Maksimal {{value}}',
    default: 'Bawaan {{value}}',
    defaultByDatabase: 'Bawaan diatur basis data',
    choices_one: '{{count}} pilihan',
    choices_other: '{{count}} pilihan',
    link: 'Tertaut ke {{table}}',
    restricted: 'Dibatasi',
  },
  operators: {
    eq: 'adalah',
    ne: 'bukan',
    lt: 'kurang dari',
    lte: 'paling banyak',
    gt: 'lebih dari',
    gte: 'paling sedikit',
    startsWith: 'diawali',
    empty: 'kosong',
    notEmpty: 'tidak kosong',
  },
  records: {
    sort: 'Urutan',
    sortDefault: 'Kunci utama',
    ascending: '{{field}}, naik',
    descending: '{{field}}, turun',
    filterField: 'Saring menurut',
    operator: 'Kondisi',
    value: 'Nilai',
    filter: 'Saring',
    clear: 'Hapus saringan',
    previous: 'Sebelumnya',
    next: 'Berikutnya',
    empty: 'Tabel tidak memiliki catatan.',
    noMatches: 'Tidak ada catatan yang cocok dengan saringan.',
  },
  remove: {
    open: 'Lepaskan',
    title: 'Lepaskan {{title}} dari pembangun?',
    warning:
      'Pembangun tidak lagi menampilkannya dan peran kehilangan izinnya. Tabel dan catatannya tetap ada di basis data eksternal.',
    confirm: 'Lepaskan',
  },
  writing: {
    title: 'Menulis rekaman',
    on: 'Peran yang diberi izin membuat, mengubah, atau menghapus akan mengubah rekaman tabel ini langsung di basis datanya. Setiap penulisan meminta konfirmasi dan dicatat dalam riwayat.',
    off: 'Rekaman hanya dapat dibaca.',
    connectionBlocked:
      'Basis data {{connection}} tidak tercantum di visualBuilder.externalWrites, jadi rekamannya hanya dapat dibaca.',
    sourceBlocked:
      'Koneksi {{connection}} tidak mengizinkan penulisan, jadi rekamannya hanya dapat dibaca. Izinkan pada koneksinya terlebih dahulu.',
    enable: 'Izinkan penulisan',
    disable: 'Hentikan penulisan',
    confirmTitle: 'Izinkan penulisan ke {{title}}?',
    confirmDescription:
      'Peran yang diberi izin membuat, mengubah, atau menghapus di tabel ini akan mengubah rekamannya langsung di basis data sistem pemiliknya.',
  },
  write: {
    new: 'Rekaman baru',
    edit: 'Ubah',
    delete: 'Hapus',
    review: 'Tinjau dan simpan',
    cancel: 'Batal',
    empty: '(kosong)',
    createTitle: 'Rekaman baru di {{table}}',
    editTitle: 'Ubah {{record}}',
    noChanges: 'Tidak ada yang berubah.',
    created: 'Rekaman dibuat di basis data eksternal.',
    updated: 'Rekaman diubah di basis data eksternal.',
    deleted: 'Rekaman dihapus dari basis data eksternal.',
    problems: {
      required: 'Wajib diisi.',
      integer: 'Masukkan bilangan bulat.',
      decimal: 'Masukkan angka.',
      min: 'Paling sedikit {{value}}.',
      max: 'Paling banyak {{value}}.',
      maxLength_one: 'Paling banyak {{count}} karakter.',
      maxLength_other: 'Paling banyak {{count}} karakter.',
      maxBytes: 'Paling banyak {{count}} byte; huruf beraksen memakai dua.',
      json: 'Masukkan JSON yang valid.',
    },
    critical: {
      title: 'Tindakan kritis: konfirmasi sebelum menulis',
      warning:
        'Tindakan ini mengubah basis data sistem lain secara langsung. Tidak dapat dibatalkan dari sini, dan sistem pemilik tabel ini bisa berhenti bekerja seperti seharusnya atau bergantung pada rekaman yang tidak lagi ditemukannya.',
      create: 'Sebuah rekaman akan dibuat di {{table}} dengan nilai berikut:',
      update: 'Rekaman {{record}} dari {{table}} akan berubah:',
      delete:
        'Rekaman {{record}} dari {{table}} akan dihapus, beserta semua nilai di bawah:',
      field: 'Kolom',
      before: 'Sebelum',
      after: 'Sesudah',
      acknowledge: 'Saya memahami risikonya dan ingin melakukan perubahan ini.',
      confirm: {
        create: 'Buat rekaman',
        update: 'Simpan perubahan',
        delete: 'Hapus rekaman',
      },
    },
  },
  history: {
    tab: 'Riwayat',
    empty: 'Belum ada rekaman yang ditulis melalui pembangun.',
    by: 'oleh {{actor}}',
    actions: {
      create: 'Membuat {{key}}',
      update: 'Mengubah {{key}}',
      delete: 'Menghapus {{key}}',
    },
  },
  exportLeftOut:
    'Halaman {{page}} memiliki {{blocks}} blok eksternal yang tidak diekspor: tabelnya tidak lagi terdaftar, atau blok itu mencantumkan record menurut kolom yang dibatasi atau disembunyikan.',
  exportReadOnly:
    'Tabel eksternal {{table}} diekspor hanya untuk dibaca: kode yang dihasilkan tidak menulis record-nya dan tidak membatasi peran pada record miliknya.',
  exportRestricted:
    'Kolom terbatas dari tabel eksternal {{table}} ({{fields}}) tidak diekspor.',
  block: {
    table: 'Tabel eksternal',
    via: 'Tampilkan hanya catatan yang kolom',
    everyRecord: 'Semua catatan',
    match: 'sama dengan, pada catatan yang ditampilkan halaman,',
    viaHint:
      'Hanya kolom yang dapat dicari cepat oleh basis data: kunci utama atau kolom awal sebuah indeks.',
    chooseRecord: 'Pilih catatan untuk melihat catatannya di sini.',
    recordFailed: 'Catatan yang ditampilkan halaman tidak dapat dibaca.',
    noValue:
      'Catatan yang ditampilkan halaman tidak punya nilai untuk mencari.',
    noTables: 'Tambahkan tabel eksternal di pembangun visual terlebih dahulu.',
  },
  roleTab: {
    title: 'Tabel eksternal',
    description:
      'Tabel eksternal mana yang boleh dibaca peran ini, dan mana yang boleh ditulis. Penulisan hanya berlaku pada tabel yang dibuat dapat ditulis oleh pengelola, dan selalu meminta konfirmasi.',
    every: 'Semua tabel eksternal',
    everyHint: 'Termasuk yang ditambahkan nanti.',
    fieldsDescription:
      'Kolom yang dibatasi hanya terlihat oleh peran yang diberi akses.',
  },
  owner: {
    title: 'Pemilik rekaman',
    off: 'Tidak ada kolom yang menyatakan milik siapa setiap rekaman, jadi izin «Milik sendiri» tidak menjangkau rekaman apa pun.',
    on: '«{{column}}» berisi {{by}} orang pemilik setiap rekaman. Izin «Milik sendiri» menjangkau rekaman yang menyebut orang itu, dan rekaman yang dibuatnya menyebut dirinya.',
    column: 'Kolom pemilik',
    holds: 'Kolom ini berisi milik orang itu:',
    none: 'Tidak ada',
    save: 'Simpan',
    by: {
      id: 'ID pengguna',
      username: 'nama pengguna',
      email: 'email',
    },
  },
  sources: {
    title: 'Koneksi eksternal',
    add: 'Koneksi baru',
    empty: 'Belum ada koneksi eksternal.',
    hosts: 'Koneksi yang didaftarkan di sini dapat menjangkau: {{hosts}}.',
    disabled: {
      noHosts:
        'Untuk mendaftarkan koneksi di sini, cantumkan server yang boleh dijangkau di visualBuilder.externalHosts pada konfigurasi aplikasi.',
      noSecrets:
        'Untuk mendaftarkan koneksi di sini, konfigurasikan rahasia aplikasi: kata sandi disimpan terenkripsi.',
    },
    configBadge: 'Berkas konfigurasi',
    screenBadge: 'Didaftarkan di sini',
    writableBadge: 'Penulisan diizinkan',
    edit: 'Ubah {{name}}',
    removeOpen: 'Hapus {{name}}',
    dialects: {
      mysql: 'MySQL',
      postgres: 'PostgreSQL',
      mssql: 'SQL Server',
      oracle: 'Oracle',
    },
    form: {
      createTitle: 'Koneksi eksternal baru',
      editTitle: 'Ubah {{name}}',
      description:
        'Basis data harus menjawab sebelum koneksi disimpan. Kata sandi disimpan terenkripsi dan tidak pernah ditampilkan lagi.',
      name: 'Nama',
      nameHint:
        'Huruf, angka, _ dan -, diawali huruf atau _. Tidak dapat diubah nanti.',
      title: 'Judul',
      dialect: 'Basis data',
      host: 'Server',
      port: 'Port',
      database: 'Nama basis data',
      serviceName: 'Nama layanan',
      username: 'Pengguna',
      password: 'Kata sandi',
      passwordKeep:
        'Biarkan kosong untuk mempertahankan kata sandi yang tersimpan.',
      ssl: 'Hubungkan melalui SSL',
      encrypt: 'Enkripsi koneksi',
      trustServerCertificate: 'Percayai sertifikat server tanpa memeriksanya',
      writable: 'Izinkan penulisan ke tabelnya',
      writableHint:
        'Setiap tabel tetap harus diizinkan ditulis satu per satu, dengan konfirmasinya sendiri.',
      test: 'Uji koneksi',
      testing: 'Menguji…',
      tested: 'Basis data menjawab.',
      save: 'Simpan',
      cancel: 'Batal',
    },
    writing: {
      confirmTitle: 'Izinkan penulisan melalui {{name}}?',
      confirmDescription:
        'Tabel koneksi ini nantinya dapat diizinkan ditulis, dan peran yang diberi izin membuat, mengubah, atau menghapus akan mengubah rekaman langsung di basis data tersebut.',
      confirm: 'Izinkan penulisan',
    },
    remove: {
      title: 'Hapus koneksi {{name}}?',
      warning:
        'Pembangun melupakannya beserta kata sandi yang tersimpan. Basis data eksternal tidak diubah. Hapus dahulu tabel eksternalnya.',
      confirm: 'Hapus',
    },
  },
  errors: {
    EXTERNAL_SOURCES_DISABLED:
      'Koneksi tidak dapat didaftarkan di sini sampai konfigurasi aplikasi mengizinkannya.',
    EXTERNAL_HOST_NOT_ALLOWED:
      'Server itu tidak termasuk yang diizinkan konfigurasi aplikasi.',
    EXTERNAL_SOURCE_EXISTS: 'Koneksi dengan nama itu sudah ada.',
    EXTERNAL_SOURCE_NOT_FOUND: 'Koneksi itu tidak ada.',
    EXTERNAL_SOURCE_LIMIT:
      'Batas koneksi yang didaftarkan di sini telah tercapai.',
    EXTERNAL_SOURCE_UNREACHABLE:
      'Basis data tidak dapat dijangkau dengan pengaturan ini.',
    EXTERNAL_SOURCE_IN_USE:
      'Masih ada tabel eksternal yang memakai koneksi ini. Hapus dahulu.',
    EXTERNAL_CONNECTION_NOT_FOUND:
      'Basis data itu tidak tersedia untuk pembangun.',
    EXTERNAL_TABLE_NOT_FOUND: 'Tabel eksternal itu tidak ada.',
    EXTERNAL_TABLE_EXISTS: 'Tabel itu sudah ditambahkan.',
    PHYSICAL_TABLE_NOT_FOUND: 'Tabel tidak ada di basis datanya.',
    EXTERNAL_UNAVAILABLE:
      'Basis data eksternal tidak dapat dijangkau. Coba lagi nanti.',
    EXTERNAL_QUERY_TIMEOUT:
      'Basis data eksternal terlalu lama menjawab. Saring menurut kolom yang terindeks lalu coba lagi.',
    EXTERNAL_SCHEMA_CHANGED:
      'Tabel berubah di basis datanya. Minta pengelola pembangun untuk membaca ulang skemanya.',
    EXTERNAL_WRITES_DISABLED: 'Rekaman tabel ini tidak dapat ditulis.',
    EXTERNAL_TABLE_READ_ONLY:
      'View atau tabel tanpa kunci utama hanya dapat dibaca.',
    EXTERNAL_DUPLICATE:
      'Rekaman lain sudah memiliki salah satu nilai unik ini.',
    EXTERNAL_REFERENCE:
      'Rekaman merujuk ke rekaman yang tidak ada, atau rekaman lain merujuk ke rekaman ini.',
    EXTERNAL_WRITE_REJECTED:
      'Basis data eksternal menolak nilai-nilai tersebut.',
    EXTERNAL_WRITE_ABORTED:
      'Penulisan ini akan mengubah lebih dari satu rekaman, jadi tidak ada yang diubah.',
    EXTERNAL_RECORD_CHANGED:
      'Rekaman berubah sejak Anda membukanya, di sistem eksternal atau oleh orang lain. Tidak ada yang disimpan: buka lagi untuk melihat nilai terkininya.',
    INVALID_CURSOR: 'Daftar berubah. Mulai lagi dari halaman pertama.',
  },
};
