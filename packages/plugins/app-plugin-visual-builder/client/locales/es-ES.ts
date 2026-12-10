import type { VisualBuilderResource } from './en-US.js';

const esES: VisualBuilderResource = {
  nav: {
    pages: 'Páginas',
    visualBuilder: 'Constructor visual',
    visualBuilderDescription: 'Crea tablas, páginas y reglas sin código ni IA.',
  },
  access: {
    tableActions: {
      read: 'Ver',
      create: 'Crear',
      update: 'Editar',
      delete: 'Eliminar',
      readOwn: 'Ver los propios',
      updateOwn: 'Editar los propios',
      deleteOwn: 'Eliminar los propios',
    },
    fieldActions: {
      read: 'Ver',
      update: 'Editar',
    },
    section: 'Constructor visual',
    settings: {
      studio: 'Constructor visual',
    },
    actions: {
      use: 'Usar',
      manage: 'Gestionar tablas',
    },
  },
  page: {
    title: 'Constructor visual',
    description:
      'Construye sistemas desde la interfaz, sin código y sin IA. El asistente de IA sigue siendo la forma predeterminada de construir; el constructor visual es para los equipos que no tienen acceso a la IA.',
    restricted:
      'Solo ven esta página las personas a las que un administrador concedió «Constructor visual · Usar». Concédelo al equipo de sistemas de TI y a los usuarios técnicos que diseñan sistemas, nunca a todos los miembros.',
    loading: 'Cargando…',
    loadFailed: 'No se pudieron cargar tus permisos.',
  },
  permissions: {
    title: 'Tus permisos',
    use: 'Usar',
    useGranted: 'Puedes abrir el constructor visual.',
    manage: 'Gestionar tablas',
    manageGranted:
      'Puedes crear, cambiar y eliminar las tablas del constructor.',
    manageMissing:
      'Puedes ver las tablas del constructor, pero no cambiarlas. Pide a un administrador «Constructor visual · Gestionar tablas».',
  },
  tables: {
    title: 'Tablas del constructor',
    empty: 'Aún no hay tablas',
    emptyDescription:
      'Las tablas creadas en el constructor visual aparecerán aquí. Se guardan aparte de las tablas que define el código de la aplicación.',
    tableTitle: 'Título',
    tableName: 'Nombre',
    description: 'Descripción',
    new: 'Nueva tabla',
    loadFailed: 'No se pudieron cargar las tablas.',
  },
  table: {
    linksTo: 'Vincula con {{table}}',
    tabs: {
      documents: 'Documentos',
      webhooks: 'Webhooks',
      forms: 'Formularios públicos',
      templates: 'Plantillas',
      fields: 'Campos',
      records: 'Registros',
    },
    systemTitles: {
      id: 'ID',
      createdAt: 'Creado el',
      updatedAt: 'Modificado el',
    },
    physical: 'tabla {{tableName}} de la base de datos',
    edit: 'Editar',
    drop: 'Eliminar tabla',
    fields: 'Campos',
    addField: 'Añadir campo',
    system: 'Automático',
    actions: 'Acciones',
    editField: 'Editar {{title}}',
    dropField: 'Eliminar {{title}}',
    renameField: 'Renombrar {{title}}',
    loadFailed: 'No se pudo cargar esta tabla. Puede que se haya eliminado.',
  },
  fields: {
    restricted: 'Campo restringido',
    restrictedHint:
      'Solo los roles a los que se conceda en Roles y permisos › Tablas del constructor ven o cambian este campo.',
    attachmentHint:
      'Guarda archivos; nunca es obligatorio. Los archivos se envían al guardar el registro.',
    indexed: 'Búsqueda rápida',
    indexedHint:
      'Mantiene un índice para que filtrar y ordenar por este campo siga siendo rápido en tablas grandes.',
    unique: 'Valor único',
    target: 'Vincula con',
    chooseTarget: '— Elige una tabla —',
    targetHint:
      'Cada registro elige un registro de esa tabla, mostrado por su primer campo de texto corto.',
    new: 'Campo nuevo',
    title: 'Título',
    kind: 'Tipo',
    name: 'Nombre',
    nameHint:
      'Empieza por una letra minúscula; solo letras y dígitos. No se puede cambiar después.',
    required: 'Obligatorio',
    optionalWhenAdded:
      'Un campo añadido a una tabla existente es opcional, porque los registros que ya tiene no tienen valor para él.',
    remove: 'Quitar campo',
    choices: 'Opciones',
    choicesHint:
      'Una opción por línea. Se pueden añadir opciones más tarde, pero nunca quitarlas.',
  },
  kinds: {
    user: 'Usuario (responsable)',
    link: 'Vínculo con tabla',
    text: 'Texto corto',
    longText: 'Texto largo',
    integer: 'Número entero',
    decimal: 'Número decimal',
    boolean: 'Sí / no',
    date: 'Fecha',
    datetime: 'Fecha y hora',
    choice: 'Opción',
    attachment: 'Adjuntos (archivos)',
  },
  create: {
    title: 'Nueva tabla',
    description:
      'La tabla se crea en la base de datos en cuanto confirmes. Puedes añadir campos más tarde.',
    fields: 'Campos',
    systemFields:
      'Cada tabla recibe también un id, una fecha de creación y una de modificación, que se rellenan solas.',
    addField: 'Añadir otro campo',
    submit: 'Crear tabla',
  },
  addField: {
    title: 'Añadir un campo a {{table}}',
    submit: 'Añadir campo',
  },
  rename: {
    title: 'Renombrar el campo «{{title}}»',
    description:
      'Cambia el nombre interno del campo. Sus valores se conservan, y las páginas, reglas y documentos del constructor que lo usan pasan al nombre nuevo.',
    current: 'Nombre actual:',
    name: 'Nombre nuevo',
    warning:
      'Solo para desarrollo y pruebas. En un sistema en uso, cree un campo nuevo y traslade los datos.',
    save: 'Renombrar',
    done: 'El campo ahora se llama {{name}}.',
    updated:
      'También actualizados: {{pages}} páginas, {{rules}} reglas, {{documents}} documentos, {{forms}} formularios públicos, {{templates}} plantillas, {{behaviours}} ajustes de campo, {{history}} entradas de historial y {{files}} archivos.',
    notUpdated: 'Sigue usando el nombre anterior, cámbielo a mano:',
    leftovers: {
      restrictedGrants:
        'Los permisos de los roles sobre este campo restringido: vuelva a concederlos.',
      outsideBuilder:
        'Todo lo que está fuera del constructor: integraciones por API, archivos CSV guardados para importar, sistemas exportados antes.',
    },
    close: 'Cerrar',
  },
  edit: {
    title: 'Editar {{title}}',
    choicesKept:
      'Mantén todas las opciones existentes; solo puedes añadir nuevas.',
  },
  drop: {
    tableTitle: '¿Eliminar la tabla {{title}}?',
    fieldTitle: '¿Eliminar el campo {{title}}?',
    tableWarning:
      'La tabla y todos sus registros se eliminan de la base de datos. No se puede deshacer.',
    fieldWarning:
      'El campo y su valor en cada registro se eliminan de la base de datos. No se puede deshacer.',
    records_one: '{{count}} registro perderá estos datos.',
    records_other: '{{count}} registros perderán estos datos.',
    records_many: '{{count}} registros perderán estos datos.',
    typeName: 'Escribe {{name}} para confirmar',
    confirm: 'Eliminar definitivamente',
  },
  empty: {
    button: 'Vaciar tabla',
    title: '¿Vaciar la tabla {{title}}?',
    warning:
      'Todos los registros de la tabla se eliminan de la base de datos, con su historial y sus archivos. La tabla, sus campos, páginas, reglas y documentos se mantienen. No se puede deshacer.',
    records_one: 'Se eliminará {{count}} registro.',
    records_other: 'Se eliminarán {{count}} registros.',
    records_many: 'Se eliminarán {{count}} registros.',
    restartsIds: 'El próximo registro vuelve a tener el id 1.',
    keepsIds:
      'En esta base de datos los ids no se reinician: el próximo registro sigue contando desde el último id.',
    linked:
      'Registros de otras tablas están vinculados a estos, así que la tabla no se puede vaciar:',
    linkedItem: '{{table}} · {{field}}: {{n}}',
    linkedHint:
      'Vacía antes esas tablas, o borra esos campos en sus registros.',
    confirm: 'Vaciar definitivamente',
    done_one: '{{count}} registro eliminado.',
    done_other: '{{count}} registros eliminados.',
    done_many: '{{count}} registros eliminados.',
    idsRestarted: 'El próximo registro tendrá el id 1.',
    idsKept: 'Los ids siguen contando desde el último.',
  },
  preview: {
    open: 'Ver en dispositivos',
    title: 'Ver en otros dispositivos',
    description:
      'La página tal como está guardada, en un marco tan ancho como la pantalla elegida.',
    unsaved:
      'Muestra la página tal como se guardó por última vez: guarda para ver los cambios que estás haciendo.',
    device: 'Pantalla',
    devices: {
      phone: 'Móvil',
      tablet: 'Tableta',
      desktop: 'Ordenador',
    },
    reload: 'Recargar',
    frame: 'La página en {{device}}',
  },
  limits: {
    title: 'Límites',
    minLength: 'Al menos (caracteres)',
    maxLength: 'Como máximo (caracteres)',
    min: 'Mínimo',
    max: 'Máximo',
    firstDay: 'Día más temprano',
    lastDay: 'Día más tardío',
    today: 'Hoy',
    hint: 'Se comprueba cada vez que se escribe el campo, en formularios, la API y la importación CSV. Los registros guardados antes conservan sus valores hasta entonces.',
    invalid:
      'Revisa los límites: cada extremo debe ser un valor válido, caracteres enteros desde 1 para un texto, y el mínimo no mayor que el máximo.',
    breach: {
      tooShort: 'Al menos {{bound}} caracteres.',
      tooLong: 'Como máximo {{bound}} caracteres.',
      below: 'Debe ser {{bound}} o más.',
      above: 'Debe ser {{bound}} o menos.',
      before: 'Debe ser el {{bound}} o después.',
      after: 'Debe ser el {{bound}} o antes.',
    },
  },
  discard: {
    question: '¿Descartar los cambios?',
    description:
      'Lo que cambiaste en esta ventana no se ha guardado y se perderá.',
    keepEditing: 'Seguir editando',
    confirm: 'Descartar',
  },
  actions: {
    cancel: 'Cancelar',
    save: 'Guardar',
    close: 'Cerrar',
  },
  errors: {
    TEMPLATE_EXISTS: 'Ya existe una plantilla con este nombre.',
    TEMPLATE_NOT_FOUND: 'La plantilla ya no existe.',
    BATCH_UNIQUE_FIELD:
      'Un campo único no puede tomar el mismo valor en varios registros.',
    FIELD_IN_FORMULA:
      'Otros campos calculados leen este campo: cambia primero sus fórmulas.',
    TABLE_RECORDS_LINKED:
      'Registros de otras tablas están vinculados a los de esta. Vacía antes esas tablas, o borra esos campos en sus registros.',
    DOCUMENT_EXISTS: 'Ya existe un documento con este nombre.',
    WEBHOOK_EXISTS: 'Ya existe un webhook con este nombre.',
    WEBHOOK_NOT_FOUND: 'El webhook ya no existe.',
    DOCUMENT_NOT_FOUND: 'El documento ya no existe.',
    FORM_EXISTS: 'Ya existe un formulario público con este nombre.',
    FORM_NOT_FOUND: 'El formulario ya no existe o está cerrado.',
    CHALLENGE_FAILED: 'No se pudo verificar el formulario. Envíalo de nuevo.',
    TOO_MANY_SUBMISSIONS:
      'Este formulario ha recibido demasiados envíos. Inténtalo más tarde.',
    SUBMISSION_TOO_LARGE: 'El formulario es demasiado grande para enviarlo.',
    NOT_RECORD_OWNER: 'Solo puedes cambiar los registros que creaste.',
    FIELD_NOT_CHANGEABLE: 'No puedes cambiar este campo.',
    FILE_TOO_LARGE: 'El archivo supera lo que permite el almacenamiento.',
    FILES_UNAVAILABLE:
      'Esta aplicación no guarda archivos. Pide a un administrador que configure el almacenamiento de archivos.',
    TOO_MANY_FILES: 'Este campo ya tiene el máximo de archivos (20).',
    INVALID_FILE: 'No se pudo leer el archivo. Vuelve a elegirlo.',
    FILE_NOT_FOUND: 'Este archivo ya no existe.',
    EXPORT_TOO_LARGE:
      'Más de 50.000 registros cumplen la lista. Restrínjala con una búsqueda o condición antes de exportar.',
    NOT_IN_TRASH: 'Este registro ya no está en la papelera.',
    TRASH_NOT_ALLOWED:
      'Solo quien lee todos los registros de esta tabla ve su papelera.',
    IMPORT_TOO_LARGE:
      'El archivo es demasiado grande para importar (20 MB como máximo).',
    LINK_TARGET_NOT_EXPORTED:
      'Exporta también las tablas con las que se vinculan estos campos.',
    TABLE_LINKED:
      'Otras tablas se vinculan con esta. Elimina antes sus campos de vínculo.',
    RECORD_LINKED:
      'Otros registros están vinculados a este, así que no se puede eliminar.',
    VALUES_NOT_UNIQUE:
      'Algunos registros ya repiten un valor, así que el campo no puede ser único.',
    PAGE_EXISTS: 'Ya existe una página con este nombre.',
    PAGE_NOT_FOUND: 'Esta página ya no existe.',
    RULE_EXISTS: 'Ya existe una regla con este nombre.',
    RULE_NOT_FOUND: 'Esta regla ya no existe.',
    RECORD_NOT_FOUND: 'Este registro ya no existe.',
    TABLE_EXISTS: 'Ya existe una tabla con este nombre.',
    FIELD_EXISTS: 'Esta tabla ya tiene un campo con este nombre.',
    FIELD_RENAME_DISABLED:
      'Renombrar campos está desactivado en esta aplicación. Solo se permite en desarrollo o pruebas, con visualBuilder.allowFieldRename en config.yml.',
    UNRESTRICTED_REQUIRED: 'Solo el administrador root puede renombrar campos.',
    CHOICES_REMOVED:
      'Las opciones existentes no se pueden quitar, porque los registros pueden usarlas.',
    CONFIRMATION_REQUIRED: 'Escribe el nombre exacto para confirmar.',
    INVALID_INPUT:
      'Algunos valores no son válidos. Revisa los nombres, títulos y opciones.',
    AUTHORIZATION_DENIED: 'No tienes «Constructor visual · Gestionar tablas».',
    unknown: 'Algo salió mal. Inténtalo de nuevo.',
    server: 'El servidor falló de forma inesperada (HTTP {{status}}).',
    requestId:
      'Da a un administrador este código, que localiza la causa en el registro del servidor: {{requestId}}.',
    noResponse: 'El servidor no respondió. Comprueba la conexión.',
    violations: {
      limits:
        'Los límites no encajan con el campo: números enteros de caracteres para un texto, números para un número, días u hoy para una fecha, y el mínimo no mayor que el máximo. Los campos numerados y calculados no tienen.',
      url: 'La dirección debe empezar por https:// y llegar a internet pública: una dirección del propio servidor, de metadatos de la nube o de una red privada no recibe webhooks salvo que la aplicación lo permita.',
      formula:
        'Una fórmula debe leer campos que este puede usar, llamar funciones conocidas con los valores correctos y dar lo que guarda el campo; no puede leerse a sí misma, y los campos calculados no pueden leerse en círculo. Un campo obligatorio o único no se calcula.',
      sequence:
        'La numeración solo funciona en un campo de texto único, con un prefijo de hasta 20 letras, dígitos, espacios o - / . _ # y de 1 a 10 dígitos; no admite formato ni valor predeterminado.',
      defaultValue:
        'El valor predeterminado no encaja con el campo: revise su tipo, formato y opciones. Los campos únicos y de enlace no lo admiten.',
      format: 'Solo un campo de texto admite formato.',
      requiredWhen:
        '«Obligatorio solo cuando otro campo tenga un valor» solo sirve para un campo que no es siempre obligatorio y que guarda un valor.',
      requiredWhenField:
        'Elige para la condición otro campo de esta tabla: texto, opción, número, sí o no, o fecha.',
      requiredWhenEquals:
        'El valor de la condición no encaja con el campo que compara: elige una de sus opciones o un valor válido.',
      transitions: 'Los estados nombran una opción que el campo no tiene.',
      choices: 'Solo un campo de opciones tiene opciones.',
      indexed: 'Este campo no admite índice.',
    },
  },
  files: {
    usage: 'Adjuntos del constructor visual',
    count_one: '{{count}} archivo',
    count_other: '{{count}} archivos',
    download: 'Descargar {{name}}',
    remove: 'Quitar {{name}}',
    openFailed: 'No se pudo abrir el archivo.',
    add: 'Añadir archivos',
    uploading: 'Enviando archivos…',
    afterSave: 'Se envían al guardar.',
    notAllStored:
      'El registro {{id}} se guardó, pero algunos archivos no. Vuelve a añadirlos aquí.',
  },
  exportCsv: {
    button: 'Exportar CSV',
    busy: 'Exportando…',
  },
  import: {
    button: 'Importar CSV',
    title: 'Importar en {{table}}',
    description:
      'Añade un registro por cada fila de un archivo CSV cuya primera fila nombra los campos, hasta {{max}} filas. Se añaden todas las filas o ninguna.',
    choose: 'Elegir archivo CSV',
    chooseAnother: 'Elegir otro archivo',
    template: 'Descargar plantilla',
    formats:
      'Las columnas se asocian a los campos por su título. Fechas como 31/12/2026, números como 1.234,56, sí o no como sí/no, y un vínculo por el nombre del registro.',
    checking: 'Comprobando el archivo…',
    importing: 'Importando…',
    done_one: '{{count}} registro importado.',
    done_other: '{{count}} registros importados.',
    rows_one: 'El archivo tiene {{count}} fila.',
    rows_other: 'El archivo tiene {{count}} filas.',
    columns: 'Columnas',
    ignored: 'ignorada',
    problemsTitle_one: '{{count}} celda no se puede importar',
    problemsTitle_other: '{{count}} celdas no se pueden importar',
    line: 'Línea',
    field: 'Campo',
    value: 'Valor',
    problem: 'Problema',
    moreProblems_one: 'Y {{count}} más.',
    moreProblems_other: 'Y {{count}} más.',
    fixAndRetry: 'No se importó nada. Corrige el archivo y vuelve a elegirlo.',
    close: 'Cerrar',
    submit_one: 'Importar {{count}} registro',
    submit_other: 'Importar {{count}} registros',
    replace: 'Vaciar la tabla antes de importar',
    replaceHint:
      'Elimina los registros que tiene, con su historial y sus archivos, e importa el archivo en su lugar, para que los ids empiecen de nuevo en 1. Si el archivo tiene algún problema, no se elimina nada.',
    submitReplace_one: 'Vaciar e importar {{count}} registro',
    submitReplace_other: 'Vaciar e importar {{count}} registros',
    submitReplace_many: 'Vaciar e importar {{count}} registros',
    problems: {
      limit: 'Fuera de los límites del campo.',
      userNotFound: 'Ningún usuario tiene este nombre, usuario o correo.',
      userAmbiguous:
        'Más de un usuario tiene este nombre; usa su usuario o correo.',
      format: 'No sigue el formato del campo.',
      missingColumn: 'El archivo no tiene columna para este campo obligatorio.',
      columnNameMismatch:
        'Esta columna tiene un nombre distinto al de este campo y se ignoraría; cámbiele el nombre al del campo o quítela.',
      required: 'El valor es obligatorio.',
      invalid: 'Se esperaba {{expected}}.',
      tooLong: 'Demasiado largo para este campo.',
      unknownChoice: 'No es una de las opciones del campo.',
      linkNotFound: 'Ningún registro de la tabla vinculada tiene este nombre.',
      linkAmbiguous:
        'Más de un registro de la tabla vinculada tiene este nombre; usa #id.',
      repeatedInFile: 'Repite el valor de otra fila; este campo es único.',
      alreadyExists: 'Otro registro ya tiene este valor; este campo es único.',
    },
    expected: {
      user: 'el nombre, usuario o correo de un usuario',
      text: 'texto',
      longText: 'texto',
      integer: 'un número entero',
      decimal: 'un número, como 1.234,56',
      boolean: 'sí o no',
      date: 'una fecha, como 31/12/2026',
      datetime: 'fecha y hora, como 31/12/2026 14:30',
      choice: 'una de las opciones',
      link: 'el nombre de un registro',
      attachment: 'nada',
    },
  },
  records: {
    someone: 'Alguien',
    personSearch: 'Buscar personas para {{field}}',
    personSearchPlaceholder: 'Nombre, usuario o correo…',
    peopleUnavailable: '— Tu rol no puede elegir personas —',
    nobody: '— Nadie —',
    search: 'Buscar registros',
    searchPlaceholder: 'Buscar…',
    sortBy: 'Ordenar por {{field}}',
    linkSearch: 'Buscar {{field}}',
    linkSearchPlaceholder: 'Buscar…',
    linkUnavailable: '— Tu rol no puede ver esa tabla —',
    none: '— Ninguno —',
    editTitle: 'Editar el registro {{id}}',
    newTitle: 'Nuevo registro en {{table}}',
    invalid: 'Revisa estos campos: {{fields}}.',
    deleteTitle: 'Eliminar el registro {{id}}',
    deleteWarning:
      'El registro va a la papelera, desde donde quien lee todos los registros de la tabla puede restaurarlo. Sus archivos y comentarios se eliminan.',
    delete: 'Eliminar',
    yes: 'Sí',
    no: 'No',
    noAccess: 'Tu rol no puede ver estos registros',
    noAccessDescription:
      'Construir una tabla no da acceso a sus datos. Un administrador lo concede tabla por tabla en Roles y permisos › un rol › Tablas del constructor.',
    loadFailed: 'No se pudieron cargar los registros.',
    count_one: '{{count}} registro',
    count_other: '{{count}} registros',
    count_many: '{{count}} registros',
    new: 'Nuevo registro',
    empty: 'Todavía no hay registros.',
    previous: 'Anterior',
    next: 'Siguiente',
    page: 'Página {{page}} de {{pages}}',
  },
  pages: {
    heading: 'Páginas',
    new: 'Nueva página',
    empty: 'Aún no hay páginas',
    emptyDescription:
      'Una página muestra una tabla a quienes usan el sistema mediante bloques: una tabla de registros, un formulario y los detalles de un registro.',
    loadFailed: 'No se pudieron cargar las páginas.',
    createTitle: 'Nueva página',
    createDescription:
      'Elige la tabla que muestra la página. Empieza con los registros de la tabla y un formulario para añadir uno; luego ajusta sus bloques.',
    pageTitle: 'Título',
    pageName: 'Nombre',
    nameHint: 'En camel case, se usa en la dirección de la página; no cambia.',
    table: 'Tabla',
    chooseTable: 'Elige una tabla',
    noTables: 'Crea primero una tabla: cada página muestra una.',
    create: 'Crear página',
    showsTable: 'muestra {{table}}',
    open: 'Abrir página',
    delete: 'Eliminar página',
    deleteTitle: '¿Eliminar la página {{title}}?',
    deleteWarning:
      'La página desaparece para todos. Su tabla y sus registros siguen igual.',
    saved: 'Página guardada.',
    tableMissing:
      'La tabla que muestra esta página ya no existe. Elimina la página o vuelve a crear la tabla.',
  },
  behaviour: {
    formula: 'Campo calculado',
    formulaOn: 'Calcular este campo con una fórmula',
    formulaExpression: 'Fórmula',
    formulaFields: 'Campos que la fórmula puede leer',
    formulaInvalid: 'La fórmula no se puede usar:',
    formulaValid: 'La fórmula da {{type}}.',
    formulaHelp: 'Qué puede usar una fórmula',
    formulaSyntax:
      '{campo} lee un campo; números, "texto", TRUE y FALSE; + - * /, & une textos, = <> < <= > >= comparan; por ejemplo IF({urgente}, "Alta", "Normal") o DAYS({cerradoEl}, {abiertoEl}).',
    formulaHint:
      'El valor se calcula cada vez que se guarda un registro, y para todos los registros en cuanto se guarda la fórmula; nadie lo escribe. No hay TODAY(): un valor guardado quedaría desactualizado.',
    formulaTypes: {
      number: 'número',
      text: 'texto',
      boolean: 'sí o no',
      date: 'fecha',
    },
    sequence: 'Numeración automática',
    sequenceOn: 'Numerar automáticamente los registros nuevos (protocolo)',
    sequencePrefix: 'Prefijo',
    sequenceDigits: 'Dígitos',
    sequenceYearly: 'Empezar de nuevo en 1 cada año, con el año en el número',
    sequenceExample: 'El primer número será así:',
    sequenceHint:
      'Cada registro nuevo recibe el siguiente número al guardarse; nadie lo escribe ni lo cambia. Se saltan los números que ya tienen los registros y ningún número se repite. Vaciar la tabla vuelve a empezar en 1.',
    defaultValue: 'Valor predeterminado',
    defaultOn: 'Rellenar los registros nuevos con un valor',
    default_today: 'El día en que se crea el registro',
    default_now: 'El momento en que se crea el registro',
    defaultFixed: 'Un valor fijo',
    defaultHint:
      'Rellena el campo de cada registro nuevo creado sin él, en formularios, la API, la importación CSV y las reglas. Los registros guardados conservan sus valores.',
    format: 'Formato',
    formatAny: 'Cualquier texto',
    formatHint:
      'Los valores deben escribirse en este formato. Los registros ya guardados conservan sus valores hasta que se cambie el campo.',
    formats: {
      email: 'Correo electrónico',
      phone: 'Teléfono',
      url: 'Dirección web (http o https)',
      cpf: 'CPF',
      cnpj: 'CNPJ',
      cpfCnpj: 'CPF o CNPJ',
      cep: 'CEP',
    },
    formatInvalid: {
      email: 'Correo electrónico no válido.',
      phone: 'Teléfono no válido: de 8 a 15 dígitos.',
      url: 'Dirección web no válida: empiece por http:// o https://.',
      cpf: 'CPF no válido.',
      cnpj: 'CNPJ no válido.',
      cpfCnpj: 'CPF o CNPJ no válido.',
      cep: 'CEP no válido: use 00000-000.',
    },
    states: 'Estados',
    limitChanges: 'Limitar los cambios entre opciones',
    statesHint:
      'Marca a qué opciones puede cambiar un registro desde cada una. Una opción sin nada marcado es final: el registro que la tiene se queda con ella. Un registro nuevo puede empezar con cualquier opción.',
    from: 'De → a',
    final: 'final',
    allow: 'Permitir de {{from}} a {{to}}',
    requiredWhen: 'Obligatorio a veces',
    onlyWhen: 'Obligatorio solo cuando otro campo tenga un valor',
  },
  ruleActions: {
    setHintScheduled:
      'Se guarda en cada registro sobre el que actúa la regla, sin disparar otras reglas.',
    addEmail: 'Enviar correo',
    email: 'Enviar un correo',
    emailTo: 'Para',
    emailInvalid: 'No son direcciones de correo: {{addresses}}',
    emailFields: 'Y las direcciones de los campos:',
    emailSubject: 'Asunto',
    emailBody: 'Texto',
    emailHint:
      'Se envía una vez guardado el cambio, por el canal de correo de los ajustes de notificación. Escribe {{example}} para mostrar un valor del registro.',
    title: 'Acciones',
    hint: 'Lo que la regla hace en los registros además de avisar.',
    addSet: 'Rellenar un campo',
    addCreate: 'Añadir un registro',
    addUpdate: 'Cambiar el registro vinculado',
    update: 'Cambiar el registro vinculado',
    via: 'A través del vínculo',
    chooseLink: 'Elige un campo de vínculo…',
    updateHint:
      'Se cambia una vez guardado el cambio, como lo cambiaría una persona: debe seguir cumpliendo los requisitos y estados de su tabla, y no activa reglas propias.',
    set: 'Rellenar un campo del registro',
    create: 'Añadir un registro a una tabla',
    field: 'Campo que rellenar',
    table: 'Tabla',
    remove: 'Quitar acción',
    sourceOf: 'De dónde toma {{field}} su valor',
    valueOf: 'Valor de {{field}}',
    templatePlaceholder: 'Texto, con campos como {{example}}',
    setHint:
      'Se rellena en el mismo cambio, antes de comprobar y guardar el registro.',
    createHint:
      'Se añade una vez guardado el cambio. El nuevo registro no dispara reglas.',
    deletedHint:
      'Un registro eliminado no tiene campos que rellenar; quita esta acción o elige otro evento.',
    sources: {
      value: 'Un valor',
      template: 'Texto con campos',
      field: 'El valor de un campo',
      now: 'El momento en que salta la regla',
      record: 'El registro que disparó la regla',
      skip: 'Dejar vacío',
      keep: 'Dejar como está',
    },
  },
  rules: {
    placeholders: {
      noField:
        '{{placeholder}}: «{{table}}» no tiene ningún campo llamado “{{field}}”. Escriba el nombre del campo, no su título.',
      noLink:
        '{{placeholder}}: «{{table}}» no tiene ningún campo de enlace llamado “{{field}}”. Antes del punto, escriba el nombre de un campo de enlace, no su título.',
      noLinkedField:
        '{{placeholder}}: «{{table}}», a la que enlaza «{{link}}», no tiene ningún campo llamado “{{field}}”. Escriba el nombre del campo, no su título.',
    },
    where: {
      line: '{{where}}: {{description}}',
      action: 'Acción {{number}} ({{kind}})',
      actionField: 'Acción {{number}} ({{kind}}), campo «{{field}}»',
      condition: 'Condición',
      schedule: 'Horario',
      recipients: 'Quién recibe el aviso',
      message: 'Mensaje',
      page: 'Página que se abre',
      other: '{{path}}',
    },
    notify: 'Avisar a personas',
    heading: 'Reglas',
    new: 'Nueva regla',
    empty: 'Aún no hay reglas',
    emptyDescription:
      'Una regla avisa a personas cuando se crea, cambia o elimina un registro de una tabla, por ejemplo «cuando se apruebe una solicitud, avisa al equipo de préstamos».',
    loadFailed: 'No se pudieron cargar las reglas.',
    createTitle: 'Nueva regla',
    editTitle: 'Editar la regla {{title}}',
    createDescription:
      'Solo lo reciben quienes pueden ver los registros de la tabla, y nunca quien hizo el cambio. Cada persona elige push y correo para las reglas en sus preferencias de notificación.',
    ruleTitle: 'Título',
    ruleName: 'Nombre',
    when: 'Cuándo',
    table: 'Tabla',
    event: 'Un registro se ha',
    events: {
      created: 'creado',
      updated: 'cambiado',
      deleted: 'eliminado',
      scheduled: 'revisado en horarios programados',
    },
    summary: {
      created: 'Cuando se crea un registro de {{table}}',
      updated: 'Cuando cambia un registro de {{table}}',
      deleted: 'Cuando se elimina un registro de {{table}}',
      scheduled: 'En horarios programados, para los registros de {{table}}',
    },
    onlyWhen: 'Solo cuando un campo tenga un valor',
    conditionField: 'Campo',
    chooseField: 'Elige un campo',
    conditionValue: 'Valor',
    becomesHint:
      'Un cambio avisa cuando el registro pasa a tener este valor, no en cada cambio posterior mientras lo mantiene.',
    recipients: 'Avisar',
    recipientsHint:
      'Un rol llega a todas las personas a las que está asignado. Quien no puede ver los registros de la tabla queda fuera.',
    roles: 'Roles',
    people: 'Personas',
    searchPeople: 'Buscar personas por nombre o correo',
    noPeople: 'Nadie coincide.',
    removePerson: 'Quitar a {{name}}',
    message: 'Mensaje',
    messageHint:
      'Escribe {{example}} para mostrar un valor del registro, o pulsa un campo abajo para añadirlo.',
    messageTitle: 'Título de la notificación',
    messageBody: 'Texto (opcional)',
    insertField: 'Añadir un campo:',
    page: 'Página que abre la notificación',
    noPage: 'Ninguna página',
    enabled: 'Regla activada',
    off: 'Desactivada',
    create: 'Crear regla',
    save: 'Guardar regla',
    delete: 'Eliminar regla',
    confirmDelete: 'Eliminar definitivamente',
    deleteWarning:
      'La regla se elimina y no avisa a nadie más. Pulsa de nuevo para confirmar.',
  },
  schedule: {
    every: 'Repetir',
    weekday: 'El día',
    day: 'Día del mes',
    minute: 'Minutos tras la hora',
    at: 'A las',
    timezone: 'Horas en {{timezone}}.',
    next: 'Próxima ejecución: {{at}}.',
    last: 'Última ejecución: {{at}}.',
    dated: 'Solo registros cuya fecha…',
    dateField: 'Fecha',
    dateIs: 'Está',
    days: 'Días',
    hint: 'Cada ejecución actúa sobre todos los registros que cumplen las condiciones, como máximo 500, y empieza hasta 5 minutos después de la hora.',
    runNow: 'Ejecutar ahora',
    runNowHint: 'Ejecuta la regla una vez ahora, sin cambiar su programación.',
    ran_one: 'Ejecutada en {{count}} registro.',
    ran_other: 'Ejecutada en {{count}} registros.',
    periods: {
      hour: 'Cada hora',
      day: 'Cada día',
      week: 'Cada semana',
      month: 'Cada mes',
    },
    relations: {
      olderThan: 'pasó hace más de',
      within: 'vence en los próximos',
    },
    dateHints: {
      olderThan:
        'Por ejemplo: abierto hace más de 2 días. Con 0, toda fecha que ya pasó.',
      within: 'Por ejemplo: vence en los próximos 3 días, hoy incluido.',
    },
  },
  ruleKind: {
    mentionName: 'Mencionado en un comentario',
    mentionTrigger:
      'Un comentario en un registro de una tabla del constructor menciona a una persona con @.',
    mentionRecipients:
      'Las personas mencionadas que pueden ver la tabla; nunca su autor.',
    mentionBusinessRule:
      'Se envía una vez por comentario, citando sus primeros 200 caracteres.',
    mentionLanguagePolicy:
      'En el idioma de la persona, inglés o portugués; el comentario se cita tal como se escribió.',
    assignmentName: 'Registro asignado a ti',
    assignmentTrigger:
      'Un cambio pone a una persona en un campo de usuario de un registro de una tabla del constructor, como el responsable de una incidencia.',
    assignmentRecipients:
      'La persona que pasa a tener el campo, si puede ver la tabla; nunca quien hizo el cambio.',
    assignmentBusinessRule:
      'Se envía una vez cada vez que el campo pasa a tener a otra persona.',
    assignmentLanguagePolicy:
      'En el idioma de la persona, inglés o portugués; la tabla y el campo conservan sus títulos.',
    contributor: 'Constructor visual',
    category: 'Reglas',
    name: 'Regla',
    trigger:
      'Se activa una regla del constructor visual: se crea, cambia o elimina un registro de su tabla y cumple su condición.',
    recipients:
      'Los roles y las personas que nombra la regla y pueden ver la tabla; nunca quien hizo el cambio.',
    businessRule:
      'Se envía una vez por cambio. Una regla de cambio con condición se activa cuando el registro pasa a cumplirla.',
    languagePolicy:
      'Redactada por quien creó la regla, en el idioma en que la escribió.',
    variables: {
      author: 'El autor del comentario',
      excerpt: 'El comentario, como texto',
      table: 'La tabla',
      field: 'El campo de usuario',
      record: 'El registro, por número y nombre',
      by: 'Quién hizo el cambio',
      title: 'El título de la regla, con los valores del registro',
      body: 'El texto de la regla, con los valores del registro',
    },
  },
  blocks: {
    groupRows: 'Agrupar filas por',
    groupRowsHint:
      'Los registros aparecen en un grupo por opción, cada uno con cuántos tiene y sus totales.',
    noGroups: 'Sin grupos',
    noDateField:
      'La tabla aún no tiene un campo de fecha para colocar los registros.',
    dateField: 'Días por',
    dateFieldHint:
      'Un campo de fecha, o fecha y hora: cada registro aparece en su día, y moverlo a otro día lo cambia (fecha y hora conserva la hora).',
    noChoiceField: 'La tabla aún no tiene un campo de opción para agrupar.',
    groupBy: 'Columnas por',
    groupByHint:
      'Un campo de opción: cada opción es una columna, y mover una tarjeta lo cambia según permitan sus estados.',
    filter: 'Mostrar solo los registros que',
    filterHint:
      'Todo registro que lista este bloque cumple estas condiciones, sea cual sea la vista o la búsqueda elegida, como solo los tickets abiertos. No es un permiso: para eso, usa los roles.',
    readOnly: 'No dejar cambiar {{field}} aquí',
    opens: 'Al hacer clic en una fila se abre',
    opensNothing: 'Nada: la fila se selecciona',
    opensHint:
      'Una página de esta tabla, en el registro pulsado: sus bloques de detalles y relacionados muestran ese registro.',
    editInPlace: 'Editar en el propio bloque, sin diálogo',
    relatedVia: 'Registros de',
    relatedOption: '{{table}} (por {{field}})',
    noLinks: 'Ninguna tabla se vincula con esta todavía.',
    heading: 'Bloques',
    description:
      'La página muestra sus bloques de arriba abajo. Lo que cada persona puede hacer en ellos sigue los permisos de su rol sobre la tabla.',
    label: 'Bloque {{index}}: {{kind}}',
    moveUp: 'Subir el bloque {{kind}}',
    moveDown: 'Bajar el bloque {{kind}}',
    remove: 'Quitar el bloque {{kind}}',
    title: 'Encabezado',
    titlePlaceholder: 'Sin encabezado',
    fields: 'Campos mostrados',
    required: '(obligatorio)',
    add: 'Añadir bloque:',
    noFields: 'Elige al menos un campo.',
    missingRequired:
      'Un formulario debe ofrecer todos los campos obligatorios.',
    fieldsHint: 'Se muestran en este orden; las flechas mueven un campo.',
    otherFields: 'Otros campos',
    fieldUp: 'Subir {{field}}',
    fieldDown: 'Bajar {{field}}',
    width: 'Ancho',
    widths: {
      w12: 'Fila completa',
      w9: 'Tres cuartos',
      w8: 'Dos tercios',
      w6: 'Mitad',
      w4: 'Un tercio',
      w3: 'Un cuarto',
    },
    columns: 'Columnas de campos',
    columnCounts: {
      c1: '1 columna',
      c2: '2 columnas',
      c3: '3 columnas',
      c4: '4 columnas',
    },
    fieldSpan: 'Columnas que ocupa {{field}}',
    spanCounts: {
      s1: '1 col.',
      s2: '2 col.',
      s3: '3 col.',
      s4: '4 col.',
    },
    colorsOf: 'Colores de {{field}}',
    colorOf: 'Color de {{value}} en {{field}}',
    noColor: 'Sin color',
    colorNames: {
      gray: 'Gris',
      red: 'Rojo',
      orange: 'Naranja',
      yellow: 'Amarillo',
      green: 'Verde',
      blue: 'Azul',
      purple: 'Morado',
    },
    counts: 'Mostrar cuántos registros tiene cada vista',
    kinds: {
      chart: 'Gráfico',
      calendar: 'Calendario',
      kanban: 'Kanban',
      related: 'Registros vinculados',
      table: 'Tabla',
      form: 'Formulario',
      details: 'Detalles',
    },
    hints: {
      chart:
        'Un total de los registros, como un número o una barra por opción; los gráficos juntos forman un panel',
      calendar:
        'Los registros en un calendario mensual por una fecha; arrastra un registro a otro día para cambiarlo',
      kanban:
        'Los registros como tarjetas en una columna por opción; arrastra una tarjeta para cambiarla',
      related:
        'Lista los registros de otra tabla vinculados al registro seleccionado',
      table: 'Lista los registros; se puede seleccionar una fila',
      form: 'Añade un registro',
      details: 'Muestra el registro seleccionado en la tabla',
    },
  },
  tabs: {
    label: 'Pestañas de la página',
    drag: 'Arrastra sobre otra pestaña para cambiar el orden',
    moveLeft: 'Mover esta pestaña a la izquierda',
    moveRight: 'Mover esta pestaña a la derecha',
    blockTab: 'Pestaña',
    noTab: 'Sin pestaña: se ve en todas',
    blockTabHint:
      'Los bloques con la misma pestaña se muestran juntos en ella.',
    rename: 'Renombrar esta pestaña',
    add: 'Nueva pestaña',
    newName: 'Pestaña {{number}}',
    empty: 'Esta pestaña aún no tiene bloques.',
  },
  buttons: {
    title: 'Botones',
    hint: 'Cada botón rellena campos del registro mostrado, como su estado. Las reglas de la tabla se ejecutan como en cualquier cambio.',
    noFields:
      'La tabla no tiene ningún campo de opción o de sí o no que un botón pueda rellenar.',
    label: 'Botón {{index}}',
    buttonTitle: 'Título del botón {{index}}',
    titlePlaceholder: 'Como Devolver al nivel 0',
    untitled: 'Botón sin título',
    color: 'Color de {{button}}',
    colors: {
      default: 'Predeterminado',
      green: 'Verde',
      yellow: 'Amarillo',
      red: 'Rojo',
    },
    remove: 'Quitar {{button}}',
    sets: 'Pone {{field}} en',
    value: 'Valor que {{button}} da a {{field}}',
    removeField: '{{button}} deja de poner {{field}}',
    addField: 'Otro campo que {{button}} pone',
    addFieldOption: '+ Poner otro campo',
    add: 'Añadir botón',
    untitledProblem: 'Da un título a cada botón.',
  },
  designer: {
    wide: 'Ancho completo',
    drag: 'Arrastrar el bloque {{kind}}',
    edit: 'Editar página',
    editOnPage: 'Editar en la página',
    editing: 'Editando esta página',
    hint: 'Lo que ves es lo que verán las personas al guardar.',
    addHere: 'Añadir un bloque aquí',
    chooseKind: 'Elige el tipo de bloque',
    full: 'Una página tiene como máximo 10 bloques.',
    configure: 'Configurar el bloque {{kind}}',
    configureShort: 'Configurar',
    blockInvalid: 'Requiere atención',
    settings: 'Ajustes del bloque',
    settingsOf: 'Bloque {{kind}}',
    pickBlock: 'Haz clic en un bloque para configurarlo.',
    descriptionPlaceholder: 'Sin descripción',
    relatedAfterSave:
      'Este bloque muestra sus registros cuando se guarda la página.',
    formPreview: 'El formulario no añade nada mientras se edita la página.',
    detailsSample:
      'Vista previa con el registro {{id}}, el más reciente. Abierta desde una fila de una tabla, la página muestra el registro de esa fila.',
    detailsNoRecord:
      'La tabla aún no tiene registros: los campos muestran sus valores cuando haya uno.',
  },
  openPages: {
    editInPlace: 'Cambiando el registro {{id}}',
    recordNotFound: 'Esta dirección de registro no es válida.',
    addRelated: 'Añadir',
    title: 'Páginas',
    description: 'Las páginas que tu equipo preparó para sus sistemas.',
    loadFailed: 'No se pudieron cargar las páginas.',
    empty: 'Aún no hay páginas para ti',
    emptyDescription:
      'Las páginas aparecen aquí cuando un administrador da a tu rol acceso a la tabla que muestran.',
    notFound: 'Esta página no existe.',
    noAccess: 'Tu rol no puede abrir esta página',
    noAccessDescription:
      'Un administrador da acceso a la tabla que muestra la página en Roles y permisos › un rol › Tablas del constructor.',
    formTitle: 'Nuevo registro',
    formNoAccess: 'Tu rol no puede añadir registros aquí.',
    submit: 'Añadir',
    created: 'Registro {{id}} añadido.',
    detailsTitle: 'Detalles',
    selectRecord: 'Selecciona una fila de la tabla para ver sus detalles.',
    edit: 'Editar',
  },
  totals: {
    title: 'Totales',
    hint: 'Se muestran bajo la columna, sobre todos los registros de la lista con su búsqueda y condiciones.',
    none: 'Sin total',
    of: 'Total de {{field}}',
    all: 'Todos los grupos',
    kinds: {
      sum: 'Σ',
      avg: 'Media',
      min: 'Mín.',
      max: 'Máx.',
      count: 'Cant.',
    },
    names: {
      sum: 'Suma',
      avg: 'Media',
      min: 'Mínimo',
      max: 'Máximo',
      count: 'Cantidad con valor',
    },
  },
  rowColors: {
    title: 'Colores de fila',
    hint: 'Colorea las filas cuyo registro cumple todas las condiciones, como rojo mientras el plazo es anterior a hoy. Gana la primera que coincide.',
    color: 'Color',
    remove: 'Quitar este color',
    add: 'Añadir color de fila',
  },
  conditions: {
    today: 'hoy',
    me: 'Yo (quien haya iniciado sesión)',
    button: 'Filtrar',
    clear: 'Quitar filtros',
    add: 'Añadir condición',
    remove: 'Quitar condición',
    field: 'Campo',
    operator: 'Comparación',
    value: 'Valor',
    chooseValue: '— Elige —',
    buttonCount_one: 'Filtrar ({{count}})',
    buttonCount_other: 'Filtrar ({{count}})',
    ops: {
      eq: 'es',
      ne: 'no es',
      contains: 'contiene',
      notContains: 'no contiene',
      gt: 'es mayor que',
      gte: 'es al menos',
      lt: 'es menor que',
      lte: 'es como máximo',
      empty: 'está vacío',
      notEmpty: 'está relleno',
    },
    dateOps: {
      eq: 'es el',
      ne: 'no es el',
      gt: 'es después del',
      gte: 'es desde el',
      lt: 'es antes del',
      lte: 'es hasta el',
    },
  },
  views: {
    label: 'Vistas',
    all: 'Todos',
    title: 'Vistas guardadas',
    hint: 'Pestañas sobre la tabla, cada una con los registros que cumplen sus condiciones, en su orden.',
    name: 'Nombre de la vista',
    namePlaceholder: 'Por ejemplo, Abiertos',
    remove: 'Quitar la vista {{title}}',
    sortField: 'Orden',
    newestFirst: 'Más recientes primero',
    sortBy: 'Por {{field}}',
    sortDirection: 'Dirección',
    ascending: 'Ascendente',
    descending: 'Descendente',
    add: 'Añadir vista',
  },
  roleTab: {
    levels: {
      none: 'No',
      own: 'Solo los propios',
      all: 'Todos',
    },
    levelsHint:
      '«Solo los propios» alcanza los registros que creó la persona. Un registro creado por una regla, o antes de que el constructor guardara quién lo creó, no tiene dueño.',
    fieldsTitle: 'Campos restringidos',
    fieldsDescription:
      'Solo los roles marcados aquí ven o cambian estos campos, sea lo que sea que puedan hacer con la tabla.',
    field: 'Campo',
    droppedField: '{{name}} (campo eliminado)',
    title: 'Tablas del constructor',
    description:
      'Lo que este rol puede hacer con los registros de las tablas creadas en el constructor visual. Construir tablas se concede aparte, en Constructor visual.',
    everyTable: 'Todas las tablas',
    everyTableHint: 'Incluye las tablas creadas después.',
    droppedTable: '{{name}} (tabla eliminada)',
    table: 'Tabla',
  },
  export: {
    listFormatLeftOut:
      'La página {{page}} agrupa registros, muestra totales o colorea filas en {{blocks}} bloque(s) de tabla; las páginas exportadas listan los registros sin ello.',
    formulasLeftOut:
      'Los campos calculados de «{{table}}» ({{fields}}) se exportan con sus valores, pero el código generado no los calcula.',
    chartsLeftOut:
      'La página {{page}} muestra {{blocks}} bloque(s) de gráfico, que la página exportada deja fuera.',
    calendarAsTable:
      'La página {{page}} muestra {{blocks}} bloque(s) de calendario, exportado(s) como bloques de tabla.',
    kanbanAsTable:
      'La página {{page}} muestra {{blocks}} bloque(s) kanban, exportados como bloques de tabla.',
    usersAsText:
      'Los campos de usuario de «{{table}}» ({{fields}}) pasan a ser texto con el id del usuario; el código generado no comprueba al usuario ni le avisa.',
    documentsLeftOut:
      '{{documents}} documento(s) imprimible(s) de estas tablas no se exportan.',
    publicFormsLeftOut:
      '{{forms}} formulario(s) público(s) de estas tablas no se exportan.',
    restrictedLeftOut:
      'Algunos campos de «{{table}}» ({{fields}}) están restringidos; el código generado deja verlos a quien lee la tabla y no guarda historial.',
    behavioursLeftOut:
      'Algunos campos de «{{table}}» ({{fields}}) solo permiten ciertos cambios o son obligatorios según una condición; el código generado no lo comprueba.',
    attachmentsLeftOut:
      'Los campos de adjuntos de «{{table}}» ({{fields}}) y sus archivos no se exportan.',
    heading: 'Exportar a código',
    open: 'Exportar…',
    summary:
      'Escribe las tablas y las páginas que las muestran como TypeScript para una aplicación creada con la plantilla predeterminada, para que un sistema que creció pase al camino del código, con o sin IA, sin rehacerlo.',
    title: 'Exportar a código',
    description:
      'La descarga contiene una migración por tabla, una API de registros con sus permisos y las páginas. Nada cambia aquí hasta que un desarrollador añada los archivos a la aplicación y ejecute sus migraciones.',
    sectionTitle: 'Título de la sección',
    sectionTitleHint:
      'El título de la sección que reciben las tablas en Roles y permisos, como Préstamos.',
    module: 'Nombre del módulo',
    moduleHint:
      'En camel case. Da nombre a las carpetas, a la ruta de la API (/api/{módulo}) y a la sección del editor de roles.',
    tables: 'Tablas',
    tablesHint:
      'Las páginas que muestran las tablas elegidas van con ellas. Las reglas no se exportan.',
    noTables: 'Todavía no hay tablas para exportar.',
    download: 'Descargar',
    done: '{{files}} archivos descargados en {{file}}.',
    next: 'Descomprímelo en la raíz de la aplicación y sigue el {{guide}} que contiene: indica las líneas que añadir, la migración que ejecutar y los permisos que conceder. Cuando se ejecute la migración, el constructor dejará de listar estas tablas; elimina aquí sus páginas y reglas.',
    rulesLeftOut:
      '{{rules}} regla(s) de estas tablas no se exportan: el código no envía notificaciones.',
    fieldsLeftOut:
      'La página {{page}} muestra campos que su tabla ya no tiene ({{fields}}); se omiten.',
    filterLeftOut:
      'La página "{{page}}" lista solo algunos registros en sus bloques de tabla; la página exportada los lista todos.',
    viewsLeftOut:
      'La página {{page}} tiene vistas guardadas ({{views}}), búsqueda y orden por columna, que no se exportan.',
    relatedLeftOut:
      'La página {{page}} tiene {{blocks}} bloque(s) de registros vinculados, que no se exportan.',
  },
  comments: {
    title: 'Comentarios',
    new: 'Nuevo comentario',
    placeholder: 'Escribe un comentario… Usa Mencionar para avisar a alguien.',
    send: 'Comentar',
    failed: 'No se pudo guardar el comentario.',
    delete: 'Eliminar comentario',
    empty: 'Aún no hay comentarios.',
    loadFailed: 'No se pudieron cargar los comentarios.',
    earlier_one: 'Mostrar {{count}} comentario anterior',
    earlier_other: 'Mostrar {{count}} comentarios anteriores',
    mention: 'Mencionar',
    mentionSearch: 'Buscar a quién mencionar',
    mentionChoose: '— Elige a quién mencionar —',
    mentionNone: '— Nadie que vea esta tabla —',
    mentionUnavailable: '— No se pueden listar personas —',
  },
  charts: {
    noField:
      'Este gráfico muestra un campo que no puedes ver, o que ya no existe.',
    recordCount: 'Número de registros',
    type: 'Mostrar como',
    measure: 'Total',
    barsBy: 'Una barra por opción de',
    types: {
      number: 'Un número',
      bars: 'Barras',
    },
    totals: {
      sum: 'Suma de {{field}}',
      avg: 'Media de {{field}}',
      min: '{{field}} mínimo',
      max: '{{field}} máximo',
      count: 'Registros con {{field}}',
    },
  },
  calendar: {
    noField:
      'Este calendario coloca sus registros por un campo que no puedes ver, o que ya no existe.',
    previous: 'Mes anterior',
    next: 'Mes siguiente',
    today: 'Hoy',
    add: 'Añadir un registro el {{day}}',
    more_one:
      '{{count}} registro más de este mes no se muestra; acota el bloque con condiciones.',
    more_other:
      '{{count}} registros más de este mes no se muestran; acota el bloque con condiciones.',
  },
  kanban: {
    noField:
      'Este kanban agrupa por un campo que no puedes ver o que ya no existe.',
    noValue: 'Sin valor',
    more_one: '{{count}} tarjeta más',
    more_other: '{{count}} tarjetas más',
    moveTo: 'Mover el registro {{id}} a',
    moveToPlaceholder: 'Mover a…',
  },
  templates: {
    title: 'Plantillas de registro',
    new: 'Nueva plantilla',
    description:
      'Valores con los que puede empezar un nuevo registro de esta tabla, como un ticket recurrente o un pedido estándar. Quien puede crear registros elige una en el formulario de nuevo registro; rellena solo los campos que puede cambiar, y el registro se valida como siempre al guardar.',
    empty: 'Aún no hay plantillas.',
    edit: 'Editar la plantilla «{{title}}»',
    delete: 'Eliminar la plantilla «{{title}}»',
    fieldsHint:
      'Marca los campos que rellena la plantilla. Los archivos y los campos numerados, calculados o únicos no pueden formar parte de una plantilla.',
    fill: 'Rellenar «{{field}}»',
    startFrom: 'Empezar desde una plantilla',
    none: 'Sin plantilla',
  },
  batch: {
    select: 'Seleccionar el registro {{id}}',
    selectPage: 'Seleccionar todos los registros de esta página',
    selected_one: '{{count}} seleccionado',
    selected_other: '{{count}} seleccionados',
    edit: 'Editar seleccionados',
    clear: 'Borrar selección',
    title_one: 'Editar {{count}} registro',
    title_other: 'Editar {{count}} registros',
    description:
      'Marca los campos que quieres cambiar y rellénalos; los demás quedan como los tiene cada registro. Cada registro se cambia como si se editara solo, con su historial y sus reglas.',
    change: 'Cambiar «{{field}}»',
    chooseField: 'Marca al menos un campo para cambiar.',
    noFields: 'Ningún campo puede cambiarse en varios registros a la vez.',
    apply_one: 'Aplicar a {{count}} registro',
    apply_other: 'Aplicar a {{count}} registros',
    updated_one: '{{count}} registro cambiado.',
    updated_other: '{{count}} registros cambiados.',
    failed_one: '{{count}} registro no se cambió:',
    failed_other: '{{count}} registros no se cambiaron:',
  },
  trash: {
    button: 'Papelera',
    title: 'Papelera de {{table}}',
    description:
      'Registros eliminados, los más recientes primero. Restaurar devuelve el registro con los valores que tenía, comprobados con la tabla tal como está ahora; sus archivos y comentarios no vuelven.',
    empty: 'La papelera está vacía.',
    deletedBy: 'Eliminado por {{who}} · {{when}}',
    restore: 'Restaurar',
    newId:
      'Restaurado como registro {{id}}, porque otro registro ya usa su id.',
  },
  history: {
    title: 'Historial',
    byRule: 'Regla «{{rule}}»',
    bySystem: 'Sistema',
    loadFailed: 'No se pudo cargar el historial.',
    empty: 'Aún no hay cambios registrados.',
    events: {
      created: 'creó el registro',
      updated: 'cambió',
      deleted: 'eliminó el registro',
      restored: 'restauró el registro',
    },
    fromTo: '{{from}} → {{to}}',
    more_one: 'Mostrar {{count}} cambio más',
    more_other: 'Mostrar {{count}} cambios más',
  },
  publicForms: {
    title: 'Formularios públicos',
    new: 'Nuevo formulario público',
    description:
      'Formularios que cualquiera rellena sin iniciar sesión, como una solicitud de soporte o una inscripción, y que añaden un registro a esta tabla. Comparte la dirección; el visitante solo ve el formulario, nunca los registros.',
    empty: 'Aún no hay formularios públicos.',
    off: 'Cerrado',
    usage_one:
      '{{count}} envío en el último día · como máximo {{daily}} al día y {{hourly}} por hora de un mismo remitente',
    usage_other:
      '{{count}} envíos en el último día · como máximo {{daily}} al día y {{hourly}} por hora de un mismo remitente',
    copy: 'Copiar la dirección de «{{title}}»',
    openForm: 'Abrir «{{title}}»',
    edit: 'Editar el formulario público «{{title}}»',
    delete: 'Eliminar el formulario público «{{title}}»',
    guards:
      'El navegador resuelve un desafío breve antes de enviar, en lugar de un captcha, y el formulario rechaza a los remitentes que superan sus límites.',
    intro: 'Texto encima de los campos',
    fields: 'Campos que rellenar',
    unreachable:
      'Ningún formulario público puede añadir registros a esta tabla: exige campos que un visitante no puede rellenar ({{fields}}). Dales un valor predeterminado o hazlos opcionales.',
    required: 'obligatorio',
    fieldsHint:
      'Un visitante solo rellena campos de texto, número, sí/no, fecha y opción que no estén restringidos. Los campos obligatorios siempre se incluyen.',
    message: 'Mensaje tras el envío',
    thanks: '¡Gracias! Hemos recibido tu envío.',
    hourly: 'Envíos por hora de un mismo remitente',
    daily: 'Envíos al día en total',
    enabled: 'Aceptar envíos',
    closed: 'Este formulario no está disponible.',
    loading: 'Cargando el formulario…',
    fillIn: 'Rellena los campos marcados.',
    sending: 'Enviando…',
    send: 'Enviar',
  },
  webhooks: {
    title: 'Webhooks',
    new: 'Nuevo webhook',
    description:
      'Envía los cambios de los registros de esta tabla a otro sistema en cuanto ocurren, como una herramienta de automatización o un canal de chat. Cada entrega es un POST JSON firmado con el registro completo, campos restringidos incluidos.',
    empty: 'Aún no hay webhooks.',
    off: 'Desactivado',
    ping: 'Enviar una prueba a «{{title}}»',
    history: 'Últimas entregas de «{{title}}»',
    edit: 'Editar el webhook «{{title}}»',
    delete: 'Eliminar el webhook «{{title}}»',
    delivered: 'Entregado ({{status}})',
    unreached: 'No alcanzado',
    refused: 'Rechazado ({{status}})',
    duration: '{{duration}} ms',
    noDeliveries: 'Aún no se ha enviado nada.',
    safety:
      'Solo se aceptan direcciones https en internet pública, comprobadas de nuevo en cada entrega. Una entrega espera como mucho 10 segundos, no sigue redirecciones y no se reintenta.',
    url: 'Dirección',
    sends: 'Enviar cuando',
    enabled: 'Enviar cambios',
    secret: 'Clave de firma',
    copySecret: 'Copiar la clave de firma',
    rotate: 'Nueva clave',
    signature:
      'Cada entrega lleva la cabecera {{header}}: t={segundos},v1={HMAC-SHA256 de «segundos.cuerpo» con esta clave}. Compruébala, y la hora, antes de confiar en una entrega.',
    events: {
      created: 'Registro creado',
      updated: 'Registro cambiado',
      deleted: 'Registro eliminado',
      ping: 'Prueba',
    },
  },
  documents: {
    title: 'Documentos',
    description:
      'Documentos que imprime un registro de esta tabla, como una orden de trabajo o un recibo, rellenados con sus valores. Quien lee un registro puede imprimirlo y solo ve los campos que puede leer.',
    new: 'Nuevo documento',
    edit: 'Editar «{{title}}»',
    delete: 'Eliminar «{{title}}»',
    empty: 'Aún no hay documentos.',
    body: 'Texto',
    insert: 'Insertar',
    chooseField: 'Elige un campo…',
    today: 'Fecha de hoy',
    syntax:
      'Escribe {{field}} para un valor del registro, # o ## al inicio de una línea para un título, **palabras** para negrita y --- para una línea.',
    preview: 'Vista previa',
    print: 'Imprimir',
    printRecord: 'Imprimir el registro {{id}}',
    printTitle: 'Imprimir el registro {{id}}',
    document: 'Documento',
  },
};

export default esES;
