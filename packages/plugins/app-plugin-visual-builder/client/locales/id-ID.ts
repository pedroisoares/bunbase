import type { VisualBuilderResource } from './en-US.js';

const idID: VisualBuilderResource = {
  nav: {
    visualBuilder: 'Pembangun visual',
    visualBuilderDescription:
      'Buat tabel, halaman, dan aturan tanpa kode atau AI.',
  },
  access: {
    tableActions: {
      read: 'Lihat',
      create: 'Buat',
      update: 'Ubah',
      delete: 'Hapus',
    },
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
    tableTitle: 'Judul',
    tableName: 'Nama',
    description: 'Deskripsi',
    new: 'Tabel baru',
    loadFailed: 'Tabel tidak dapat dimuat.',
  },
  table: {
    tabs: {
      fields: 'Kolom',
      records: 'Catatan',
    },
    systemTitles: {
      id: 'ID',
      createdAt: 'Dibuat pada',
      updatedAt: 'Diubah pada',
    },
    physical: 'tabel basis data {{tableName}}',
    edit: 'Ubah',
    drop: 'Hapus tabel',
    fields: 'Kolom',
    addField: 'Tambah kolom',
    system: 'Otomatis',
    actions: 'Tindakan',
    editField: 'Ubah {{title}}',
    dropField: 'Hapus {{title}}',
    loadFailed: 'Tabel ini tidak dapat dimuat. Mungkin sudah dihapus.',
  },
  fields: {
    new: 'Kolom baru',
    title: 'Judul',
    kind: 'Jenis',
    name: 'Nama',
    nameHint:
      'Diawali huruf kecil; hanya huruf dan angka. Tidak dapat diubah nanti.',
    required: 'Wajib',
    optionalWhenAdded:
      'Kolom yang ditambahkan ke tabel yang sudah ada bersifat opsional, karena catatan yang sudah ada belum punya nilai untuknya.',
    remove: 'Buang kolom',
    choices: 'Pilihan',
    choicesHint:
      'Satu pilihan per baris. Pilihan bisa ditambah nanti, tetapi tidak pernah dihapus.',
  },
  kinds: {
    text: 'Teks pendek',
    longText: 'Teks panjang',
    integer: 'Bilangan bulat',
    decimal: 'Bilangan desimal',
    boolean: 'Ya / tidak',
    date: 'Tanggal',
    datetime: 'Tanggal dan waktu',
    choice: 'Pilihan',
  },
  create: {
    title: 'Tabel baru',
    description:
      'Tabel dibuat di basis data begitu Anda mengonfirmasi. Anda bisa menambah kolom nanti.',
    fields: 'Kolom',
    systemFields:
      'Setiap tabel juga mendapat id, tanggal dibuat, dan tanggal diubah yang terisi otomatis.',
    addField: 'Tambah kolom lain',
    submit: 'Buat tabel',
  },
  addField: {
    title: 'Tambah kolom ke {{table}}',
    submit: 'Tambah kolom',
  },
  edit: {
    title: 'Ubah {{title}}',
    choicesKept:
      'Pertahankan semua pilihan yang ada; Anda hanya bisa menambah yang baru.',
  },
  drop: {
    tableTitle: 'Hapus tabel {{title}}?',
    fieldTitle: 'Hapus kolom {{title}}?',
    tableWarning:
      'Tabel dan semua catatannya dihapus dari basis data. Ini tidak dapat dibatalkan.',
    fieldWarning:
      'Kolom dan nilainya di setiap catatan dihapus dari basis data. Ini tidak dapat dibatalkan.',
    records_one: '{{count}} catatan akan kehilangan data ini.',
    records_other: '{{count}} catatan akan kehilangan data ini.',
    typeName: 'Ketik {{name}} untuk mengonfirmasi',
    confirm: 'Hapus permanen',
  },
  actions: {
    cancel: 'Batal',
    save: 'Simpan',
  },
  errors: {
    RECORD_NOT_FOUND: 'Catatan ini sudah tidak ada.',
    TABLE_EXISTS: 'Sudah ada tabel dengan nama ini.',
    FIELD_EXISTS: 'Tabel ini sudah punya kolom dengan nama ini.',
    CHOICES_REMOVED:
      'Pilihan yang ada tidak dapat dihapus karena mungkin dipakai catatan.',
    CONFIRMATION_REQUIRED: 'Ketik nama yang persis untuk mengonfirmasi.',
    INVALID_INPUT:
      'Beberapa nilai tidak valid. Periksa nama, judul, dan pilihan.',
    AUTHORIZATION_DENIED:
      'Anda tidak memiliki «Pembangun visual · Kelola tabel».',
    unknown: 'Terjadi kesalahan. Coba lagi.',
  },
  records: {
    none: '— Tidak ada —',
    editTitle: 'Ubah catatan {{id}}',
    newTitle: 'Catatan baru di {{table}}',
    invalid: 'Periksa kolom berikut: {{fields}}.',
    deleteTitle: 'Hapus catatan {{id}}',
    deleteWarning:
      'Catatan dihapus dari basis data. Ini tidak dapat dibatalkan.',
    delete: 'Hapus',
    yes: 'Ya',
    no: 'Tidak',
    noAccess: 'Peran Anda tidak dapat melihat catatan ini',
    noAccessDescription:
      'Membangun tabel tidak memberi akses ke datanya. Administrator memberikannya per tabel di Peran dan izin › sebuah peran › Tabel pembangun.',
    loadFailed: 'Catatan tidak dapat dimuat.',
    count_one: '{{count}} catatan',
    count_other: '{{count}} catatan',
    new: 'Catatan baru',
    empty: 'Belum ada catatan.',
    previous: 'Sebelumnya',
    next: 'Berikutnya',
    page: 'Halaman {{page}} dari {{pages}}',
  },
  roleTab: {
    title: 'Tabel pembangun',
    description:
      'Apa yang boleh dilakukan peran ini dengan catatan tabel yang dibuat di pembangun visual. Membangun tabel diberikan terpisah, di Pembangun visual.',
    everyTable: 'Semua tabel',
    everyTableHint: 'Termasuk tabel yang dibuat kemudian.',
    droppedTable: '{{name}} (tabel dihapus)',
    table: 'Tabel',
  },
};

export default idID;
