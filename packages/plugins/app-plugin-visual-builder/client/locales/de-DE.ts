import type { VisualBuilderResource } from './en-US.js';
import { externalDeDE } from './external.js';
import { inspectorDeDE } from './inspector.js';

const deDE: VisualBuilderResource = {
  nav: {
    pages: 'Seiten',
    visualBuilder: 'Visueller Builder',
    visualBuilderDescription:
      'Tabellen, Seiten und Regeln ohne Code und ohne KI erstellen.',
  },
  access: {
    tableActions: {
      read: 'Anzeigen',
      create: 'Erstellen',
      update: 'Bearbeiten',
      delete: 'Löschen',
      readOwn: 'Eigene ansehen',
      updateOwn: 'Eigene bearbeiten',
      deleteOwn: 'Eigene löschen',
    },
    fieldActions: {
      read: 'Ansehen',
      update: 'Bearbeiten',
    },
    externalTableActions: {
      read: 'Ansehen',
      create: 'Erstellen',
      update: 'Bearbeiten',
      delete: 'Löschen',
      readOwn: 'Eigene ansehen',
      updateOwn: 'Eigene bearbeiten',
      deleteOwn: 'Eigene löschen',
    },
    externalFieldActions: {
      read: 'Ansehen',
    },
    section: 'Visueller Builder',
    settings: {
      studio: 'Visueller Builder',
    },
    actions: {
      use: 'Verwenden',
      manage: 'Tabellen verwalten',
    },
  },
  page: {
    title: 'Visueller Builder',
    description:
      'Systeme über die Oberfläche bauen, ohne Code und ohne KI. Der KI-Assistent bleibt der Standardweg; der visuelle Builder ist für Teams ohne Zugang zu KI gedacht.',
    restricted:
      'Nur Personen, denen ein Administrator „Visueller Builder · Verwenden“ erteilt hat, sehen diese Seite. Erteilen Sie es dem IT-Systemteam und technischen Benutzern, die Systeme entwerfen, niemals allen Mitgliedern.',
    loading: 'Wird geladen…',
    loadFailed: 'Ihre Berechtigungen konnten nicht geladen werden.',
  },
  permissions: {
    title: 'Ihre Berechtigungen',
    use: 'Verwenden',
    useGranted: 'Sie können den visuellen Builder öffnen.',
    manage: 'Tabellen verwalten',
    manageGranted:
      'Sie können die Tabellen des Builders anlegen, ändern und löschen.',
    manageMissing:
      'Sie sehen die Tabellen des Builders, können sie aber nicht ändern. Bitten Sie einen Administrator um „Visueller Builder · Tabellen verwalten“.',
  },
  tables: {
    title: 'Tabellen des Builders',
    empty: 'Noch keine Tabellen',
    emptyDescription:
      'Im visuellen Builder erstellte Tabellen werden hier aufgeführt. Sie werden getrennt von den Tabellen gehalten, die der Code der Anwendung definiert.',
    tableTitle: 'Titel',
    tableName: 'Name',
    description: 'Beschreibung',
    new: 'Neue Tabelle',
    loadFailed: 'Die Tabellen konnten nicht geladen werden.',
  },
  table: {
    linksTo: 'Verknüpft mit {{table}}',
    tabs: {
      documents: 'Dokumente',
      webhooks: 'Webhooks',
      forms: 'Öffentliche Formulare',
      templates: 'Vorlagen',
      fields: 'Felder',
      records: 'Datensätze',
    },
    systemTitles: {
      id: 'ID',
      createdAt: 'Erstellt am',
      updatedAt: 'Geändert am',
    },
    physical: 'Datenbanktabelle {{tableName}}',
    edit: 'Bearbeiten',
    drop: 'Tabelle löschen',
    fields: 'Felder',
    addField: 'Feld hinzufügen',
    system: 'Automatisch',
    actions: 'Aktionen',
    editField: '{{title}} bearbeiten',
    dropField: '{{title}} löschen',
    renameField: '{{title}} umbenennen',
    loadFailed:
      'Diese Tabelle konnte nicht geladen werden. Vielleicht wurde sie gelöscht.',
  },
  fields: {
    restricted: 'Eingeschränktes Feld',
    restrictedHint:
      'Nur Rollen, denen es unter Rollen und Berechtigungen › Builder-Tabellen gewährt wurde, sehen oder ändern dieses Feld.',
    attachmentHint:
      'Enthält Dateien; nie Pflicht. Die Dateien werden beim Speichern gesendet.',
    indexed: 'Schnelle Suche',
    indexedHint:
      'Hält einen Index, damit Filtern und Sortieren nach diesem Feld auch bei großen Tabellen schnell bleibt.',
    unique: 'Eindeutig',
    target: 'Verknüpft mit',
    chooseTarget: '— Tabelle wählen —',
    targetHint:
      'Jeder Datensatz wählt einen Datensatz dieser Tabelle, angezeigt über ihr erstes kurzes Textfeld.',
    new: 'Neues Feld',
    title: 'Titel',
    kind: 'Typ',
    name: 'Name',
    nameHint:
      'Beginnt mit einem Kleinbuchstaben; nur Buchstaben und Ziffern. Kann später nicht geändert werden.',
    required: 'Pflichtfeld',
    optionalWhenAdded:
      'Ein Feld, das einer bestehenden Tabelle hinzugefügt wird, ist optional, weil die vorhandenen Datensätze keinen Wert dafür haben.',
    remove: 'Feld entfernen',
    choices: 'Auswahlwerte',
    choicesHint:
      'Ein Wert pro Zeile. Werte können später hinzugefügt, aber nie entfernt werden.',
  },
  kinds: {
    user: 'Benutzer (verantwortlich)',
    link: 'Verknüpfung mit Tabelle',
    text: 'Kurzer Text',
    longText: 'Langer Text',
    integer: 'Ganzzahl',
    decimal: 'Dezimalzahl',
    boolean: 'Ja / Nein',
    date: 'Datum',
    datetime: 'Datum und Uhrzeit',
    choice: 'Auswahl',
    attachment: 'Anhänge (Dateien)',
  },
  create: {
    title: 'Neue Tabelle',
    description:
      'Die Tabelle wird in der Datenbank angelegt, sobald Sie bestätigen. Felder können Sie später hinzufügen.',
    fields: 'Felder',
    systemFields:
      'Jede Tabelle erhält außerdem eine ID, ein Erstellungs- und ein Änderungsdatum, die automatisch gefüllt werden.',
    addField: 'Weiteres Feld hinzufügen',
    submit: 'Tabelle anlegen',
  },
  addField: {
    title: 'Feld zu {{table}} hinzufügen',
    submit: 'Feld hinzufügen',
  },
  rename: {
    title: 'Feld «{{title}}» umbenennen',
    description:
      'Ändert den internen Namen des Feldes. Seine Werte bleiben, und die Seiten, Regeln und Dokumente des Builders, die es verwenden, folgen dem neuen Namen.',
    current: 'Aktueller Name:',
    name: 'Neuer Name',
    warning:
      'Nur für Entwicklung und Test. In einem System im Betrieb legen Sie ein neues Feld an und übertragen die Daten.',
    save: 'Umbenennen',
    done: 'Das Feld heißt jetzt {{name}}.',
    updated:
      'Ebenfalls aktualisiert: {{pages}} Seiten, {{rules}} Regeln, {{documents}} Dokumente, {{forms}} öffentliche Formulare, {{templates}} Vorlagen, {{behaviours}} Feldeinstellungen, {{history}} Verlaufseinträge und {{files}} Dateien.',
    notUpdated: 'Verwendet noch den alten Namen, von Hand ändern:',
    leftovers: {
      restrictedGrants:
        'Die Berechtigungen der Rollen auf dieses eingeschränkte Feld: erneut vergeben.',
      outsideBuilder:
        'Alles außerhalb des Builders: API-Integrationen, für den Import aufbewahrte CSV-Dateien, früher exportierte Systeme.',
    },
    close: 'Schließen',
  },
  edit: {
    title: '{{title}} bearbeiten',
    choicesKept:
      'Behalten Sie alle vorhandenen Werte; Sie können nur neue hinzufügen.',
  },
  drop: {
    tableTitle: 'Tabelle {{title}} löschen?',
    fieldTitle: 'Feld {{title}} löschen?',
    tableWarning:
      'Die Tabelle und alle ihre Datensätze werden aus der Datenbank gelöscht. Das lässt sich nicht rückgängig machen.',
    fieldWarning:
      'Das Feld und sein Wert in jedem Datensatz werden aus der Datenbank gelöscht. Das lässt sich nicht rückgängig machen.',
    records_one: '{{count}} Datensatz verliert diese Daten.',
    records_other: '{{count}} Datensätze verlieren diese Daten.',
    typeName: 'Geben Sie zur Bestätigung {{name}} ein',
    confirm: 'Endgültig löschen',
  },
  empty: {
    button: 'Tabelle leeren',
    title: 'Tabelle {{title}} leeren?',
    warning:
      'Alle Datensätze der Tabelle werden mit ihrem Verlauf und ihren Dateien aus der Datenbank gelöscht. Die Tabelle, ihre Felder, Seiten, Regeln und Dokumente bleiben. Dies kann nicht rückgängig gemacht werden.',
    records_one: '{{count}} Datensatz wird gelöscht.',
    records_other: '{{count}} Datensätze werden gelöscht.',
    restartsIds: 'Der nächste Datensatz erhält wieder die ID 1.',
    keepsIds:
      'Auf dieser Datenbank beginnen die IDs nicht neu: Der nächste Datensatz zählt ab der letzten ID weiter.',
    linked:
      'Datensätze anderer Tabellen verweisen auf diese, daher kann die Tabelle nicht geleert werden:',
    linkedItem: '{{table}} · {{field}}: {{n}}',
    linkedHint:
      'Leeren Sie zuerst diese Tabellen oder leeren Sie diese Felder in deren Datensätzen.',
    confirm: 'Endgültig leeren',
    done_one: '{{count}} Datensatz gelöscht.',
    done_other: '{{count}} Datensätze gelöscht.',
    idsRestarted: 'Der nächste Datensatz erhält die ID 1.',
    idsKept: 'Die IDs zählen ab der letzten weiter.',
  },
  preview: {
    open: 'Vorschau auf Geräten',
    title: 'Vorschau auf anderen Geräten',
    description:
      'Die Seite wie gespeichert, in einem Rahmen so breit wie der gewählte Bildschirm.',
    unsaved:
      'Zeigt die zuletzt gespeicherte Seite: Speichern Sie, um Ihre aktuellen Änderungen zu sehen.',
    device: 'Bildschirm',
    devices: {
      phone: 'Smartphone',
      tablet: 'Tablet',
      desktop: 'Computer',
    },
    reload: 'Neu laden',
    frame: 'Die Seite auf {{device}}',
  },
  limits: {
    title: 'Grenzen',
    minLength: 'Mindestens (Zeichen)',
    maxLength: 'Höchstens (Zeichen)',
    min: 'Minimum',
    max: 'Maximum',
    firstDay: 'Frühester Tag',
    lastDay: 'Spätester Tag',
    today: 'Heute',
    hint: 'Wird bei jedem Schreiben des Felds geprüft, in Formularen, der API und beim CSV-Import. Früher gespeicherte Datensätze behalten ihre Werte bis dahin.',
    invalid:
      'Prüfen Sie die Grenzen: Jedes Ende muss ein gültiger Wert sein, ganze Zeichen ab 1 bei Text, und das Minimum nicht größer als das Maximum.',
    breach: {
      tooShort: 'Mindestens {{bound}} Zeichen.',
      tooLong: 'Höchstens {{bound}} Zeichen.',
      below: 'Muss {{bound}} oder mehr sein.',
      above: 'Muss {{bound}} oder weniger sein.',
      before: 'Muss am {{bound}} oder später sein.',
      after: 'Muss am {{bound}} oder früher sein.',
    },
  },
  discard: {
    question: 'Änderungen verwerfen?',
    description:
      'Was Sie in diesem Fenster geändert haben, wurde nicht gespeichert und geht verloren.',
    keepEditing: 'Weiter bearbeiten',
    confirm: 'Verwerfen',
  },
  actions: {
    cancel: 'Abbrechen',
    save: 'Speichern',
    close: 'Schließen',
  },
  errors: {
    TEMPLATE_EXISTS: 'Eine Vorlage mit diesem Namen gibt es bereits.',
    TEMPLATE_NOT_FOUND: 'Die Vorlage gibt es nicht mehr.',
    BATCH_UNIQUE_FIELD:
      'Ein eindeutiges Feld kann nicht in mehreren Datensätzen denselben Wert haben.',
    FIELD_IN_FORMULA:
      'Andere berechnete Felder lesen dieses Feld: ändern Sie zuerst deren Formeln.',
    TABLE_RECORDS_LINKED:
      'Datensätze anderer Tabellen verweisen auf die Datensätze dieser Tabelle. Leeren Sie zuerst diese Tabellen oder leeren Sie diese Felder in deren Datensätzen.',
    DOCUMENT_EXISTS: 'Es gibt bereits ein Dokument mit diesem Namen.',
    WEBHOOK_EXISTS: 'Ein Webhook mit diesem Namen existiert bereits.',
    WEBHOOK_NOT_FOUND: 'Der Webhook existiert nicht mehr.',
    DOCUMENT_NOT_FOUND: 'Das Dokument existiert nicht mehr.',
    FORM_EXISTS:
      'Ein öffentliches Formular mit diesem Namen existiert bereits.',
    FORM_NOT_FOUND: 'Das Formular existiert nicht mehr oder ist geschlossen.',
    CHALLENGE_FAILED:
      'Das Formular konnte nicht geprüft werden. Senden Sie es erneut.',
    TOO_MANY_SUBMISSIONS:
      'Dieses Formular hat zu viele Einsendungen erhalten. Versuchen Sie es später erneut.',
    SUBMISSION_TOO_LARGE: 'Das Formular ist zu groß zum Senden.',
    NOT_RECORD_OWNER:
      'Sie dürfen nur Datensätze ändern, die Sie angelegt haben.',
    FIELD_NOT_CHANGEABLE: 'Sie dürfen dieses Feld nicht ändern.',
    FILE_TOO_LARGE: 'Die Datei ist größer, als der Dateispeicher erlaubt.',
    FILES_UNAVAILABLE:
      'Diese Anwendung speichert keine Dateien. Bitten Sie einen Administrator, den Dateispeicher einzurichten.',
    TOO_MANY_FILES:
      'Dieses Feld enthält bereits die Höchstzahl an Dateien (20).',
    INVALID_FILE:
      'Die Datei konnte nicht gelesen werden. Wählen Sie sie erneut.',
    FILE_NOT_FOUND: 'Diese Datei existiert nicht mehr.',
    EXPORT_TOO_LARGE:
      'Mehr als 50.000 Datensätze erfüllen die Liste. Grenzen Sie sie vor dem Export mit einer Suche oder Bedingung ein.',
    NOT_IN_TRASH: 'Dieser Datensatz ist nicht mehr im Papierkorb.',
    TRASH_NOT_ALLOWED:
      'Nur wer alle Datensätze dieser Tabelle liest, sieht ihren Papierkorb.',
    IMPORT_TOO_LARGE:
      'Die Datei ist zu groß zum Importieren (höchstens 20 MB).',
    LINK_TARGET_NOT_EXPORTED:
      'Exportieren Sie auch die Tabellen, mit denen diese Felder verknüpft sind.',
    TABLE_LINKED:
      'Andere Tabellen sind mit dieser verknüpft. Löschen Sie zuerst deren Verknüpfungsfelder.',
    RECORD_LINKED:
      'Andere Datensätze sind mit diesem verknüpft, daher kann er nicht gelöscht werden.',
    VALUES_NOT_UNIQUE:
      'Einige Datensätze wiederholen bereits einen Wert, daher kann das Feld nicht eindeutig sein.',
    PAGE_EXISTS: 'Eine Seite mit diesem Namen gibt es bereits.',
    PAGE_NOT_FOUND: 'Diese Seite gibt es nicht mehr.',
    RULE_EXISTS: 'Eine Regel mit diesem Namen gibt es schon.',
    RULE_NOT_FOUND: 'Diese Regel gibt es nicht mehr.',
    RECORD_NOT_FOUND: 'Dieser Datensatz existiert nicht mehr.',
    TABLE_EXISTS: 'Eine Tabelle mit diesem Namen gibt es bereits.',
    FIELD_EXISTS: 'Diese Tabelle hat bereits ein Feld mit diesem Namen.',
    FIELD_RENAME_DISABLED:
      'Das Umbenennen von Feldern ist in dieser Anwendung ausgeschaltet. Es ist nur in Entwicklung oder Test erlaubt, mit visualBuilder.allowFieldRename in config.yml.',
    UNRESTRICTED_REQUIRED: 'Nur der Root-Administrator darf Felder umbenennen.',
    CHOICES_REMOVED:
      'Vorhandene Werte können nicht entfernt werden, da Datensätze sie verwenden können.',
    CONFIRMATION_REQUIRED: 'Geben Sie zur Bestätigung den genauen Namen ein.',
    INVALID_INPUT:
      'Einige Werte sind ungültig. Prüfen Sie Namen, Titel und Auswahlwerte.',
    AUTHORIZATION_DENIED:
      'Ihnen fehlt «Visueller Builder · Tabellen verwalten».',
    unknown: 'Etwas ist schiefgelaufen. Versuchen Sie es erneut.',
    server: 'Der Server ist unerwartet fehlgeschlagen (HTTP {{status}}).',
    requestId:
      'Geben Sie einem Administrator diesen Code, mit dem er die Ursache im Serverprotokoll findet: {{requestId}}.',
    noResponse: 'Der Server hat nicht geantwortet. Prüfen Sie die Verbindung.',
    violations: {
      limits:
        'Die Grenzen passen nicht zum Feld: ganze Zeichenzahlen bei Text, Zahlen bei Zahlen, Tage oder heute bei Datum, und das Minimum nicht größer als das Maximum. Nummerierte und berechnete Felder haben keine.',
      url: 'Die Adresse muss mit https:// beginnen und das öffentliche Internet erreichen: Eine Adresse des Servers selbst, eine Cloud-Metadatenadresse oder ein privates Netz empfängt keine Webhooks, außer die Anwendung erlaubt es.',
      formula:
        'Eine Formel muss verwendbare Felder lesen, bekannte Funktionen mit passenden Werten aufrufen und ergeben, was das Feld enthält; sie kann sich nicht selbst lesen, und berechnete Felder können sich nicht im Kreis lesen. Ein Pflicht- oder eindeutiges Feld wird nicht berechnet.',
      sequence:
        'Nummerierung gibt es nur für ein eindeutiges Textfeld, mit einem Präfix aus höchstens 20 Buchstaben, Ziffern, Leerzeichen oder - / . _ # und 1 bis 10 Stellen; sie hat kein Format und keinen Standardwert.',
      defaultValue:
        'Der Standardwert passt nicht zum Feld: Prüfen Sie Typ, Format und Auswahl. Eindeutige Felder und Verknüpfungen haben keinen.',
      format: 'Nur ein Textfeld kann ein Format haben.',
      requiredWhen:
        '„Nur erforderlich, wenn ein anderes Feld einen Wert hat“ gilt nur für ein Feld, das nicht immer erforderlich ist und einen Wert enthält.',
      requiredWhenField:
        'Wählen Sie für die Bedingung ein anderes Feld dieser Tabelle: Text, Auswahl, Zahl, Ja oder Nein oder Datum.',
      requiredWhenEquals:
        'Der Wert der Bedingung passt nicht zum verglichenen Feld: Wählen Sie eine seiner Optionen oder einen gültigen Wert.',
      transitions: 'Die Zustände nennen eine Option, die das Feld nicht hat.',
      choices: 'Nur ein Auswahlfeld hat Optionen.',
      indexed: 'Dieses Feld kann keinen Index haben.',
    },
  },
  files: {
    usage: 'Anhänge des visuellen Builders',
    count_one: '{{count}} Datei',
    count_other: '{{count}} Dateien',
    download: '{{name}} herunterladen',
    remove: '{{name}} entfernen',
    openFailed: 'Die Datei konnte nicht geöffnet werden.',
    add: 'Dateien hinzufügen',
    uploading: 'Dateien werden gesendet…',
    afterSave: 'Werden beim Speichern gesendet.',
    notAllStored:
      'Datensatz {{id}} wurde gespeichert, einige Dateien aber nicht. Fügen Sie sie hier erneut hinzu.',
  },
  exportCsv: {
    button: 'CSV exportieren',
    busy: 'Wird exportiert…',
  },
  import: {
    button: 'CSV importieren',
    title: 'In {{table}} importieren',
    description:
      'Fügt für jede Zeile einer CSV-Datei, deren erste Zeile die Felder benennt, einen Datensatz hinzu, höchstens {{max}} Zeilen. Alle Zeilen werden hinzugefügt oder keine.',
    choose: 'CSV-Datei wählen',
    chooseAnother: 'Andere Datei wählen',
    template: 'Vorlage herunterladen',
    formats:
      'Spalten werden den Feldern über ihren Titel zugeordnet. Datumsangaben wie 31/12/2026, Zahlen wie 1.234,56, ja oder nein als ja/nein, und eine Verknüpfung über den Namen des Datensatzes.',
    checking: 'Datei wird geprüft…',
    importing: 'Wird importiert…',
    done_one: '{{count}} Datensatz importiert.',
    done_other: '{{count}} Datensätze importiert.',
    rows_one: 'Die Datei hat {{count}} Zeile.',
    rows_other: 'Die Datei hat {{count}} Zeilen.',
    columns: 'Spalten',
    ignored: 'ignoriert',
    problemsTitle_one: '{{count}} Zelle kann nicht importiert werden',
    problemsTitle_other: '{{count}} Zellen können nicht importiert werden',
    line: 'Zeile',
    field: 'Feld',
    value: 'Wert',
    problem: 'Problem',
    moreProblems_one: 'Und {{count}} weitere.',
    moreProblems_other: 'Und {{count}} weitere.',
    fixAndRetry:
      'Nichts wurde importiert. Korrigieren Sie die Datei und wählen Sie sie erneut.',
    close: 'Schließen',
    submit_one: '{{count}} Datensatz importieren',
    submit_other: '{{count}} Datensätze importieren',
    replace: 'Tabelle vor dem Import leeren',
    replaceHint:
      'Löscht ihre Datensätze mit Verlauf und Dateien und importiert die Datei an ihrer Stelle, sodass die IDs wieder bei 1 beginnen. Hat die Datei ein Problem, wird nichts gelöscht.',
    submitReplace_one: 'Leeren und {{count}} Datensatz importieren',
    submitReplace_other: 'Leeren und {{count}} Datensätze importieren',
    problems: {
      limit: 'Außerhalb der Grenzen des Felds.',
      userNotFound:
        'Kein Benutzer hat diesen Namen, Benutzernamen oder diese E-Mail.',
      userAmbiguous:
        'Mehrere Benutzer haben diesen Namen; verwenden Sie Benutzername oder E-Mail.',
      format: 'Entspricht nicht dem Format des Felds.',
      missingColumn: 'Die Datei hat keine Spalte für dieses Pflichtfeld.',
      columnNameMismatch:
        'Diese Spalte heißt anders als dieses Feld und würde ignoriert; benennen Sie sie wie das Feld um oder entfernen Sie sie.',
      required: 'Ein Wert ist erforderlich.',
      invalid: 'Erwartet: {{expected}}.',
      tooLong: 'Zu lang für dieses Feld.',
      unknownChoice: 'Keine der Auswahlmöglichkeiten des Felds.',
      linkNotFound: 'Kein Datensatz der verknüpften Tabelle hat diesen Namen.',
      linkAmbiguous:
        'Mehrere Datensätze der verknüpften Tabelle haben diesen Namen; verwenden Sie #id.',
      repeatedInFile:
        'Wiederholt den Wert einer anderen Zeile; dieses Feld ist eindeutig.',
      alreadyExists:
        'Ein anderer Datensatz hat diesen Wert bereits; dieses Feld ist eindeutig.',
    },
    expected: {
      user: 'der Name, Benutzername oder die E-Mail eines Benutzers',
      text: 'Text',
      longText: 'Text',
      integer: 'eine ganze Zahl',
      decimal: 'eine Zahl, etwa 1.234,56',
      boolean: 'ja oder nein',
      date: 'ein Datum, etwa 31/12/2026',
      datetime: 'Datum und Uhrzeit, etwa 31/12/2026 14:30',
      choice: 'eine der Auswahlmöglichkeiten',
      link: 'der Name eines Datensatzes',
      attachment: 'nichts',
    },
  },
  records: {
    someone: 'Jemand',
    personSearch: 'Personen für {{field}} suchen',
    personSearchPlaceholder: 'Name, Benutzername oder E-Mail…',
    peopleUnavailable: '— Ihre Rolle kann keine Personen wählen —',
    nobody: '— Niemand —',
    search: 'Datensätze suchen',
    searchPlaceholder: 'Suchen…',
    sortBy: 'Nach {{field}} sortieren',
    linkSearch: '{{field}} suchen',
    linkSearchPlaceholder: 'Suchen…',
    linkUnavailable: '— Ihre Rolle sieht diese Tabelle nicht —',
    none: '— Keiner —',
    editTitle: 'Datensatz {{id}} bearbeiten',
    newTitle: 'Neuer Datensatz in {{table}}',
    invalid: 'Prüfen Sie diese Felder: {{fields}}.',
    deleteTitle: 'Datensatz {{id}} löschen',
    deleteWarning:
      'Der Datensatz kommt in den Papierkorb, aus dem ihn wiederherstellen kann, wer alle Datensätze der Tabelle liest. Seine Dateien und Kommentare werden gelöscht.',
    delete: 'Löschen',
    yes: 'Ja',
    no: 'Nein',
    noAccess: 'Ihre Rolle kann diese Datensätze nicht sehen',
    noAccessDescription:
      'Eine Tabelle zu bauen gibt keinen Zugriff auf ihre Daten. Eine Administratorin oder ein Administrator gewährt ihn pro Tabelle unter Rollen und Berechtigungen › eine Rolle › Builder-Tabellen.',
    loadFailed: 'Die Datensätze konnten nicht geladen werden.',
    count_one: '{{count}} Datensatz',
    count_other: '{{count}} Datensätze',
    new: 'Neuer Datensatz',
    empty: 'Noch keine Datensätze.',
    previous: 'Zurück',
    next: 'Weiter',
    page: 'Seite {{page}} von {{pages}}',
  },
  pages: {
    heading: 'Seiten',
    new: 'Neue Seite',
    empty: 'Noch keine Seiten',
    emptyDescription:
      'Eine Seite zeigt den Nutzern des Systems eine Tabelle in Blöcken: eine Tabelle der Datensätze, ein Formular und die Details eines Datensatzes.',
    loadFailed: 'Die Seiten konnten nicht geladen werden.',
    createTitle: 'Neue Seite',
    createDescription:
      'Wählen Sie die Tabelle, die die Seite zeigt. Sie beginnt mit den Datensätzen der Tabelle und einem Formular zum Hinzufügen; passen Sie danach die Blöcke an.',
    pageTitle: 'Titel',
    pageName: 'Name',
    nameHint: 'In camelCase, Teil der Seitenadresse; er ändert sich nicht.',
    table: 'Tabelle',
    chooseTable: 'Tabelle wählen',
    noTables: 'Legen Sie zuerst eine Tabelle an: Jede Seite zeigt eine.',
    create: 'Seite anlegen',
    showsTable: 'zeigt {{table}}',
    open: 'Seite öffnen',
    delete: 'Seite löschen',
    deleteTitle: 'Seite {{title}} löschen?',
    deleteWarning:
      'Die Seite verschwindet für alle. Tabelle und Datensätze bleiben unverändert.',
    saved: 'Seite gespeichert.',
    tableMissing:
      'Die Tabelle dieser Seite gibt es nicht mehr. Löschen Sie die Seite oder legen Sie die Tabelle neu an.',
  },
  behaviour: {
    formula: 'Berechnetes Feld',
    formulaOn: 'Dieses Feld mit einer Formel berechnen',
    formulaExpression: 'Formel',
    formulaFields: 'Felder, die die Formel lesen kann',
    formulaInvalid: 'Die Formel kann nicht verwendet werden:',
    formulaValid: 'Die Formel ergibt {{type}}.',
    formulaHelp: 'Was eine Formel verwenden kann',
    formulaSyntax:
      '{feld} liest ein Feld; Zahlen, "Text", TRUE und FALSE; + - * /, & verbindet Texte, = <> < <= > >= vergleichen; zum Beispiel IF({dringend}, "Hoch", "Normal") oder DAYS({geschlossenAm}, {geoeffnetAm}).',
    formulaHint:
      'Der Wert wird bei jedem Speichern eines Datensatzes berechnet und für alle Datensätze, sobald die Formel gespeichert ist; niemand tippt ihn ein. Es gibt kein TODAY(): ein gespeicherter Wert würde veralten.',
    formulaTypes: {
      number: 'Zahl',
      text: 'Text',
      boolean: 'Ja oder Nein',
      date: 'Datum',
    },
    sequence: 'Automatische Nummerierung',
    sequenceOn: 'Neue Datensätze automatisch nummerieren (Protokoll)',
    sequencePrefix: 'Präfix',
    sequenceDigits: 'Stellen',
    sequenceYearly:
      'Jedes Jahr wieder bei 1 beginnen, mit dem Jahr in der Nummer',
    sequenceExample: 'Die erste Nummer sieht so aus:',
    sequenceHint:
      'Jeder neue Datensatz erhält beim Speichern die nächste Nummer; niemand tippt oder ändert sie. Bereits vergebene Nummern werden übersprungen, keine Nummer wird zweimal vergeben. Das Leeren der Tabelle beginnt wieder bei 1.',
    defaultValue: 'Standardwert',
    defaultOn: 'Neue Datensätze mit einem Wert füllen',
    default_today: 'Der Tag, an dem der Datensatz angelegt wird',
    default_now: 'Der Zeitpunkt, zu dem der Datensatz angelegt wird',
    defaultFixed: 'Ein fester Wert',
    defaultHint:
      'Füllt das Feld jedes neuen Datensatzes, der ohne es angelegt wird, in Formularen, der API, dem CSV-Import und Regeln. Gespeicherte Datensätze behalten ihre Werte.',
    format: 'Format',
    formatAny: 'Beliebiger Text',
    formatHint:
      'Werte müssen in diesem Format geschrieben sein. Bereits gespeicherte Datensätze behalten ihre Werte, bis das Feld geändert wird.',
    formats: {
      email: 'E-Mail',
      phone: 'Telefon',
      url: 'Webadresse (http oder https)',
      cpf: 'CPF',
      cnpj: 'CNPJ',
      cpfCnpj: 'CPF oder CNPJ',
      cep: 'CEP',
    },
    formatInvalid: {
      email: 'Keine gültige E-Mail-Adresse.',
      phone: 'Keine gültige Telefonnummer: 8 bis 15 Ziffern.',
      url: 'Keine Webadresse mit http:// oder https://.',
      cpf: 'Kein gültiger CPF.',
      cnpj: 'Kein gültiger CNPJ.',
      cpfCnpj: 'Kein gültiger CPF oder CNPJ.',
      cep: 'Kein CEP im Format 00000-000.',
    },
    states: 'Zustände',
    limitChanges: 'Änderungen zwischen den Auswahlmöglichkeiten begrenzen',
    statesHint:
      'Kreuzen Sie an, in welche Auswahl ein Datensatz von jeder Auswahl aus wechseln darf. Eine Auswahl ohne Häkchen ist endgültig: Der Datensatz behält sie. Ein neuer Datensatz darf mit jeder Auswahl beginnen.',
    from: 'Von → nach',
    final: 'endgültig',
    allow: 'Von {{from}} nach {{to}} erlauben',
    requiredWhen: 'Manchmal Pflicht',
    onlyWhen: 'Nur Pflicht, solange ein anderes Feld einen Wert hat',
  },
  ruleActions: {
    setHintScheduled:
      'Wird in jedem Datensatz gespeichert, auf den die Regel wirkt, ohne andere Regeln auszulösen.',
    addEmail: 'E-Mail senden',
    email: 'Eine E-Mail senden',
    emailTo: 'An',
    emailInvalid: 'Keine E-Mail-Adressen: {{addresses}}',
    emailFields: 'Und die Adressen in den Feldern:',
    emailSubject: 'Betreff',
    emailBody: 'Text',
    emailHint:
      'Wird gesendet, sobald die Änderung gespeichert ist, über den E-Mail-Kanal der Benachrichtigungseinstellungen. Schreiben Sie {{example}}, um einen Wert des Datensatzes zu zeigen.',
    title: 'Aktionen',
    hint: 'Was die Regel außer Benachrichtigen mit Datensätzen tut.',
    addSet: 'Feld füllen',
    addCreate: 'Datensatz hinzufügen',
    addUpdate: 'Verknüpften Datensatz ändern',
    update: 'Verknüpften Datensatz ändern',
    via: 'Über die Verknüpfung',
    chooseLink: 'Verknüpfungsfeld wählen…',
    updateHint:
      'Wird geändert, sobald die Änderung gespeichert ist, wie eine Person ihn ändern würde: Er muss weiter die Anforderungen und Zustände seiner Tabelle erfüllen und löst keine eigenen Regeln aus.',
    set: 'Ein Feld des Datensatzes füllen',
    create: 'Einer Tabelle einen Datensatz hinzufügen',
    field: 'Zu füllendes Feld',
    table: 'Tabelle',
    remove: 'Aktion entfernen',
    sourceOf: 'Woher {{field}} seinen Wert nimmt',
    valueOf: 'Wert von {{field}}',
    templatePlaceholder: 'Text mit Feldern wie {{example}}',
    setHint:
      'Wird in derselben Änderung gefüllt, bevor der Datensatz geprüft und gespeichert wird.',
    createHint:
      'Wird hinzugefügt, sobald die Änderung gespeichert ist. Der neue Datensatz löst keine Regeln aus.',
    deletedHint:
      'Ein gelöschter Datensatz hat keine Felder zum Füllen; entfernen Sie diese Aktion oder wählen Sie ein anderes Ereignis.',
    sources: {
      value: 'Ein Wert',
      template: 'Text mit Feldern',
      field: 'Der Wert eines Felds',
      now: 'Der Zeitpunkt, an dem die Regel auslöst',
      record: 'Der Datensatz, der die Regel ausgelöst hat',
      skip: 'Leer lassen',
      keep: 'Unverändert lassen',
    },
  },
  rules: {
    placeholders: {
      noField:
        '{{placeholder}}: „{{table}}“ hat kein Feld mit dem Namen „{{field}}“. Schreiben Sie den Namen des Feldes, nicht seinen Titel.',
      noLink:
        '{{placeholder}}: „{{table}}“ hat kein Verknüpfungsfeld mit dem Namen „{{field}}“. Schreiben Sie vor den Punkt den Namen eines Verknüpfungsfeldes, nicht seinen Titel.',
      noLinkedField:
        '{{placeholder}}: „{{table}}“, auf die „{{link}}“ verweist, hat kein Feld mit dem Namen „{{field}}“. Schreiben Sie den Namen des Feldes, nicht seinen Titel.',
    },
    where: {
      line: '{{where}}: {{description}}',
      action: 'Aktion {{number}} ({{kind}})',
      actionField: 'Aktion {{number}} ({{kind}}), Feld „{{field}}“',
      condition: 'Bedingung',
      schedule: 'Zeitplan',
      recipients: 'Empfänger',
      message: 'Nachricht',
      page: 'Zu öffnende Seite',
      other: '{{path}}',
    },
    notify: 'Personen benachrichtigen',
    heading: 'Regeln',
    new: 'Neue Regel',
    empty: 'Noch keine Regeln',
    emptyDescription:
      'Eine Regel benachrichtigt Personen, wenn ein Datensatz einer Tabelle angelegt, geändert oder gelöscht wird, zum Beispiel „wenn eine Anfrage genehmigt wird, das Ausleihteam benachrichtigen“.',
    loadFailed: 'Die Regeln konnten nicht geladen werden.',
    createTitle: 'Neue Regel',
    editTitle: 'Regel {{title}} bearbeiten',
    createDescription:
      'Nur wer die Datensätze der Tabelle sehen darf, erhält sie, und nie die Person, die die Änderung gemacht hat. Push und E-Mail für Regeln wählt jede Person in ihren Benachrichtigungseinstellungen.',
    ruleTitle: 'Titel',
    ruleName: 'Name',
    when: 'Wann',
    table: 'Tabelle',
    event: 'Ein Datensatz wird',
    events: {
      created: 'angelegt',
      updated: 'geändert',
      deleted: 'gelöscht',
      scheduled: 'nach Zeitplan geprüft',
    },
    summary: {
      created: 'Wenn ein Datensatz in {{table}} angelegt wird',
      updated: 'Wenn ein Datensatz in {{table}} geändert wird',
      deleted: 'Wenn ein Datensatz in {{table}} gelöscht wird',
      scheduled: 'Nach Zeitplan, für die Datensätze von {{table}}',
    },
    onlyWhen: 'Nur wenn ein Feld einen Wert hat',
    conditionField: 'Feld',
    chooseField: 'Feld wählen',
    conditionValue: 'Wert',
    becomesHint:
      'Eine Änderung benachrichtigt, wenn der Datensatz diesen Wert annimmt, nicht bei jeder weiteren Änderung, solange er ihn behält.',
    recipients: 'Benachrichtigen',
    recipientsHint:
      'Eine Rolle erreicht alle, denen sie zugewiesen ist. Wer die Datensätze der Tabelle nicht sehen darf, wird ausgelassen.',
    roles: 'Rollen',
    people: 'Personen',
    searchPeople: 'Personen nach Name oder E-Mail suchen',
    noPeople: 'Niemand gefunden.',
    removePerson: '{{name}} entfernen',
    message: 'Nachricht',
    messageHint:
      'Schreiben Sie {{example}}, um einen Wert des Datensatzes zu zeigen, oder klicken Sie unten auf ein Feld, um es einzufügen.',
    messageTitle: 'Titel der Benachrichtigung',
    messageBody: 'Text (optional)',
    insertField: 'Feld einfügen:',
    page: 'Seite, die die Benachrichtigung öffnet',
    noPage: 'Keine Seite',
    enabled: 'Regel eingeschaltet',
    off: 'Aus',
    create: 'Regel anlegen',
    save: 'Regel speichern',
    delete: 'Regel löschen',
    confirmDelete: 'Endgültig löschen',
    deleteWarning:
      'Die Regel wird gelöscht und benachrichtigt niemanden mehr. Zum Bestätigen erneut klicken.',
  },
  schedule: {
    every: 'Wiederholen',
    weekday: 'Am',
    day: 'Tag des Monats',
    minute: 'Minuten nach der vollen Stunde',
    at: 'Um',
    timezone: 'Zeiten in {{timezone}}.',
    next: 'Nächste Ausführung: {{at}}.',
    last: 'Letzte Ausführung: {{at}}.',
    dated: 'Nur Datensätze, deren Datum…',
    dateField: 'Datum',
    dateIs: 'Ist',
    days: 'Tage',
    hint: 'Jede Ausführung wirkt auf alle Datensätze, die die Bedingungen erfüllen, höchstens 500, und beginnt bis zu 5 Minuten nach der Uhrzeit.',
    runNow: 'Jetzt ausführen',
    runNowHint:
      'Führt die Regel jetzt einmal aus, ohne ihren Zeitplan zu ändern.',
    ran_one: 'Auf {{count}} Datensatz ausgeführt.',
    ran_other: 'Auf {{count}} Datensätze ausgeführt.',
    periods: {
      hour: 'Jede Stunde',
      day: 'Jeden Tag',
      week: 'Jede Woche',
      month: 'Jeden Monat',
    },
    relations: {
      olderThan: 'ist vorbei seit mehr als',
      within: 'fällt in die nächsten',
    },
    dateHints: {
      olderThan:
        'Zum Beispiel: vor mehr als 2 Tagen geöffnet. Mit 0 jedes bereits vergangene Datum.',
      within:
        'Zum Beispiel: fällig in den nächsten 3 Tagen, heute eingeschlossen.',
    },
  },
  ruleKind: {
    mentionName: 'In einem Kommentar erwähnt',
    mentionTrigger:
      'Ein Kommentar zu einem Datensatz einer Builder-Tabelle erwähnt eine Person mit @.',
    mentionRecipients:
      'Die erwähnten Personen, die die Tabelle lesen dürfen; nie der Autor.',
    mentionBusinessRule:
      'Einmal pro Kommentar gesendet, mit seinen ersten 200 Zeichen.',
    mentionLanguagePolicy:
      'In der Sprache der Person, Englisch oder Portugiesisch; der Kommentar wird wörtlich zitiert.',
    assignmentName: 'Ihnen zugewiesener Datensatz',
    assignmentTrigger:
      'Eine Änderung setzt eine Person in ein Benutzerfeld eines Datensatzes einer Builder-Tabelle, etwa die Person, der ein Ticket zugewiesen ist.',
    assignmentRecipients:
      'Die Person, die das Feld nun enthält, sofern sie die Tabelle lesen darf; nie die Person, die die Änderung vorgenommen hat.',
    assignmentBusinessRule:
      'Wird jedes Mal einmal gesendet, wenn das Feld eine andere Person erhält.',
    assignmentLanguagePolicy:
      'In der Sprache der Person, Englisch oder Portugiesisch; Tabelle und Feld behalten ihre Titel.',
    contributor: 'Visueller Baukasten',
    category: 'Regeln',
    name: 'Regel',
    trigger:
      'Eine Regel des visuellen Baukastens greift: Ein Datensatz ihrer Tabelle wird angelegt, geändert oder gelöscht und erfüllt ihre Bedingung.',
    recipients:
      'Die Rollen und Personen der Regel, die die Tabelle sehen dürfen; nie die Person, die die Änderung gemacht hat.',
    businessRule:
      'Einmal pro Änderung gesendet. Eine Änderungsregel mit Bedingung greift, wenn der Datensatz sie zu erfüllen beginnt.',
    languagePolicy:
      'Formuliert von der Person, die die Regel angelegt hat, in der Sprache, in der sie sie geschrieben hat.',
    variables: {
      author: 'Der Autor des Kommentars',
      excerpt: 'Der Kommentar als Text',
      table: 'Die Tabelle',
      field: 'Das Benutzerfeld',
      record: 'Der Datensatz, nach Nummer und Name',
      by: 'Wer die Änderung vorgenommen hat',
      title: 'Der Titel der Regel mit den Werten des Datensatzes',
      body: 'Der Text der Regel mit den Werten des Datensatzes',
    },
  },
  blocks: {
    groupRows: 'Zeilen gruppieren nach',
    groupRowsHint:
      'Die Datensätze werden in einer Gruppe je Auswahl aufgeführt, jeweils mit Anzahl und Summen.',
    noGroups: 'Keine Gruppen',
    noDateField:
      'Die Tabelle hat noch kein Datumsfeld, nach dem Datensätze angeordnet werden können.',
    dateField: 'Tage nach',
    dateFieldHint:
      'Ein Datums- oder Datums-/Uhrzeitfeld: Jeder Datensatz erscheint an seinem Tag, und ihn auf einen anderen Tag zu ziehen, ändert ihn (Datum und Uhrzeit behält die Uhrzeit).',
    noChoiceField: 'Die Tabelle hat noch kein Auswahlfeld zum Gruppieren.',
    groupBy: 'Spalten nach',
    groupByHint:
      'Ein Auswahlfeld: jede Auswahl ist eine Spalte, und das Verschieben einer Karte ändert es, wie seine Zustände es erlauben.',
    filter: 'Nur Datensätze zeigen, die',
    filterHint:
      'Jeder Datensatz, den dieser Block listet, erfüllt diese Bedingungen, welche Ansicht oder Suche auch gewählt ist, etwa nur die offenen Tickets. Das ist keine Berechtigung: Dafür gibt es die Rollen.',
    readOnly: '{{field}} hier nicht ändern lassen',
    opens: 'Klick auf eine Zeile öffnet',
    opensNothing: 'Nichts: Die Zeile wird ausgewählt',
    opensHint:
      'Eine Seite dieser Tabelle mit dem angeklickten Datensatz: Ihre Detail- und verknüpften Blöcke zeigen diesen Datensatz.',
    editInPlace: 'Im Block selbst bearbeiten, nicht in einem Dialog',
    relatedVia: 'Datensätze von',
    relatedOption: '{{table}} (über {{field}})',
    noLinks: 'Noch keine Tabelle ist mit dieser verknüpft.',
    heading: 'Blöcke',
    description:
      'Die Seite zeigt ihre Blöcke von oben nach unten. Was jemand darin tun kann, folgt den Rechten seiner Rolle an der Tabelle.',
    label: 'Block {{index}}: {{kind}}',
    moveUp: 'Block {{kind}} nach oben',
    moveDown: 'Block {{kind}} nach unten',
    remove: 'Block {{kind}} entfernen',
    title: 'Überschrift',
    titlePlaceholder: 'Ohne Überschrift',
    fields: 'Angezeigte Felder',
    required: '(Pflicht)',
    add: 'Block hinzufügen:',
    noFields: 'Wählen Sie mindestens ein Feld.',
    missingRequired: 'Ein Formular muss alle Pflichtfelder anbieten.',
    fieldsHint:
      'In dieser Reihenfolge angezeigt; die Pfeile verschieben ein Feld.',
    otherFields: 'Weitere Felder',
    fieldUp: '{{field}} nach oben',
    fieldDown: '{{field}} nach unten',
    width: 'Breite',
    widths: {
      w12: 'Ganze Zeile',
      w9: 'Drei Viertel',
      w8: 'Zwei Drittel',
      w6: 'Hälfte',
      w4: 'Ein Drittel',
      w3: 'Ein Viertel',
    },
    columns: 'Feldspalten',
    columnCounts: {
      c1: '1 Spalte',
      c2: '2 Spalten',
      c3: '3 Spalten',
      c4: '4 Spalten',
    },
    fieldSpan: 'Spalten für {{field}}',
    spanCounts: {
      s1: '1 Sp.',
      s2: '2 Sp.',
      s3: '3 Sp.',
      s4: '4 Sp.',
    },
    colorsOf: 'Farben von {{field}}',
    colorOf: 'Farbe von {{value}} in {{field}}',
    noColor: 'Keine Farbe',
    colorNames: {
      gray: 'Grau',
      red: 'Rot',
      orange: 'Orange',
      yellow: 'Gelb',
      green: 'Grün',
      blue: 'Blau',
      purple: 'Lila',
    },
    counts: 'Anzahl der Datensätze je Ansicht anzeigen',
    kinds: {
      external: 'Externe Tabelle',
      chart: 'Diagramm',
      calendar: 'Kalender',
      kanban: 'Kanban',
      related: 'Verknüpfte Datensätze',
      table: 'Tabelle',
      form: 'Formular',
      details: 'Details',
    },
    hints: {
      external:
        'Die Datensätze einer Tabelle einer anderen Datenbank, nur lesend; wahlweise die zum Datensatz der Seite',
      chart:
        'Eine Summe der Datensätze, als eine Zahl oder ein Balken je Auswahl; Diagramme nebeneinander ergeben ein Dashboard',
      calendar:
        'Die Datensätze in einem Monatskalender nach einem Datum; ziehen Sie einen Datensatz auf einen anderen Tag, um ihn zu ändern',
      kanban:
        'Die Datensätze als Karten in einer Spalte je Auswahl; ziehen Sie eine Karte, um sie zu ändern',
      related:
        'Listet die Datensätze einer anderen Tabelle, die mit dem gewählten Datensatz verknüpft sind',
      table: 'Listet die Datensätze; eine Zeile kann ausgewählt werden',
      form: 'Fügt einen Datensatz hinzu',
      details: 'Zeigt den in der Tabelle ausgewählten Datensatz',
    },
  },
  tabs: {
    label: 'Seitenreiter',
    drag: 'Auf einen anderen Reiter ziehen, um die Reihenfolge zu ändern',
    moveLeft: 'Diesen Reiter nach links verschieben',
    moveRight: 'Diesen Reiter nach rechts verschieben',
    blockTab: 'Reiter',
    noTab: 'Kein Reiter: auf allen sichtbar',
    blockTabHint: 'Blöcke mit demselben Reiter erscheinen zusammen darunter.',
    rename: 'Diesen Reiter umbenennen',
    add: 'Neuer Reiter',
    newName: 'Reiter {{number}}',
    empty: 'Dieser Reiter hat noch keine Blöcke.',
  },
  buttons: {
    title: 'Schaltflächen',
    hint: 'Jede Schaltfläche setzt Felder des angezeigten Datensatzes, etwa seinen Status. Die Regeln der Tabelle laufen wie bei jeder Änderung.',
    noFields:
      'Die Tabelle hat kein Auswahl- oder Ja/Nein-Feld, das eine Schaltfläche setzen kann.',
    label: 'Schaltfläche {{index}}',
    buttonTitle: 'Titel der Schaltfläche {{index}}',
    titlePlaceholder: 'Etwa Zurück an Stufe 0',
    untitled: 'Schaltfläche ohne Titel',
    color: 'Farbe von {{button}}',
    colors: {
      default: 'Standard',
      green: 'Grün',
      yellow: 'Gelb',
      red: 'Rot',
    },
    remove: '{{button}} entfernen',
    sets: 'Setzt {{field}} auf',
    value: 'Wert, auf den {{button}} {{field}} setzt',
    removeField: '{{button}} setzt {{field}} nicht mehr',
    addField: 'Weiteres Feld, das {{button}} setzt',
    addFieldOption: '+ Weiteres Feld setzen',
    add: 'Schaltfläche hinzufügen',
    untitledProblem: 'Geben Sie jeder Schaltfläche einen Titel.',
  },
  designer: {
    wide: 'Volle Breite',
    drag: 'Block {{kind}} ziehen',
    edit: 'Seite bearbeiten',
    editOnPage: 'Auf der Seite bearbeiten',
    editing: 'Diese Seite wird bearbeitet',
    hint: 'Was Sie sehen, sehen die Nutzer nach dem Speichern.',
    addHere: 'Hier einen Block hinzufügen',
    chooseKind: 'Blockart wählen',
    chooseChart: 'Diagrammart wählen',
    backToKinds: 'Zurück zu den Blockarten',
    full: 'Eine Seite hat höchstens 10 Blöcke.',
    configure: 'Block {{kind}} konfigurieren',
    configureShort: 'Konfigurieren',
    blockInvalid: 'Bitte prüfen',
    settings: 'Blockeinstellungen',
    settingsOf: 'Block {{kind}}',
    pickBlock: 'Klicken Sie auf einen Block, um ihn zu konfigurieren.',
    descriptionPlaceholder: 'Keine Beschreibung',
    relatedAfterSave:
      'Dieser Block zeigt seine Datensätze, sobald die Seite gespeichert ist.',
    formPreview:
      'Das Formular fügt nichts hinzu, solange die Seite bearbeitet wird.',
    detailsSample:
      'Vorschau mit Datensatz {{id}}, dem neuesten. Aus einer Tabellenzeile geöffnet, zeigt die Seite den Datensatz dieser Zeile.',
    detailsNoRecord:
      'Noch keine Datensätze: Die Felder zeigen ihre Werte, sobald die Tabelle einen hat.',
  },
  openPages: {
    editInPlace: 'Datensatz {{id}} wird geändert',
    recordNotFound: 'Diese Datensatzadresse ist ungültig.',
    addRelated: 'Hinzufügen',
    title: 'Seiten',
    description: 'Die Seiten, die Ihr Team für seine Systeme eingerichtet hat.',
    loadFailed: 'Die Seiten konnten nicht geladen werden.',
    empty: 'Noch keine Seiten für Sie',
    emptyDescription:
      'Seiten erscheinen hier, sobald ein Administrator Ihrer Rolle Zugriff auf die Tabelle gibt, die sie zeigen.',
    notFound: 'Diese Seite gibt es nicht.',
    noAccess: 'Ihre Rolle kann diese Seite nicht öffnen',
    noAccessDescription:
      'Ein Administrator gibt Zugriff auf die Tabelle der Seite unter Rollen und Berechtigungen › eine Rolle › Builder-Tabellen.',
    formTitle: 'Neuer Datensatz',
    formNoAccess: 'Ihre Rolle kann hier keine Datensätze hinzufügen.',
    submit: 'Hinzufügen',
    created: 'Datensatz {{id}} hinzugefügt.',
    detailsTitle: 'Details',
    selectRecord:
      'Wählen Sie eine Zeile der Tabelle, um ihre Details zu sehen.',
    edit: 'Bearbeiten',
  },
  totals: {
    title: 'Summen',
    hint: 'Unter der Spalte, über alle Datensätze der Liste mit ihrer Suche und ihren Bedingungen.',
    none: 'Keine Summe',
    of: 'Summe von {{field}}',
    all: 'Alle Gruppen',
    kinds: {
      sum: 'Σ',
      avg: 'Ø',
      min: 'Min.',
      max: 'Max.',
      count: 'Anz.',
    },
    names: {
      sum: 'Summe',
      avg: 'Durchschnitt',
      min: 'Kleinster Wert',
      max: 'Größter Wert',
      count: 'Anzahl Werte',
    },
  },
  rowColors: {
    title: 'Zeilenfarben',
    hint: 'Färbt die Zeilen, deren Datensatz alle Bedingungen erfüllt, etwa rot, solange die Frist vor heute liegt. Die erste passende gilt.',
    color: 'Farbe',
    remove: 'Diese Farbe entfernen',
    add: 'Zeilenfarbe hinzufügen',
  },
  conditions: {
    today: 'heute',
    me: 'Ich (wer angemeldet ist)',
    button: 'Filtern',
    clear: 'Filter entfernen',
    add: 'Bedingung hinzufügen',
    remove: 'Bedingung entfernen',
    field: 'Feld',
    operator: 'Vergleich',
    value: 'Wert',
    chooseValue: '— Wählen —',
    buttonCount_one: 'Filtern ({{count}})',
    buttonCount_other: 'Filtern ({{count}})',
    ops: {
      eq: 'ist',
      ne: 'ist nicht',
      contains: 'enthält',
      notContains: 'enthält nicht',
      gt: 'ist größer als',
      gte: 'ist mindestens',
      lt: 'ist kleiner als',
      lte: 'ist höchstens',
      empty: 'ist leer',
      notEmpty: 'ist ausgefüllt',
    },
    dateOps: {
      eq: 'ist am',
      ne: 'ist nicht am',
      gt: 'ist nach dem',
      gte: 'ist ab dem',
      lt: 'ist vor dem',
      lte: 'ist bis zum',
    },
  },
  views: {
    label: 'Ansichten',
    all: 'Alle',
    title: 'Gespeicherte Ansichten',
    hint: 'Reiter über der Tabelle, jeder mit den Datensätzen, die seine Bedingungen erfüllen, in seiner Reihenfolge.',
    name: 'Name der Ansicht',
    namePlaceholder: 'Zum Beispiel Offen',
    remove: 'Ansicht {{title}} entfernen',
    sortField: 'Reihenfolge',
    newestFirst: 'Neueste zuerst',
    sortBy: 'Nach {{field}}',
    sortDirection: 'Richtung',
    ascending: 'Aufsteigend',
    descending: 'Absteigend',
    add: 'Ansicht hinzufügen',
  },
  roleTab: {
    levels: {
      none: 'Nein',
      own: 'Nur eigene',
      all: 'Alle',
    },
    levelsHint:
      '«Nur eigene» erreicht die Datensätze, die die Person angelegt hat. Ein Datensatz, den eine Regel angelegt hat oder der vor dem Speichern des Erstellers entstand, hat keinen Eigentümer.',
    fieldsTitle: 'Eingeschränkte Felder',
    fieldsDescription:
      'Nur die hier angekreuzten Rollen sehen oder ändern diese Felder, unabhängig davon, was sie mit der Tabelle dürfen.',
    field: 'Feld',
    droppedField: '{{name}} (gelöschtes Feld)',
    title: 'Builder-Tabellen',
    description:
      'Was diese Rolle mit den Datensätzen der im visuellen Builder gebauten Tabellen tun darf. Das Bauen von Tabellen wird separat unter Visueller Builder gewährt.',
    everyTable: 'Alle Tabellen',
    everyTableHint: 'Auch später erstellte Tabellen.',
    droppedTable: '{{name}} (gelöschte Tabelle)',
    table: 'Tabelle',
  },
  export: {
    listFormatLeftOut:
      'Die Seite {{page}} gruppiert Datensätze, zeigt Summen oder färbt Zeilen in {{blocks}} Tabellenblock/-blöcken; die exportierten Seiten listen die Datensätze ohne diese.',
    formulasLeftOut:
      'Die berechneten Felder von «{{table}}» ({{fields}}) werden mit ihren Werten exportiert, aber vom erzeugten Code nicht berechnet.',
    chartsLeftOut:
      'Die Seite {{page}} zeigt {{blocks}} Diagrammblock/-blöcke, die die exportierte Seite auslässt.',
    calendarAsTable:
      'Die Seite {{page}} zeigt {{blocks}} Kalenderblock/-blöcke, als Tabellenblöcke exportiert.',
    kanbanAsTable:
      'Die Seite {{page}} zeigt {{blocks}} Kanban-Block/Blöcke, exportiert als Tabellenblöcke.',
    usersAsText:
      'Die Benutzerfelder von «{{table}}» ({{fields}}) werden zu Text mit der ID des Benutzers; der erzeugte Code prüft den Benutzer nicht und benachrichtigt ihn nicht.',
    documentsLeftOut:
      '{{documents}} druckbare(s) Dokument(e) dieser Tabellen werden nicht exportiert.',
    publicFormsLeftOut:
      '{{forms}} öffentliche(s) Formular(e) dieser Tabellen werden nicht exportiert.',
    restrictedLeftOut:
      'Einige Felder von «{{table}}» ({{fields}}) sind eingeschränkt; der erzeugte Code zeigt sie allen, die die Tabelle lesen, und führt keinen Verlauf.',
    behavioursLeftOut:
      'Einige Felder von „{{table}}“ ({{fields}}) erlauben nur bestimmte Änderungen oder sind unter einer Bedingung Pflicht; der erzeugte Code prüft das nicht.',
    attachmentsLeftOut:
      'Die Anhangfelder von „{{table}}“ ({{fields}}) und ihre Dateien werden nicht exportiert.',
    heading: 'In Code exportieren',
    open: 'Exportieren…',
    summary:
      'Schreibt die Tabellen und die Seiten, die sie zeigen, als TypeScript für eine Anwendung aus der Standardvorlage, damit ein gewachsenes System ohne Neubau auf den Code-Weg wechseln kann, mit oder ohne KI.',
    title: 'In Code exportieren',
    description:
      'Der Download enthält eine Migration pro Tabelle, eine Datensatz-API mit ihren Berechtigungen und die Seiten. Hier ändert sich nichts, bis jemand aus der Entwicklung die Dateien zur Anwendung hinzufügt und ihre Migrationen ausführt.',
    sectionTitle: 'Titel des Abschnitts',
    sectionTitleHint:
      'Der Titel des Abschnitts, den die Tabellen unter Rollen und Berechtigungen erhalten, etwa Ausleihen.',
    module: 'Modulname',
    moduleHint:
      'In camelCase. Benennt die Ordner, den API-Pfad (/api/{Modul}) und den Abschnitt im Rolleneditor.',
    tables: 'Tabellen',
    tablesHint:
      'Die Seiten, die die gewählten Tabellen zeigen, werden mitexportiert. Regeln werden nicht exportiert.',
    noTables: 'Es gibt noch keine Tabellen zum Exportieren.',
    download: 'Herunterladen',
    done: '{{files}} Dateien als {{file}} heruntergeladen.',
    next: 'Entpacken Sie es im Stammverzeichnis der Anwendung und folgen Sie der enthaltenen {{guide}}: Sie nennt die hinzuzufügenden Zeilen, die auszuführende Migration und die zu vergebenden Berechtigungen. Nach der Migration listet der Builder diese Tabellen nicht mehr; löschen Sie hier ihre Seiten und Regeln.',
    rulesLeftOut:
      '{{rules}} Regel(n) dieser Tabellen werden nicht exportiert: Der Code sendet keine Benachrichtigungen.',
    fieldsLeftOut:
      'Die Seite {{page}} zeigt Felder, die ihre Tabelle nicht mehr hat ({{fields}}); sie werden weggelassen.',
    filterLeftOut:
      'Die Seite „{{page}}“ listet in ihren Tabellenblöcken nur einige Datensätze; die exportierte Seite listet alle.',
    viewsLeftOut:
      'Die Seite {{page}} hat gespeicherte Ansichten ({{views}}), eine Suche und Sortierung nach Spalten, die nicht exportiert werden.',
    relatedLeftOut:
      'Die Seite {{page}} hat {{blocks}} Block/Blöcke mit verknüpften Datensätzen, die nicht exportiert werden.',
  },
  comments: {
    title: 'Kommentare',
    new: 'Neuer Kommentar',
    placeholder:
      'Kommentar schreiben… Mit Erwähnen benachrichtigen Sie jemanden.',
    send: 'Kommentieren',
    failed: 'Der Kommentar konnte nicht gespeichert werden.',
    delete: 'Kommentar löschen',
    empty: 'Noch keine Kommentare.',
    loadFailed: 'Die Kommentare konnten nicht geladen werden.',
    earlier_one: '{{count}} früheren Kommentar anzeigen',
    earlier_other: '{{count}} frühere Kommentare anzeigen',
    mention: 'Erwähnen',
    mentionSearch: 'Person zum Erwähnen suchen',
    mentionChoose: '— Wählen, wen Sie erwähnen —',
    mentionNone: '— Niemand gefunden, der diese Tabelle liest —',
    mentionUnavailable: '— Personen können nicht aufgelistet werden —',
  },
  charts: {
    noField:
      'Dieses Diagramm zeigt ein Feld, das Sie nicht sehen können oder das es nicht mehr gibt.',
    recordCount: 'Anzahl der Datensätze',
    type: 'Anzeigen als',
    measure: 'Kennzahl',
    types: {
      number: 'KPI-Karte',
      gauge: 'Tachometer',
      bars: 'Balken',
      columns: 'Säulen',
      line: 'Linie',
      area: 'Fläche',
      pie: 'Kreis',
      donut: 'Ring',
      funnel: 'Trichter',
      treemap: 'Treemap',
      waterfall: 'Wasserfall',
      heatmap: 'Heatmap',
      table: 'Tabelle',
      scatter: 'Streuung',
    },
    groupBy: 'Gruppieren nach',
    unavailable:
      'Diese Tabelle hat kein Feld, das dieses Diagramm verwenden kann.',
    linkedGroup: 'Über {{link}}',
    unreadable: 'Kein Zugriff',
    bucket: 'Zeitraum',
    buckets: {
      day: 'Tag',
      month: 'Monat',
      quarter: 'Quartal',
      year: 'Jahr',
    },
    seriesBy: 'Aufteilen nach',
    rowsBy: 'Zeilen nach',
    noSeries: 'Nicht aufteilen',
    goal: 'Ziel (optional)',
    gaugeGoal: 'Ziel, das Ende der Skala',
    ofGoal: '{{share}} des Ziels von {{goal}}',
    xAxis: 'Horizontale Achse',
    yAxis: 'Vertikale Achse',
    points: '{{x}} × {{y}}: {{shown}} von {{total}} Datensätzen',
    other: 'Andere',
    hiddenSeries: '{{hidden}} weitere nicht angezeigt',
    quarter: 'Q{{quarter}} {{year}}',
    rise: 'Zunahme',
    fall: 'Abnahme',
    sum: 'Summe',
    totals: {
      sum: 'Summe von {{field}}',
      avg: 'Durchschnitt von {{field}}',
      min: 'Kleinster Wert von {{field}}',
      max: 'Größter Wert von {{field}}',
      count: 'Datensätze mit {{field}}',
    },
  },
  calendar: {
    noField:
      'Dieser Kalender ordnet nach einem Feld an, das Sie nicht sehen können oder das es nicht mehr gibt.',
    previous: 'Vorheriger Monat',
    next: 'Nächster Monat',
    today: 'Heute',
    add: 'Datensatz am {{day}} hinzufügen',
    more_one:
      '{{count}} weiterer Datensatz dieses Monats wird nicht angezeigt; grenzen Sie den Block mit Bedingungen ein.',
    more_other:
      '{{count}} weitere Datensätze dieses Monats werden nicht angezeigt; grenzen Sie den Block mit Bedingungen ein.',
  },
  kanban: {
    noField:
      'Dieses Kanban gruppiert nach einem Feld, das Sie nicht sehen können oder das nicht mehr existiert.',
    noValue: 'Kein Wert',
    more_one: '{{count}} weitere Karte',
    more_other: '{{count}} weitere Karten',
    moveTo: 'Datensatz {{id}} verschieben nach',
    moveToPlaceholder: 'Verschieben nach…',
  },
  templates: {
    title: 'Datensatzvorlagen',
    new: 'Neue Vorlage',
    description:
      'Werte, mit denen ein neuer Datensatz dieser Tabelle beginnen kann, etwa ein wiederkehrendes Ticket oder eine Standardbestellung. Wer Datensätze anlegen darf, wählt eine im Formular; sie füllt nur die Felder aus, die die Person ändern darf, und der Datensatz wird beim Speichern wie üblich geprüft.',
    empty: 'Noch keine Vorlagen.',
    edit: 'Vorlage «{{title}}» bearbeiten',
    delete: 'Vorlage «{{title}}» löschen',
    fieldsHint:
      'Haken Sie die Felder an, die die Vorlage ausfüllt. Dateien sowie nummerierte, berechnete und eindeutige Felder können nicht Teil einer Vorlage sein.',
    fill: '«{{field}}» ausfüllen',
    startFrom: 'Mit einer Vorlage beginnen',
    none: 'Keine Vorlage',
  },
  batch: {
    select: 'Datensatz {{id}} auswählen',
    selectPage: 'Alle Datensätze dieser Seite auswählen',
    selected_one: '{{count}} ausgewählt',
    selected_other: '{{count}} ausgewählt',
    edit: 'Auswahl bearbeiten',
    clear: 'Auswahl aufheben',
    title_one: '{{count}} Datensatz bearbeiten',
    title_other: '{{count}} Datensätze bearbeiten',
    description:
      'Haken Sie die zu ändernden Felder an und füllen Sie sie aus; die übrigen bleiben, wie jeder Datensatz sie hat. Jeder Datensatz wird geändert, als würde er allein bearbeitet, mit seinem Verlauf und seinen Regeln.',
    change: '«{{field}}» ändern',
    chooseField: 'Haken Sie mindestens ein Feld an.',
    noFields:
      'Keines der Felder kann in mehreren Datensätzen zugleich geändert werden.',
    apply_one: 'Auf {{count}} Datensatz anwenden',
    apply_other: 'Auf {{count}} Datensätze anwenden',
    updated_one: '{{count}} Datensatz geändert.',
    updated_other: '{{count}} Datensätze geändert.',
    failed_one: '{{count}} Datensatz wurde nicht geändert:',
    failed_other: '{{count}} Datensätze wurden nicht geändert:',
  },
  trash: {
    button: 'Papierkorb',
    title: 'Papierkorb von {{table}}',
    description:
      'Gelöschte Datensätze, zuletzt gelöschte zuerst. Beim Wiederherstellen kommt ein Datensatz mit seinen Werten zurück, geprüft gegen die Tabelle in ihrem jetzigen Zustand; Dateien und Kommentare kommen nicht zurück.',
    empty: 'Der Papierkorb ist leer.',
    deletedBy: 'Gelöscht von {{who}} · {{when}}',
    restore: 'Wiederherstellen',
    newId:
      'Als Datensatz {{id}} wiederhergestellt, da ein anderer Datensatz jetzt seine ID hat.',
  },
  history: {
    title: 'Verlauf',
    byRule: 'Regel «{{rule}}»',
    bySystem: 'System',
    loadFailed: 'Der Verlauf konnte nicht geladen werden.',
    empty: 'Noch keine Änderungen erfasst.',
    events: {
      created: 'hat den Datensatz angelegt',
      updated: 'hat geändert',
      deleted: 'hat den Datensatz gelöscht',
      restored: 'hat den Datensatz wiederhergestellt',
    },
    fromTo: '{{from}} → {{to}}',
    more_one: '{{count}} weitere Änderung anzeigen',
    more_other: '{{count}} weitere Änderungen anzeigen',
  },
  publicForms: {
    title: 'Öffentliche Formulare',
    new: 'Neues öffentliches Formular',
    description:
      'Formulare, die jeder ohne Anmeldung ausfüllen kann, etwa eine Supportanfrage oder eine Anmeldung; jedes fügt dieser Tabelle einen Datensatz hinzu. Teilen Sie die Adresse; Besucher sehen nur das Formular, nie die Datensätze.',
    empty: 'Noch keine öffentlichen Formulare.',
    off: 'Geschlossen',
    usage_one:
      '{{count}} Einsendung am letzten Tag · höchstens {{daily}} pro Tag und {{hourly}} pro Stunde von einem Absender',
    usage_other:
      '{{count}} Einsendungen am letzten Tag · höchstens {{daily}} pro Tag und {{hourly}} pro Stunde von einem Absender',
    copy: 'Adresse von „{{title}}“ kopieren',
    openForm: '„{{title}}“ öffnen',
    edit: 'Öffentliches Formular „{{title}}“ bearbeiten',
    delete: 'Öffentliches Formular „{{title}}“ löschen',
    guards:
      'Der Browser löst vor dem Senden eine kurze Aufgabe statt eines Captchas, und das Formular weist Absender über seinen Grenzen ab.',
    intro: 'Text über den Feldern',
    fields: 'Auszufüllende Felder',
    unreachable:
      'Kein öffentliches Formular kann dieser Tabelle Datensätze hinzufügen: Sie verlangt Felder, die ein Besucher nicht ausfüllen kann ({{fields}}). Geben Sie ihnen einen Standardwert oder machen Sie sie optional.',
    required: 'Pflichtfeld',
    fieldsHint:
      'Besucher füllen nur nicht eingeschränkte Text-, Zahl-, Ja/Nein-, Datums- und Auswahlfelder aus. Pflichtfelder sind immer enthalten.',
    message: 'Nachricht nach dem Senden',
    thanks: 'Danke! Wir haben Ihre Einsendung erhalten.',
    hourly: 'Einsendungen pro Stunde von einem Absender',
    daily: 'Einsendungen pro Tag insgesamt',
    enabled: 'Einsendungen annehmen',
    closed: 'Dieses Formular ist nicht verfügbar.',
    loading: 'Formular wird geladen…',
    fillIn: 'Füllen Sie die markierten Felder aus.',
    sending: 'Wird gesendet…',
    send: 'Senden',
  },
  webhooks: {
    title: 'Webhooks',
    new: 'Neuer Webhook',
    description:
      'Senden Sie die Änderungen an den Datensätzen dieser Tabelle sofort an ein anderes System, etwa ein Automatisierungswerkzeug oder einen Chatkanal. Jede Zustellung ist ein signierter JSON-POST mit dem ganzen Datensatz, eingeschränkte Felder eingeschlossen.',
    empty: 'Noch keine Webhooks.',
    off: 'Aus',
    ping: 'Test an „{{title}}“ senden',
    history: 'Letzte Zustellungen von „{{title}}“',
    edit: 'Webhook „{{title}}“ bearbeiten',
    delete: 'Webhook „{{title}}“ löschen',
    delivered: 'Zugestellt ({{status}})',
    unreached: 'Nicht erreicht',
    refused: 'Abgelehnt ({{status}})',
    duration: '{{duration}} ms',
    noDeliveries: 'Noch nichts gesendet.',
    safety:
      'Nur https-Adressen im öffentlichen Internet werden angenommen und bei jeder Zustellung erneut geprüft. Eine Zustellung wartet höchstens 10 Sekunden, folgt keiner Weiterleitung und wird nicht wiederholt.',
    url: 'Adresse',
    sends: 'Senden bei',
    enabled: 'Änderungen senden',
    secret: 'Signaturschlüssel',
    copySecret: 'Signaturschlüssel kopieren',
    rotate: 'Neuer Schlüssel',
    signature:
      'Jede Zustellung trägt den Header {{header}}: t={Sekunden},v1={HMAC-SHA256 von „Sekunden.Inhalt“ mit diesem Schlüssel}. Prüfen Sie ihn und die Zeit, bevor Sie einer Zustellung vertrauen.',
    events: {
      created: 'Datensatz angelegt',
      updated: 'Datensatz geändert',
      deleted: 'Datensatz gelöscht',
      ping: 'Test',
    },
  },
  documents: {
    title: 'Dokumente',
    description:
      'Dokumente, die ein Datensatz dieser Tabelle druckt, etwa ein Arbeitsauftrag oder eine Quittung, mit seinen Werten gefüllt. Wer einen Datensatz liest, darf ihn drucken und sieht nur die Felder, die er lesen darf.',
    new: 'Neues Dokument',
    edit: '«{{title}}» bearbeiten',
    delete: '«{{title}}» löschen',
    empty: 'Noch keine Dokumente.',
    body: 'Text',
    insert: 'Einfügen',
    chooseField: 'Feld wählen…',
    today: 'Heutiges Datum',
    syntax:
      'Schreiben Sie {{field}} für einen Wert des Datensatzes, # oder ## am Zeilenanfang für eine Überschrift, **Wörter** für Fettdruck und --- für eine Linie.',
    preview: 'Vorschau',
    print: 'Drucken',
    printRecord: 'Datensatz {{id}} drucken',
    printTitle: 'Datensatz {{id}} drucken',
    document: 'Dokument',
  },
  external: externalDeDE,
  inspector: inspectorDeDE,
};

export default deDE;
