import type { VisualBuilderResource } from './en-US.js';

const deDE: VisualBuilderResource = {
  nav: {
    visualBuilder: 'Visueller Builder',
    visualBuilderDescription:
      'Tabellen, Seiten und Regeln ohne Code und ohne KI erstellen.',
  },
  access: {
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
    loadFailed:
      'Diese Tabelle konnte nicht geladen werden. Vielleicht wurde sie gelöscht.',
  },
  fields: {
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
    text: 'Kurzer Text',
    longText: 'Langer Text',
    integer: 'Ganzzahl',
    decimal: 'Dezimalzahl',
    boolean: 'Ja / Nein',
    date: 'Datum',
    datetime: 'Datum und Uhrzeit',
    choice: 'Auswahl',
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
  actions: {
    cancel: 'Abbrechen',
    save: 'Speichern',
  },
  errors: {
    TABLE_EXISTS: 'Eine Tabelle mit diesem Namen gibt es bereits.',
    FIELD_EXISTS: 'Diese Tabelle hat bereits ein Feld mit diesem Namen.',
    CHOICES_REMOVED:
      'Vorhandene Werte können nicht entfernt werden, da Datensätze sie verwenden können.',
    CONFIRMATION_REQUIRED: 'Geben Sie zur Bestätigung den genauen Namen ein.',
    INVALID_INPUT:
      'Einige Werte sind ungültig. Prüfen Sie Namen, Titel und Auswahlwerte.',
    AUTHORIZATION_DENIED:
      'Ihnen fehlt «Visueller Builder · Tabellen verwalten».',
    unknown: 'Etwas ist schiefgelaufen. Versuchen Sie es erneut.',
  },
};

export default deDE;
