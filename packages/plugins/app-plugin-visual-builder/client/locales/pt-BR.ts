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
  },
};

export default ptBR;
