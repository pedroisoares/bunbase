import type { VisualBuilderResource } from './en-US.js';
import { externalFrFR } from './external.js';
import { inspectorFrFR } from './inspector.js';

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
      readOwn: 'Voir les siens',
      updateOwn: 'Modifier les siens',
      deleteOwn: 'Supprimer les siens',
    },
    fieldActions: {
      read: 'Voir',
      update: 'Modifier',
    },
    externalTableActions: {
      read: 'Voir',
      create: 'Créer',
      update: 'Modifier',
      delete: 'Supprimer',
      readOwn: 'Voir les siens',
      updateOwn: 'Modifier les siens',
      deleteOwn: 'Supprimer les siens',
    },
    externalFieldActions: {
      read: 'Voir',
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
      documents: 'Documents',
      webhooks: 'Webhooks',
      forms: 'Formulaires publics',
      templates: 'Modèles',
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
    renameField: 'Renommer {{title}}',
    loadFailed:
      'Cette table n’a pas pu être chargée. Elle a peut-être été supprimée.',
  },
  fields: {
    restricted: 'Champ restreint',
    restrictedHint:
      'Seuls les rôles qui l’ont reçu dans Rôles et permissions › Tables du constructeur voient ou modifient ce champ.',
    attachmentHint:
      'Contient des fichiers ; jamais obligatoire. Les fichiers sont envoyés à l’enregistrement.',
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
    user: 'Utilisateur (responsable)',
    link: 'Lien vers une table',
    text: 'Texte court',
    longText: 'Texte long',
    integer: 'Nombre entier',
    decimal: 'Nombre décimal',
    boolean: 'Oui / non',
    date: 'Date',
    datetime: 'Date et heure',
    choice: 'Choix',
    attachment: 'Pièces jointes (fichiers)',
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
  rename: {
    title: 'Renommer le champ «{{title}}»',
    description:
      'Change le nom interne du champ. Ses valeurs restent, et les pages, règles et documents du constructeur qui l’utilisent suivent le nouveau nom.',
    current: 'Nom actuel :',
    name: 'Nouveau nom',
    warning:
      'Seulement pour le développement et les tests. Dans un système en service, créez un nouveau champ et déplacez les données.',
    save: 'Renommer',
    done: 'Le champ s’appelle désormais {{name}}.',
    updated:
      'Également mis à jour : {{pages}} pages, {{rules}} règles, {{documents}} documents, {{forms}} formulaires publics, {{templates}} modèles, {{behaviours}} réglages de champ, {{history}} entrées d’historique et {{files}} fichiers.',
    notUpdated: 'Utilise encore l’ancien nom, à modifier à la main :',
    leftovers: {
      restrictedGrants:
        'Les permissions des rôles sur ce champ restreint : accordez-les de nouveau.',
      outsideBuilder:
        'Tout ce qui est hors du constructeur : intégrations par API, fichiers CSV gardés pour l’import, systèmes exportés auparavant.',
    },
    close: 'Fermer',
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
  empty: {
    button: 'Vider la table',
    title: 'Vider la table {{title}} ?',
    warning:
      'Tous les enregistrements de la table sont supprimés de la base, avec leur historique et leurs fichiers. La table, ses champs, pages, règles et documents restent. Action irréversible.',
    records_one: '{{count}} enregistrement sera supprimé.',
    records_other: '{{count}} enregistrements seront supprimés.',
    records_many: '{{count}} enregistrements seront supprimés.',
    restartsIds: 'Le prochain enregistrement reprend l’id 1.',
    keepsIds:
      'Sur cette base de données, les ids ne repartent pas de zéro : le prochain enregistrement poursuit après le dernier id.',
    linked:
      'Des enregistrements d’autres tables sont liés à ceux-ci, la table ne peut donc pas être vidée :',
    linkedItem: '{{table}} · {{field}} : {{n}}',
    linkedHint:
      'Videz d’abord ces tables, ou effacez ces champs dans leurs enregistrements.',
    confirm: 'Vider définitivement',
    done_one: '{{count}} enregistrement supprimé.',
    done_other: '{{count}} enregistrements supprimés.',
    done_many: '{{count}} enregistrements supprimés.',
    idsRestarted: 'Le prochain enregistrement aura l’id 1.',
    idsKept: 'Les ids poursuivent après le dernier.',
  },
  preview: {
    open: 'Aperçu sur appareils',
    title: 'Aperçu sur d’autres appareils',
    description:
      'La page telle qu’enregistrée, dans un cadre aussi large que l’écran choisi.',
    unsaved:
      'Affiche la page telle qu’enregistrée en dernier : enregistrez pour voir les modifications en cours.',
    device: 'Écran',
    devices: {
      phone: 'Téléphone',
      tablet: 'Tablette',
      desktop: 'Ordinateur',
    },
    reload: 'Recharger',
    frame: 'La page sur {{device}}',
  },
  limits: {
    title: 'Limites',
    minLength: 'Au moins (caractères)',
    maxLength: 'Au plus (caractères)',
    min: 'Minimum',
    max: 'Maximum',
    firstDay: 'Jour le plus tôt',
    lastDay: 'Jour le plus tard',
    today: 'Aujourd’hui',
    hint: 'Vérifié à chaque écriture du champ, dans les formulaires, l’API et l’import CSV. Les enregistrements déjà enregistrés gardent leurs valeurs jusque-là.',
    invalid:
      'Vérifiez les limites : chaque borne doit être une valeur valide, un nombre entier de caractères à partir de 1 pour un texte, et le minimum pas plus grand que le maximum.',
    breach: {
      tooShort: 'Au moins {{bound}} caractères.',
      tooLong: 'Au plus {{bound}} caractères.',
      below: 'Doit être {{bound}} ou plus.',
      above: 'Doit être {{bound}} ou moins.',
      before: 'Doit être le {{bound}} ou après.',
      after: 'Doit être le {{bound}} ou avant.',
    },
  },
  discard: {
    question: 'Abandonner les modifications ?',
    description:
      'Ce que vous avez modifié dans cette fenêtre n’a pas été enregistré et sera perdu.',
    keepEditing: 'Continuer la modification',
    confirm: 'Abandonner',
  },
  actions: {
    cancel: 'Annuler',
    save: 'Enregistrer',
    close: 'Fermer',
  },
  errors: {
    TEMPLATE_EXISTS: 'Un modèle porte déjà ce nom.',
    TEMPLATE_NOT_FOUND: "Le modèle n'existe plus.",
    BATCH_UNIQUE_FIELD:
      'Un champ unique ne peut pas prendre la même valeur dans plusieurs enregistrements.',
    FIELD_IN_FORMULA:
      'D’autres champs calculés lisent ce champ : modifiez d’abord leurs formules.',
    TABLE_RECORDS_LINKED:
      'Des enregistrements d’autres tables sont liés à ceux de cette table. Videz d’abord ces tables, ou effacez ces champs dans leurs enregistrements.',
    DOCUMENT_EXISTS: 'Un document porte déjà ce nom.',
    WEBHOOK_EXISTS: 'Un webhook porte déjà ce nom.',
    WEBHOOK_NOT_FOUND: 'Le webhook n’existe plus.',
    DOCUMENT_NOT_FOUND: 'Le document n’existe plus.',
    FORM_EXISTS: 'Un formulaire public porte déjà ce nom.',
    FORM_NOT_FOUND: 'Le formulaire n’existe plus ou est fermé.',
    CHALLENGE_FAILED:
      'Le formulaire n’a pas pu être vérifié. Envoyez-le à nouveau.',
    TOO_MANY_SUBMISSIONS:
      'Ce formulaire a reçu trop d’envois. Réessayez plus tard.',
    SUBMISSION_TOO_LARGE: 'Le formulaire est trop volumineux pour être envoyé.',
    NOT_RECORD_OWNER:
      'Vous ne pouvez modifier que les enregistrements que vous avez créés.',
    FIELD_NOT_CHANGEABLE: 'Vous ne pouvez pas modifier ce champ.',
    FILE_TOO_LARGE: 'Le fichier dépasse la taille permise par le stockage.',
    FILES_UNAVAILABLE:
      'Cette application ne stocke pas de fichiers. Demandez à un administrateur de configurer le stockage de fichiers.',
    TOO_MANY_FILES: 'Ce champ contient déjà le maximum de fichiers (20).',
    INVALID_FILE: 'Le fichier n’a pas pu être lu. Choisissez-le de nouveau.',
    FILE_NOT_FOUND: 'Ce fichier n’existe plus.',
    EXPORT_TOO_LARGE:
      'Plus de 50 000 enregistrements correspondent à la liste. Affinez-la avec une recherche ou une condition avant d’exporter.',
    NOT_IN_TRASH: 'Cet enregistrement n’est plus dans la corbeille.',
    TRASH_NOT_ALLOWED:
      'Seul qui lit tous les enregistrements de cette table voit sa corbeille.',
    IMPORT_TOO_LARGE:
      'Le fichier est trop volumineux pour être importé (20 Mo au plus).',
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
    FIELD_RENAME_DISABLED:
      'Le renommage des champs est désactivé dans cette application. Il n’est permis qu’en développement ou en test, avec visualBuilder.allowFieldRename dans config.yml.',
    UNRESTRICTED_REQUIRED:
      'Seul l’administrateur root peut renommer des champs.',
    CHOICES_REMOVED:
      'Les choix existants ne peuvent pas être retirés, car des enregistrements peuvent les utiliser.',
    CONFIRMATION_REQUIRED: 'Saisissez le nom exact pour confirmer.',
    INVALID_INPUT:
      'Certaines valeurs ne sont pas valides. Vérifiez les noms, titres et choix.',
    AUTHORIZATION_DENIED:
      'Vous n’avez pas « Constructeur visuel · Gérer les tables ».',
    unknown: 'Une erreur est survenue. Réessayez.',
    server: 'Le serveur a échoué de manière inattendue (HTTP {{status}}).',
    requestId:
      'Donnez à un administrateur ce code, qui retrouve la cause dans le journal du serveur : {{requestId}}.',
    noResponse: 'Le serveur n’a pas répondu. Vérifiez la connexion.',
    violations: {
      limits:
        'Les limites ne conviennent pas au champ : des nombres entiers de caractères pour un texte, des nombres pour un nombre, des jours ou aujourd’hui pour une date, et le minimum pas plus grand que le maximum. Les champs numérotés et calculés n’en ont pas.',
      url: 'L’adresse doit commencer par https:// et atteindre l’internet public : une adresse du serveur lui-même, de métadonnées cloud ou d’un réseau privé ne reçoit pas de webhooks, sauf si l’application le permet.',
      formula:
        'Une formule doit lire des champs utilisables, appeler des fonctions connues avec les bonnes valeurs et donner ce que le champ contient ; elle ne peut pas se lire elle-même, et des champs calculés ne peuvent pas se lire en boucle. Un champ obligatoire ou unique n’est pas calculé.',
      sequence:
        'La numérotation ne fonctionne que sur un champ texte unique, avec un préfixe d’au plus 20 lettres, chiffres, espaces ou - / . _ # et 1 à 10 chiffres ; elle n’accepte ni format ni valeur par défaut.',
      defaultValue:
        'La valeur par défaut ne convient pas au champ : vérifiez son type, son format et ses choix. Les champs uniques et de liaison n’en acceptent pas.',
      format: 'Seul un champ texte accepte un format.',
      requiredWhen:
        '« Obligatoire seulement quand un autre champ a une valeur » ne vaut que pour un champ qui n’est pas toujours obligatoire et qui contient une valeur.',
      requiredWhenField:
        'Choisissez pour la condition un autre champ de cette table : texte, choix, nombre, oui ou non, ou date.',
      requiredWhenEquals:
        'La valeur de la condition ne convient pas au champ comparé : choisissez l’un de ses choix ou une valeur valide.',
      transitions: 'Les états nomment un choix que le champ n’a pas.',
      choices: 'Seul un champ à choix a des choix.',
      indexed: 'Ce champ ne peut pas avoir d’index.',
    },
  },
  files: {
    usage: 'Pièces jointes du constructeur visuel',
    count_one: '{{count}} fichier',
    count_other: '{{count}} fichiers',
    download: 'Télécharger {{name}}',
    remove: 'Retirer {{name}}',
    openFailed: 'Le fichier n’a pas pu être ouvert.',
    add: 'Ajouter des fichiers',
    uploading: 'Envoi des fichiers…',
    afterSave: 'Envoyés à l’enregistrement.',
    notAllStored:
      'L’enregistrement {{id}} a été créé, mais certains fichiers non. Ajoutez-les de nouveau ici.',
  },
  exportCsv: {
    button: 'Exporter en CSV',
    busy: 'Exportation…',
  },
  import: {
    button: 'Importer un CSV',
    title: 'Importer dans {{table}}',
    description:
      'Ajoute un enregistrement par ligne d’un fichier CSV dont la première ligne nomme les champs, {{max}} lignes au plus. Toutes les lignes sont ajoutées, ou aucune.',
    choose: 'Choisir un fichier CSV',
    chooseAnother: 'Choisir un autre fichier',
    template: 'Télécharger le modèle',
    formats:
      'Les colonnes sont associées aux champs par leur titre. Dates comme 31/12/2026, nombres comme 1 234,56 ou 1234.56, oui ou non comme oui/non, et un lien par le nom de l’enregistrement.',
    checking: 'Vérification du fichier…',
    importing: 'Importation…',
    done_one: '{{count}} enregistrement importé.',
    done_other: '{{count}} enregistrements importés.',
    rows_one: 'Le fichier contient {{count}} ligne.',
    rows_other: 'Le fichier contient {{count}} lignes.',
    columns: 'Colonnes',
    ignored: 'ignorée',
    problemsTitle_one: '{{count}} cellule ne peut pas être importée',
    problemsTitle_other: '{{count}} cellules ne peuvent pas être importées',
    line: 'Ligne',
    field: 'Champ',
    value: 'Valeur',
    problem: 'Problème',
    moreProblems_one: 'Et {{count}} de plus.',
    moreProblems_other: 'Et {{count}} de plus.',
    fixAndRetry:
      'Rien n’a été importé. Corrigez le fichier et choisissez-le de nouveau.',
    close: 'Fermer',
    submit_one: 'Importer {{count}} enregistrement',
    submit_other: 'Importer {{count}} enregistrements',
    replace: 'Vider la table avant l’import',
    replaceHint:
      'Supprime ses enregistrements, avec leur historique et leurs fichiers, et importe le fichier à leur place, pour que les ids repartent de 1. Si le fichier a un problème, rien n’est supprimé.',
    submitReplace_one: 'Vider et importer {{count}} enregistrement',
    submitReplace_other: 'Vider et importer {{count}} enregistrements',
    submitReplace_many: 'Vider et importer {{count}} enregistrements',
    problems: {
      limit: 'En dehors des limites du champ.',
      userNotFound:
        'Aucun utilisateur n’a ce nom, cet identifiant ou cet e-mail.',
      userAmbiguous:
        'Plusieurs utilisateurs ont ce nom ; utilisez leur identifiant ou leur e-mail.',
      format: 'Ne suit pas le format du champ.',
      missingColumn: 'Le fichier n’a pas de colonne pour ce champ obligatoire.',
      columnNameMismatch:
        'Cette colonne n’a pas le nom de ce champ et serait ignorée ; renommez-la comme le champ ou supprimez-la.',
      required: 'Une valeur est obligatoire.',
      invalid: 'Attendu : {{expected}}.',
      tooLong: 'Trop long pour ce champ.',
      unknownChoice: 'Ne fait pas partie des choix du champ.',
      linkNotFound: 'Aucun enregistrement de la table liée ne porte ce nom.',
      linkAmbiguous:
        'Plusieurs enregistrements de la table liée portent ce nom ; utilisez #id.',
      repeatedInFile:
        'Répète la valeur d’une autre ligne ; ce champ est unique.',
      alreadyExists:
        'Un autre enregistrement a déjà cette valeur ; ce champ est unique.',
    },
    expected: {
      user: 'le nom, l’identifiant ou l’e-mail d’un utilisateur',
      text: 'du texte',
      longText: 'du texte',
      integer: 'un nombre entier',
      decimal: 'un nombre, comme 1 234,56',
      boolean: 'oui ou non',
      date: 'une date, comme 31/12/2026',
      datetime: 'une date et une heure, comme 31/12/2026 14:30',
      choice: 'l’un des choix',
      link: 'le nom d’un enregistrement',
      attachment: 'rien',
    },
  },
  records: {
    someone: 'Quelqu’un',
    personSearch: 'Chercher des personnes pour {{field}}',
    personSearchPlaceholder: 'Nom, identifiant ou e-mail…',
    peopleUnavailable: '— Votre rôle ne peut pas choisir de personnes —',
    nobody: '— Personne —',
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
      'L’enregistrement va dans la corbeille, d’où quiconque lit tous les enregistrements de la table peut le restaurer. Ses fichiers et commentaires sont supprimés.',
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
  behaviour: {
    formula: 'Champ calculé',
    formulaOn: 'Calculer ce champ avec une formule',
    formulaExpression: 'Formule',
    formulaFields: 'Champs que la formule peut lire',
    formulaInvalid: 'La formule ne peut pas être utilisée :',
    formulaValid: 'La formule donne un(e) {{type}}.',
    formulaHelp: 'Ce qu’une formule peut utiliser',
    formulaSyntax:
      '{champ} lit un champ ; nombres, "texte", TRUE et FALSE ; + - * /, & joint des textes, = <> < <= > >= comparent ; par exemple IF({urgent}, "Haute", "Normale") ou DAYS({fermeLe}, {ouvertLe}).',
    formulaHint:
      'La valeur est calculée à chaque enregistrement, et pour tous les enregistrements dès que la formule est enregistrée ; personne ne la saisit. Il n’y a pas de TODAY() : une valeur stockée deviendrait périmée.',
    formulaTypes: {
      number: 'nombre',
      text: 'texte',
      boolean: 'oui ou non',
      date: 'date',
    },
    sequence: 'Numérotation automatique',
    sequenceOn:
      'Numéroter automatiquement les nouveaux enregistrements (protocole)',
    sequencePrefix: 'Préfixe',
    sequenceDigits: 'Chiffres',
    sequenceYearly: 'Recommencer à 1 chaque année, avec l’année dans le numéro',
    sequenceExample: 'Le premier numéro ressemblera à :',
    sequenceHint:
      'Chaque nouvel enregistrement reçoit le numéro suivant à l’enregistrement ; personne ne le saisit ni ne le modifie. Les numéros déjà présents sont sautés et un numéro n’est jamais donné deux fois. Vider la table recommence à 1.',
    defaultValue: 'Valeur par défaut',
    defaultOn: 'Remplir les nouveaux enregistrements avec une valeur',
    default_today: 'Le jour de création de l’enregistrement',
    default_now: 'Le moment de création de l’enregistrement',
    defaultFixed: 'Une valeur fixe',
    defaultHint:
      'Remplit le champ de chaque nouvel enregistrement créé sans lui, dans les formulaires, l’API, l’import CSV et les règles. Les enregistrements existants gardent leurs valeurs.',
    format: 'Format',
    formatAny: 'Tout texte',
    formatHint:
      'Les valeurs doivent suivre ce format. Les enregistrements déjà saisis gardent leurs valeurs jusqu’à ce que le champ soit modifié.',
    formats: {
      email: 'E-mail',
      phone: 'Téléphone',
      url: 'Adresse web (http ou https)',
      cpf: 'CPF',
      cnpj: 'CNPJ',
      cpfCnpj: 'CPF ou CNPJ',
      cep: 'CEP',
    },
    formatInvalid: {
      email: 'Adresse e-mail non valide.',
      phone: 'Numéro de téléphone non valide : 8 à 15 chiffres.',
      url: 'Adresse web non valide : commencez par http:// ou https://.',
      cpf: 'CPF non valide.',
      cnpj: 'CNPJ non valide.',
      cpfCnpj: 'CPF ou CNPJ non valide.',
      cep: 'CEP non valide : 00000-000.',
    },
    states: 'États',
    limitChanges: 'Limiter les changements entre les choix',
    statesHint:
      'Cochez les choix vers lesquels un enregistrement peut passer depuis chaque choix. Un choix sans rien de coché est final : l’enregistrement qui l’a le garde. Un nouvel enregistrement peut commencer par n’importe quel choix.',
    from: 'De → vers',
    final: 'final',
    allow: 'Autoriser de {{from}} vers {{to}}',
    requiredWhen: 'Obligatoire parfois',
    onlyWhen: 'Obligatoire seulement quand un autre champ a une valeur',
  },
  ruleActions: {
    setHintScheduled:
      'Enregistré dans chaque enregistrement sur lequel la règle agit, sans déclencher d’autres règles.',
    addEmail: 'Envoyer un e-mail',
    email: 'Envoyer un e-mail',
    emailTo: 'À',
    emailInvalid: 'Ce ne sont pas des adresses e-mail : {{addresses}}',
    emailFields: 'Et les adresses des champs :',
    emailSubject: 'Objet',
    emailBody: 'Texte',
    emailHint:
      'Envoyé une fois la modification enregistrée, par le canal e-mail des paramètres de notification. Écrivez {{example}} pour afficher une valeur de l’enregistrement.',
    title: 'Actions',
    hint: 'Ce que la règle fait aux enregistrements en plus de notifier.',
    addSet: 'Remplir un champ',
    addCreate: 'Ajouter un enregistrement',
    addUpdate: 'Modifier l’enregistrement lié',
    update: 'Modifier l’enregistrement lié',
    via: 'Par le lien',
    chooseLink: 'Choisissez un champ de lien…',
    updateHint:
      'Modifié une fois la modification enregistrée, comme une personne le modifierait : il doit toujours respecter les exigences et les états de sa table, et ne déclenche pas de règles propres.',
    set: 'Remplir un champ de l’enregistrement',
    create: 'Ajouter un enregistrement à une table',
    field: 'Champ à remplir',
    table: 'Table',
    remove: 'Retirer l’action',
    sourceOf: 'D’où {{field}} tient sa valeur',
    valueOf: 'Valeur de {{field}}',
    templatePlaceholder: 'Texte, avec des champs comme {{example}}',
    setHint:
      'Rempli dans la même modification, avant que l’enregistrement soit vérifié et enregistré.',
    createHint:
      'Ajouté une fois la modification enregistrée. Le nouvel enregistrement ne déclenche pas de règles.',
    deletedHint:
      'Un enregistrement supprimé n’a pas de champs à remplir ; retirez cette action ou choisissez un autre événement.',
    sources: {
      value: 'Une valeur',
      template: 'Texte avec des champs',
      field: 'La valeur d’un champ',
      now: 'Le moment où la règle se déclenche',
      record: 'L’enregistrement qui a déclenché la règle',
      skip: 'Laisser vide',
      keep: 'Laisser tel quel',
    },
  },
  rules: {
    placeholders: {
      noField:
        '{{placeholder}} : « {{table}} » n’a aucun champ nommé « {{field}} ». Écrivez le nom du champ, pas son titre.',
      noLink:
        '{{placeholder}} : « {{table}} » n’a aucun champ de lien nommé « {{field}} ». Avant le point, écrivez le nom d’un champ de lien, pas son titre.',
      noLinkedField:
        '{{placeholder}} : « {{table}} », vers laquelle « {{link}} » pointe, n’a aucun champ nommé « {{field}} ». Écrivez le nom du champ, pas son titre.',
    },
    where: {
      line: '{{where}} : {{description}}',
      action: 'Action {{number}} ({{kind}})',
      actionField: 'Action {{number}} ({{kind}}), champ « {{field}} »',
      condition: 'Condition',
      schedule: 'Planification',
      recipients: 'Destinataires',
      message: 'Message',
      page: 'Page à ouvrir',
      other: '{{path}}',
    },
    notify: 'Notifier des personnes',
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
      scheduled: 'vérifié selon un horaire',
    },
    summary: {
      created: 'Quand un enregistrement de {{table}} est créé',
      updated: 'Quand un enregistrement de {{table}} est modifié',
      deleted: 'Quand un enregistrement de {{table}} est supprimé',
      scheduled: 'Selon un horaire, pour les enregistrements de {{table}}',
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
  schedule: {
    every: 'Répéter',
    weekday: 'Le',
    day: 'Jour du mois',
    minute: 'Minutes après l’heure',
    at: 'À',
    timezone: 'Heures en {{timezone}}.',
    next: 'Prochaine exécution : {{at}}.',
    last: 'Dernière exécution : {{at}}.',
    dated: 'Seulement les enregistrements dont la date…',
    dateField: 'Date',
    dateIs: 'Est',
    days: 'Jours',
    hint: 'Chaque exécution agit sur tous les enregistrements qui remplissent les conditions, 500 au plus, et commence jusqu’à 5 minutes après l’heure.',
    runNow: 'Exécuter maintenant',
    runNowHint:
      'Exécute la règle une fois maintenant, sans changer son horaire.',
    ran_one: 'Exécutée sur {{count}} enregistrement.',
    ran_other: 'Exécutée sur {{count}} enregistrements.',
    periods: {
      hour: 'Toutes les heures',
      day: 'Tous les jours',
      week: 'Toutes les semaines',
      month: 'Tous les mois',
    },
    relations: {
      olderThan: 'est passée depuis plus de',
      within: 'tombe dans les prochains',
    },
    dateHints: {
      olderThan:
        'Par exemple : ouvert depuis plus de 2 jours. Avec 0, toute date déjà passée.',
      within:
        'Par exemple : échéance dans les 3 prochains jours, aujourd’hui compris.',
    },
  },
  ruleKind: {
    mentionName: 'Mentionné dans un commentaire',
    mentionTrigger:
      'Un commentaire sur un enregistrement d’une table du constructeur mentionne une personne avec @.',
    mentionRecipients:
      'Les personnes mentionnées qui peuvent lire la table ; jamais son auteur.',
    mentionBusinessRule:
      'Envoyé une fois par commentaire, en citant ses 200 premiers caractères.',
    mentionLanguagePolicy:
      'Dans la langue de la personne, anglais ou portugais ; le commentaire est cité tel qu’écrit.',
    assignmentName: 'Enregistrement qui vous est attribué',
    assignmentTrigger:
      'Une modification place une personne dans un champ utilisateur d’un enregistrement d’une table du constructeur, comme le responsable d’un ticket.',
    assignmentRecipients:
      'La personne que le champ désigne désormais, si elle peut lire la table ; jamais l’auteur de la modification.',
    assignmentBusinessRule:
      'Envoyé une fois chaque fois que le champ désigne une autre personne.',
    assignmentLanguagePolicy:
      'Dans la langue de la personne, anglais ou portugais ; la table et le champ gardent leurs titres.',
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
      author: 'L’auteur du commentaire',
      excerpt: 'Le commentaire, en texte',
      table: 'La table',
      field: 'Le champ utilisateur',
      record: 'L’enregistrement, par numéro et nom',
      by: 'L’auteur de la modification',
      title: "Le titre de la règle, avec les valeurs de l'enregistrement",
      body: "Le texte de la règle, avec les valeurs de l'enregistrement",
    },
  },
  blocks: {
    groupRows: 'Grouper les lignes par',
    groupRowsHint:
      'Les enregistrements sont listés dans un groupe par choix, chacun avec son nombre et ses totaux.',
    noGroups: 'Aucun groupe',
    noDateField:
      "La table n'a pas encore de champ date pour placer les enregistrements.",
    dateField: 'Jours selon',
    dateFieldHint:
      "Un champ date, ou date et heure : chaque enregistrement s'affiche à son jour, et le déplacer vers un autre jour le modifie (une date et heure garde son heure).",
    noChoiceField: 'La table n’a pas encore de champ de choix pour regrouper.',
    groupBy: 'Colonnes par',
    groupByHint:
      'Un champ de choix : chaque choix est une colonne, et déplacer une carte le change selon ses états.',
    filter: 'Afficher seulement les enregistrements qui',
    filterHint:
      "Chaque enregistrement listé par ce bloc remplit ces conditions, quelle que soit la vue ou la recherche choisie, comme seulement les tickets ouverts. Ce n'est pas une permission : utilisez les rôles pour cela.",
    readOnly: 'Empêcher de modifier {{field}} ici',
    opens: 'Cliquer sur une ligne ouvre',
    opensNothing: 'Rien : la ligne est sélectionnée',
    opensHint:
      "Une page de cette table, sur l'enregistrement cliqué : ses blocs de détails et associés montrent cet enregistrement.",
    editInPlace: 'Modifier dans le bloc lui-même, sans boîte de dialogue',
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
    fieldsHint: 'Affichés dans cet ordre ; les flèches déplacent un champ.',
    otherFields: 'Autres champs',
    fieldUp: 'Monter {{field}}',
    fieldDown: 'Descendre {{field}}',
    width: 'Largeur',
    widths: {
      w12: 'Ligne entière',
      w9: 'Trois quarts',
      w8: 'Deux tiers',
      w6: 'Moitié',
      w4: 'Un tiers',
      w3: 'Un quart',
    },
    columns: 'Colonnes des champs',
    columnCounts: {
      c1: '1 colonne',
      c2: '2 colonnes',
      c3: '3 colonnes',
      c4: '4 colonnes',
    },
    fieldSpan: 'Colonnes occupées par {{field}}',
    spanCounts: {
      s1: '1 col.',
      s2: '2 col.',
      s3: '3 col.',
      s4: '4 col.',
    },
    colorsOf: 'Couleurs de {{field}}',
    colorOf: 'Couleur de {{value}} dans {{field}}',
    noColor: 'Sans couleur',
    colorNames: {
      gray: 'Gris',
      red: 'Rouge',
      orange: 'Orange',
      yellow: 'Jaune',
      green: 'Vert',
      blue: 'Bleu',
      purple: 'Violet',
    },
    counts: 'Afficher le nombre d’enregistrements de chaque vue',
    kinds: {
      external: 'Table externe',
      chart: 'Graphique',
      calendar: 'Calendrier',
      kanban: 'Kanban',
      related: 'Enregistrements liés',
      table: 'Table',
      form: 'Formulaire',
      details: 'Détails',
    },
    hints: {
      external:
        'Les enregistrements d’une table d’une autre base, en lecture seule ; éventuellement ceux de l’enregistrement affiché par la page',
      chart:
        'Un total des enregistrements, en un nombre ou une barre par choix ; des graphiques côte à côte forment un tableau de bord',
      calendar:
        'Les enregistrements sur un calendrier mensuel selon une date ; glissez un enregistrement vers un autre jour pour le modifier',
      kanban:
        'Les enregistrements en cartes, une colonne par choix ; glissez une carte pour la changer',
      related:
        'Liste les enregistrements d’une autre table liés à l’enregistrement sélectionné',
      table: 'Liste les enregistrements ; une ligne peut être sélectionnée',
      form: 'Ajoute un enregistrement',
      details: "Montre l'enregistrement sélectionné dans la table",
    },
  },
  tabs: {
    label: 'Onglets de la page',
    drag: "Faites glisser sur un autre onglet pour changer l'ordre",
    moveLeft: 'Déplacer cet onglet vers la gauche',
    moveRight: 'Déplacer cet onglet vers la droite',
    blockTab: 'Onglet',
    noTab: 'Sans onglet : visible sur tous',
    blockTabHint:
      'Les blocs du même onglet s’affichent ensemble sous celui-ci.',
    rename: 'Renommer cet onglet',
    add: 'Nouvel onglet',
    newName: 'Onglet {{number}}',
    empty: 'Cet onglet n’a pas encore de bloc.',
  },
  buttons: {
    title: 'Boutons',
    hint: "Chaque bouton remplit des champs de l'enregistrement affiché, comme son statut. Les règles de la table s'appliquent comme pour toute modification.",
    noFields:
      "La table n'a aucun champ à choix ou oui/non qu'un bouton puisse remplir.",
    label: 'Bouton {{index}}',
    buttonTitle: 'Titre du bouton {{index}}',
    titlePlaceholder: 'Par exemple Renvoyer au niveau 0',
    untitled: 'Bouton sans titre',
    color: 'Couleur de {{button}}',
    colors: {
      default: 'Par défaut',
      green: 'Vert',
      yellow: 'Jaune',
      red: 'Rouge',
    },
    remove: 'Retirer {{button}}',
    sets: 'Met {{field}} à',
    value: 'Valeur que {{button}} donne à {{field}}',
    removeField: '{{button}} ne remplit plus {{field}}',
    addField: 'Un autre champ que {{button}} remplit',
    addFieldOption: '+ Remplir un autre champ',
    add: 'Ajouter un bouton',
    untitledProblem: 'Donnez un titre à chaque bouton.',
  },
  designer: {
    wide: 'Pleine largeur',
    drag: 'Faire glisser le bloc {{kind}}',
    edit: 'Modifier la page',
    editOnPage: 'Modifier sur la page',
    editing: 'Modification de cette page',
    hint: 'Ce que vous voyez est ce que les utilisateurs verront après l’enregistrement.',
    addHere: 'Ajouter un bloc ici',
    chooseKind: 'Choisissez le type de bloc',
    chooseChart: 'Choisissez le type de graphique',
    backToKinds: 'Revenir aux types de bloc',
    full: 'Une page contient au plus 10 blocs.',
    configure: 'Configurer le bloc {{kind}}',
    configureShort: 'Configurer',
    blockInvalid: 'À corriger',
    settings: 'Réglages du bloc',
    settingsOf: 'Bloc {{kind}}',
    pickBlock: 'Cliquez sur un bloc pour le configurer.',
    descriptionPlaceholder: 'Sans description',
    relatedAfterSave:
      'Ce bloc affiche ses enregistrements une fois la page enregistrée.',
    formPreview:
      'Le formulaire n’ajoute rien pendant la modification de la page.',
    detailsSample:
      "Aperçu avec l'enregistrement {{id}}, le plus récent. Ouverte depuis une ligne de table, la page affiche l'enregistrement de cette ligne.",
    detailsNoRecord:
      "La table n'a pas encore d'enregistrement : les champs affichent leurs valeurs dès qu'il y en a un.",
  },
  openPages: {
    editInPlace: "Modification de l'enregistrement {{id}}",
    recordNotFound: "Cette adresse d'enregistrement n'est pas valide.",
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
  totals: {
    title: 'Totaux',
    hint: 'Affichés sous la colonne, sur tous les enregistrements de la liste avec sa recherche et ses conditions.',
    none: 'Aucun total',
    of: 'Total de {{field}}',
    all: 'Tous les groupes',
    kinds: {
      sum: 'Σ',
      avg: 'Moy.',
      min: 'Min.',
      max: 'Max.',
      count: 'Nb',
    },
    names: {
      sum: 'Somme',
      avg: 'Moyenne',
      min: 'Minimum',
      max: 'Maximum',
      count: 'Nombre de valeurs',
    },
  },
  rowColors: {
    title: 'Couleurs des lignes',
    hint: 'Colore les lignes dont l’enregistrement remplit toutes les conditions, par exemple en rouge tant que l’échéance est avant aujourd’hui. La première qui correspond l’emporte.',
    color: 'Couleur',
    remove: 'Retirer cette couleur',
    add: 'Ajouter une couleur de ligne',
  },
  conditions: {
    today: 'aujourd’hui',
    me: 'Moi (la personne connectée)',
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
    levels: {
      none: 'Non',
      own: 'Les siens seulement',
      all: 'Tous',
    },
    levelsHint:
      '«Les siens seulement» atteint les enregistrements que la personne a créés. Un enregistrement créé par une règle, ou avant que le constructeur garde son créateur, n’a pas de propriétaire.',
    fieldsTitle: 'Champs restreints',
    fieldsDescription:
      'Seuls les rôles cochés ici voient ou modifient ces champs, quoi qu’ils puissent faire avec la table.',
    field: 'Champ',
    droppedField: '{{name}} (champ supprimé)',
    title: 'Tables du constructeur',
    description:
      'Ce que ce rôle peut faire avec les enregistrements des tables créées dans le constructeur visuel. Construire des tables s’accorde à part, sous Constructeur visuel.',
    everyTable: 'Toutes les tables',
    everyTableHint: 'Y compris les tables créées plus tard.',
    droppedTable: '{{name}} (table supprimée)',
    table: 'Table',
  },
  export: {
    listFormatLeftOut:
      'La page {{page}} groupe les enregistrements, affiche des totaux ou colore des lignes dans {{blocks}} bloc(s) de tableau ; les pages exportées listent les enregistrements sans cela.',
    formulasLeftOut:
      'Les champs calculés de «{{table}}» ({{fields}}) sont exportés avec leurs valeurs, mais le code généré ne les calcule pas.',
    chartsLeftOut:
      'La page {{page}} affiche {{blocks}} bloc(s) graphique, que la page exportée laisse de côté.',
    calendarAsTable:
      'La page {{page}} affiche {{blocks}} bloc(s) calendrier, exporté(s) comme blocs tableau.',
    kanbanAsTable:
      'La page {{page}} affiche {{blocks}} bloc(s) kanban, exportés en blocs de table.',
    usersAsText:
      'Les champs utilisateur de «{{table}}» ({{fields}}) deviennent du texte contenant l’id de l’utilisateur ; le code généré ne vérifie pas l’utilisateur et ne le prévient pas.',
    documentsLeftOut:
      '{{documents}} document(s) imprimable(s) de ces tables ne sont pas exportés.',
    publicFormsLeftOut:
      '{{forms}} formulaire(s) public(s) de ces tables ne sont pas exportés.',
    restrictedLeftOut:
      'Certains champs de «{{table}}» ({{fields}}) sont restreints ; le code généré les montre à quiconque lit la table et ne garde pas d’historique.',
    behavioursLeftOut:
      'Certains champs de « {{table}} » ({{fields}}) n’autorisent que certains changements ou sont obligatoires sous condition ; le code généré ne le vérifie pas.',
    attachmentsLeftOut:
      'Les champs de pièces jointes de « {{table}} » ({{fields}}) et leurs fichiers ne sont pas exportés.',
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
    filterLeftOut:
      'La page « {{page}} » ne liste que certains enregistrements dans ses blocs tableau ; la page exportée les liste tous.',
    viewsLeftOut:
      'La page {{page}} a des vues enregistrées ({{views}}), une recherche et un tri par colonne, qui ne sont pas exportés.',
    relatedLeftOut:
      'La page {{page}} contient {{blocks}} bloc(s) d’enregistrements liés, qui ne sont pas exportés.',
  },
  comments: {
    title: 'Commentaires',
    new: 'Nouveau commentaire',
    placeholder:
      'Écrivez un commentaire… Utilisez Mentionner pour prévenir quelqu’un.',
    send: 'Commenter',
    failed: 'Le commentaire n’a pas pu être enregistré.',
    delete: 'Supprimer le commentaire',
    empty: 'Aucun commentaire pour l’instant.',
    loadFailed: 'Les commentaires n’ont pas pu être chargés.',
    earlier_one: 'Afficher {{count}} commentaire précédent',
    earlier_other: 'Afficher {{count}} commentaires précédents',
    mention: 'Mentionner',
    mentionSearch: 'Chercher une personne à mentionner',
    mentionChoose: '— Choisir qui mentionner —',
    mentionNone: '— Personne qui lit cette table —',
    mentionUnavailable: '— Impossible de lister les personnes —',
  },
  charts: {
    noField:
      "Ce graphique affiche un champ que vous ne voyez pas, ou qui n'existe plus.",
    recordCount: "Nombre d'enregistrements",
    type: 'Afficher comme',
    measure: 'Total',
    types: {
      number: 'Carte KPI',
      gauge: 'Jauge',
      bars: 'Barres',
      columns: 'Colonnes',
      line: 'Ligne',
      area: 'Aire',
      pie: 'Secteurs',
      donut: 'Anneau',
      funnel: 'Entonnoir',
      treemap: 'Treemap',
      waterfall: 'Cascade',
      heatmap: 'Carte de chaleur',
      table: 'Tableau',
      scatter: 'Nuage de points',
    },
    groupBy: 'Regrouper par',
    unavailable: 'Cette table n’a aucun champ utilisable par ce graphique.',
    linkedGroup: 'Via {{link}}',
    unreadable: 'Sans accès',
    bucket: 'Période',
    buckets: {
      day: 'Jour',
      month: 'Mois',
      quarter: 'Trimestre',
      year: 'Année',
    },
    seriesBy: 'Répartir par',
    rowsBy: 'Lignes par',
    noSeries: 'Ne pas répartir',
    goal: 'Objectif (facultatif)',
    gaugeGoal: 'Objectif, la fin de la jauge',
    ofGoal: '{{share}} de l’objectif de {{goal}}',
    xAxis: 'Axe horizontal',
    yAxis: 'Axe vertical',
    points: '{{x}} × {{y}} : {{shown}} sur {{total}} enregistrements',
    other: 'Autres',
    hiddenSeries: '{{hidden}} autres non affichés',
    quarter: 'T{{quarter}} {{year}}',
    rise: 'Hausse',
    fall: 'Baisse',
    sum: 'Total',
    totals: {
      sum: 'Somme de {{field}}',
      avg: 'Moyenne de {{field}}',
      min: '{{field}} minimum',
      max: '{{field}} maximum',
      count: 'Enregistrements avec {{field}}',
    },
  },
  calendar: {
    noField:
      "Ce calendrier place ses enregistrements selon un champ que vous ne voyez pas, ou qui n'existe plus.",
    previous: 'Mois précédent',
    next: 'Mois suivant',
    today: "Aujourd'hui",
    add: 'Ajouter un enregistrement le {{day}}',
    more_one:
      "{{count}} enregistrement de plus ce mois-ci n'est pas affiché ; restreignez le bloc par des conditions.",
    more_other:
      '{{count}} enregistrements de plus ce mois-ci ne sont pas affichés ; restreignez le bloc par des conditions.',
  },
  kanban: {
    noField:
      'Ce kanban regroupe par un champ que vous ne pouvez pas voir ou qui n’existe plus.',
    noValue: 'Sans valeur',
    more_one: '{{count}} carte de plus',
    more_other: '{{count}} cartes de plus',
    moveTo: 'Déplacer l’enregistrement {{id}} vers',
    moveToPlaceholder: 'Déplacer vers…',
  },
  templates: {
    title: "Modèles d'enregistrement",
    new: 'Nouveau modèle',
    description:
      "Valeurs avec lesquelles un nouvel enregistrement de cette table peut commencer, comme un ticket récurrent ou une commande type. Qui peut créer des enregistrements en choisit un dans le formulaire ; il ne remplit que les champs que la personne peut modifier, et l'enregistrement est vérifié comme d'habitude.",
    empty: 'Aucun modèle pour le moment.',
    edit: 'Modifier le modèle « {{title}} »',
    delete: 'Supprimer le modèle « {{title}} »',
    fieldsHint:
      "Cochez les champs que le modèle remplit. Les fichiers et les champs numérotés, calculés ou uniques ne peuvent pas faire partie d'un modèle.",
    fill: 'Remplir « {{field}} »',
    startFrom: "Partir d'un modèle",
    none: 'Aucun modèle',
  },
  batch: {
    select: "Sélectionner l'enregistrement {{id}}",
    selectPage: 'Sélectionner tous les enregistrements de cette page',
    selected_one: '{{count}} sélectionné',
    selected_other: '{{count}} sélectionnés',
    edit: 'Modifier la sélection',
    clear: 'Effacer la sélection',
    title_one: 'Modifier {{count}} enregistrement',
    title_other: 'Modifier {{count}} enregistrements',
    description:
      "Cochez les champs à modifier et remplissez-les ; les autres restent tels que chaque enregistrement les a. Chaque enregistrement est modifié comme s'il l'était seul, avec son historique et ses règles.",
    change: 'Modifier « {{field}} »',
    chooseField: 'Cochez au moins un champ à modifier.',
    noFields:
      'Aucun champ ne peut être modifié dans plusieurs enregistrements à la fois.',
    apply_one: 'Appliquer à {{count}} enregistrement',
    apply_other: 'Appliquer à {{count}} enregistrements',
    updated_one: '{{count}} enregistrement modifié.',
    updated_other: '{{count}} enregistrements modifiés.',
    failed_one: "{{count}} enregistrement n'a pas été modifié :",
    failed_other: "{{count}} enregistrements n'ont pas été modifiés :",
  },
  trash: {
    button: 'Corbeille',
    title: 'Corbeille de {{table}}',
    description:
      'Enregistrements supprimés, les plus récents d’abord. La restauration ramène un enregistrement avec ses valeurs, vérifiées par rapport à la table telle qu’elle est maintenant ; ses fichiers et commentaires ne reviennent pas.',
    empty: 'La corbeille est vide.',
    deletedBy: 'Supprimé par {{who}} · {{when}}',
    restore: 'Restaurer',
    newId:
      'Restauré comme enregistrement {{id}}, car un autre enregistrement a désormais son identifiant.',
  },
  history: {
    title: 'Historique',
    byRule: 'Règle «{{rule}}»',
    bySystem: 'Système',
    loadFailed: 'L’historique n’a pas pu être chargé.',
    empty: 'Aucune modification enregistrée pour l’instant.',
    events: {
      created: 'a créé l’enregistrement',
      updated: 'a modifié',
      deleted: 'a supprimé l’enregistrement',
      restored: 'a restauré l’enregistrement',
    },
    fromTo: '{{from}} → {{to}}',
    more_one: 'Afficher {{count}} modification de plus',
    more_other: 'Afficher {{count}} modifications de plus',
  },
  publicForms: {
    title: 'Formulaires publics',
    new: 'Nouveau formulaire public',
    description:
      'Des formulaires que chacun remplit sans se connecter, comme une demande d’assistance ou une inscription, qui ajoutent chacun un enregistrement à cette table. Partagez l’adresse ; le visiteur ne voit que le formulaire, jamais les enregistrements.',
    empty: 'Aucun formulaire public pour l’instant.',
    off: 'Fermé',
    usage_one:
      '{{count}} envoi au cours du dernier jour · au plus {{daily}} par jour et {{hourly}} par heure d’un même expéditeur',
    usage_other:
      '{{count}} envois au cours du dernier jour · au plus {{daily}} par jour et {{hourly}} par heure d’un même expéditeur',
    copy: 'Copier l’adresse de « {{title}} »',
    openForm: 'Ouvrir « {{title}} »',
    edit: 'Modifier le formulaire public « {{title}} »',
    delete: 'Supprimer le formulaire public « {{title}} »',
    guards:
      'Le navigateur résout un court défi avant l’envoi, à la place d’un captcha, et le formulaire refuse les expéditeurs au-delà de ses limites.',
    intro: 'Texte au-dessus des champs',
    fields: 'Champs à remplir',
    unreachable:
      'Aucun formulaire public ne peut ajouter d’enregistrement à cette table : elle exige des champs qu’un visiteur ne peut pas remplir ({{fields}}). Donnez-leur une valeur par défaut ou rendez-les facultatifs.',
    required: 'obligatoire',
    fieldsHint:
      'Un visiteur ne remplit que les champs texte, nombre, oui/non, date et choix non restreints. Les champs obligatoires sont toujours inclus.',
    message: 'Message après l’envoi',
    thanks: 'Merci ! Nous avons bien reçu votre envoi.',
    hourly: 'Envois par heure d’un même expéditeur',
    daily: 'Envois par jour au total',
    enabled: 'Accepter les envois',
    closed: 'Ce formulaire n’est pas disponible.',
    loading: 'Chargement du formulaire…',
    fillIn: 'Remplissez les champs signalés.',
    sending: 'Envoi…',
    send: 'Envoyer',
  },
  webhooks: {
    title: 'Webhooks',
    new: 'Nouveau webhook',
    description:
      'Envoyez les modifications des enregistrements de cette table à un autre système dès qu’elles ont lieu, comme un outil d’automatisation ou un canal de discussion. Chaque livraison est un POST JSON signé avec l’enregistrement complet, champs restreints compris.',
    empty: 'Aucun webhook pour l’instant.',
    off: 'Désactivé',
    ping: 'Envoyer un test à « {{title}} »',
    history: 'Dernières livraisons de « {{title}} »',
    edit: 'Modifier le webhook « {{title}} »',
    delete: 'Supprimer le webhook « {{title}} »',
    delivered: 'Livré ({{status}})',
    unreached: 'Non atteint',
    refused: 'Refusé ({{status}})',
    duration: '{{duration}} ms',
    noDeliveries: 'Rien n’a encore été envoyé.',
    safety:
      'Seules les adresses https de l’internet public sont acceptées, vérifiées à nouveau à chaque livraison. Une livraison attend 10 secondes au plus, ne suit aucune redirection et n’est pas réessayée.',
    url: 'Adresse',
    sends: 'Envoyer quand',
    enabled: 'Envoyer les modifications',
    secret: 'Clé de signature',
    copySecret: 'Copier la clé de signature',
    rotate: 'Nouvelle clé',
    signature:
      'Chaque livraison porte l’en-tête {{header}} : t={secondes},v1={HMAC-SHA256 de « secondes.corps » avec cette clé}. Vérifiez-le, ainsi que l’heure, avant de faire confiance à une livraison.',
    events: {
      created: 'Enregistrement créé',
      updated: 'Enregistrement modifié',
      deleted: 'Enregistrement supprimé',
      ping: 'Test',
    },
  },
  documents: {
    title: 'Documents',
    description:
      'Documents qu’un enregistrement de cette table imprime, comme un bon d’intervention ou un reçu, remplis avec ses valeurs. Qui lit un enregistrement peut l’imprimer et ne voit que les champs qu’il peut lire.',
    new: 'Nouveau document',
    edit: 'Modifier «{{title}}»',
    delete: 'Supprimer «{{title}}»',
    empty: 'Aucun document pour l’instant.',
    body: 'Texte',
    insert: 'Insérer',
    chooseField: 'Choisissez un champ…',
    today: 'Date du jour',
    syntax:
      'Écrivez {{field}} pour une valeur de l’enregistrement, # ou ## en début de ligne pour un titre, **mots** pour le gras et --- pour une ligne.',
    preview: 'Aperçu',
    print: 'Imprimer',
    printRecord: 'Imprimer l’enregistrement {{id}}',
    printTitle: 'Imprimer l’enregistrement {{id}}',
    document: 'Document',
  },
  external: externalFrFR,
  inspector: inspectorFrFR,
};

export default frFR;
