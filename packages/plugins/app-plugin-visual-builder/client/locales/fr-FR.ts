import type { VisualBuilderResource } from './en-US.js';

const frFR: VisualBuilderResource = {
  nav: {
    visualBuilder: 'Constructeur visuel',
    visualBuilderDescription:
      'Créez des tables, des pages et des règles sans code ni IA.',
  },
  access: {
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
  },
};

export default frFR;
