import type { VisualBuilderResource } from './en-US.js';

const frFR: VisualBuilderResource = {
  nav: {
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
  },
  errors: {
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
  roleTab: {
    title: 'Tables du constructeur',
    description:
      'Ce que ce rôle peut faire avec les enregistrements des tables créées dans le constructeur visuel. Construire des tables s’accorde à part, sous Constructeur visuel.',
    everyTable: 'Toutes les tables',
    everyTableHint: 'Y compris les tables créées plus tard.',
    droppedTable: '{{name}} (table supprimée)',
    table: 'Table',
  },
};

export default frFR;
