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
    loadFailed: 'No se pudo cargar esta tabla. Puede que se haya eliminado.',
  },
  fields: {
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
  actions: {
    cancel: 'Cancelar',
    save: 'Guardar',
    close: 'Cerrar',
  },
  errors: {
    FILE_TOO_LARGE: 'El archivo supera lo que permite el almacenamiento.',
    FILES_UNAVAILABLE:
      'Esta aplicación no guarda archivos. Pide a un administrador que configure el almacenamiento de archivos.',
    TOO_MANY_FILES: 'Este campo ya tiene el máximo de archivos (20).',
    INVALID_FILE: 'No se pudo leer el archivo. Vuelve a elegirlo.',
    FILE_NOT_FOUND: 'Este archivo ya no existe.',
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
    CHOICES_REMOVED:
      'Las opciones existentes no se pueden quitar, porque los registros pueden usarlas.',
    CONFIRMATION_REQUIRED: 'Escribe el nombre exacto para confirmar.',
    INVALID_INPUT:
      'Algunos valores no son válidos. Revisa los nombres, títulos y opciones.',
    AUTHORIZATION_DENIED: 'No tienes «Constructor visual · Gestionar tablas».',
    unknown: 'Algo salió mal. Inténtalo de nuevo.',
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
    problems: {
      missingColumn: 'El archivo no tiene columna para este campo obligatorio.',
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
      'El registro se elimina de la base de datos. No se puede deshacer.',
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
    title: 'Acciones',
    hint: 'Lo que la regla hace en los registros además de avisar.',
    addSet: 'Rellenar un campo',
    addCreate: 'Añadir un registro',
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
    },
  },
  rules: {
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
    },
    summary: {
      created: 'Cuando se crea un registro de {{table}}',
      updated: 'Cuando cambia un registro de {{table}}',
      deleted: 'Cuando se elimina un registro de {{table}}',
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
  ruleKind: {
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
      title: 'El título de la regla, con los valores del registro',
      body: 'El texto de la regla, con los valores del registro',
    },
  },
  blocks: {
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
    kinds: {
      related: 'Registros vinculados',
      table: 'Tabla',
      form: 'Formulario',
      details: 'Detalles',
    },
    hints: {
      related:
        'Lista los registros de otra tabla vinculados al registro seleccionado',
      table: 'Lista los registros; se puede seleccionar una fila',
      form: 'Añade un registro',
      details: 'Muestra el registro seleccionado en la tabla',
    },
  },
  openPages: {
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
  conditions: {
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
    title: 'Tablas del constructor',
    description:
      'Lo que este rol puede hacer con los registros de las tablas creadas en el constructor visual. Construir tablas se concede aparte, en Constructor visual.',
    everyTable: 'Todas las tablas',
    everyTableHint: 'Incluye las tablas creadas después.',
    droppedTable: '{{name}} (tabla eliminada)',
    table: 'Tabla',
  },
  export: {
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
    viewsLeftOut:
      'La página {{page}} tiene vistas guardadas ({{views}}), búsqueda y orden por columna, que no se exportan.',
    relatedLeftOut:
      'La página {{page}} tiene {{blocks}} bloque(s) de registros vinculados, que no se exportan.',
  },
};

export default esES;
