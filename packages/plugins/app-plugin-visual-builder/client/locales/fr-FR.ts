import type { VisualBuilderResource } from './en-US.js';

const frFR: VisualBuilderResource = {
  nav: {
    pages: 'Pages',
    visualBuilder: 'Constructeur visuel',
    visualBuilderDescription:
      'Créez des tables, des pages et des règles sans code ni IA.',
  },
  access: {
    tableActions: {
      read: 'Voir',
      create: 'Créer',
      update: 'Modifier',
      delete: 'Supprimer',
    },
    section: 'Constructeur visuel',
    settings: {
      studio: 'Constructeur visuel',
    },
    actions: {
      use: 'Utiliser',
      manage: 'Gérer les tables',
    },
  },
  page: {
    title: 'Constructeur visuel',
    description:
      'Construisez des systèmes depuis l’interface, sans code et sans IA. L’assistant IA reste la manière de construire par défaut ; le constructeur visuel s’adresse aux équipes qui n’ont pas accès à l’IA.',
    restricted:
      'Seules les personnes à qui un administrateur a accordé « Constructeur visuel · Utiliser » voient cette page. Accordez-la à l’équipe des systèmes informatiques et aux utilisateurs techniques qui conçoivent des systèmes, jamais à tous les membres.',
    loading: 'Chargement…',
    loadFailed: 'Impossible de charger vos autorisations.',
  },
  permissions: {
    title: 'Vos autorisations',
    use: 'Utiliser',
    useGranted: 'Vous pouvez ouvrir le constructeur visuel.',
    manage: 'Gérer les tables',
    manageGranted:
      'Vous pouvez créer, modifier et supprimer les tables du constructeur.',
    manageMissing:
      'Vous voyez les tables du constructeur, mais ne pouvez pas les modifier. Demandez à un administrateur « Constructeur visuel · Gérer les tables ».',
  },
  tables: {
    title: 'Tables du constructeur',
    empty: 'Aucune table pour l’instant',
    emptyDescription:
      'Les tables créées dans le constructeur visuel apparaîtront ici. Elles sont séparées des tables définies par le code de l’application.',
    tableTitle: 'Titre',
    tableName: 'Nom',
    description: 'Description',
    new: 'Nouvelle table',
    loadFailed: 'Les tables n’ont pas pu être chargées.',
  },
  table: {
    linksTo: 'Lié à {{table}}',
    tabs: {
      fields: 'Champs',
      records: 'Enregistrements',
    },
    systemTitles: {
      id: 'ID',
      createdAt: 'Créé le',
      updatedAt: 'Modifié le',
    },
    physical: 'table {{tableName}} de la base de données',
    edit: 'Modifier',
    drop: 'Supprimer la table',
    fields: 'Champs',
    addField: 'Ajouter un champ',
    system: 'Automatique',
    actions: 'Actions',
    editField: 'Modifier {{title}}',
    dropField: 'Supprimer {{title}}',
    loadFailed:
      'Cette table n’a pas pu être chargée. Elle a peut-être été supprimée.',
  },
  fields: {
    indexed: 'Recherche rapide',
    indexedHint:
      'Conserve un index pour que filtrer et trier par ce champ restent rapides sur les grandes tables.',
    unique: 'Valeur unique',
    target: 'Lié à',
    chooseTarget: '— Choisir une table —',
    targetHint:
      'Chaque enregistrement choisit un enregistrement de cette table, affiché par son premier champ de texte court.',
    new: 'Nouveau champ',
    title: 'Titre',
    kind: 'Type',
    name: 'Nom',
    nameHint:
      'Commence par une lettre minuscule ; lettres et chiffres uniquement. Il ne peut pas être modifié ensuite.',
    required: 'Obligatoire',
    optionalWhenAdded:
      'Un champ ajouté à une table existante est facultatif, car les enregistrements qu’elle contient déjà n’ont pas de valeur pour lui.',
    remove: 'Retirer le champ',
    choices: 'Choix',
    choicesHint:
      'Un choix par ligne. Des choix peuvent être ajoutés plus tard, jamais retirés.',
  },
  kinds: {
    link: 'Lien vers une table',
    text: 'Texte court',
    longText: 'Texte long',
    integer: 'Nombre entier',
    decimal: 'Nombre décimal',
    boolean: 'Oui / non',
    date: 'Date',
    datetime: 'Date et heure',
    choice: 'Choix',
  },
  create: {
    title: 'Nouvelle table',
    description:
      'La table est créée dans la base de données dès que vous confirmez. Vous pourrez ajouter des champs ensuite.',
    fields: 'Champs',
    systemFields:
      'Chaque table reçoit aussi un id, une date de création et une date de modification, remplis automatiquement.',
    addField: 'Ajouter un autre champ',
    submit: 'Créer la table',
  },
  addField: {
    title: 'Ajouter un champ à {{table}}',
    submit: 'Ajouter le champ',
  },
  edit: {
    title: 'Modifier {{title}}',
    choicesKept:
      'Gardez tous les choix existants ; vous pouvez seulement en ajouter.',
  },
  drop: {
    tableTitle: 'Supprimer la table {{title}} ?',
    fieldTitle: 'Supprimer le champ {{title}} ?',
    tableWarning:
      'La table et tous ses enregistrements sont supprimés de la base de données. C’est irréversible.',
    fieldWarning:
      'Le champ et sa valeur dans chaque enregistrement sont supprimés de la base de données. C’est irréversible.',
    records_one: '{{count}} enregistrement perdra ces données.',
    records_other: '{{count}} enregistrements perdront ces données.',
    records_many: '{{count}} enregistrements perdront ces données.',
    typeName: 'Saisissez {{name}} pour confirmer',
    confirm: 'Supprimer définitivement',
  },
  actions: {
    cancel: 'Annuler',
    save: 'Enregistrer',
    close: 'Fermer',
  },
  errors: {
    LINK_TARGET_NOT_EXPORTED:
      'Exportez aussi les tables auxquelles ces champs sont liés.',
    TABLE_LINKED:
      'D’autres tables sont liées à celle-ci. Supprimez d’abord leurs champs de lien.',
    RECORD_LINKED:
      'D’autres enregistrements sont liés à celui-ci, il ne peut donc pas être supprimé.',
    VALUES_NOT_UNIQUE:
      'Des enregistrements répètent déjà une valeur, le champ ne peut donc pas être unique.',
    PAGE_EXISTS: 'Une page porte déjà ce nom.',
    PAGE_NOT_FOUND: "Cette page n'existe plus.",
    RULE_EXISTS: 'Une règle porte déjà ce nom.',
    RULE_NOT_FOUND: "Cette règle n'existe plus.",
    RECORD_NOT_FOUND: 'Cet enregistrement n’existe plus.',
    TABLE_EXISTS: 'Une table porte déjà ce nom.',
    FIELD_EXISTS: 'Cette table a déjà un champ de ce nom.',
    CHOICES_REMOVED:
      'Les choix existants ne peuvent pas être retirés, car des enregistrements peuvent les utiliser.',
    CONFIRMATION_REQUIRED: 'Saisissez le nom exact pour confirmer.',
    INVALID_INPUT:
      'Certaines valeurs ne sont pas valides. Vérifiez les noms, titres et choix.',
    AUTHORIZATION_DENIED:
      'Vous n’avez pas « Constructeur visuel · Gérer les tables ».',
    unknown: 'Une erreur est survenue. Réessayez.',
  },
  records: {
    search: 'Rechercher des enregistrements',
    searchPlaceholder: 'Rechercher…',
    sortBy: 'Trier par {{field}}',
    linkSearch: 'Rechercher {{field}}',
    linkSearchPlaceholder: 'Rechercher…',
    linkUnavailable: '— Votre rôle ne voit pas cette table —',
    none: '— Aucun —',
    editTitle: 'Modifier l’enregistrement {{id}}',
    newTitle: 'Nouvel enregistrement dans {{table}}',
    invalid: 'Vérifiez ces champs : {{fields}}.',
    deleteTitle: 'Supprimer l’enregistrement {{id}}',
    deleteWarning:
      'L’enregistrement est supprimé de la base de données. C’est irréversible.',
    delete: 'Supprimer',
    yes: 'Oui',
    no: 'Non',
    noAccess: 'Votre rôle ne peut pas voir ces enregistrements',
    noAccessDescription:
      'Construire une table ne donne pas accès à ses données. Un administrateur l’accorde table par table dans Rôles et permissions › un rôle › Tables du constructeur.',
    loadFailed: 'Les enregistrements n’ont pas pu être chargés.',
    count_one: '{{count}} enregistrement',
    count_other: '{{count}} enregistrements',
    count_many: '{{count}} enregistrements',
    new: 'Nouvel enregistrement',
    empty: 'Aucun enregistrement pour l’instant.',
    previous: 'Précédent',
    next: 'Suivant',
    page: 'Page {{page}} sur {{pages}}',
  },
  pages: {
    heading: 'Pages',
    new: 'Nouvelle page',
    empty: 'Aucune page pour le moment',
    emptyDescription:
      "Une page montre une table aux personnes qui utilisent le système, à l'aide de blocs : une table d'enregistrements, un formulaire et le détail d'un enregistrement.",
    loadFailed: "Les pages n'ont pas pu être chargées.",
    createTitle: 'Nouvelle page',
    createDescription:
      'Choisissez la table que montre la page. Elle commence avec les enregistrements de la table et un formulaire pour en ajouter un ; ajustez ensuite ses blocs.',
    pageTitle: 'Titre',
    pageName: 'Nom',
    nameHint:
      "En camel case, utilisé dans l'adresse de la page ; il ne change pas.",
    table: 'Table',
    chooseTable: 'Choisir une table',
    noTables: "Créez d'abord une table : chaque page en montre une.",
    create: 'Créer la page',
    showsTable: 'montre {{table}}',
    open: 'Ouvrir la page',
    delete: 'Supprimer la page',
    deleteTitle: 'Supprimer la page {{title}} ?',
    deleteWarning:
      'La page disparaît pour tout le monde. Sa table et ses enregistrements restent tels quels.',
    saved: 'Page enregistrée.',
    tableMissing:
      "La table que montre cette page n'existe plus. Supprimez la page ou recréez la table.",
  },
  rules: {
    heading: 'Règles',
    new: 'Nouvelle règle',
    empty: "Aucune règle pour l'instant",
    emptyDescription:
      "Une règle prévient des personnes quand un enregistrement d'une table est créé, modifié ou supprimé, par exemple « quand une demande est approuvée, prévenir l'équipe des prêts ».",
    loadFailed: "Les règles n'ont pas pu être chargées.",
    createTitle: 'Nouvelle règle',
    editTitle: 'Modifier la règle {{title}}',
    createDescription:
      "Seules les personnes qui peuvent voir les enregistrements de la table la reçoivent, jamais l'auteur du changement. Chacun choisit le push et l'e-mail pour les règles dans ses préférences de notification.",
    ruleTitle: 'Titre',
    ruleName: 'Nom',
    when: 'Quand',
    table: 'Table',
    event: 'Un enregistrement est',
    events: {
      created: 'créé',
      updated: 'modifié',
      deleted: 'supprimé',
    },
    summary: {
      created: 'Quand un enregistrement de {{table}} est créé',
      updated: 'Quand un enregistrement de {{table}} est modifié',
      deleted: 'Quand un enregistrement de {{table}} est supprimé',
    },
    onlyWhen: 'Seulement quand un champ a une valeur',
    conditionField: 'Champ',
    chooseField: 'Choisir un champ',
    conditionValue: 'Valeur',
    becomesHint:
      "Une modification prévient quand l'enregistrement prend cette valeur, pas à chaque modification suivante tant qu'il la garde.",
    recipients: 'Prévenir',
    recipientsHint:
      'Un rôle atteint toutes les personnes à qui il est attribué. Celles qui ne peuvent pas voir les enregistrements de la table sont exclues.',
    roles: 'Rôles',
    people: 'Personnes',
    searchPeople: 'Chercher des personnes par nom ou e-mail',
    noPeople: 'Personne ne correspond.',
    removePerson: 'Retirer {{name}}',
    message: 'Message',
    messageHint:
      "Écrivez {{example}} pour afficher une valeur de l'enregistrement, ou cliquez sur un champ ci-dessous pour l'ajouter.",
    messageTitle: 'Titre de la notification',
    messageBody: 'Texte (facultatif)',
    insertField: 'Ajouter un champ :',
    page: 'Page ouverte par la notification',
    noPage: 'Aucune page',
    enabled: 'Règle activée',
    off: 'Désactivée',
    create: 'Créer la règle',
    save: 'Enregistrer la règle',
    delete: 'Supprimer la règle',
    confirmDelete: 'Supprimer définitivement',
    deleteWarning:
      'La règle est supprimée et ne prévient plus personne. Cliquez à nouveau pour confirmer.',
  },
  ruleKind: {
    contributor: 'Constructeur visuel',
    category: 'Règles',
    name: 'Règle',
    trigger:
      'Une règle du constructeur visuel se déclenche : un enregistrement de sa table est créé, modifié ou supprimé et remplit sa condition.',
    recipients:
      "Les rôles et les personnes nommés par la règle qui peuvent voir la table ; jamais l'auteur du changement.",
    businessRule:
      "Envoyée une fois par changement. Une règle de modification avec condition se déclenche quand l'enregistrement vient la remplir.",
    languagePolicy:
      "Rédigée par l'auteur de la règle, dans la langue où il l'a écrite.",
    variables: {
      title: "Le titre de la règle, avec les valeurs de l'enregistrement",
      body: "Le texte de la règle, avec les valeurs de l'enregistrement",
    },
  },
  blocks: {
    relatedVia: 'Enregistrements de',
    relatedOption: '{{table}} (par {{field}})',
    noLinks: 'Aucune table n’est encore liée à celle-ci.',
    heading: 'Blocs',
    description:
      'La page affiche ses blocs de haut en bas. Ce que chacun peut y faire suit les droits de son rôle sur la table.',
    label: 'Bloc {{index}} : {{kind}}',
    moveUp: 'Monter le bloc {{kind}}',
    moveDown: 'Descendre le bloc {{kind}}',
    remove: 'Retirer le bloc {{kind}}',
    title: 'Titre du bloc',
    titlePlaceholder: 'Sans titre',
    fields: 'Champs affichés',
    required: '(obligatoire)',
    add: 'Ajouter un bloc :',
    noFields: 'Choisissez au moins un champ.',
    missingRequired:
      'Un formulaire doit proposer tous les champs obligatoires.',
    kinds: {
      related: 'Enregistrements liés',
      table: 'Table',
      form: 'Formulaire',
      details: 'Détails',
    },
    hints: {
      related:
        'Liste les enregistrements d’une autre table liés à l’enregistrement sélectionné',
      table: 'Liste les enregistrements ; une ligne peut être sélectionnée',
      form: 'Ajoute un enregistrement',
      details: "Montre l'enregistrement sélectionné dans la table",
    },
  },
  openPages: {
    addRelated: 'Ajouter',
    title: 'Pages',
    description: 'Les pages que votre équipe a préparées pour ses systèmes.',
    loadFailed: "Les pages n'ont pas pu être chargées.",
    empty: "Aucune page pour vous pour l'instant",
    emptyDescription:
      "Les pages apparaissent ici lorsqu'un administrateur donne à votre rôle l'accès à la table qu'elles montrent.",
    notFound: "Cette page n'existe pas.",
    noAccess: 'Votre rôle ne peut pas ouvrir cette page',
    noAccessDescription:
      "Un administrateur donne l'accès à la table que montre la page dans Rôles et permissions › un rôle › Tables du constructeur.",
    formTitle: 'Nouvel enregistrement',
    formNoAccess: "Votre rôle ne peut pas ajouter d'enregistrements ici.",
    submit: 'Ajouter',
    created: 'Enregistrement {{id}} ajouté.',
    detailsTitle: 'Détails',
    selectRecord: 'Sélectionnez une ligne de la table pour voir son détail.',
    edit: 'Modifier',
  },
  conditions: {
    button: 'Filtrer',
    clear: 'Effacer les filtres',
    add: 'Ajouter une condition',
    remove: 'Retirer la condition',
    field: 'Champ',
    operator: 'Comparaison',
    value: 'Valeur',
    chooseValue: '— Choisir —',
    buttonCount_one: 'Filtrer ({{count}})',
    buttonCount_other: 'Filtrer ({{count}})',
    ops: {
      eq: 'est',
      ne: 'n’est pas',
      contains: 'contient',
      notContains: 'ne contient pas',
      gt: 'est supérieur à',
      gte: 'est au moins',
      lt: 'est inférieur à',
      lte: 'est au plus',
      empty: 'est vide',
      notEmpty: 'est renseigné',
    },
    dateOps: {
      eq: 'est le',
      ne: 'n’est pas le',
      gt: 'est après le',
      gte: 'est à partir du',
      lt: 'est avant le',
      lte: 'est jusqu’au',
    },
  },
  views: {
    label: 'Vues',
    all: 'Tous',
    title: 'Vues enregistrées',
    hint: 'Des onglets au-dessus de la table, chacun listant les enregistrements qui remplissent ses conditions, dans son ordre.',
    name: 'Nom de la vue',
    namePlaceholder: 'Par exemple, Ouverts',
    remove: 'Retirer la vue {{title}}',
    sortField: 'Ordre',
    newestFirst: 'Plus récents d’abord',
    sortBy: 'Par {{field}}',
    sortDirection: 'Sens',
    ascending: 'Croissant',
    descending: 'Décroissant',
    add: 'Ajouter une vue',
  },
  roleTab: {
    title: 'Tables du constructeur',
    description:
      'Ce que ce rôle peut faire avec les enregistrements des tables créées dans le constructeur visuel. Construire des tables s’accorde à part, sous Constructeur visuel.',
    everyTable: 'Toutes les tables',
    everyTableHint: 'Y compris les tables créées plus tard.',
    droppedTable: '{{name}} (table supprimée)',
    table: 'Table',
  },
  export: {
    heading: 'Exporter en code',
    open: 'Exporter…',
    summary:
      'Écrit les tables et les pages qui les affichent en TypeScript pour une application créée à partir du modèle par défaut, afin qu’un système qui a grandi passe au code, avec ou sans IA, sans être refait.',
    title: 'Exporter en code',
    description:
      'Le téléchargement contient une migration par table, une API d’enregistrements avec ses permissions, et les pages. Rien ne change ici tant qu’un développeur n’a pas ajouté les fichiers à l’application et lancé ses migrations.',
    sectionTitle: 'Titre de la section',
    sectionTitleHint:
      'Le titre de la section que reçoivent les tables dans Rôles et permissions, par exemple Prêts.',
    module: 'Nom du module',
    moduleHint:
      'En camel case. Nomme les dossiers, le chemin de l’API (/api/{module}) et la section de l’éditeur de rôles.',
    tables: 'Tables',
    tablesHint:
      'Les pages qui affichent les tables choisies les accompagnent. Les règles ne sont pas exportées.',
    noTables: 'Il n’y a encore aucune table à exporter.',
    download: 'Télécharger',
    done: '{{files}} fichiers téléchargés dans {{file}}.',
    next: 'Décompressez-le à la racine de l’application et suivez le fichier {{guide}} qu’il contient : il indique les lignes à ajouter, la migration à lancer et les droits à accorder. Une fois la migration lancée, le constructeur ne liste plus ces tables : supprimez ici leurs pages et leurs règles.',
    rulesLeftOut:
      '{{rules}} règle(s) de ces tables ne sont pas exportées : le code n’envoie aucune notification.',
    fieldsLeftOut:
      'La page {{page}} affiche des champs que sa table n’a plus ({{fields}}) ; ils sont omis.',
    viewsLeftOut:
      'La page {{page}} a des vues enregistrées ({{views}}), une recherche et un tri par colonne, qui ne sont pas exportés.',
    relatedLeftOut:
      'La page {{page}} contient {{blocks}} bloc(s) d’enregistrements liés, qui ne sont pas exportés.',
  },
};

export default frFR;
