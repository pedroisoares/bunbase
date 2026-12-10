import type { VisualBuilderResource } from './en-US.js';

const ptBR: VisualBuilderResource = {
  nav: {
    pages: 'Páginas',
    visualBuilder: 'Construtor visual',
    visualBuilderDescription:
      'Crie tabelas, páginas e regras sem código e sem IA.',
  },
  access: {
    tableActions: {
      read: 'Ver',
      create: 'Criar',
      update: 'Editar',
      delete: 'Excluir',
      readOwn: 'Ver os próprios',
      updateOwn: 'Editar os próprios',
      deleteOwn: 'Excluir os próprios',
    },
    fieldActions: {
      read: 'Ver',
      update: 'Editar',
    },
    section: 'Construtor visual',
    settings: {
      studio: 'Construtor visual',
    },
    actions: {
      use: 'Usar',
      manage: 'Gerenciar tabelas',
    },
  },
  page: {
    title: 'Construtor visual',
    description:
      'Construa sistemas pela interface, sem código e sem IA. O assistente de IA continua sendo o caminho padrão; o construtor visual é para as equipes que não têm acesso à IA.',
    restricted:
      'Só vê esta página quem recebeu do administrador a permissão «Construtor visual · Usar». Dê essa permissão à equipe de sistemas de TI e aos usuários técnicos que desenham sistemas, nunca a todos os membros.',
    loading: 'Carregando…',
    loadFailed: 'Não foi possível carregar as suas permissões.',
  },
  permissions: {
    title: 'Suas permissões',
    use: 'Usar',
    useGranted: 'Você pode abrir o construtor visual.',
    manage: 'Gerenciar tabelas',
    manageGranted:
      'Você pode criar, alterar e excluir as tabelas do construtor.',
    manageMissing:
      'Você vê as tabelas do construtor, mas não pode alterá-las. Peça a um administrador a permissão «Construtor visual · Gerenciar tabelas».',
  },
  tables: {
    title: 'Tabelas do construtor',
    empty: 'Nenhuma tabela ainda',
    emptyDescription:
      'As tabelas criadas no construtor visual aparecerão aqui. Elas ficam separadas das tabelas definidas no código do aplicativo.',
    tableTitle: 'Título',
    tableName: 'Nome',
    description: 'Descrição',
    new: 'Nova tabela',
    loadFailed: 'Não foi possível carregar as tabelas.',
  },
  table: {
    linksTo: 'Liga com {{table}}',
    tabs: {
      documents: 'Documentos',
      webhooks: 'Webhooks',
      forms: 'Formulários públicos',
      templates: 'Modelos',
      fields: 'Campos',
      records: 'Registros',
    },
    systemTitles: {
      id: 'ID',
      createdAt: 'Criado em',
      updatedAt: 'Alterado em',
    },
    physical: 'tabela {{tableName}} no banco',
    edit: 'Editar',
    drop: 'Excluir tabela',
    fields: 'Campos',
    addField: 'Adicionar campo',
    system: 'Automático',
    actions: 'Ações',
    editField: 'Editar {{title}}',
    dropField: 'Excluir {{title}}',
    renameField: 'Renomear {{title}}',
    loadFailed:
      'Não foi possível carregar esta tabela. Ela pode ter sido excluída.',
  },
  fields: {
    restricted: 'Campo restrito',
    restrictedHint:
      'Só os papéis que receberem esta permissão em Papéis e permissões › Tabelas do construtor veem ou alteram este campo.',
    attachmentHint:
      'Guarda arquivos; nunca é obrigatório. Os arquivos são enviados quando o registro é salvo.',
    indexed: 'Busca rápida',
    indexedHint:
      'Mantém um índice para que filtrar e ordenar por este campo continue rápido em tabelas grandes.',
    unique: 'Valor único',
    target: 'Liga com',
    chooseTarget: '— Escolha uma tabela —',
    targetHint:
      'Cada registro escolhe um registro dessa tabela, mostrado pelo primeiro campo de texto curto dela.',
    new: 'Novo campo',
    title: 'Título',
    kind: 'Tipo',
    name: 'Nome',
    nameHint:
      'Começa com letra minúscula; só letras e números. Não pode ser alterado depois.',
    required: 'Obrigatório',
    optionalWhenAdded:
      'Um campo adicionado a uma tabela existente é opcional, porque os registros que já estão nela não têm valor para ele.',
    remove: 'Remover campo',
    choices: 'Opções',
    choicesHint:
      'Uma opção por linha. Dá para adicionar opções depois, mas nunca remover.',
  },
  kinds: {
    user: 'Usuário (responsável)',
    link: 'Ligação com tabela',
    text: 'Texto curto',
    longText: 'Texto longo',
    integer: 'Número inteiro',
    decimal: 'Número decimal',
    boolean: 'Sim / não',
    date: 'Data',
    datetime: 'Data e hora',
    choice: 'Escolha',
    attachment: 'Anexos (arquivos)',
  },
  create: {
    title: 'Nova tabela',
    description:
      'A tabela é criada no banco assim que você confirmar. Você pode adicionar campos depois.',
    fields: 'Campos',
    systemFields:
      'Toda tabela também recebe um id, a data de criação e a data de alteração, preenchidos automaticamente.',
    addField: 'Adicionar outro campo',
    submit: 'Criar tabela',
  },
  addField: {
    title: 'Adicionar campo em {{table}}',
    submit: 'Adicionar campo',
  },
  rename: {
    title: 'Renomear o campo «{{title}}»',
    description:
      'Muda o nome interno do campo. Os valores continuam, e as páginas, regras e documentos do construtor que o usam passam a usar o nome novo.',
    current: 'Nome atual:',
    name: 'Nome novo',
    warning:
      'Somente para desenvolvimento e teste. Num sistema em uso, crie um campo novo e migre os dados.',
    save: 'Renomear',
    done: 'O campo agora se chama {{name}}.',
    updated:
      'Também atualizados: {{pages}} páginas, {{rules}} regras, {{documents}} documentos, {{forms}} formulários públicos, {{templates}} modelos, {{behaviours}} configurações de campo, {{history}} itens de histórico e {{files}} arquivos.',
    notUpdated: 'Ainda usa o nome antigo, ajuste à mão:',
    leftovers: {
      restrictedGrants:
        'As permissões dos papéis neste campo restrito: conceda-as de novo.',
      outsideBuilder:
        'Tudo o que está fora do construtor: integrações pela API, planilhas CSV guardadas para importar, sistemas exportados antes.',
    },
    close: 'Fechar',
  },
  edit: {
    title: 'Editar {{title}}',
    choicesKept:
      'Mantenha todas as opções existentes; só é possível adicionar novas.',
  },
  drop: {
    tableTitle: 'Excluir a tabela {{title}}?',
    fieldTitle: 'Excluir o campo {{title}}?',
    tableWarning:
      'A tabela e todos os seus registros são excluídos do banco. Não dá para desfazer.',
    fieldWarning:
      'O campo e o valor dele em todos os registros são excluídos do banco. Não dá para desfazer.',
    records_one: '{{count}} registro vai perder estes dados.',
    records_other: '{{count}} registros vão perder estes dados.',
    records_many: '{{count}} registros vão perder estes dados.',
    typeName: 'Digite {{name}} para confirmar',
    confirm: 'Excluir definitivamente',
  },
  empty: {
    button: 'Zerar tabela',
    title: 'Zerar a tabela {{title}}?',
    warning:
      'Todos os registros da tabela são apagados do banco, com o histórico e os arquivos deles. A tabela, os campos, as páginas, as regras e os documentos continuam. Não dá para desfazer.',
    records_one: '{{count}} registro será apagado.',
    records_other: '{{count}} registros serão apagados.',
    records_many: '{{count}} registros serão apagados.',
    restartsIds: 'O próximo registro volta a ter o id 1.',
    keepsIds:
      'Neste banco de dados os ids não recomeçam: o próximo registro continua a contagem do último id.',
    linked:
      'Registros de outras tabelas estão ligados a estes, por isso a tabela não pode ser zerada:',
    linkedItem: '{{table}} · {{field}}: {{n}}',
    linkedHint:
      'Zere antes essas tabelas, ou limpe esses campos nos registros delas.',
    confirm: 'Zerar definitivamente',
    done_one: '{{count}} registro apagado.',
    done_other: '{{count}} registros apagados.',
    done_many: '{{count}} registros apagados.',
    idsRestarted: 'O próximo registro terá o id 1.',
    idsKept: 'Os ids continuam a contagem do último.',
  },
  preview: {
    open: 'Ver no celular e tablet',
    title: 'Ver em outros aparelhos',
    description:
      'A página como está salva, numa moldura da largura da tela escolhida.',
    unsaved:
      'Mostra a página como foi salva pela última vez: salve para ver as mudanças que você está fazendo.',
    device: 'Tela',
    devices: {
      phone: 'Celular',
      tablet: 'Tablet',
      desktop: 'Computador',
    },
    reload: 'Recarregar',
    frame: 'A página num {{device}}',
  },
  limits: {
    title: 'Limites',
    minLength: 'No mínimo (caracteres)',
    maxLength: 'No máximo (caracteres)',
    min: 'Mínimo',
    max: 'Máximo',
    firstDay: 'Data mais antiga',
    lastDay: 'Data mais recente',
    today: 'Hoje',
    hint: 'Verificado sempre que o campo é gravado, nos formulários, na API e na importação CSV. Registros salvos antes mantêm seus valores até lá.',
    invalid:
      'Confira os limites: cada ponta precisa ser um valor válido, caracteres inteiros a partir de 1 para texto, e o mínimo não pode passar do máximo.',
    breach: {
      tooShort: 'No mínimo {{bound}} caracteres.',
      tooLong: 'No máximo {{bound}} caracteres.',
      below: 'Deve ser {{bound}} ou mais.',
      above: 'Deve ser {{bound}} ou menos.',
      before: 'Deve ser em {{bound}} ou depois.',
      after: 'Deve ser em {{bound}} ou antes.',
    },
  },
  discard: {
    question: 'Descartar as alterações?',
    description:
      'O que você alterou nesta janela ainda não foi salvo e será perdido.',
    keepEditing: 'Continuar editando',
    confirm: 'Descartar',
  },
  actions: {
    cancel: 'Cancelar',
    save: 'Salvar',
    close: 'Fechar',
  },
  errors: {
    TEMPLATE_EXISTS: 'Já existe um modelo com este nome.',
    TEMPLATE_NOT_FOUND: 'O modelo não existe mais.',
    BATCH_UNIQUE_FIELD:
      'Um campo único não pode receber o mesmo valor em vários registros.',
    FIELD_IN_FORMULA:
      'Outros campos calculados leem este campo: altere as fórmulas deles primeiro.',
    TABLE_RECORDS_LINKED:
      'Registros de outras tabelas estão ligados aos registros desta. Zere antes essas tabelas, ou limpe esses campos nos registros delas.',
    DOCUMENT_EXISTS: 'Já existe um documento com este nome.',
    WEBHOOK_EXISTS: 'Já existe um webhook com este nome.',
    WEBHOOK_NOT_FOUND: 'O webhook não existe mais.',
    DOCUMENT_NOT_FOUND: 'O documento não existe mais.',
    FORM_EXISTS: 'Já existe um formulário público com este nome.',
    FORM_NOT_FOUND: 'O formulário não existe mais ou está fechado.',
    CHALLENGE_FAILED: 'Não foi possível verificar o formulário. Envie de novo.',
    TOO_MANY_SUBMISSIONS:
      'Este formulário recebeu envios demais. Tente mais tarde.',
    SUBMISSION_TOO_LARGE: 'O formulário é grande demais para enviar.',
    NOT_RECORD_OWNER: 'Você só pode alterar os registros que criou.',
    FIELD_NOT_CHANGEABLE: 'Você não pode alterar este campo.',
    FILE_TOO_LARGE: 'O arquivo é maior do que o armazenamento permite.',
    FILES_UNAVAILABLE:
      'Esta aplicação não guarda arquivos. Peça a um administrador para configurar o armazenamento de arquivos.',
    TOO_MANY_FILES: 'Este campo já tem o máximo de arquivos (20).',
    INVALID_FILE: 'Não foi possível ler o arquivo. Escolha-o de novo.',
    FILE_NOT_FOUND: 'Este arquivo não existe mais.',
    EXPORT_TOO_LARGE:
      'Mais de 50.000 registros atendem à lista. Restrinja com uma busca ou condição antes de exportar.',
    NOT_IN_TRASH: 'Este registro não está mais na lixeira.',
    TRASH_NOT_ALLOWED:
      'Só quem lê todos os registros desta tabela vê a lixeira.',
    IMPORT_TOO_LARGE:
      'O arquivo é grande demais para importar (no máximo 20 MB).',
    LINK_TARGET_NOT_EXPORTED:
      'Exporte também as tabelas com que esses campos ligam.',
    TABLE_LINKED:
      'Outras tabelas ligam com esta. Exclua antes os campos de ligação delas.',
    RECORD_LINKED:
      'Outros registros estão ligados a este, por isso ele não pode ser excluído.',
    VALUES_NOT_UNIQUE:
      'Alguns registros já repetem um valor, então o campo não pode ser único.',
    PAGE_EXISTS: 'Já existe uma página com este nome.',
    PAGE_NOT_FOUND: 'Esta página não existe mais.',
    RULE_EXISTS: 'Já existe uma regra com este nome.',
    RULE_NOT_FOUND: 'Esta regra não existe mais.',
    RECORD_NOT_FOUND: 'Este registro não existe mais.',
    TABLE_EXISTS: 'Já existe uma tabela com esse nome.',
    FIELD_EXISTS: 'Esta tabela já tem um campo com esse nome.',
    FIELD_RENAME_DISABLED:
      'Renomear campos está desligado nesta aplicação. Só é permitido em desenvolvimento ou teste, com visualBuilder.allowFieldRename no config.yml.',
    UNRESTRICTED_REQUIRED: 'Somente o administrador root pode renomear campos.',
    CHOICES_REMOVED:
      'Opções existentes não podem ser removidas, porque registros podem usá-las.',
    CONFIRMATION_REQUIRED: 'Digite o nome exato para confirmar.',
    INVALID_INPUT:
      'Alguns valores não são válidos. Confira os nomes, títulos e opções.',
    AUTHORIZATION_DENIED:
      'Você não tem «Construtor visual · Gerenciar tabelas».',
    unknown: 'Algo deu errado. Tente de novo.',
    server: 'O servidor falhou de forma inesperada (HTTP {{status}}).',
    requestId:
      'Passe a um administrador este código, que acha a causa no log do servidor: {{requestId}}.',
    noResponse: 'O servidor não respondeu. Verifique a conexão.',
    violations: {
      limits:
        'Os limites não servem para o campo: números inteiros de caracteres para texto, números para número, datas ou hoje para data, e o mínimo não pode passar do máximo. Campos numerados e calculados não têm limites.',
      url: 'O endereço precisa começar com https:// e chegar à internet pública: um endereço do próprio servidor, de metadados de nuvem ou de rede privada não recebe webhooks, a menos que a aplicação permita.',
      formula:
        'Uma fórmula deve ler campos que este pode usar, chamar funções conhecidas com os valores certos e resultar no que o campo guarda; ela não pode ler o próprio campo, e campos calculados não podem ler uns aos outros em círculo. Um campo obrigatório ou único não é calculado.',
      sequence:
        'A numeração só funciona em campo de texto único, com prefixo de até 20 letras, dígitos, espaços ou - / . _ # e de 1 a 10 dígitos; ela não aceita formato nem valor padrão.',
      defaultValue:
        'O valor padrão não serve para o campo: confira o tipo, o formato e as escolhas. Campos únicos e de ligação não aceitam valor padrão.',
      format: 'Só um campo de texto aceita formato.',
      requiredWhen:
        '“Obrigatório só quando outro campo tiver um valor” só vale para um campo que não é sempre obrigatório e que guarda um valor.',
      requiredWhenField:
        'Escolha para a condição outro campo desta tabela: texto, opção, número, sim ou não, ou data.',
      requiredWhenEquals:
        'O valor da condição não cabe no campo comparado: escolha uma das opções dele ou um valor válido.',
      transitions: 'As situações citam uma opção que o campo não tem.',
      choices: 'Só um campo de opções tem opções.',
      indexed: 'Este campo não pode ter índice.',
    },
  },
  files: {
    usage: 'Anexos do Construtor Visual',
    count_one: '{{count}} arquivo',
    count_other: '{{count}} arquivos',
    download: 'Baixar {{name}}',
    remove: 'Remover {{name}}',
    openFailed: 'Não foi possível abrir o arquivo.',
    add: 'Adicionar arquivos',
    uploading: 'Enviando arquivos…',
    afterSave: 'Enviados ao salvar.',
    notAllStored:
      'O registro {{id}} foi salvo, mas alguns arquivos não. Adicione-os de novo aqui.',
  },
  exportCsv: {
    button: 'Exportar CSV',
    busy: 'Exportando…',
  },
  import: {
    button: 'Importar CSV',
    title: 'Importar para {{table}}',
    description:
      'Inclui um registro para cada linha de um arquivo CSV cuja primeira linha dá o nome dos campos, até {{max}} linhas. Ou todas as linhas entram, ou nenhuma.',
    choose: 'Escolher arquivo CSV',
    chooseAnother: 'Escolher outro arquivo',
    template: 'Baixar modelo',
    formats:
      'As colunas são ligadas aos campos pelo título. Datas como 31/12/2026, números como 1.234,56, sim ou não como sim/não, e a ligação pelo nome do registro.',
    checking: 'Conferindo o arquivo…',
    importing: 'Importando…',
    done_one: '{{count}} registro importado.',
    done_other: '{{count}} registros importados.',
    rows_one: 'O arquivo tem {{count}} linha.',
    rows_other: 'O arquivo tem {{count}} linhas.',
    columns: 'Colunas',
    ignored: 'ignorada',
    problemsTitle_one: '{{count}} célula não pode ser importada',
    problemsTitle_other: '{{count}} células não podem ser importadas',
    line: 'Linha',
    field: 'Campo',
    value: 'Valor',
    problem: 'Problema',
    moreProblems_one: 'E mais {{count}}.',
    moreProblems_other: 'E mais {{count}}.',
    fixAndRetry: 'Nada foi importado. Corrija o arquivo e escolha-o de novo.',
    close: 'Fechar',
    submit_one: 'Importar {{count}} registro',
    submit_other: 'Importar {{count}} registros',
    replace: 'Zerar a tabela antes de importar',
    replaceHint:
      'Apaga os registros que ela tem, com o histórico e os arquivos deles, e importa o arquivo no lugar, para que os ids recomecem do 1. Se o arquivo tiver algum problema, nada é apagado.',
    submitReplace_one: 'Zerar e importar {{count}} registro',
    submitReplace_other: 'Zerar e importar {{count}} registros',
    submitReplace_many: 'Zerar e importar {{count}} registros',
    problems: {
      limit: 'Fora dos limites do campo.',
      userNotFound: 'Nenhum usuário tem este nome, usuário ou e-mail.',
      userAmbiguous:
        'Mais de um usuário tem este nome; use o usuário ou o e-mail.',
      format: 'Não segue o formato do campo.',
      missingColumn: 'O arquivo não tem coluna para este campo obrigatório.',
      columnNameMismatch:
        'O título desta coluna é diferente do nome deste campo, e ela seria ignorada; renomeie a coluna com o nome do campo ou remova-a.',
      required: 'O valor é obrigatório.',
      invalid: 'Esperava {{expected}}.',
      tooLong: 'Longo demais para este campo.',
      unknownChoice: 'Não é uma das escolhas do campo.',
      linkNotFound: 'Nenhum registro da tabela ligada tem esse nome.',
      linkAmbiguous:
        'Mais de um registro da tabela ligada tem esse nome; use #id.',
      repeatedInFile: 'Repete o valor de outra linha; este campo é único.',
      alreadyExists: 'Outro registro já tem esse valor; este campo é único.',
    },
    expected: {
      user: 'o nome, usuário ou e-mail de um usuário',
      text: 'texto',
      longText: 'texto',
      integer: 'um número inteiro',
      decimal: 'um número, como 1.234,56',
      boolean: 'sim ou não',
      date: 'uma data, como 31/12/2026',
      datetime: 'data e hora, como 31/12/2026 14:30',
      choice: 'uma das escolhas',
      link: 'o nome de um registro',
      attachment: 'nada',
    },
  },
  records: {
    someone: 'Alguém',
    personSearch: 'Buscar pessoas para {{field}}',
    personSearchPlaceholder: 'Nome, usuário ou e-mail…',
    peopleUnavailable: '— Seu perfil não pode escolher pessoas —',
    nobody: '— Ninguém —',
    search: 'Buscar registros',
    searchPlaceholder: 'Buscar…',
    sortBy: 'Ordenar por {{field}}',
    linkSearch: 'Buscar {{field}}',
    linkSearchPlaceholder: 'Buscar…',
    linkUnavailable: '— Seu papel não vê essa tabela —',
    none: '— Nenhum —',
    editTitle: 'Editar o registro {{id}}',
    newTitle: 'Novo registro em {{table}}',
    invalid: 'Confira estes campos: {{fields}}.',
    deleteTitle: 'Excluir o registro {{id}}',
    deleteWarning:
      'O registro vai para a lixeira, de onde quem lê todos os registros da tabela pode restaurá-lo. Os arquivos e comentários dele são excluídos.',
    delete: 'Excluir',
    yes: 'Sim',
    no: 'Não',
    noAccess: 'Seu papel não pode ver estes registros',
    noAccessDescription:
      'Construir uma tabela não dá acesso aos dados dela. Um administrador libera o acesso, tabela por tabela, em Papéis e permissões › um papel › Tabelas do construtor.',
    loadFailed: 'Não foi possível carregar os registros.',
    count_one: '{{count}} registro',
    count_other: '{{count}} registros',
    count_many: '{{count}} registros',
    new: 'Novo registro',
    empty: 'Nenhum registro ainda.',
    previous: 'Anterior',
    next: 'Próxima',
    page: 'Página {{page}} de {{pages}}',
  },
  pages: {
    heading: 'Páginas',
    new: 'Nova página',
    empty: 'Nenhuma página ainda',
    emptyDescription:
      'Uma página mostra uma tabela para quem usa o sistema, por meio de blocos: uma tabela de registros, um formulário e os detalhes de um registro.',
    loadFailed: 'Não foi possível carregar as páginas.',
    createTitle: 'Nova página',
    createDescription:
      'Escolha a tabela que a página mostra. Ela começa com os registros da tabela e um formulário para incluir um; depois ajuste os blocos.',
    pageTitle: 'Título',
    pageName: 'Nome',
    nameHint: 'Em camel case, usado no endereço da página; não muda depois.',
    table: 'Tabela',
    chooseTable: 'Escolha uma tabela',
    noTables: 'Crie uma tabela antes: toda página mostra uma.',
    create: 'Criar página',
    showsTable: 'mostra {{table}}',
    open: 'Abrir página',
    delete: 'Excluir página',
    deleteTitle: 'Excluir a página {{title}}?',
    deleteWarning:
      'A página some para todos. A tabela e os registros continuam como estão.',
    saved: 'Página salva.',
    tableMissing:
      'A tabela que esta página mostra não existe mais. Exclua a página ou crie a tabela de novo.',
  },
  behaviour: {
    formula: 'Campo calculado',
    formulaOn: 'Calcular este campo com uma fórmula',
    formulaExpression: 'Fórmula',
    formulaFields: 'Campos que a fórmula pode ler',
    formulaInvalid: 'A fórmula não pode ser usada:',
    formulaValid: 'A fórmula resulta em {{type}}.',
    formulaHelp: 'O que uma fórmula pode usar',
    formulaSyntax:
      '{campo} lê um campo; números, "texto", TRUE e FALSE; + - * /, & junta textos, = <> < <= > >= comparam; por exemplo IF({urgente}, "Alta", "Normal") ou DAYS({fechadoEm}, {abertoEm}).',
    formulaHint:
      'O valor é calculado sempre que um registro é salvo, e para todos os registros assim que a fórmula é salva; ninguém o digita. Não existe TODAY(): um valor guardado ficaria desatualizado.',
    formulaTypes: {
      number: 'número',
      text: 'texto',
      boolean: 'sim ou não',
      date: 'data',
    },
    sequence: 'Numeração automática',
    sequenceOn: 'Numerar novos registros automaticamente (protocolo)',
    sequencePrefix: 'Prefixo',
    sequenceDigits: 'Dígitos',
    sequenceYearly: 'Recomeçar do 1 a cada ano, com o ano no número',
    sequenceExample: 'O primeiro número ficará assim:',
    sequenceHint:
      'Cada novo registro recebe o próximo número ao ser salvo; ninguém digita nem altera. Números que já existem nos registros são pulados, e um número nunca se repete. Esvaziar a tabela recomeça do 1.',
    defaultValue: 'Valor padrão',
    defaultOn: 'Preencher novos registros com um valor',
    default_today: 'O dia em que o registro é criado',
    default_now: 'O momento em que o registro é criado',
    defaultFixed: 'Um valor fixo',
    defaultHint:
      'Preenche o campo de cada novo registro criado sem ele, em formulários, na API, na importação de CSV e nas regras. Registros já salvos mantêm seus valores.',
    format: 'Formato',
    formatAny: 'Qualquer texto',
    formatHint:
      'Os valores precisam seguir este formato. Registros já salvos mantêm seus valores até que o campo seja alterado.',
    formats: {
      email: 'E-mail',
      phone: 'Telefone',
      url: 'Endereço web (http ou https)',
      cpf: 'CPF',
      cnpj: 'CNPJ',
      cpfCnpj: 'CPF ou CNPJ',
      cep: 'CEP',
    },
    formatInvalid: {
      email: 'E-mail inválido.',
      phone: 'Telefone inválido: use de 8 a 15 dígitos.',
      url: 'Endereço web inválido: comece com http:// ou https://.',
      cpf: 'CPF inválido.',
      cnpj: 'CNPJ inválido.',
      cpfCnpj: 'CPF ou CNPJ inválido.',
      cep: 'CEP inválido: use 00000-000.',
    },
    states: 'Situações',
    limitChanges: 'Limitar as mudanças entre as escolhas',
    statesHint:
      'Marque para quais escolhas um registro pode mudar a partir de cada uma. Uma escolha sem nada marcado é final: o registro que a tem fica com ela. Um registro novo pode começar com qualquer escolha.',
    from: 'De → para',
    final: 'final',
    allow: 'Permitir de {{from}} para {{to}}',
    requiredWhen: 'Obrigatório às vezes',
    onlyWhen: 'Obrigatório só quando outro campo tiver um valor',
  },
  ruleActions: {
    setHintScheduled:
      'Salvo em cada registro em que a regra age, sem disparar outras regras.',
    addEmail: 'Enviar e-mail',
    email: 'Enviar um e-mail',
    emailTo: 'Para',
    emailInvalid: 'Não são endereços de e-mail: {{addresses}}',
    emailFields: 'E os endereços nos campos:',
    emailSubject: 'Assunto',
    emailBody: 'Texto',
    emailHint:
      'Enviado depois que a alteração é salva, pelo canal de e-mail das configurações de notificação. Escreva {{example}} para mostrar um valor do registro.',
    title: 'Ações',
    hint: 'O que a regra faz nos registros além de avisar.',
    addSet: 'Preencher um campo',
    addCreate: 'Adicionar um registro',
    addUpdate: 'Alterar o registro ligado',
    update: 'Alterar o registro ligado',
    via: 'Pela ligação',
    chooseLink: 'Escolha um campo de ligação…',
    updateHint:
      'Alterado depois que a alteração é salva, como uma pessoa o alteraria: ele precisa continuar atendendo às exigências e situações da tabela dele, e não dispara regras próprias.',
    set: 'Preencher um campo do registro',
    create: 'Adicionar um registro em uma tabela',
    field: 'Campo a preencher',
    table: 'Tabela',
    remove: 'Remover ação',
    sourceOf: 'De onde vem o valor de {{field}}',
    valueOf: 'Valor de {{field}}',
    templatePlaceholder: 'Texto, com campos como {{example}}',
    setHint:
      'Preenchido na mesma alteração, antes de o registro ser conferido e salvo.',
    createHint:
      'Adicionado depois que a alteração é salva. O novo registro não dispara regras.',
    deletedHint:
      'Um registro excluído não tem campos para preencher; remova esta ação ou escolha outro evento.',
    sources: {
      value: 'Um valor',
      template: 'Texto com campos',
      field: 'O valor de um campo',
      now: 'O momento em que a regra dispara',
      record: 'O registro que disparou a regra',
      skip: 'Deixar vazio',
      keep: 'Manter como está',
    },
  },
  rules: {
    placeholders: {
      noField:
        '{{placeholder}}: «{{table}}» não tem campo com o nome “{{field}}”. Escreva o nome do campo, não o título.',
      noLink:
        '{{placeholder}}: «{{table}}» não tem campo de ligação com o nome “{{field}}”. Antes do ponto, escreva o nome de um campo de ligação, não o título.',
      noLinkedField:
        '{{placeholder}}: «{{table}}», a tabela a que «{{link}}» liga, não tem campo com o nome “{{field}}”. Escreva o nome do campo, não o título.',
    },
    where: {
      line: '{{where}}: {{description}}',
      action: 'Ação {{number}} ({{kind}})',
      actionField: 'Ação {{number}} ({{kind}}), campo «{{field}}»',
      condition: 'Condição',
      schedule: 'Horários',
      recipients: 'Quem recebe',
      message: 'Mensagem',
      page: 'Página a abrir',
      other: '{{path}}',
    },
    notify: 'Avisar pessoas',
    heading: 'Regras',
    new: 'Nova regra',
    empty: 'Nenhuma regra ainda',
    emptyDescription:
      'Uma regra avisa pessoas quando um registro de uma tabela é criado, alterado ou excluído, por exemplo «quando uma solicitação for aprovada, avise a equipe de empréstimos».',
    loadFailed: 'Não foi possível carregar as regras.',
    createTitle: 'Nova regra',
    editTitle: 'Editar a regra {{title}}',
    createDescription:
      'Só recebe quem pode ver os registros da tabela, e nunca quem fez a mudança. Cada pessoa escolhe push e e-mail para as regras nas suas preferências de notificação.',
    ruleTitle: 'Título',
    ruleName: 'Nome',
    when: 'Quando',
    table: 'Tabela',
    event: 'Um registro é',
    events: {
      created: 'criado',
      updated: 'alterado',
      deleted: 'excluído',
      scheduled: 'verificado em horários agendados',
    },
    summary: {
      created: 'Quando um registro de {{table}} é criado',
      updated: 'Quando um registro de {{table}} é alterado',
      deleted: 'Quando um registro de {{table}} é excluído',
      scheduled: 'Em horários agendados, para os registros de {{table}}',
    },
    onlyWhen: 'Só quando um campo tiver um valor',
    conditionField: 'Campo',
    chooseField: 'Escolha um campo',
    conditionValue: 'Valor',
    becomesHint:
      'Uma alteração avisa quando o registro passa a ter esse valor, e não a cada alteração seguinte enquanto ele o mantém.',
    recipients: 'Avisar',
    recipientsHint:
      'Um papel alcança todos a quem ele está atribuído. Quem não pode ver os registros da tabela fica de fora.',
    roles: 'Papéis',
    people: 'Pessoas',
    searchPeople: 'Buscar pessoas por nome ou e-mail',
    noPeople: 'Ninguém encontrado.',
    removePerson: 'Remover {{name}}',
    message: 'Mensagem',
    messageHint:
      'Escreva {{example}} para mostrar um valor do registro, ou clique num campo abaixo para incluí-lo.',
    messageTitle: 'Título da notificação',
    messageBody: 'Texto (opcional)',
    insertField: 'Incluir um campo:',
    page: 'Página que a notificação abre',
    noPage: 'Nenhuma página',
    enabled: 'Regra ligada',
    off: 'Desligada',
    create: 'Criar regra',
    save: 'Salvar regra',
    delete: 'Excluir regra',
    confirmDelete: 'Excluir de vez',
    deleteWarning:
      'A regra é excluída e não avisa mais ninguém. Clique de novo para confirmar.',
  },
  schedule: {
    every: 'Repetir',
    weekday: 'No dia',
    day: 'Dia do mês',
    minute: 'Minutos após a hora',
    at: 'Às',
    timezone: 'Horários em {{timezone}}.',
    next: 'Próxima execução: {{at}}.',
    last: 'Última execução: {{at}}.',
    dated: 'Só registros cuja data…',
    dateField: 'Data',
    dateIs: 'Está',
    days: 'Dias',
    hint: 'Cada execução age em todos os registros que atendem às condições, no máximo 500, e começa até 5 minutos depois do horário.',
    runNow: 'Executar agora',
    runNowHint: 'Executa a regra uma vez agora, sem mudar a agenda.',
    ran_one: 'Executada em {{count}} registro.',
    ran_other: 'Executada em {{count}} registros.',
    periods: {
      hour: 'A cada hora',
      day: 'Todo dia',
      week: 'Toda semana',
      month: 'Todo mês',
    },
    relations: {
      olderThan: 'passou há mais de',
      within: 'vence nos próximos',
    },
    dateHints: {
      olderThan:
        'Por exemplo: aberto há mais de 2 dias. Com 0, toda data que já passou.',
      within: 'Por exemplo: vence nos próximos 3 dias, contando hoje.',
    },
  },
  ruleKind: {
    mentionName: 'Mencionado em um comentário',
    mentionTrigger:
      'Um comentário em um registro de tabela do construtor menciona uma pessoa com @.',
    mentionRecipients:
      'As pessoas mencionadas que podem ver a tabela; nunca o autor.',
    mentionBusinessRule:
      'Enviado uma vez por comentário, citando os primeiros 200 caracteres.',
    mentionLanguagePolicy:
      'No idioma da pessoa, inglês ou português; o comentário é citado como foi escrito.',
    assignmentName: 'Registro atribuído a você',
    assignmentTrigger:
      'Uma alteração coloca uma pessoa num campo de usuário de um registro de tabela do construtor, como o responsável por um chamado.',
    assignmentRecipients:
      'A pessoa que o campo passa a ter, se ela puder ver a tabela; nunca quem fez a alteração.',
    assignmentBusinessRule:
      'Enviado uma vez a cada vez que o campo passa a ter outra pessoa.',
    assignmentLanguagePolicy:
      'No idioma da pessoa, inglês ou português; a tabela e o campo mantêm seus títulos.',
    contributor: 'Construtor visual',
    category: 'Regras',
    name: 'Regra',
    trigger:
      'Uma regra do construtor visual dispara: um registro da sua tabela é criado, alterado ou excluído e atende à condição.',
    recipients:
      'Os papéis e as pessoas que a regra nomeia e que podem ver a tabela; nunca quem fez a mudança.',
    businessRule:
      'Enviada uma vez por mudança. Uma regra de alteração com condição dispara quando o registro passa a atendê-la.',
    languagePolicy:
      'Escrita por quem criou a regra, no idioma em que foi escrita.',
    variables: {
      author: 'O autor do comentário',
      excerpt: 'O comentário, como texto',
      table: 'A tabela',
      field: 'O campo de usuário',
      record: 'O registro, por número e nome',
      by: 'Quem fez a alteração',
      title: 'O título da regra, com os valores do registro',
      body: 'O texto da regra, com os valores do registro',
    },
  },
  blocks: {
    groupRows: 'Agrupar linhas por',
    groupRowsHint:
      'Os registros aparecem em um grupo por opção, cada um com quantos registros tem e seus totais.',
    noGroups: 'Sem agrupamento',
    noDateField:
      'A tabela ainda não tem campo de data para posicionar os registros.',
    dateField: 'Dias por',
    dateFieldHint:
      'Um campo de data, ou data e hora: cada registro aparece no seu dia, e movê-lo para outro dia o altera (data e hora mantém o horário).',
    noChoiceField: 'A tabela ainda não tem campo de escolha para agrupar.',
    groupBy: 'Colunas por',
    groupByHint:
      'Um campo de escolha: cada opção é uma coluna, e mover um cartão muda o campo conforme os estados permitem.',
    filter: 'Mostrar só os registros que',
    filterHint:
      'Todo registro que este bloco lista atende a estas condições, seja qual for a visão ou a busca escolhida, como só os chamados abertos. Não é uma permissão: para isso, use os papéis.',
    readOnly: 'Não deixar alterar {{field}} aqui',
    opens: 'Clicar numa linha abre',
    opensNothing: 'Nada: a linha é selecionada',
    opensHint:
      'Uma página desta tabela, no registro clicado: seus blocos de detalhes e relacionados mostram esse registro.',
    editInPlace: 'Editar no próprio bloco, sem janela',
    relatedVia: 'Registros de',
    relatedOption: '{{table}} (por {{field}})',
    noLinks: 'Nenhuma tabela liga com esta ainda.',
    heading: 'Blocos',
    description:
      'A página mostra os blocos de cima para baixo. O que cada pessoa pode fazer neles segue as permissões do papel dela na tabela.',
    label: 'Bloco {{index}}: {{kind}}',
    moveUp: 'Subir o bloco {{kind}}',
    moveDown: 'Descer o bloco {{kind}}',
    remove: 'Remover o bloco {{kind}}',
    title: 'Título do bloco',
    titlePlaceholder: 'Sem título',
    fields: 'Campos mostrados',
    required: '(obrigatório)',
    add: 'Adicionar bloco:',
    noFields: 'Escolha pelo menos um campo.',
    missingRequired: 'Um formulário precisa ter todos os campos obrigatórios.',
    fieldsHint: 'Mostrados nesta ordem; as setas mudam a posição do campo.',
    otherFields: 'Outros campos',
    fieldUp: 'Subir {{field}}',
    fieldDown: 'Descer {{field}}',
    width: 'Largura',
    widths: {
      w12: 'Linha inteira',
      w9: 'Três quartos',
      w8: 'Dois terços',
      w6: 'Metade',
      w4: 'Um terço',
      w3: 'Um quarto',
    },
    columns: 'Colunas dos campos',
    columnCounts: {
      c1: '1 coluna',
      c2: '2 colunas',
      c3: '3 colunas',
      c4: '4 colunas',
    },
    fieldSpan: 'Colunas que {{field}} ocupa',
    spanCounts: {
      s1: '1 col.',
      s2: '2 col.',
      s3: '3 col.',
      s4: '4 col.',
    },
    colorsOf: 'Cores de {{field}}',
    colorOf: 'Cor de {{value}} em {{field}}',
    noColor: 'Sem cor',
    colorNames: {
      gray: 'Cinza',
      red: 'Vermelho',
      orange: 'Laranja',
      yellow: 'Amarelo',
      green: 'Verde',
      blue: 'Azul',
      purple: 'Roxo',
    },
    counts: 'Mostrar quantos registros cada visão tem',
    kinds: {
      chart: 'Gráfico',
      calendar: 'Calendário',
      kanban: 'Kanban',
      related: 'Registros ligados',
      table: 'Tabela',
      form: 'Formulário',
      details: 'Detalhes',
    },
    hints: {
      chart:
        'Um total dos registros, como um número ou uma barra por opção; gráficos lado a lado formam um painel',
      calendar:
        'Os registros num calendário mensal por uma data; arraste um registro para outro dia para alterá-lo',
      kanban:
        'Os registros como cartões numa coluna por opção; arraste um cartão para mudá-lo',
      related:
        'Lista os registros de outra tabela ligados ao registro selecionado',
      table: 'Lista os registros; dá para selecionar uma linha',
      form: 'Inclui um registro',
      details: 'Mostra o registro selecionado na tabela',
    },
  },
  tabs: {
    label: 'Abas da página',
    drag: 'Arraste sobre outra aba para mudar a ordem',
    moveLeft: 'Mover esta aba para a esquerda',
    moveRight: 'Mover esta aba para a direita',
    blockTab: 'Aba',
    noTab: 'Sem aba: aparece em todas',
    blockTabHint: 'Blocos com a mesma aba aparecem juntos nela.',
    rename: 'Renomear esta aba',
    add: 'Nova aba',
    newName: 'Aba {{number}}',
    empty: 'Esta aba ainda não tem blocos.',
  },
  buttons: {
    title: 'Botões',
    hint: 'Cada botão preenche campos do registro mostrado, como o status. As regras da tabela rodam como em qualquer alteração.',
    noFields:
      'A tabela não tem campo de escolha ou de sim ou não para um botão preencher.',
    label: 'Botão {{index}}',
    buttonTitle: 'Título do botão {{index}}',
    titlePlaceholder: 'Como Devolver ao nível 0',
    untitled: 'Botão sem título',
    color: 'Cor de {{button}}',
    colors: {
      default: 'Padrão',
      green: 'Verde',
      yellow: 'Amarelo',
      red: 'Vermelho',
    },
    remove: 'Remover {{button}}',
    sets: 'Define {{field}} como',
    value: 'Valor que {{button}} dá a {{field}}',
    removeField: '{{button}} deixa de definir {{field}}',
    addField: 'Outro campo que {{button}} define',
    addFieldOption: '+ Definir outro campo',
    add: 'Adicionar botão',
    untitledProblem: 'Dê um título a cada botão.',
  },
  designer: {
    wide: 'Largura total',
    drag: 'Arrastar o bloco {{kind}}',
    edit: 'Editar tela',
    editOnPage: 'Editar na própria página',
    editing: 'Editando esta tela',
    hint: 'O que você vê é o que as pessoas verão depois de salvar.',
    addHere: 'Adicionar bloco aqui',
    chooseKind: 'Escolha o tipo de bloco',
    full: 'Uma página tem no máximo 10 blocos.',
    configure: 'Configurar o bloco {{kind}}',
    configureShort: 'Configurar',
    blockInvalid: 'Precisa de ajuste',
    settings: 'Configurações do bloco',
    settingsOf: 'Bloco {{kind}}',
    pickBlock: 'Clique num bloco para configurá-lo.',
    descriptionPlaceholder: 'Sem descrição',
    relatedAfterSave:
      'Este bloco mostra os registros depois que a página for salva.',
    formPreview: 'O formulário não inclui nada enquanto a tela está em edição.',
    detailsSample:
      'Prévia com o registro {{id}}, o mais recente. Aberta pela linha de uma tabela, a página mostra o registro daquela linha.',
    detailsNoRecord:
      'A tabela ainda não tem registros: os campos mostram os valores quando houver um.',
  },
  openPages: {
    editInPlace: 'Alterando o registro {{id}}',
    recordNotFound: 'Este endereço de registro não é válido.',
    addRelated: 'Incluir',
    title: 'Páginas',
    description: 'As páginas que a sua equipe montou para os sistemas.',
    loadFailed: 'Não foi possível carregar as páginas.',
    empty: 'Nenhuma página para você ainda',
    emptyDescription:
      'As páginas aparecem aqui quando um administrador libera para o seu papel a tabela que elas mostram.',
    notFound: 'Esta página não existe.',
    noAccess: 'Seu papel não pode abrir esta página',
    noAccessDescription:
      'Um administrador libera a tabela que a página mostra em Papéis e permissões › um papel › Tabelas do construtor.',
    formTitle: 'Novo registro',
    formNoAccess: 'Seu papel não pode incluir registros aqui.',
    submit: 'Incluir',
    created: 'Registro {{id}} incluído.',
    detailsTitle: 'Detalhes',
    selectRecord: 'Selecione uma linha da tabela para ver os detalhes.',
    edit: 'Editar',
  },
  totals: {
    title: 'Totais',
    hint: 'Aparecem embaixo da coluna, somando todos os registros da lista com a busca e as condições dela.',
    none: 'Sem total',
    of: 'Total de {{field}}',
    all: 'Todos os grupos',
    kinds: {
      sum: 'Σ',
      avg: 'Média',
      min: 'Mín.',
      max: 'Máx.',
      count: 'Qtd.',
    },
    names: {
      sum: 'Soma',
      avg: 'Média',
      min: 'Menor',
      max: 'Maior',
      count: 'Quantidade preenchida',
    },
  },
  rowColors: {
    title: 'Cores das linhas',
    hint: 'Pinta as linhas cujo registro atende a todas as condições, por exemplo vermelho enquanto o prazo é anterior a hoje. Vale a primeira que combinar.',
    color: 'Cor',
    remove: 'Remover esta cor',
    add: 'Adicionar cor de linha',
  },
  conditions: {
    today: 'hoje',
    me: 'Eu (quem estiver conectado)',
    button: 'Filtrar',
    clear: 'Limpar filtros',
    add: 'Adicionar condição',
    remove: 'Remover condição',
    field: 'Campo',
    operator: 'Comparação',
    value: 'Valor',
    chooseValue: '— Escolha —',
    buttonCount_one: 'Filtrar ({{count}})',
    buttonCount_other: 'Filtrar ({{count}})',
    ops: {
      eq: 'é',
      ne: 'não é',
      contains: 'contém',
      notContains: 'não contém',
      gt: 'é maior que',
      gte: 'é no mínimo',
      lt: 'é menor que',
      lte: 'é no máximo',
      empty: 'está vazio',
      notEmpty: 'está preenchido',
    },
    dateOps: {
      eq: 'é em',
      ne: 'não é em',
      gt: 'é depois de',
      gte: 'é a partir de',
      lt: 'é antes de',
      lte: 'é até',
    },
  },
  views: {
    label: 'Visões',
    all: 'Todos',
    title: 'Visões salvas',
    hint: 'Abas acima da tabela, cada uma com os registros que atendem às condições dela, na ordem dela.',
    name: 'Nome da visão',
    namePlaceholder: 'Por exemplo, Abertos',
    remove: 'Remover a visão {{title}}',
    sortField: 'Ordem',
    newestFirst: 'Mais novos primeiro',
    sortBy: 'Por {{field}}',
    sortDirection: 'Direção',
    ascending: 'Crescente',
    descending: 'Decrescente',
    add: 'Adicionar visão',
  },
  roleTab: {
    levels: {
      none: 'Não',
      own: 'Só os próprios',
      all: 'Todos',
    },
    levelsHint:
      '«Só os próprios» alcança os registros que a pessoa criou. Um registro criado por uma regra, ou antes de o construtor guardar quem o criou, não tem dono.',
    fieldsTitle: 'Campos restritos',
    fieldsDescription:
      'Só os papéis marcados aqui veem ou alteram estes campos, seja o que for que possam fazer com a tabela.',
    field: 'Campo',
    droppedField: '{{name}} (campo excluído)',
    title: 'Tabelas do construtor',
    description:
      'O que este papel pode fazer com os registros das tabelas criadas no construtor visual. Construir tabelas é liberado à parte, em Construtor visual.',
    everyTable: 'Todas as tabelas',
    everyTableHint: 'Inclui as tabelas criadas depois.',
    droppedTable: '{{name}} (tabela excluída)',
    table: 'Tabela',
  },
  export: {
    listFormatLeftOut:
      'A página {{page}} agrupa registros, mostra totais ou pinta linhas em {{blocks}} bloco(s) de tabela; as páginas exportadas listam os registros sem isso.',
    formulasLeftOut:
      'Os campos calculados de «{{table}}» ({{fields}}) são exportados com seus valores, mas o código gerado não os calcula.',
    chartsLeftOut:
      'A página {{page}} mostra {{blocks}} bloco(s) de gráfico, que a página exportada deixa de fora.',
    calendarAsTable:
      'A página {{page}} mostra {{blocks}} bloco(s) de calendário, exportado(s) como blocos de tabela.',
    kanbanAsTable:
      'A página {{page}} tem {{blocks}} bloco(s) kanban, exportados como blocos de tabela.',
    usersAsText:
      'Os campos de usuário de «{{table}}» ({{fields}}) viram texto simples com o id do usuário; o código gerado não confere o usuário nem o avisa.',
    documentsLeftOut:
      '{{documents}} documento(s) para imprimir destas tabelas não são exportados.',
    publicFormsLeftOut:
      '{{forms}} formulário(s) público(s) destas tabelas não são exportados.',
    restrictedLeftOut:
      'Alguns campos de «{{table}}» ({{fields}}) são restritos; o código gerado deixa quem lê a tabela vê-los e não guarda histórico.',
    behavioursLeftOut:
      'Alguns campos de «{{table}}» ({{fields}}) só permitem certas mudanças ou são obrigatórios conforme uma condição; o código gerado não confere isso.',
    attachmentsLeftOut:
      'Os campos de anexo de «{{table}}» ({{fields}}) e seus arquivos não são exportados.',
    heading: 'Exportar para código',
    open: 'Exportar…',
    summary:
      'Escreve as tabelas e as páginas que as mostram como TypeScript para um aplicativo feito a partir do modelo padrão, para que um sistema que cresceu passe para o caminho de código, com ou sem IA, sem ser refeito.',
    title: 'Exportar para código',
    description:
      'O download traz uma migração por tabela, uma API de registros com as permissões e as páginas. Nada muda aqui até que um desenvolvedor adicione os arquivos ao aplicativo e rode as migrações.',
    sectionTitle: 'Título da seção',
    sectionTitleHint:
      'O título da seção que as tabelas ganham em Papéis e permissões, como Empréstimos.',
    module: 'Nome do módulo',
    moduleHint:
      'Em camel case. Dá nome às pastas, ao caminho da API (/api/{módulo}) e à seção no editor de papéis.',
    tables: 'Tabelas',
    tablesHint:
      'As páginas que mostram as tabelas escolhidas vão junto. As regras não são exportadas.',
    noTables: 'Ainda não há tabelas para exportar.',
    download: 'Baixar',
    done: '{{files}} arquivos baixados em {{file}}.',
    next: 'Descompacte na raiz do aplicativo e siga o {{guide}} que vem dentro: ele lista as linhas a acrescentar, a migração a rodar e as permissões a dar. Depois que a migração rodar, o construtor deixa de listar estas tabelas; então exclua aqui as páginas e regras delas.',
    rulesLeftOut:
      '{{rules}} regra(s) destas tabelas não são exportadas: o código não envia notificações.',
    fieldsLeftOut:
      'A página {{page}} mostra campos que a tabela dela não tem mais ({{fields}}); eles ficam de fora.',
    filterLeftOut:
      'A página "{{page}}" lista só alguns registros nos blocos Tabela; a página exportada lista todos.',
    viewsLeftOut:
      'A página {{page}} tem visões salvas ({{views}}), busca e ordenação por coluna, que não são exportadas.',
    relatedLeftOut:
      'A página {{page}} tem {{blocks}} bloco(s) de registros ligados, que não são exportados.',
  },
  comments: {
    title: 'Comentários',
    new: 'Novo comentário',
    placeholder: 'Escreva um comentário… Use Mencionar para avisar alguém.',
    send: 'Comentar',
    failed: 'Não foi possível salvar o comentário.',
    delete: 'Excluir comentário',
    empty: 'Nenhum comentário ainda.',
    loadFailed: 'Não foi possível carregar os comentários.',
    earlier_one: 'Mostrar {{count}} comentário anterior',
    earlier_other: 'Mostrar {{count}} comentários anteriores',
    mention: 'Mencionar',
    mentionSearch: 'Buscar pessoa para mencionar',
    mentionChoose: '— Escolha quem mencionar —',
    mentionNone: '— Ninguém que vê esta tabela foi encontrado —',
    mentionUnavailable: '— Não é possível listar pessoas —',
  },
  charts: {
    noField:
      'Este gráfico mostra um campo que você não pode ver, ou que não existe mais.',
    recordCount: 'Número de registros',
    type: 'Mostrar como',
    measure: 'Total',
    barsBy: 'Uma barra por opção de',
    types: {
      number: 'Um número',
      bars: 'Barras',
    },
    totals: {
      sum: 'Soma de {{field}}',
      avg: 'Média de {{field}}',
      min: 'Menor {{field}}',
      max: 'Maior {{field}}',
      count: 'Registros com {{field}}',
    },
  },
  calendar: {
    noField:
      'Este calendário posiciona os registros por um campo que você não pode ver, ou que não existe mais.',
    previous: 'Mês anterior',
    next: 'Próximo mês',
    today: 'Hoje',
    add: 'Adicionar um registro em {{day}}',
    more_one:
      'Mais {{count}} registro deste mês não é mostrado; restrinja o bloco com condições.',
    more_other:
      'Mais {{count}} registros deste mês não são mostrados; restrinja o bloco com condições.',
  },
  kanban: {
    noField:
      'Este kanban agrupa por um campo que você não pode ver ou que não existe mais.',
    noValue: 'Sem valor',
    more_one: 'Mais {{count}} cartão',
    more_other: 'Mais {{count}} cartões',
    moveTo: 'Mover o registro {{id}} para',
    moveToPlaceholder: 'Mover para…',
  },
  templates: {
    title: 'Modelos de registro',
    new: 'Novo modelo',
    description:
      'Valores com que um novo registro desta tabela pode começar, como um chamado recorrente ou um pedido padrão. Quem pode criar registros escolhe um no formulário de novo registro; ele preenche só os campos que a pessoa pode alterar, e o registro é validado normalmente ao salvar.',
    empty: 'Nenhum modelo ainda.',
    edit: 'Editar o modelo «{{title}}»',
    delete: 'Excluir o modelo «{{title}}»',
    fieldsHint:
      'Marque os campos que o modelo preenche. Arquivos e campos numerados, calculados ou únicos não podem fazer parte de um modelo.',
    fill: 'Preencher «{{field}}»',
    startFrom: 'Começar de um modelo',
    none: 'Nenhum modelo',
  },
  batch: {
    select: 'Selecionar o registro {{id}}',
    selectPage: 'Selecionar todos os registros desta página',
    selected_one: '{{count}} selecionado',
    selected_other: '{{count}} selecionados',
    edit: 'Editar selecionados',
    clear: 'Limpar seleção',
    title_one: 'Editar {{count}} registro',
    title_other: 'Editar {{count}} registros',
    description:
      'Marque os campos a alterar e preencha-os; os demais ficam como cada registro os tem. Cada registro é alterado como se fosse editado sozinho, com seu histórico e suas regras.',
    change: 'Alterar «{{field}}»',
    chooseField: 'Marque ao menos um campo para alterar.',
    noFields: 'Nenhum campo pode ser alterado em vários registros de uma vez.',
    apply_one: 'Aplicar a {{count}} registro',
    apply_other: 'Aplicar a {{count}} registros',
    updated_one: '{{count}} registro alterado.',
    updated_other: '{{count}} registros alterados.',
    failed_one: '{{count}} registro não foi alterado:',
    failed_other: '{{count}} registros não foram alterados:',
  },
  trash: {
    button: 'Lixeira',
    title: 'Lixeira de {{table}}',
    description:
      'Registros excluídos, os mais recentes primeiro. Restaurar traz o registro de volta com os valores que tinha, conferidos com a tabela como ela está agora; arquivos e comentários não voltam.',
    empty: 'A lixeira está vazia.',
    deletedBy: 'Excluído por {{who}} · {{when}}',
    restore: 'Restaurar',
    newId:
      'Restaurado como registro {{id}}, porque outro registro já usa o número dele.',
  },
  history: {
    title: 'Histórico',
    byRule: 'Regra «{{rule}}»',
    bySystem: 'Sistema',
    loadFailed: 'Não foi possível carregar o histórico.',
    empty: 'Nenhuma alteração registrada ainda.',
    events: {
      created: 'criou o registro',
      updated: 'alterou',
      deleted: 'excluiu o registro',
      restored: 'restaurou o registro',
    },
    fromTo: '{{from}} → {{to}}',
    more_one: 'Mostrar mais {{count}} alteração',
    more_other: 'Mostrar mais {{count}} alterações',
  },
  publicForms: {
    title: 'Formulários públicos',
    new: 'Novo formulário público',
    description:
      'Formulários que qualquer pessoa preenche sem entrar, como um pedido de suporte ou uma inscrição, e que adicionam um registro a esta tabela. Compartilhe o endereço; o visitante vê só o formulário, nunca os registros.',
    empty: 'Nenhum formulário público ainda.',
    off: 'Fechado',
    usage_one:
      '{{count}} envio no último dia · no máximo {{daily}} por dia e {{hourly}} por hora de um mesmo remetente',
    usage_other:
      '{{count}} envios no último dia · no máximo {{daily}} por dia e {{hourly}} por hora de um mesmo remetente',
    copy: 'Copiar o endereço de «{{title}}»',
    openForm: 'Abrir «{{title}}»',
    edit: 'Editar formulário público «{{title}}»',
    delete: 'Excluir formulário público «{{title}}»',
    guards:
      'O navegador resolve um desafio curto antes de enviar, no lugar de um captcha, e o formulário recusa remetentes acima dos limites.',
    intro: 'Texto acima dos campos',
    fields: 'Campos a preencher',
    unreachable:
      'Nenhum formulário público pode adicionar registros a esta tabela: ela exige campos que um visitante não preenche ({{fields}}). Dê a eles um valor padrão ou torne-os opcionais.',
    required: 'obrigatório',
    fieldsHint:
      'Um visitante só preenche campos de texto, número, sim/não, data e escolha que não sejam restritos. Os campos obrigatórios entram sempre.',
    message: 'Mensagem após o envio',
    thanks: 'Obrigado! Recebemos o seu envio.',
    hourly: 'Envios por hora de um mesmo remetente',
    daily: 'Envios por dia no total',
    enabled: 'Aceitar envios',
    closed: 'Este formulário não está disponível.',
    loading: 'Carregando o formulário…',
    fillIn: 'Preencha os campos destacados.',
    sending: 'Enviando…',
    send: 'Enviar',
  },
  webhooks: {
    title: 'Webhooks',
    new: 'Novo webhook',
    description:
      'Envie as alterações dos registros desta tabela para outro sistema assim que acontecem, como uma ferramenta de automação ou um canal de chat. Cada entrega é um POST JSON assinado com o registro inteiro, inclusive campos restritos.',
    empty: 'Nenhum webhook ainda.',
    off: 'Desligado',
    ping: 'Enviar um teste para «{{title}}»',
    history: 'Últimas entregas de «{{title}}»',
    edit: 'Editar webhook «{{title}}»',
    delete: 'Excluir webhook «{{title}}»',
    delivered: 'Entregue ({{status}})',
    unreached: 'Não alcançado',
    refused: 'Recusado ({{status}})',
    duration: '{{duration}} ms',
    noDeliveries: 'Nada enviado ainda.',
    safety:
      'Só são aceitos endereços https na internet pública, conferidos de novo a cada entrega. Uma entrega espera no máximo 10 segundos, não segue redirecionamentos e não é repetida.',
    url: 'Endereço',
    sends: 'Enviar quando',
    enabled: 'Enviar alterações',
    secret: 'Chave de assinatura',
    copySecret: 'Copiar a chave de assinatura',
    rotate: 'Nova chave',
    signature:
      'Cada entrega leva o cabeçalho {{header}}: t={segundos},v1={HMAC-SHA256 de «segundos.corpo» com esta chave}. Confira-o, e a hora, antes de confiar numa entrega.',
    events: {
      created: 'Registro criado',
      updated: 'Registro alterado',
      deleted: 'Registro excluído',
      ping: 'Teste',
    },
  },
  documents: {
    title: 'Documentos',
    description:
      'Documentos que um registro desta tabela imprime, como uma ordem de serviço ou um recibo, preenchidos com os valores dele. Quem vê um registro pode imprimi-lo, e só aparecem os campos que a pessoa pode ver.',
    new: 'Novo documento',
    edit: 'Editar «{{title}}»',
    delete: 'Excluir «{{title}}»',
    empty: 'Nenhum documento ainda.',
    body: 'Texto',
    insert: 'Inserir',
    chooseField: 'Escolha um campo…',
    today: 'Data de hoje',
    syntax:
      'Escreva {{field}} para um valor do registro, # ou ## no início da linha para um título, **palavras** para negrito e --- para uma linha.',
    preview: 'Prévia',
    print: 'Imprimir',
    printRecord: 'Imprimir o registro {{id}}',
    printTitle: 'Imprimir o registro {{id}}',
    document: 'Documento',
  },
};

export default ptBR;
