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
  },
};

export default deDE;
