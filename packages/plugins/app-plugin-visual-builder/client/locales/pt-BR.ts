import type { VisualBuilderResource } from './en-US.js';

const ptBR: VisualBuilderResource = {
  nav: {
    visualBuilder: 'Construtor visual',
    visualBuilderDescription:
      'Crie tabelas, páginas e regras sem código e sem IA.',
  },
  access: {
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
};

export default ptBR;
