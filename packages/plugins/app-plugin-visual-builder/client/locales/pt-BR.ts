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
    loadFailed:
      'Não foi possível carregar esta tabela. Ela pode ter sido excluída.',
  },
  fields: {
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
  actions: {
    cancel: 'Cancelar',
    save: 'Salvar',
    close: 'Fechar',
  },
  errors: {
    FILE_TOO_LARGE: 'O arquivo é maior do que o armazenamento permite.',
    FILES_UNAVAILABLE:
      'Esta aplicação não guarda arquivos. Peça a um administrador para configurar o armazenamento de arquivos.',
    TOO_MANY_FILES: 'Este campo já tem o máximo de arquivos (20).',
    INVALID_FILE: 'Não foi possível ler o arquivo. Escolha-o de novo.',
    FILE_NOT_FOUND: 'Este arquivo não existe mais.',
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
    CHOICES_REMOVED:
      'Opções existentes não podem ser removidas, porque registros podem usá-las.',
    CONFIRMATION_REQUIRED: 'Digite o nome exato para confirmar.',
    INVALID_INPUT:
      'Alguns valores não são válidos. Confira os nomes, títulos e opções.',
    AUTHORIZATION_DENIED:
      'Você não tem «Construtor visual · Gerenciar tabelas».',
    unknown: 'Algo deu errado. Tente de novo.',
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
    problems: {
      missingColumn: 'O arquivo não tem coluna para este campo obrigatório.',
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
    deleteWarning: 'O registro é excluído do banco. Não dá para desfazer.',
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
    title: 'Ações',
    hint: 'O que a regra faz nos registros além de avisar.',
    addSet: 'Preencher um campo',
    addCreate: 'Adicionar um registro',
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
    },
  },
  rules: {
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
    },
    summary: {
      created: 'Quando um registro de {{table}} é criado',
      updated: 'Quando um registro de {{table}} é alterado',
      deleted: 'Quando um registro de {{table}} é excluído',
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
  ruleKind: {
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
      title: 'O título da regra, com os valores do registro',
      body: 'O texto da regra, com os valores do registro',
    },
  },
  blocks: {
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
    kinds: {
      related: 'Registros ligados',
      table: 'Tabela',
      form: 'Formulário',
      details: 'Detalhes',
    },
    hints: {
      related:
        'Lista os registros de outra tabela ligados ao registro selecionado',
      table: 'Lista os registros; dá para selecionar uma linha',
      form: 'Inclui um registro',
      details: 'Mostra o registro selecionado na tabela',
    },
  },
  openPages: {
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
  conditions: {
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
    title: 'Tabelas do construtor',
    description:
      'O que este papel pode fazer com os registros das tabelas criadas no construtor visual. Construir tabelas é liberado à parte, em Construtor visual.',
    everyTable: 'Todas as tabelas',
    everyTableHint: 'Inclui as tabelas criadas depois.',
    droppedTable: '{{name}} (tabela excluída)',
    table: 'Tabela',
  },
  export: {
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
    viewsLeftOut:
      'A página {{page}} tem visões salvas ({{views}}), busca e ordenação por coluna, que não são exportadas.',
    relatedLeftOut:
      'A página {{page}} tem {{blocks}} bloco(s) de registros ligados, que não são exportados.',
  },
};

export default ptBR;
