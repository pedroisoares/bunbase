import type { VisualBuilderResource } from './en-US.js';

const esES: VisualBuilderResource = {
  nav: {
    visualBuilder: 'Constructor visual',
    visualBuilderDescription: 'Crea tablas, páginas y reglas sin código ni IA.',
  },
  access: {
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
  },
};

export default esES;
