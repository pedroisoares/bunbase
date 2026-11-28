import databaseExplorer from '../../pages/settings/database-explorer/pt-BR.js';
import settings from './settings-pt-BR.js';
import type { SystemResource } from './en-US.js';
import deviceApprovalPtBR from '#extensions/nocobase-device-approval/locales/pt-BR';

/** The Brazilian Portuguese copy of what the template ships; see `./en-US.ts`. */
const systemPtBR: SystemResource = {
  databaseExplorer,
  pendingFeedback: {
    working: 'Processando…',
    longWait:
      'Está demorando mais que o normal. Você pode continuar aguardando.',
  },
  taskProgress: {
    queued: 'Aguardando início',
    running: 'Em andamento',
    completed: 'Concluída',
    failed: 'Falhou',
    canceled: 'Cancelada',
    count: '{{processed}} de {{total}}',
    processed: '{{processed}} processados',
    background: 'A tarefa continua em execução se você sair desta página.',
  },
  listFeedback: {
    loading: 'Carregando',
    empty: 'Nenhum dado ainda',
    noResults: 'Nenhum resultado',
    forbidden: 'Acesso negado',
    unauthenticated: 'Sessão expirada',
    failed: 'Não foi possível carregar a lista',
    refreshFailed: 'Falha ao atualizar; exibindo os dados anteriores',
    retry: 'Tentar novamente',
    retrying: 'Tentando novamente…',
    clear: 'Limpar filtros',
    signIn: 'Entrar',
  },
  flowDiagram: {
    controls: 'Controles do diagrama',
    fitView: 'Ajustar à tela',
    fullscreen: 'Tela cheia',
    exitFullscreen: 'Sair da tela cheia',
    escapeHint: 'Pressione Esc para sair',
    leavesTo: 'Segue para',
    arrivesFrom: 'Vem de',
    otherRoutes: 'Outros caminhos',
    minimap: 'Visão geral do diagrama',

    configure: 'Configurar',
    overview: 'Visão geral do diagrama',
    actualSize: 'Tamanho real',
    states: 'Estados',
    transitions: 'Transições',
    configurable: 'Parâmetros',
    current: 'Atual',
    visited: 'Visitado',
    initial: 'Inicial',
    final: 'Final',
    state: 'Estado',
    zoomOut: 'Diminuir zoom',
    zoomIn: 'Aumentar zoom',
    fit: 'Ajustar à tela',

    empty: 'Nenhum estado para exibir.',
    loading: 'Montando o diagrama…',
    failed: 'Não foi possível montar este diagrama.',
    nodeHelp: 'Pressione Enter ou Espaço para selecionar um estado.',
    edgeHelp: 'Pressione Enter ou Espaço para selecionar uma transição.',
  },
  settings,
  'auth.preparingSession': 'Preparando sua sessão…',
  'auth.connectionFailed': 'Não foi possível conectar',
  'auth.connectionFailedDescription':
    'Não foi possível preparar a conexão em tempo real. Tente novamente para entrar na aplicação ou saia da conta.',

  'auth.passwordResetSuccess':
    'Sua senha foi redefinida. Entre com a nova senha.',
  'auth.requestNewResetLink': 'Solicitar um novo link de redefinição',

  ...deviceApprovalPtBR,
  formFeedback: {
    field: 'Este valor foi recusado. Verifique e tente novamente.',
    invalid: 'Verifique os campos destacados e tente novamente.',
    failed:
      'Não foi possível salvar. Seus dados foram mantidos. Tente novamente.',
    network:
      'Não foi possível conectar. Verifique sua conexão e tente novamente. Seus dados foram mantidos.',
    denied:
      'Seu acesso atual não permite enviar este formulário. Seus dados foram mantidos.',
  },
  'auth.welcome': 'Bem-vindo de volta',
  'auth.loginDescription': 'Entre com seu nome de usuário ou e-mail e senha.',
  'auth.registerTitle': 'Criar uma conta',
  'auth.registerDescription': 'Crie uma conta para começar.',
  'auth.registrationAccepted': 'Solicitação de cadastro enviada',
  'auth.registrationGuidance':
    'Tente entrar com o nome de usuário e a senha que você enviou. Se este e-mail já tiver uma conta, os novos dados não terão efeito. Entre com sua conta original ou recupere sua senha. Siga as instruções de verificação fornecidas pela aplicação antes de entrar.',
  'auth.forgotTitle': 'Esqueci a senha',
  'auth.forgotDescription':
    'Informe seu e-mail e enviaremos um link de redefinição se a conta existir.',
  'auth.passwordResetUnavailable':
    'A redefinição de senha pelo próprio usuário não está ativada. Peça a um administrador para redefinir sua senha.',
  'auth.capabilityLoadFailed':
    'Não foi possível verificar se a redefinição de senha está disponível.',
  'auth.retry': 'Tentar novamente',
  'auth.loading': 'Carregando',
  'auth.resetDescription': 'Escolha uma nova senha para sua conta.',
  'auth.resetTitle': 'Redefinir senha',
  'auth.identifier': 'Usuário ou e-mail',
  'auth.password': 'Senha',
  'auth.signIn': 'Entrar',
  'auth.signingIn': 'Entrando…',
  'auth.hidePassword': 'Ocultar senha',
  'auth.showPassword': 'Mostrar senha',
  'auth.forgotLink': 'Esqueceu a senha?',
  'auth.noAccount': 'Não tem uma conta?',
  'auth.signUp': 'Cadastre-se',
  'auth.createAccount': 'Criar conta',
  'auth.creatingAccount': 'Criando conta…',
  'auth.name': 'Nome',
  'auth.username': 'Nome de usuário',
  'auth.email': 'E-mail',
  'auth.confirmPassword': 'Confirmar senha',
  'auth.existingAccount': 'Já tem uma conta?',
  'auth.passwordMismatch': 'As senhas não coincidem.',
  'auth.resetting': 'Redefinindo…',
  'auth.newPassword': 'Nova senha',
  'auth.confirmNewPassword': 'Confirmar nova senha',
  'auth.invalidResetLink':
    'Este link de redefinição de senha é inválido ou expirou.',
  'auth.backToSignIn': 'Voltar para o login',
  'auth.sendResetLink': 'Enviar link de redefinição',
  'auth.sending': 'Enviando…',
  'auth.resetSent': 'Se a conta existir, um link de redefinição foi enviado.',
  'auth.rememberPassword': 'Lembrou a senha?',
  'auth.methods': 'Formas de entrar',
  'auth.or': 'Ou continue com',
  'auth.continueWith': 'Continuar com {provider}',
  'auth.about': 'Sobre esta aplicação',
  'auth.platform': 'Plataforma de aplicações nativa em IA',
  'auth.marketingTitleFirst': 'IA + BunBase',
  'auth.marketingTitleSecond': 'Construa sistemas de negócio confiáveis',
  'auth.marketingDescription':
    'Dê à IA um framework de frontend flexível para moldar cada experiência, enquanto o BunBase, construído sobre o NocoBase, protege os dados, as permissões e a governança por trás.',
  'auth.frontend': 'Frontend nativo em IA',
  'auth.frontendDescription':
    'Monte interfaces livremente sobre um framework flexível.',
  'auth.foundation': 'Base BunBase',
  'auth.foundationDescription':
    'Dados, controle de acesso e governança confiáveis.',
  'auth.marketingFooter': 'Liberdade em cima. Confiança embaixo.',
  'status.loading': 'Carregando',
  'status.refreshing': 'Atualizando',
  'status.loadingPage': 'Carregando página',
  'status.denied': 'Acesso negado',
  'status.pageFailed': 'Não foi possível carregar a página',
  'status.retry': 'Tentar novamente',
  'status.reloadPage': 'Recarregar página',
  'status.retryFailedDescription':
    'Ainda não foi possível carregar. Recarregar a página inteira pode ajudar; alterações não salvas nesta página podem ser perdidas.',
  'navigation.brandHome': 'Início do BunBase',
  'navigation.brandApps': 'Aplicações BunBase',
  'routeOverlay.close': 'Fechar',
  'routeOverlay.discardTitle': 'Descartar alterações?',
  'routeOverlay.discardDescription':
    'Suas alterações não foram salvas e serão perdidas.',
  'routeOverlay.keepEditing': 'Continuar editando',
  'routeOverlay.discard': 'Descartar',
  'status.deniedDescription': 'Você não tem permissão para acessar {{label}}.',
  'status.routeFailedDescription':
    'Não foi possível carregar a rota {{label}} de {{packageName}}.',
  shell: {
    basedOnTemplate: 'Baseado no template {{name}} v{{version}}',
    brandPartnership: 'IA + BunBase',
    poweredBy: 'Desenvolvido com <brand>NocoBase</brand>',
    buildReliableSystems: 'Construa sistemas de negócio confiáveis',
  },
  home: {
    platform: 'BunBase · Plataforma de aplicações nativa em IA',
    title: 'Descreva, e o seu agente constrói',
    description:
      'Esta aplicação é desenvolvida conversando com o seu agente de programação. Diga a ele, em palavras simples, o que o negócio precisa, e ele escreve as páginas, os modelos de dados, as APIs e os processos de negócio neste projeto.',
    steps: {
      describe: {
        title: 'Descreva a necessidade',
        description:
          'Diga quem vai usar, quais dados serão guardados e o que deve acontecer.',
      },
      build: {
        title: 'Deixe o agente construir',
        description:
          'Ele lê este projeto e seus recursos embutidos e depois escreve o código.',
      },
      review: {
        title: 'Confira e ajuste',
        description:
          'Atualize a página para testar e peça alterações da mesma forma.',
      },
    },
    example: {
      title: 'Experimente um pedido como este',
      text: 'Crie uma aplicação de pedidos de compra.\n\nUm pedido tem número, item, solicitante, valor e status de aprovação. Solicitantes criam pedidos e veem apenas os seus; aprovadores veem todos os pedidos pendentes e os aprovam ou recusam.\nApós a decisão, notifique o solicitante na caixa de entrada com um link para o pedido.',
      hint: 'Cole no Claude Code, Codex, Cursor ou em qualquer agente de programação aberto neste projeto.',
    },
    capabilitiesTitle: 'Recursos embutidos',
    capabilitiesDescription:
      'O seu agente usa estes recursos diretamente em vez de construí-los do zero. Abra um deles para obter um prompt que você pode editar e copiar.',
    viewPrompts: 'Ver prompts ({{count}})',
    prompt: {
      label: 'Prompt',
      hint: 'Edite o prompt para o seu negócio antes de copiar. As alterações não são salvas depois que a janela é fechada.',
      copy: 'Copiar',
      copiedShort: 'Copiado',
      copied: 'Prompt copiado',
      copyFailed:
        'Não foi possível copiar. Selecione o texto e copie manualmente.',
      reset: 'Restaurar padrão',
    },
    capabilities: {
      auth: {
        title: 'Autenticação',
        description:
          'Login, cadastro, redefinição de senha e login único (SSO) da empresa.',
        prompts: {
          disableSignUp: {
            label: 'Fechar cadastro',
            text: 'Esta aplicação é apenas para funcionários da empresa. Os administradores criam todas as contas.\nDesative o cadastro pelo próprio usuário e remova o link de cadastro da página de login.\nOs funcionários existentes ainda devem conseguir entrar com suas contas e senhas.\nMantenha o link de esqueci a senha.',
          },
          companySso: {
            label: 'SSO da empresa',
            text: 'Permita que os funcionários entrem com a plataforma de identidade da empresa usando OIDC.\n\nMantenha o login com conta e senha e adicione um botão Conta da empresa.\nO botão abre a plataforma de identidade da empresa. Após o login, volte para a página inicial da aplicação.\n\nPermita que o primeiro login crie uma conta na aplicação, identificada pelo identificador estável do usuário na plataforma.\nNão vincule contas automaticamente comparando nomes ou e-mails. Novas contas usam as permissões padrão da aplicação.\n\nListe as informações que o administrador da plataforma de identidade precisa fornecer e a URL de retorno que ele precisa registrar.',
          },
          apiKeys: {
            label: 'Chaves de API',
            text: 'Adicione um item Chaves de integração ao menu do usuário, usando o recurso de chaves de API embutido na aplicação.\nOs funcionários gerenciam apenas as chaves que criaram, informando uma finalidade e uma validade em dias.\nMostre a chave completa apenas uma vez após a criação, com um aviso para copiá-la e guardá-la imediatamente.\nListe o nome de cada chave, um trecho identificável, status, validade e último uso, e permita revogá-la após confirmação.\nNunca mostre a chave completa na lista, nos logs ou nos detalhes.',
          },
        },
      },
      dataSources: {
        title: 'Fontes de dados',
        description:
          'Escolha o banco de dados da aplicação e use dados de negócio de bancos externos existentes.',
        prompts: {
          postgres: {
            label: 'Trocar banco de dados',
            text: 'Troque o banco de dados da aplicação de SQLite para PostgreSQL.\nLeia os dados de conexão da configuração de execução do servidor, não do código-fonte.\nExplique qual driver de banco instalar e quais configurações preencher, e me lembre de que os dados existentes não são migrados automaticamente.',
          },
          externalDatabase: {
            label: 'Banco externo',
            text: 'Conecte o banco de dados financeiro existente da empresa como uma fonte de dados externa somente leitura; não altere suas tabelas.\nRelacione os registros pelo número do fornecedor e adicione uma seção Faturamento aos detalhes do fornecedor mostrando o ciclo de faturamento, o limite de crédito e o status, identificando a origem.\nContinue lendo os contatos do fornecedor do banco da aplicação e leia os dados de faturamento diretamente do banco externo, sem importá-los.\nLeia as credenciais de conexão da configuração de execução do servidor.',
          },
        },
      },
      authorization: {
        title: 'Permissões',
        description:
          'Controle quem pode abrir quais páginas, executar quais ações e ver quais registros.',
        prompts: {
          jobs: {
            label: 'Funções',
            text: 'Crie as funções Solicitante de compra e Aprovador de pedidos para a aplicação.\nSolicitantes de compra podem entrar na página de pedidos e ver os pedidos que solicitaram.\nAprovadores de pedidos podem entrar na página de pedidos, ver os pedidos e aprovar ou recusar os pendentes.\nApenas administradores da aplicação podem alterar permissões e atribuições.\nUse o recurso de autorização existente da aplicação para que os administradores possam ajustar permissões e atribuir pessoas depois.',
          },
          dataScopes: {
            label: 'Escopo de dados',
            text: 'Permita que solicitantes de compra vejam apenas os próprios pedidos, usando o campo solicitante do pedido para definir o dono.\nAprovadores de pedidos podem ver todos os pedidos e processar as aprovações pendentes.\nAdministradores podem ajustar o escopo de visualização de pedidos de cada função no seu conjunto de permissões.',
          },
          restrictions: {
            label: 'Restrições',
            text: 'Bob está ajudando temporariamente na aprovação de pedidos de compra e só pode ver pedidos de até 2.000.\nAdicione um limite de valor à ação Ver pedidos dele, mantendo sua função e escopos de dados atuais.\nAplique o limite aos pedidos dele e aos pedidos compartilhados com ele.\nAdministradores podem alterar o valor ou remover a regra; antes da remoção, explique que o escopo visível dele pode aumentar.',
          },
        },
      },
      workflow: {
        title: 'Fluxos de trabalho',
        description:
          'Leve os registros de negócio por etapas, com espera, prazos, novas tentativas e um histórico de quem fez o quê.',
        prompts: {
          stages: {
            label: 'Etapas',
            text: 'Adicione um processo aos pedidos de compra: Aguardando aprovação → Aguardando compra → Recebido → Concluído.\nAprovadores aprovam ou recusam; uma recusa exige um motivo e devolve o pedido ao solicitante para revisar e reenviar.\nDepois que o comprador faz a compra, o pedido fica aguardando compra; confirmar a entrega com um comprovante assinado o leva para Recebido, e a confirmação do solicitante o conclui.\nOs detalhes do pedido oferecem apenas as ações da etapa atual, e edições comuns não podem mudar a etapa.\nVerifique as etapas e as informações obrigatórias no servidor e nunca sobrescreva um resultado que outra pessoa já enviou.',
          },
          backgroundExport: {
            label: 'Exportação em segundo plano',
            text: 'Adicione uma página de relatório de pedidos que exporta os pedidos existentes para CSV.\nApós o envio, a exportação aguarda processamento, é gerada em segundo plano e termina com um link para download.\nMostre a etapa atual, o nome do arquivo, o número de pedidos exportados e os registros de envio e de processamento do sistema.\nRepita a geração com falha conforme as regras e mantenha uma falha final para o responsável tratar; executá-la novamente não deve criar arquivos de relatório duplicados.\nMantenha o progresso e o resultado visíveis após atualizar a página e permita exportar pedidos apenas a pessoas autorizadas.',
          },
          history: {
            label: 'Histórico',
            text: 'Mostre a etapa atual e o histórico de processamento nos detalhes do pedido.\nCada registro mostra quem agiu, quando, a ação, a etapa anterior e a seguinte, e qualquer motivo de recusa ou comprovante assinado.\nMarque as ações executadas automaticamente como feitas pelo sistema.\nMantenha o progresso e o histórico após atualizar a página, para que todo o processo possa ser revisado depois de concluído.',
          },
        },
      },
      scheduler: {
        title: 'Tarefas agendadas',
        description:
          'Execute trabalhos de negócio em horários definidos e veja a próxima execução e seus resultados.',
        prompts: {
          reminder: {
            label: 'Lembrete diário',
            text: 'Adicione um lembrete de Pedidos pendentes à aplicação de pedidos existente.\n\nÀs 09:00, horário de Brasília, em todos os dias úteis, encontre os pedidos aguardando aprovação, agrupe-os por aprovador e envie a cada aprovador uma notificação na aplicação.\nInclua a quantidade de pedidos pendentes e um link para a lista de pedidos pendentes. Não envie nada quando não houver pedidos pendentes.\nAdministradores podem ver o agendamento e os registros de execução, e pausar ou retomar os lembretes.',
          },
          weeklyReport: {
            label: 'Relatório semanal',
            text: 'Às 08:00, horário de Brasília, toda segunda-feira, gere o resumo de vendas da semana anterior e notifique o gerente de vendas.\nInclua a receita de vendas, a quantidade de pedidos e os totais por região. Administradores podem ver a tarefa e os registros de execução.',
          },
        },
      },
      notification: {
        title: 'Notificações',
        description:
          'Envie mensagens na aplicação, e-mails ou mensagens de bot em grupos quando algo acontecer.',
        prompts: {
          inApp: {
            label: 'Mensagem na aplicação',
            text: 'Adicione aprovação de pedidos à aplicação atual e notifique os solicitantes do resultado por mensagens na aplicação.\n\nOs pedidos têm número, nome, solicitante, valor e status de aprovação.\nSolicitantes podem ver os próprios pedidos. Aprovadores podem ver os pedidos pendentes e aprová-los ou recusá-los. Reaproveite recursos de pedidos e aprovação existentes, se houver.\n\nApós a aprovação ou recusa, envie uma mensagem na aplicação apenas ao solicitante do pedido.\nO título indica se o pedido foi aprovado ou recusado. O corpo inclui o número do pedido, o nome e o resultado da aprovação.\nClicar na mensagem abre os detalhes do pedido.\nNão envie enquanto a aprovação estiver pendente. Notifique apenas uma vez para o mesmo resultado.\nUma falha na notificação não afeta o resultado da aprovação já salvo.',
          },
          email: {
            label: 'E-mail',
            text: 'Adicione e-mail às notificações de aprovação de pedidos existentes, usando o canal de e-mail configurado na aplicação.\n\nApós um pedido ser aprovado ou recusado, envie o resultado ao e-mail da conta do solicitante.\nInclua o número do pedido no assunto e o nome do pedido e o resultado no corpo.\nMantenha as mensagens na aplicação existentes. Se o solicitante não tiver e-mail, envie apenas a mensagem na aplicação.\nUma falha no e-mail não deve afetar o resultado da aprovação nem a mensagem na aplicação.',
          },
        },
      },
      mail: {
        title: 'E-mail',
        description:
          'Conecte caixas de e-mail pessoais e leia, responda e envie e-mails de negócio.',
        prompts: {
          providers: {
            label: 'Provedor de e-mail',
            text: 'Configure o mailbox.org para a aplicação em mail.providers na configuração do servidor:\n- Servidor de entrada IMAP: imap.mailbox.org, porta 993, SSL/TLS.\n- Servidor de saída SMTP: smtp.mailbox.org, porta 465, SSL/TLS.\nOs usuários informam o próprio endereço de e-mail, usuário e senha na página de contas de e-mail e escolhem a data a partir da qual a primeira sincronização começa; nunca grave senhas de e-mail na configuração ou no código-fonte.',
          },
          mailCenter: {
            label: 'Central de e-mail',
            text: 'O e-mail já faz parte desta aplicação; reaproveite-o em vez de construí-lo de novo ou instalar outro plugin.\nAdicione as páginas Central de e-mail e Contas de e-mail à navegação, usando as páginas de área de e-mail e de contas que o recurso de e-mail oferece.\nOs usuários podem conectar as próprias caixas, sincronizar as mensagens recebidas, ler mensagens e anexos e responder, mantendo o assunto e o contexto da conversa e endereçando a resposta ao remetente original.\nCada usuário trabalha com as próprias caixas conectadas.',
          },
          correspondence: {
            label: 'E-mails de clientes',
            text: 'Adicione uma seção de correspondência aos detalhes do cliente, reaproveitando os componentes embutidos de leitura e escrita de e-mail da aplicação.\nMostre as mensagens cujo remetente ou destinatário corresponda aos e-mails de contato do cliente atual. Os vendedores podem ler mensagens, ver anexos e responder usando as próprias caixas conectadas.',
          },
        },
      },
      file: {
        title: 'Arquivos',
        description:
          'Envie arquivos, anexe-os a registros e visualize ou baixe-os.',
        prompts: {
          attachments: {
            label: 'Anexos',
            text: 'Adicione anexos de compra à minha aplicação de gestão de pedidos existente.\n\nAdicione uma área de anexos aos detalhes do pedido. Cada pedido pode ter vários arquivos, incluindo PDF, imagens e DOCX.\nMostre nomes e tamanhos dos arquivos, com ações para visualizar, baixar e remover anexos.\nApós o envio, permita que os usuários salvem os anexos no pedido atual. Mantenha-os disponíveis quando o pedido for reaberto.\nQuem tem acesso a um pedido pode ver e baixar seus anexos. Solicitantes e aprovadores podem adicionar ou remover anexos.\nRemover um anexo apenas o desvincula do pedido atual; mantenha o arquivo.',
          },
          avatar: {
            label: 'Avatar',
            text: 'Adicione um avatar a cada funcionário, com uma imagem por funcionário.\nPermita enviar e substituir o avatar e mostre-o nas listas e nos detalhes de funcionários.\nUse o novo avatar após a substituição e mantenha-o visível após atualizar a página.',
          },
        },
      },
      i18n: {
        title: 'Idiomas',
        description:
          'Troque o idioma da interface, adicione idiomas e defina o padrão.',
        prompts: {
          addLanguage: {
            label: 'Adicionar um idioma',
            text: 'Adicione espanhol à minha aplicação. Traduza a interface e as mensagens do servidor e adicione o espanhol ao menu de idiomas.',
          },
          defaultLanguage: {
            label: 'Idioma padrão',
            text: 'Torne o português (Brasil) o idioma padrão da aplicação para quem ainda não escolheu um. Mantenha o inglês disponível no menu de idiomas.',
          },
        },
      },
      theme: {
        title: 'Temas',
        description:
          'Ajuste cores, fontes e densidade, e alterne entre claro e escuro.',
        prompts: {
          changeTheme: {
            label: 'Alterar um tema',
            text: 'Atualize o tema Compacto: use azul como cor principal e aumente um pouco o arredondamento dos cantos. Mantenha as fontes, os tamanhos de texto e o espaçamento compacto atuais.',
          },
          newTheme: {
            label: 'Novo tema',
            text: 'Crie um tema Floresta com verde como cor principal, fundos suaves, cantos moderadamente arredondados e sombras discretas.',
          },
        },
      },
    },
  },

  appearance: {
    title: 'Tema',
    mode: 'Modo de cor',
    preset: 'Tema',
    light: 'Claro',
    dark: 'Escuro',
    system: 'Sistema',
    themes: { default: 'Espaçoso', compact: 'Compacto' },
  },
  app: {
    title: 'BunBase',
  },
  actions: {
    close: 'Fechar',
    save: 'Salvar',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    language: 'Idioma',
  },
  notices: {
    serverLocaleFallback:
      'O servidor não oferece este idioma, então as mensagens do servidor serão exibidas em inglês.',
    languageChangeFailed:
      'Não foi possível concluir a troca de idioma. Tente novamente.',
  },
  account: {
    signOutFailed: 'Não foi possível sair. Tente novamente.',
    openMenu: 'Abrir menu da conta',
    fallback: 'Conta',
    signOut: 'Sair',
    signingOut: 'Saindo…',
  },
  navigation: {
    resources: 'Recursos',
    home: 'Início',
    open: 'Abrir navegação',
    close: 'Fechar navegação',
    expand: 'Expandir navegação',
    collapse: 'Recolher navegação',
    toggle: 'Expandir ou recolher navegação',
    label: 'Navegação da aplicação',
    description: 'Ir para uma página desta aplicação.',
    breadcrumb: 'Trilha de navegação',
    breadcrumbMore: 'Mostrar os níveis intermediários',
    moreActions: 'Mais ações',
    back: 'Voltar',
    backTo: 'Voltar para {{label}}',
  },
  dataTable: {
    noResults: 'Nenhum resultado',
    sortAscending: 'Cresc.',
    sortDescending: 'Decresc.',
    sort: 'Ordenar',
    sortBy: 'Ordenar por',
    filters: 'Filtros',
    filtersApplied: 'Filtros · {{count}}',
    selectPage: 'Selecionar todos desta página',
    hideColumn: 'Ocultar',
    view: 'Exibir',
    toggleColumns: 'Mostrar ou ocultar colunas',
    selectedCount: '{{selected}} de {{total}} linha(s) selecionada(s).',
    rowsPerPage: 'Linhas por página',
    pageOf: 'Página {{page}} de {{pageCount}}',
    firstPage: 'Ir para a primeira página',
    previousPage: 'Ir para a página anterior',
    nextPage: 'Ir para a próxima página',
    lastPage: 'Ir para a última página',
  },
  datePicker: {
    placeholder: 'Escolha uma data',
    rangePlaceholder: 'Escolha um período',
    clear: 'Limpar',
  },
};

export default systemPtBR;
