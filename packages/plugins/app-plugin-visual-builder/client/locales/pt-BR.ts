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
    text: 'Texto curto',
    longText: 'Texto longo',
    integer: 'Número inteiro',
    decimal: 'Número decimal',
    boolean: 'Sim / não',
    date: 'Data',
    datetime: 'Data e hora',
    choice: 'Escolha',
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
  },
  errors: {
    PAGE_EXISTS: 'Já existe uma página com este nome.',
    PAGE_NOT_FOUND: 'Esta página não existe mais.',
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
  records: {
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
  blocks: {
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
      table: 'Tabela',
      form: 'Formulário',
      details: 'Detalhes',
    },
    hints: {
      table: 'Lista os registros; dá para selecionar uma linha',
      form: 'Inclui um registro',
      details: 'Mostra o registro selecionado na tabela',
    },
  },
  openPages: {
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
  roleTab: {
    title: 'Tabelas do construtor',
    description:
      'O que este papel pode fazer com os registros das tabelas criadas no construtor visual. Construir tabelas é liberado à parte, em Construtor visual.',
    everyTable: 'Todas as tabelas',
    everyTableHint: 'Inclui as tabelas criadas depois.',
    droppedTable: '{{name}} (tabela excluída)',
    table: 'Tabela',
  },
};

export default ptBR;
