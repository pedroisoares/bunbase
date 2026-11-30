import type { VisualBuilderResource } from './en-US.js';

const idID: VisualBuilderResource = {
  nav: {
    visualBuilder: 'Pembangun visual',
    visualBuilderDescription:
      'Buat tabel, halaman, dan aturan tanpa kode atau AI.',
  },
  access: {
    section: 'Pembangun visual',
    settings: {
      studio: 'Pembangun visual',
    },
    actions: {
      use: 'Gunakan',
      manage: 'Kelola tabel',
    },
  },
  page: {
    title: 'Pembangun visual',
    description:
      'Bangun sistem melalui antarmuka, tanpa kode dan tanpa AI. Asisten AI tetap menjadi cara membangun bawaan; pembangun visual ditujukan bagi tim yang tidak memiliki akses ke AI.',
    restricted:
      'Hanya orang yang diberi «Pembangun visual · Gunakan» oleh administrator yang melihat halaman ini. Berikan kepada tim sistem TI dan pengguna teknis yang merancang sistem, jangan pernah kepada semua anggota.',
    loading: 'Memuat…',
    loadFailed: 'Izin Anda tidak dapat dimuat.',
  },
  permissions: {
    title: 'Izin Anda',
    use: 'Gunakan',
    useGranted: 'Anda dapat membuka pembangun visual.',
    manage: 'Kelola tabel',
    manageGranted:
      'Anda dapat membuat, mengubah, dan menghapus tabel pembangun.',
    manageMissing:
      'Anda dapat melihat tabel pembangun tetapi tidak dapat mengubahnya. Mintalah «Pembangun visual · Kelola tabel» kepada administrator.',
  },
  tables: {
    title: 'Tabel pembangun',
    empty: 'Belum ada tabel',
    emptyDescription:
      'Tabel yang dibuat di pembangun visual akan tercantum di sini. Tabel tersebut disimpan terpisah dari tabel yang didefinisikan oleh kode aplikasi.',
  },
};

export default idID;
