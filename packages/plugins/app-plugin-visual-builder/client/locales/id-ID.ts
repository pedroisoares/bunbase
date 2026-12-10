import type { VisualBuilderResource } from './en-US.js';

const idID: VisualBuilderResource = {
  nav: {
    pages: 'Halaman',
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
      readOwn: 'Lihat milik sendiri',
      updateOwn: 'Ubah milik sendiri',
      deleteOwn: 'Hapus milik sendiri',
    },
    fieldActions: {
      read: 'Lihat',
      update: 'Ubah',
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
    linksTo: 'Tertaut ke {{table}}',
    tabs: {
      documents: 'Dokumen',
      webhooks: 'Webhook',
      forms: 'Formulir publik',
      templates: 'Templat',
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
    renameField: 'Ganti nama {{title}}',
    loadFailed: 'Tabel ini tidak dapat dimuat. Mungkin sudah dihapus.',
  },
  fields: {
    restricted: 'Bidang terbatas',
    restrictedHint:
      'Hanya peran yang diberi izin di Peran dan izin › Tabel pembangun yang melihat atau mengubah bidang ini.',
    attachmentHint:
      'Menyimpan berkas; tidak pernah wajib. Berkas dikirim saat catatan disimpan.',
    indexed: 'Pencarian cepat',
    indexedHint:
      'Menyimpan indeks agar penyaringan dan pengurutan menurut kolom ini tetap cepat pada tabel besar.',
    unique: 'Unik',
    target: 'Tertaut ke',
    chooseTarget: '— Pilih tabel —',
    targetHint:
      'Setiap catatan memilih satu catatan dari tabel itu, ditampilkan dengan kolom teks pendek pertamanya.',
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
    user: 'Pengguna (penanggung jawab)',
    link: 'Tautan ke tabel',
    text: 'Teks pendek',
    longText: 'Teks panjang',
    integer: 'Bilangan bulat',
    decimal: 'Bilangan desimal',
    boolean: 'Ya / tidak',
    date: 'Tanggal',
    datetime: 'Tanggal dan waktu',
    choice: 'Pilihan',
    attachment: 'Lampiran (berkas)',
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
  rename: {
    title: 'Ganti nama kolom «{{title}}»',
    description:
      'Mengubah nama internal kolom. Nilainya tetap, dan halaman, aturan, serta dokumen pembangun yang memakainya mengikuti nama baru.',
    current: 'Nama sekarang:',
    name: 'Nama baru',
    warning:
      'Hanya untuk pengembangan dan pengujian. Di sistem yang sedang dipakai, buat kolom baru dan pindahkan datanya.',
    save: 'Ganti nama',
    done: 'Kolom ini sekarang bernama {{name}}.',
    updated:
      'Ikut diperbarui: {{pages}} halaman, {{rules}} aturan, {{documents}} dokumen, {{forms}} formulir publik, {{templates}} templat, {{behaviours}} pengaturan kolom, {{history}} entri riwayat, dan {{files}} berkas.',
    notUpdated: 'Masih memakai nama lama, ubah secara manual:',
    leftovers: {
      restrictedGrants: 'Izin peran pada kolom terbatas ini: berikan lagi.',
      outsideBuilder:
        'Semua yang di luar pembangun: integrasi API, berkas CSV yang disimpan untuk impor, sistem yang diekspor sebelumnya.',
    },
    close: 'Tutup',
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
  empty: {
    button: 'Kosongkan tabel',
    title: 'Kosongkan tabel {{title}}?',
    warning:
      'Semua catatan tabel dihapus dari basis data, beserta riwayat dan berkasnya. Tabel, bidang, halaman, aturan, dan dokumennya tetap ada. Tidak dapat dibatalkan.',
    records_one: '{{count}} catatan akan dihapus.',
    records_other: '{{count}} catatan akan dihapus.',
    restartsIds: 'Catatan berikutnya kembali mendapat id 1.',
    keepsIds:
      'Di basis data ini id tidak dimulai ulang: catatan berikutnya melanjutkan dari id terakhir.',
    linked:
      'Catatan dari tabel lain tertaut ke catatan ini, jadi tabel tidak dapat dikosongkan:',
    linkedItem: '{{table}} · {{field}}: {{n}}',
    linkedHint:
      'Kosongkan dulu tabel tersebut, atau hapus isi bidang itu di catatannya.',
    confirm: 'Kosongkan permanen',
    done_one: '{{count}} catatan dihapus.',
    done_other: '{{count}} catatan dihapus.',
    idsRestarted: 'Catatan berikutnya mendapat id 1.',
    idsKept: 'Id melanjutkan dari yang terakhir.',
  },
  preview: {
    open: 'Pratinjau di perangkat',
    title: 'Pratinjau di perangkat lain',
    description:
      'Halaman seperti yang disimpan, dalam bingkai selebar layar yang dipilih.',
    unsaved:
      'Menampilkan halaman seperti terakhir disimpan: simpan untuk melihat perubahan yang sedang Anda buat.',
    device: 'Layar',
    devices: {
      phone: 'Ponsel',
      tablet: 'Tablet',
      desktop: 'Komputer',
    },
    reload: 'Muat ulang',
    frame: 'Halaman di {{device}}',
  },
  limits: {
    title: 'Batas',
    minLength: 'Paling sedikit (karakter)',
    maxLength: 'Paling banyak (karakter)',
    min: 'Minimum',
    max: 'Maksimum',
    firstDay: 'Hari paling awal',
    lastDay: 'Hari paling akhir',
    today: 'Hari ini',
    hint: 'Diperiksa setiap kali kolom ditulis, di formulir, API, dan impor CSV. Rekaman yang disimpan sebelumnya mempertahankan nilainya sampai saat itu.',
    invalid:
      'Periksa batasnya: setiap ujung harus nilai yang valid, jumlah karakter bulat mulai 1 untuk teks, dan minimum tidak lebih besar dari maksimum.',
    breach: {
      tooShort: 'Paling sedikit {{bound}} karakter.',
      tooLong: 'Paling banyak {{bound}} karakter.',
      below: 'Harus {{bound}} atau lebih.',
      above: 'Harus {{bound}} atau kurang.',
      before: 'Harus pada {{bound}} atau sesudahnya.',
      after: 'Harus pada {{bound}} atau sebelumnya.',
    },
  },
  discard: {
    question: 'Buang perubahan?',
    description: 'Perubahan di jendela ini belum disimpan dan akan hilang.',
    keepEditing: 'Lanjutkan mengedit',
    confirm: 'Buang',
  },
  actions: {
    cancel: 'Batal',
    save: 'Simpan',
    close: 'Tutup',
  },
  errors: {
    TEMPLATE_EXISTS: 'Templat dengan nama ini sudah ada.',
    TEMPLATE_NOT_FOUND: 'Templat sudah tidak ada.',
    BATCH_UNIQUE_FIELD:
      'Kolom unik tidak dapat memiliki nilai yang sama di beberapa catatan.',
    FIELD_IN_FORMULA:
      'Field terhitung lain membaca field ini: ubah rumusnya terlebih dahulu.',
    TABLE_RECORDS_LINKED:
      'Catatan dari tabel lain tertaut ke catatan tabel ini. Kosongkan dulu tabel tersebut, atau hapus isi bidang itu di catatannya.',
    DOCUMENT_EXISTS: 'Sudah ada dokumen dengan nama ini.',
    WEBHOOK_EXISTS: 'Webhook dengan nama ini sudah ada.',
    WEBHOOK_NOT_FOUND: 'Webhook sudah tidak ada.',
    DOCUMENT_NOT_FOUND: 'Dokumen sudah tidak ada.',
    FORM_EXISTS: 'Formulir publik dengan nama ini sudah ada.',
    FORM_NOT_FOUND: 'Formulir sudah tidak ada atau ditutup.',
    CHALLENGE_FAILED: 'Formulir tidak dapat diverifikasi. Kirim lagi.',
    TOO_MANY_SUBMISSIONS:
      'Formulir ini menerima terlalu banyak kiriman. Coba lagi nanti.',
    SUBMISSION_TOO_LARGE: 'Formulir terlalu besar untuk dikirim.',
    NOT_RECORD_OWNER: 'Anda hanya boleh mengubah catatan yang Anda buat.',
    FIELD_NOT_CHANGEABLE: 'Anda tidak boleh mengubah bidang ini.',
    FILE_TOO_LARGE: 'Berkas lebih besar dari yang diizinkan penyimpanan.',
    FILES_UNAVAILABLE:
      'Aplikasi ini tidak menyimpan berkas. Minta administrator menyiapkan penyimpanan berkas.',
    TOO_MANY_FILES: 'Kolom ini sudah berisi berkas maksimum (20).',
    INVALID_FILE: 'Berkas tidak dapat dibaca. Pilih lagi.',
    FILE_NOT_FOUND: 'Berkas ini sudah tidak ada.',
    EXPORT_TOO_LARGE:
      'Lebih dari 50.000 catatan memenuhi daftar. Persempit dengan pencarian atau kondisi sebelum mengekspor.',
    NOT_IN_TRASH: 'Catatan ini sudah tidak ada di tempat sampah.',
    TRASH_NOT_ALLOWED:
      'Hanya yang membaca semua catatan tabel ini yang melihat tempat sampahnya.',
    IMPORT_TOO_LARGE:
      'Berkas terlalu besar untuk diimpor (paling banyak 20 MB).',
    LINK_TARGET_NOT_EXPORTED:
      'Ekspor juga tabel yang ditautkan oleh kolom-kolom ini.',
    TABLE_LINKED:
      'Tabel lain tertaut ke tabel ini. Hapus dulu kolom tautannya.',
    RECORD_LINKED:
      'Catatan lain tertaut ke catatan ini, sehingga tidak dapat dihapus.',
    VALUES_NOT_UNIQUE:
      'Beberapa catatan sudah mengulang suatu nilai, sehingga kolom tidak dapat dibuat unik.',
    PAGE_EXISTS: 'Halaman dengan nama ini sudah ada.',
    PAGE_NOT_FOUND: 'Halaman ini sudah tidak ada.',
    RULE_EXISTS: 'Aturan dengan nama ini sudah ada.',
    RULE_NOT_FOUND: 'Aturan ini sudah tidak ada.',
    RECORD_NOT_FOUND: 'Catatan ini sudah tidak ada.',
    TABLE_EXISTS: 'Sudah ada tabel dengan nama ini.',
    FIELD_EXISTS: 'Tabel ini sudah punya kolom dengan nama ini.',
    FIELD_RENAME_DISABLED:
      'Mengganti nama kolom dimatikan di aplikasi ini. Hanya diizinkan saat pengembangan atau pengujian, dengan visualBuilder.allowFieldRename di config.yml.',
    UNRESTRICTED_REQUIRED:
      'Hanya administrator root yang boleh mengganti nama kolom.',
    CHOICES_REMOVED:
      'Pilihan yang ada tidak dapat dihapus karena mungkin dipakai catatan.',
    CONFIRMATION_REQUIRED: 'Ketik nama yang persis untuk mengonfirmasi.',
    INVALID_INPUT:
      'Beberapa nilai tidak valid. Periksa nama, judul, dan pilihan.',
    AUTHORIZATION_DENIED:
      'Anda tidak memiliki «Pembangun visual · Kelola tabel».',
    unknown: 'Terjadi kesalahan. Coba lagi.',
    server: 'Server gagal secara tak terduga (HTTP {{status}}).',
    requestId:
      'Berikan kode ini kepada administrator untuk menemukan penyebabnya di log server: {{requestId}}.',
    noResponse: 'Server tidak menjawab. Periksa koneksi Anda.',
    violations: {
      limits:
        'Batas tidak cocok dengan kolom: bilangan bulat karakter untuk teks, angka untuk angka, hari atau hari ini untuk tanggal, dan minimum tidak lebih besar dari maksimum. Kolom bernomor dan terhitung tidak memilikinya.',
      url: 'Alamat harus diawali https:// dan menjangkau internet publik: alamat server itu sendiri, alamat metadata cloud, atau jaringan privat tidak dapat menerima webhook kecuali aplikasi mengizinkannya.',
      formula:
        'Rumus harus membaca field yang dapat dipakai, memanggil fungsi yang dikenal dengan nilai yang benar, dan menghasilkan tipe field; rumus tidak dapat membaca dirinya sendiri, dan field terhitung tidak boleh saling membaca melingkar. Field wajib atau unik tidak dihitung.',
      sequence:
        'Penomoran hanya untuk bidang teks unik, dengan awalan paling banyak 20 huruf, angka, spasi atau - / . _ # dan 1 sampai 10 digit; tanpa format atau nilai bawaan.',
      defaultValue:
        'Nilai bawaan tidak cocok dengan bidang: periksa jenis, format, dan pilihannya. Bidang unik dan tautan tidak memilikinya.',
      format: 'Hanya bidang teks yang dapat memiliki format.',
      requiredWhen:
        '“Wajib hanya jika bidang lain berisi nilai” hanya berlaku untuk bidang yang tidak selalu wajib dan menyimpan nilai.',
      requiredWhenField:
        'Pilih bidang lain dari tabel ini untuk kondisi: teks, pilihan, angka, ya atau tidak, atau tanggal.',
      requiredWhenEquals:
        'Nilai kondisi tidak cocok dengan bidang yang dibandingkan: pilih salah satu pilihannya atau nilai yang valid.',
      transitions: 'Status menyebut pilihan yang tidak dimiliki bidang ini.',
      choices: 'Hanya bidang pilihan yang memiliki pilihan.',
      indexed: 'Bidang ini tidak dapat diberi indeks.',
    },
  },
  files: {
    usage: 'Lampiran pembuat visual',
    count_one: '{{count}} berkas',
    count_other: '{{count}} berkas',
    download: 'Unduh {{name}}',
    remove: 'Hapus {{name}}',
    openFailed: 'Berkas tidak dapat dibuka.',
    add: 'Tambah berkas',
    uploading: 'Mengirim berkas…',
    afterSave: 'Dikirim saat disimpan.',
    notAllStored:
      'Catatan {{id}} tersimpan, tetapi sebagian berkas tidak. Tambahkan lagi di sini.',
  },
  exportCsv: {
    button: 'Ekspor CSV',
    busy: 'Mengekspor…',
  },
  import: {
    button: 'Impor CSV',
    title: 'Impor ke {{table}}',
    description:
      'Menambahkan satu catatan untuk setiap baris berkas CSV yang baris pertamanya menamai kolom, paling banyak {{max}} baris. Semua baris ditambahkan, atau tidak sama sekali.',
    choose: 'Pilih berkas CSV',
    chooseAnother: 'Pilih berkas lain',
    template: 'Unduh templat',
    formats:
      'Kolom dicocokkan dengan bidang menurut judulnya. Tanggal seperti 31/12/2026, angka seperti 1.234,56, ya atau tidak sebagai ya/tidak, dan tautan menurut nama catatan.',
    checking: 'Memeriksa berkas…',
    importing: 'Mengimpor…',
    done_one: '{{count}} catatan diimpor.',
    done_other: '{{count}} catatan diimpor.',
    rows_one: 'Berkas berisi {{count}} baris.',
    rows_other: 'Berkas berisi {{count}} baris.',
    columns: 'Kolom',
    ignored: 'diabaikan',
    problemsTitle_one: '{{count}} sel tidak dapat diimpor',
    problemsTitle_other: '{{count}} sel tidak dapat diimpor',
    line: 'Baris',
    field: 'Bidang',
    value: 'Nilai',
    problem: 'Masalah',
    moreProblems_one: 'Dan {{count}} lagi.',
    moreProblems_other: 'Dan {{count}} lagi.',
    fixAndRetry: 'Tidak ada yang diimpor. Perbaiki berkas dan pilih lagi.',
    close: 'Tutup',
    submit_one: 'Impor {{count}} catatan',
    submit_other: 'Impor {{count}} catatan',
    replace: 'Kosongkan tabel sebelum mengimpor',
    replaceHint:
      'Menghapus catatan yang ada, beserta riwayat dan berkasnya, lalu mengimpor berkas sebagai gantinya, sehingga id dimulai lagi dari 1. Jika berkas bermasalah, tidak ada yang dihapus.',
    submitReplace_one: 'Kosongkan dan impor {{count}} catatan',
    submitReplace_other: 'Kosongkan dan impor {{count}} catatan',
    problems: {
      limit: 'Di luar batas kolom.',
      userNotFound:
        'Tidak ada pengguna dengan nama, nama pengguna, atau e-mail ini.',
      userAmbiguous:
        'Lebih dari satu pengguna memiliki nama ini; gunakan nama pengguna atau e-mail.',
      format: 'Tidak sesuai format bidang.',
      missingColumn: 'Berkas tidak punya kolom untuk bidang wajib ini.',
      columnNameMismatch:
        'Nama kolom ini berbeda dari bidang ini dan akan diabaikan; ganti namanya sesuai judul bidang atau hapus kolomnya.',
      required: 'Nilai wajib diisi.',
      invalid: 'Seharusnya {{expected}}.',
      tooLong: 'Terlalu panjang untuk bidang ini.',
      unknownChoice: 'Bukan salah satu pilihan bidang.',
      linkNotFound: 'Tidak ada catatan tabel tertaut dengan nama ini.',
      linkAmbiguous:
        'Lebih dari satu catatan tabel tertaut bernama ini; gunakan #id.',
      repeatedInFile: 'Mengulang nilai baris lain; bidang ini unik.',
      alreadyExists: 'Catatan lain sudah punya nilai ini; bidang ini unik.',
    },
    expected: {
      user: 'nama, nama pengguna, atau e-mail pengguna',
      text: 'teks',
      longText: 'teks',
      integer: 'bilangan bulat',
      decimal: 'angka, seperti 1.234,56',
      boolean: 'ya atau tidak',
      date: 'tanggal, seperti 31/12/2026',
      datetime: 'tanggal dan waktu, seperti 31/12/2026 14:30',
      choice: 'salah satu pilihan',
      link: 'nama sebuah catatan',
      attachment: 'tidak ada',
    },
  },
  records: {
    someone: 'Seseorang',
    personSearch: 'Cari orang untuk {{field}}',
    personSearchPlaceholder: 'Nama, nama pengguna, atau e-mail…',
    peopleUnavailable: '— Peran Anda tidak dapat memilih orang —',
    nobody: '— Tidak ada —',
    search: 'Cari catatan',
    searchPlaceholder: 'Cari…',
    sortBy: 'Urutkan menurut {{field}}',
    linkSearch: 'Cari {{field}}',
    linkSearchPlaceholder: 'Cari…',
    linkUnavailable: '— Peran Anda tidak dapat melihat tabel itu —',
    none: '— Tidak ada —',
    editTitle: 'Ubah catatan {{id}}',
    newTitle: 'Catatan baru di {{table}}',
    invalid: 'Periksa kolom berikut: {{fields}}.',
    deleteTitle: 'Hapus catatan {{id}}',
    deleteWarning:
      'Catatan masuk ke tempat sampah, dan siapa pun yang membaca semua catatan tabel dapat memulihkannya. Berkas dan komentarnya dihapus.',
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
  pages: {
    heading: 'Halaman',
    new: 'Halaman baru',
    empty: 'Belum ada halaman',
    emptyDescription:
      'Halaman menampilkan tabel kepada pengguna sistem melalui blok: tabel catatan, formulir, dan detail catatan.',
    loadFailed: 'Halaman tidak dapat dimuat.',
    createTitle: 'Halaman baru',
    createDescription:
      'Pilih tabel yang ditampilkan halaman. Halaman dimulai dengan catatan tabel dan formulir untuk menambahkannya; lalu sesuaikan bloknya.',
    pageTitle: 'Judul',
    pageName: 'Nama',
    nameHint: 'Camel case, dipakai di alamat halaman; tidak berubah.',
    table: 'Tabel',
    chooseTable: 'Pilih tabel',
    noTables: 'Buat tabel dulu: setiap halaman menampilkan satu tabel.',
    create: 'Buat halaman',
    showsTable: 'menampilkan {{table}}',
    open: 'Buka halaman',
    delete: 'Hapus halaman',
    deleteTitle: 'Hapus halaman {{title}}?',
    deleteWarning:
      'Halaman hilang untuk semua orang. Tabel dan catatannya tetap ada.',
    saved: 'Halaman disimpan.',
    tableMissing:
      'Tabel yang ditampilkan halaman ini sudah tidak ada. Hapus halaman atau buat ulang tabelnya.',
  },
  behaviour: {
    formula: 'Field terhitung',
    formulaOn: 'Hitung field ini dengan rumus',
    formulaExpression: 'Rumus',
    formulaFields: 'Field yang dapat dibaca rumus',
    formulaInvalid: 'Rumus tidak dapat digunakan:',
    formulaValid: 'Rumus menghasilkan {{type}}.',
    formulaHelp: 'Yang dapat dipakai rumus',
    formulaSyntax:
      '{field} membaca field; angka, "teks", TRUE dan FALSE; + - * /, & menggabungkan teks, = <> < <= > >= membandingkan; misalnya IF({urgent}, "Tinggi", "Normal") atau DAYS({closedOn}, {openedOn}).',
    formulaHint:
      'Nilai dihitung setiap kali record disimpan, dan untuk semua record begitu rumus disimpan; tidak ada yang mengetiknya. Tidak ada TODAY(): nilai tersimpan akan usang.',
    formulaTypes: {
      number: 'angka',
      text: 'teks',
      boolean: 'ya atau tidak',
      date: 'tanggal',
    },
    sequence: 'Penomoran otomatis',
    sequenceOn: 'Beri nomor otomatis pada rekaman baru (protokol)',
    sequencePrefix: 'Awalan',
    sequenceDigits: 'Digit',
    sequenceYearly: 'Mulai lagi dari 1 setiap tahun, dengan tahun di nomor',
    sequenceExample: 'Nomor pertama akan terlihat seperti',
    sequenceHint:
      'Setiap rekaman baru mendapat nomor berikutnya saat disimpan; tidak ada yang mengetik atau mengubahnya. Nomor yang sudah dipakai dilewati dan nomor tidak pernah diberikan dua kali. Mengosongkan tabel memulai lagi dari 1.',
    defaultValue: 'Nilai bawaan',
    defaultOn: 'Isi rekaman baru dengan sebuah nilai',
    default_today: 'Hari rekaman dibuat',
    default_now: 'Saat rekaman dibuat',
    defaultFixed: 'Nilai tetap',
    defaultHint:
      'Mengisi bidang setiap rekaman baru yang dibuat tanpanya, di formulir, API, impor CSV, dan aturan. Rekaman tersimpan mempertahankan nilainya.',
    format: 'Format',
    formatAny: 'Teks apa saja',
    formatHint:
      'Nilai harus ditulis dalam format ini. Rekaman yang sudah tersimpan mempertahankan nilainya sampai bidang diubah.',
    formats: {
      email: 'Email',
      phone: 'Telepon',
      url: 'Alamat web (http atau https)',
      cpf: 'CPF',
      cnpj: 'CNPJ',
      cpfCnpj: 'CPF atau CNPJ',
      cep: 'CEP',
    },
    formatInvalid: {
      email: 'Alamat email tidak valid.',
      phone: 'Nomor telepon tidak valid: 8 sampai 15 digit.',
      url: 'Alamat web tidak valid: awali dengan http:// atau https://.',
      cpf: 'CPF tidak valid.',
      cnpj: 'CNPJ tidak valid.',
      cpfCnpj: 'CPF atau CNPJ tidak valid.',
      cep: 'CEP tidak valid: 00000-000.',
    },
    states: 'Status',
    limitChanges: 'Batasi perubahan antarpilihan',
    statesHint:
      'Centang pilihan yang boleh dituju catatan dari setiap pilihan. Pilihan tanpa centang bersifat final: catatan yang memilikinya tetap memilikinya. Catatan baru boleh mulai dengan pilihan apa pun.',
    from: 'Dari → ke',
    final: 'final',
    allow: 'Izinkan dari {{from}} ke {{to}}',
    requiredWhen: 'Kadang wajib',
    onlyWhen: 'Wajib hanya saat bidang lain memiliki nilai',
  },
  ruleActions: {
    setHintScheduled:
      'Disimpan di setiap catatan yang dikenai aturan, tanpa memicu aturan lain.',
    addEmail: 'Kirim email',
    email: 'Kirim email',
    emailTo: 'Kepada',
    emailInvalid: 'Bukan alamat email: {{addresses}}',
    emailFields: 'Dan alamat di bidang:',
    emailSubject: 'Subjek',
    emailBody: 'Teks',
    emailHint:
      'Dikirim setelah perubahan disimpan, melalui saluran email di pengaturan notifikasi. Tulis {{example}} untuk menampilkan nilai catatan.',
    title: 'Tindakan',
    hint: 'Apa yang dilakukan aturan pada catatan selain memberi tahu.',
    addSet: 'Isi bidang',
    addCreate: 'Tambah catatan',
    addUpdate: 'Ubah rekaman tertaut',
    update: 'Ubah rekaman tertaut',
    via: 'Melalui tautan',
    chooseLink: 'Pilih bidang tautan…',
    updateHint:
      'Diubah setelah perubahan disimpan, seperti seseorang mengubahnya: harus tetap memenuhi persyaratan dan status tabelnya, dan tidak memicu aturannya sendiri.',
    set: 'Isi bidang catatan',
    create: 'Tambah catatan ke tabel',
    field: 'Bidang yang diisi',
    table: 'Tabel',
    remove: 'Hapus tindakan',
    sourceOf: 'Asal nilai {{field}}',
    valueOf: 'Nilai {{field}}',
    templatePlaceholder: 'Teks, dengan bidang seperti {{example}}',
    setHint:
      'Diisi dalam perubahan yang sama, sebelum catatan diperiksa dan disimpan.',
    createHint:
      'Ditambahkan setelah perubahan disimpan. Catatan baru tidak memicu aturan.',
    deletedHint:
      'Catatan yang dihapus tidak punya bidang untuk diisi; hapus tindakan ini atau pilih peristiwa lain.',
    sources: {
      value: 'Sebuah nilai',
      template: 'Teks dengan bidang',
      field: 'Nilai sebuah bidang',
      now: 'Saat aturan berjalan',
      record: 'Catatan yang memicu aturan',
      skip: 'Biarkan kosong',
      keep: 'Biarkan apa adanya',
    },
  },
  rules: {
    placeholders: {
      noField:
        '{{placeholder}}: «{{table}}» tidak punya kolom bernama “{{field}}”. Tulis nama kolom, bukan judulnya.',
      noLink:
        '{{placeholder}}: «{{table}}» tidak punya kolom tautan bernama “{{field}}”. Sebelum titik, tulis nama kolom tautan, bukan judulnya.',
      noLinkedField:
        '{{placeholder}}: «{{table}}», yang ditautkan oleh «{{link}}», tidak punya kolom bernama “{{field}}”. Tulis nama kolom, bukan judulnya.',
    },
    where: {
      line: '{{where}}: {{description}}',
      action: 'Aksi {{number}} ({{kind}})',
      actionField: 'Aksi {{number}} ({{kind}}), kolom «{{field}}»',
      condition: 'Kondisi',
      schedule: 'Jadwal',
      recipients: 'Penerima',
      message: 'Pesan',
      page: 'Halaman yang dibuka',
      other: '{{path}}',
    },
    notify: 'Beri tahu orang',
    heading: 'Aturan',
    new: 'Aturan baru',
    empty: 'Belum ada aturan',
    emptyDescription:
      'Aturan memberi tahu orang saat catatan sebuah tabel dibuat, diubah, atau dihapus, misalnya «saat permintaan disetujui, beri tahu tim peminjaman».',
    loadFailed: 'Aturan tidak dapat dimuat.',
    createTitle: 'Aturan baru',
    editTitle: 'Ubah aturan {{title}}',
    createDescription:
      'Hanya orang yang boleh melihat catatan tabel yang menerimanya, dan tidak pernah orang yang membuat perubahan. Setiap orang memilih push dan email untuk aturan di pengaturan notifikasinya.',
    ruleTitle: 'Judul',
    ruleName: 'Nama',
    when: 'Kapan',
    table: 'Tabel',
    event: 'Sebuah catatan',
    events: {
      created: 'dibuat',
      updated: 'diubah',
      deleted: 'dihapus',
      scheduled: 'diperiksa sesuai jadwal',
    },
    summary: {
      created: 'Saat catatan {{table}} dibuat',
      updated: 'Saat catatan {{table}} diubah',
      deleted: 'Saat catatan {{table}} dihapus',
      scheduled: 'Sesuai jadwal, untuk catatan {{table}}',
    },
    onlyWhen: 'Hanya saat sebuah bidang bernilai tertentu',
    conditionField: 'Bidang',
    chooseField: 'Pilih bidang',
    conditionValue: 'Nilai',
    becomesHint:
      'Perubahan memberi tahu saat catatan mulai memiliki nilai ini, bukan pada setiap perubahan berikutnya selama nilai itu tetap.',
    recipients: 'Beri tahu',
    recipientsHint:
      'Peran menjangkau semua orang yang diberi peran itu. Orang yang tidak boleh melihat catatan tabel tidak disertakan.',
    roles: 'Peran',
    people: 'Orang',
    searchPeople: 'Cari orang berdasarkan nama atau email',
    noPeople: 'Tidak ada yang cocok.',
    removePerson: 'Hapus {{name}}',
    message: 'Pesan',
    messageHint:
      'Tulis {{example}} untuk menampilkan nilai catatan, atau klik bidang di bawah untuk menambahkannya.',
    messageTitle: 'Judul notifikasi',
    messageBody: 'Teks (opsional)',
    insertField: 'Tambahkan bidang:',
    page: 'Halaman yang dibuka notifikasi',
    noPage: 'Tanpa halaman',
    enabled: 'Aturan aktif',
    off: 'Nonaktif',
    create: 'Buat aturan',
    save: 'Simpan aturan',
    delete: 'Hapus aturan',
    confirmDelete: 'Hapus permanen',
    deleteWarning:
      'Aturan dihapus dan tidak memberi tahu siapa pun lagi. Klik lagi untuk mengonfirmasi.',
  },
  schedule: {
    every: 'Ulangi',
    weekday: 'Pada',
    day: 'Tanggal',
    minute: 'Menit setelah jam',
    at: 'Pukul',
    timezone: 'Waktu dalam {{timezone}}.',
    next: 'Jalan berikutnya: {{at}}.',
    last: 'Jalan terakhir: {{at}}.',
    dated: 'Hanya catatan yang tanggalnya…',
    dateField: 'Tanggal',
    dateIs: 'Adalah',
    days: 'Hari',
    hint: 'Setiap jalan mengenai semua catatan yang memenuhi syarat, paling banyak 500, dan mulai paling lambat 5 menit setelah waktunya.',
    runNow: 'Jalankan sekarang',
    runNowHint: 'Menjalankan aturan sekali sekarang, tanpa mengubah jadwalnya.',
    ran_one: 'Dijalankan pada {{count}} catatan.',
    ran_other: 'Dijalankan pada {{count}} catatan.',
    periods: {
      hour: 'Setiap jam',
      day: 'Setiap hari',
      week: 'Setiap minggu',
      month: 'Setiap bulan',
    },
    relations: {
      olderThan: 'lewat lebih dari',
      within: 'jatuh dalam',
    },
    dateHints: {
      olderThan:
        'Contoh: dibuka lebih dari 2 hari lalu. Dengan 0, setiap tanggal yang sudah lewat.',
      within: 'Contoh: jatuh tempo dalam 3 hari ke depan, termasuk hari ini.',
    },
  },
  ruleKind: {
    mentionName: 'Disebut dalam komentar',
    mentionTrigger:
      'Komentar pada record tabel builder menyebut seseorang dengan @.',
    mentionRecipients:
      'Orang yang disebut dan boleh membaca tabel; tidak pernah penulisnya.',
    mentionBusinessRule:
      'Dikirim sekali per komentar, mengutip 200 karakter pertamanya.',
    mentionLanguagePolicy:
      'Dalam bahasa orang tersebut, Inggris atau Portugis; komentar dikutip apa adanya.',
    assignmentName: 'Record yang ditugaskan kepada Anda',
    assignmentTrigger:
      'Sebuah perubahan menempatkan seseorang di field pengguna pada record tabel builder, seperti penanggung jawab tiket.',
    assignmentRecipients:
      'Orang yang kini ada di field, jika ia boleh membaca tabel; tidak pernah orang yang membuat perubahan.',
    assignmentBusinessRule:
      'Dikirim sekali setiap kali field berisi orang lain.',
    assignmentLanguagePolicy:
      'Dalam bahasa orang tersebut, Inggris atau Portugis; tabel dan field tetap dengan judulnya.',
    contributor: 'Pembangun visual',
    category: 'Aturan',
    name: 'Aturan',
    trigger:
      'Aturan pembangun visual terpicu: catatan tabelnya dibuat, diubah, atau dihapus dan memenuhi syaratnya.',
    recipients:
      'Peran dan orang yang disebut aturan yang boleh melihat tabel; tidak pernah orang yang membuat perubahan.',
    businessRule:
      'Dikirim sekali per perubahan. Aturan perubahan dengan syarat terpicu saat catatan mulai memenuhinya.',
    languagePolicy:
      'Ditulis oleh pembuat aturan, dalam bahasa yang ia gunakan.',
    variables: {
      author: 'Penulis komentar',
      excerpt: 'Komentar, sebagai teks',
      table: 'Tabel',
      field: 'Field pengguna',
      record: 'Record, menurut nomor dan nama',
      by: 'Yang membuat perubahan',
      title: 'Judul aturan, dengan nilai catatan',
      body: 'Teks aturan, dengan nilai catatan',
    },
  },
  blocks: {
    groupRows: 'Kelompokkan baris menurut',
    groupRowsHint:
      'Catatan ditampilkan dalam satu kelompok per pilihan, masing-masing dengan jumlah dan totalnya.',
    noGroups: 'Tanpa kelompok',
    noDateField:
      'Tabel belum memiliki kolom tanggal untuk menempatkan catatan.',
    dateField: 'Hari menurut',
    dateFieldHint:
      'Kolom tanggal, atau tanggal dan waktu: setiap catatan tampil pada harinya, dan memindahkannya ke hari lain mengubahnya (tanggal dan waktu mempertahankan jamnya).',
    noChoiceField: 'Tabel belum memiliki field pilihan untuk dikelompokkan.',
    groupBy: 'Kolom menurut',
    groupByHint:
      'Field pilihan: setiap pilihan menjadi kolom, dan memindahkan kartu mengubahnya sesuai status yang diizinkan.',
    filter: 'Tampilkan hanya data yang',
    filterHint:
      'Setiap data yang dicantumkan blok ini memenuhi kondisi ini, apa pun tampilan atau pencarian yang dipilih, misalnya hanya tiket yang terbuka. Ini bukan izin: gunakan peran untuk itu.',
    readOnly: 'Jangan izinkan {{field}} diubah di sini',
    opens: 'Mengklik baris membuka',
    opensNothing: 'Tidak ada: baris dipilih',
    opensHint:
      'Halaman tabel ini, pada record yang diklik: blok detail dan terkaitnya menampilkan record itu.',
    editInPlace: 'Ubah di blok itu sendiri, bukan di dialog',
    relatedVia: 'Catatan dari',
    relatedOption: '{{table}} (melalui {{field}})',
    noLinks: 'Belum ada tabel yang tertaut ke tabel ini.',
    heading: 'Blok',
    description:
      'Halaman menampilkan bloknya dari atas ke bawah. Apa yang bisa dilakukan setiap orang mengikuti izin perannya pada tabel.',
    label: 'Blok {{index}}: {{kind}}',
    moveUp: 'Naikkan blok {{kind}}',
    moveDown: 'Turunkan blok {{kind}}',
    remove: 'Hapus blok {{kind}}',
    title: 'Judul blok',
    titlePlaceholder: 'Tanpa judul',
    fields: 'Bidang yang ditampilkan',
    required: '(wajib)',
    add: 'Tambah blok:',
    noFields: 'Pilih setidaknya satu bidang.',
    missingRequired: 'Formulir harus menyediakan semua bidang wajib.',
    fieldsHint: 'Ditampilkan dalam urutan ini; panah memindahkan bidang.',
    otherFields: 'Bidang lain',
    fieldUp: 'Naikkan {{field}}',
    fieldDown: 'Turunkan {{field}}',
    width: 'Lebar',
    widths: {
      w12: 'Satu baris penuh',
      w9: 'Tiga perempat',
      w8: 'Dua pertiga',
      w6: 'Setengah',
      w4: 'Sepertiga',
      w3: 'Seperempat',
    },
    columns: 'Kolom bidang',
    columnCounts: {
      c1: '1 kolom',
      c2: '2 kolom',
      c3: '3 kolom',
      c4: '4 kolom',
    },
    fieldSpan: 'Kolom yang dipakai {{field}}',
    spanCounts: {
      s1: '1 kol.',
      s2: '2 kol.',
      s3: '3 kol.',
      s4: '4 kol.',
    },
    colorsOf: 'Warna {{field}}',
    colorOf: 'Warna {{value}} pada {{field}}',
    noColor: 'Tanpa warna',
    colorNames: {
      gray: 'Abu-abu',
      red: 'Merah',
      orange: 'Oranye',
      yellow: 'Kuning',
      green: 'Hijau',
      blue: 'Biru',
      purple: 'Ungu',
    },
    counts: 'Tampilkan jumlah data tiap tampilan',
    kinds: {
      chart: 'Grafik',
      calendar: 'Kalender',
      kanban: 'Kanban',
      related: 'Catatan tertaut',
      table: 'Tabel',
      form: 'Formulir',
      details: 'Detail',
    },
    hints: {
      chart:
        'Total catatan, sebagai satu angka atau satu batang per pilihan; grafik berdampingan membentuk dasbor',
      calendar:
        'Catatan pada kalender bulanan menurut tanggal; seret catatan ke hari lain untuk mengubahnya',
      kanban:
        'Record sebagai kartu, satu kolom per pilihan; seret kartu untuk mengubahnya',
      related:
        'Mencantumkan catatan tabel lain yang tertaut ke catatan yang dipilih',
      table: 'Menampilkan catatan; satu baris dapat dipilih',
      form: 'Menambahkan catatan',
      details: 'Menampilkan catatan yang dipilih di tabel',
    },
  },
  tabs: {
    label: 'Tab halaman',
    drag: 'Seret ke tab lain untuk mengubah urutan',
    moveLeft: 'Pindahkan tab ini ke kiri',
    moveRight: 'Pindahkan tab ini ke kanan',
    blockTab: 'Tab',
    noTab: 'Tanpa tab: tampil di semua tab',
    blockTabHint: 'Blok dengan tab yang sama tampil bersama di tab itu.',
    rename: 'Ganti nama tab ini',
    add: 'Tab baru',
    newName: 'Tab {{number}}',
    empty: 'Tab ini belum punya blok.',
  },
  buttons: {
    title: 'Tombol',
    hint: 'Setiap tombol mengisi field record yang ditampilkan, seperti statusnya. Aturan tabel lalu berjalan seperti pada perubahan lain.',
    noFields:
      'Tabel tidak memiliki field pilihan atau ya/tidak yang dapat diisi tombol.',
    label: 'Tombol {{index}}',
    buttonTitle: 'Judul tombol {{index}}',
    titlePlaceholder: 'Misalnya Kembalikan ke level 0',
    untitled: 'Tombol tanpa judul',
    color: 'Warna {{button}}',
    colors: {
      default: 'Bawaan',
      green: 'Hijau',
      yellow: 'Kuning',
      red: 'Merah',
    },
    remove: 'Hapus {{button}}',
    sets: 'Mengisi {{field}} dengan',
    value: 'Nilai yang diisikan {{button}} ke {{field}}',
    removeField: '{{button}} berhenti mengisi {{field}}',
    addField: 'Field lain yang diisi {{button}}',
    addFieldOption: '+ Isi field lain',
    add: 'Tambah tombol',
    untitledProblem: 'Beri judul pada setiap tombol.',
  },
  designer: {
    wide: 'Lebar penuh',
    drag: 'Seret blok {{kind}}',
    edit: 'Edit halaman',
    editOnPage: 'Edit di halaman',
    editing: 'Mengedit halaman ini',
    hint: 'Yang Anda lihat adalah yang akan dilihat orang setelah disimpan.',
    addHere: 'Tambahkan blok di sini',
    chooseKind: 'Pilih jenis blok',
    full: 'Satu halaman berisi paling banyak 10 blok.',
    configure: 'Atur blok {{kind}}',
    configureShort: 'Atur',
    blockInvalid: 'Perlu diperbaiki',
    settings: 'Pengaturan blok',
    settingsOf: 'Blok {{kind}}',
    pickBlock: 'Klik blok untuk mengaturnya.',
    descriptionPlaceholder: 'Tanpa deskripsi',
    relatedAfterSave: 'Blok ini menampilkan datanya setelah halaman disimpan.',
    formPreview: 'Formulir tidak menambahkan apa pun selama halaman diedit.',
    detailsSample:
      'Pratinjau dengan data {{id}}, yang terbaru. Dibuka dari baris tabel, halaman menampilkan data baris itu.',
    detailsNoRecord:
      'Tabel belum punya data: kolom menampilkan nilainya setelah ada data.',
  },
  openPages: {
    editInPlace: 'Mengubah record {{id}}',
    recordNotFound: 'Alamat record ini tidak valid.',
    addRelated: 'Tambah',
    title: 'Halaman',
    description: 'Halaman yang disiapkan tim Anda untuk sistemnya.',
    loadFailed: 'Halaman tidak dapat dimuat.',
    empty: 'Belum ada halaman untuk Anda',
    emptyDescription:
      'Halaman muncul di sini setelah administrator memberi peran Anda akses ke tabel yang ditampilkannya.',
    notFound: 'Halaman ini tidak ada.',
    noAccess: 'Peran Anda tidak dapat membuka halaman ini',
    noAccessDescription:
      'Administrator memberi akses ke tabel halaman di Peran dan izin › sebuah peran › Tabel builder.',
    formTitle: 'Catatan baru',
    formNoAccess: 'Peran Anda tidak dapat menambah catatan di sini.',
    submit: 'Tambah',
    created: 'Catatan {{id}} ditambahkan.',
    detailsTitle: 'Detail',
    selectRecord: 'Pilih baris di tabel untuk melihat detailnya.',
    edit: 'Ubah',
  },
  totals: {
    title: 'Total',
    hint: 'Ditampilkan di bawah kolom, atas semua catatan dalam daftar dengan pencarian dan kondisinya.',
    none: 'Tanpa total',
    of: 'Total {{field}}',
    all: 'Semua kelompok',
    kinds: {
      sum: 'Σ',
      avg: 'Rata-rata',
      min: 'Min.',
      max: 'Maks.',
      count: 'Jml.',
    },
    names: {
      sum: 'Jumlah',
      avg: 'Rata-rata',
      min: 'Terendah',
      max: 'Tertinggi',
      count: 'Banyaknya nilai',
    },
  },
  rowColors: {
    title: 'Warna baris',
    hint: 'Mewarnai baris yang catatannya memenuhi semua kondisi, misalnya merah selama tenggat sebelum hari ini. Yang pertama cocok yang berlaku.',
    color: 'Warna',
    remove: 'Hapus warna ini',
    add: 'Tambah warna baris',
  },
  conditions: {
    today: 'hari ini',
    me: 'Saya (yang sedang masuk)',
    button: 'Saring',
    clear: 'Hapus saringan',
    add: 'Tambah syarat',
    remove: 'Hapus syarat',
    field: 'Kolom',
    operator: 'Perbandingan',
    value: 'Nilai',
    chooseValue: '— Pilih —',
    buttonCount_one: 'Saring ({{count}})',
    buttonCount_other: 'Saring ({{count}})',
    ops: {
      eq: 'adalah',
      ne: 'bukan',
      contains: 'mengandung',
      notContains: 'tidak mengandung',
      gt: 'lebih dari',
      gte: 'paling sedikit',
      lt: 'kurang dari',
      lte: 'paling banyak',
      empty: 'kosong',
      notEmpty: 'terisi',
    },
    dateOps: {
      eq: 'pada',
      ne: 'bukan pada',
      gt: 'setelah',
      gte: 'sejak',
      lt: 'sebelum',
      lte: 'sampai',
    },
  },
  views: {
    label: 'Tampilan',
    all: 'Semua',
    title: 'Tampilan tersimpan',
    hint: 'Tab di atas tabel, masing-masing mencantumkan catatan yang memenuhi syaratnya, dalam urutannya.',
    name: 'Nama tampilan',
    namePlaceholder: 'Misalnya, Terbuka',
    remove: 'Hapus tampilan {{title}}',
    sortField: 'Urutan',
    newestFirst: 'Terbaru dahulu',
    sortBy: 'Menurut {{field}}',
    sortDirection: 'Arah',
    ascending: 'Naik',
    descending: 'Turun',
    add: 'Tambah tampilan',
  },
  roleTab: {
    levels: {
      none: 'Tidak',
      own: 'Milik sendiri',
      all: 'Semua',
    },
    levelsHint:
      '«Milik sendiri» menjangkau catatan yang dibuat orang itu. Catatan yang dibuat aturan, atau sebelum pembangun menyimpan pembuatnya, tidak punya pemilik.',
    fieldsTitle: 'Bidang terbatas',
    fieldsDescription:
      'Hanya peran yang dicentang di sini yang melihat atau mengubah bidang ini, apa pun yang boleh mereka lakukan pada tabel.',
    field: 'Bidang',
    droppedField: '{{name}} (bidang dihapus)',
    title: 'Tabel pembangun',
    description:
      'Apa yang boleh dilakukan peran ini dengan catatan tabel yang dibuat di pembangun visual. Membangun tabel diberikan terpisah, di Pembangun visual.',
    everyTable: 'Semua tabel',
    everyTableHint: 'Termasuk tabel yang dibuat kemudian.',
    droppedTable: '{{name}} (tabel dihapus)',
    table: 'Tabel',
  },
  export: {
    listFormatLeftOut:
      'Halaman {{page}} mengelompokkan catatan, menampilkan total, atau mewarnai baris di {{blocks}} blok tabel; halaman yang diekspor menampilkan catatan tanpa itu.',
    formulasLeftOut:
      'Field terhitung di «{{table}}» ({{fields}}) diekspor beserta nilainya, tetapi kode yang dihasilkan tidak menghitungnya.',
    chartsLeftOut:
      'Halaman {{page}} menampilkan {{blocks}} blok grafik, yang tidak disertakan di halaman ekspor.',
    calendarAsTable:
      'Halaman {{page}} menampilkan {{blocks}} blok kalender, diekspor sebagai blok tabel.',
    kanbanAsTable:
      'Halaman {{page}} menampilkan {{blocks}} blok kanban, diekspor sebagai blok tabel.',
    usersAsText:
      'Field pengguna di «{{table}}» ({{fields}}) menjadi teks berisi id pengguna; kode yang dihasilkan tidak memeriksa pengguna dan tidak memberi tahu mereka.',
    documentsLeftOut:
      '{{documents}} dokumen cetak dari tabel ini tidak diekspor.',
    publicFormsLeftOut:
      '{{forms}} formulir publik dari tabel ini tidak diekspor.',
    restrictedLeftOut:
      'Beberapa bidang «{{table}}» ({{fields}}) terbatas; kode yang dihasilkan menampilkannya kepada siapa pun yang membaca tabel dan tidak menyimpan riwayat.',
    behavioursLeftOut:
      'Beberapa bidang «{{table}}» ({{fields}}) hanya mengizinkan perubahan tertentu atau wajib dengan syarat; kode yang dihasilkan tidak memeriksanya.',
    attachmentsLeftOut:
      'Kolom lampiran «{{table}}» ({{fields}}) dan berkasnya tidak diekspor.',
    heading: 'Ekspor ke kode',
    open: 'Ekspor…',
    summary:
      'Menulis tabel dan halaman yang menampilkannya sebagai TypeScript untuk aplikasi yang dibuat dari templat bawaan, agar sistem yang sudah berkembang dapat pindah ke jalur kode, dengan atau tanpa AI, tanpa dibangun ulang.',
    title: 'Ekspor ke kode',
    description:
      'Unduhan berisi satu migrasi per tabel, API catatan beserta izinnya, dan halaman. Tidak ada yang berubah di sini sampai pengembang menambahkan berkas ke aplikasi dan menjalankan migrasinya.',
    sectionTitle: 'Judul bagian',
    sectionTitleHint:
      'Judul bagian tempat tabel berada di Peran dan izin, misalnya Peminjaman.',
    module: 'Nama modul',
    moduleHint:
      'Dalam camelCase. Menamai folder, jalur API (/api/{modul}) dan bagian di editor peran.',
    tables: 'Tabel',
    tablesHint:
      'Halaman yang menampilkan tabel yang dipilih ikut diekspor. Aturan tidak diekspor.',
    noTables: 'Belum ada tabel untuk diekspor.',
    download: 'Unduh',
    done: '{{files}} berkas diunduh sebagai {{file}}.',
    next: 'Ekstrak di akar aplikasi dan ikuti {{guide}} di dalamnya: berkas itu mencantumkan baris yang perlu ditambahkan, migrasi yang dijalankan, dan izin yang diberikan. Setelah migrasi berjalan, pembangun tidak lagi menampilkan tabel ini, jadi hapus halaman dan aturannya di sini.',
    rulesLeftOut:
      '{{rules}} aturan pada tabel ini tidak diekspor: kode tidak mengirim notifikasi.',
    fieldsLeftOut:
      'Halaman {{page}} menampilkan kolom yang tidak lagi dimiliki tabelnya ({{fields}}); kolom itu dilewati.',
    filterLeftOut:
      'Halaman "{{page}}" hanya mencantumkan sebagian data di blok tabelnya; halaman yang diekspor mencantumkan semuanya.',
    viewsLeftOut:
      'Halaman {{page}} memiliki tampilan tersimpan ({{views}}), pencarian, dan pengurutan kolom, yang tidak diekspor.',
    relatedLeftOut:
      'Halaman {{page}} memiliki {{blocks}} blok catatan tertaut, yang tidak diekspor.',
  },
  comments: {
    title: 'Komentar',
    new: 'Komentar baru',
    placeholder: 'Tulis komentar… Gunakan Sebut untuk memberi tahu seseorang.',
    send: 'Kirim komentar',
    failed: 'Komentar tidak dapat disimpan.',
    delete: 'Hapus komentar',
    empty: 'Belum ada komentar.',
    loadFailed: 'Komentar tidak dapat dimuat.',
    earlier_one: 'Tampilkan {{count}} komentar sebelumnya',
    earlier_other: 'Tampilkan {{count}} komentar sebelumnya',
    mention: 'Sebut',
    mentionSearch: 'Cari orang untuk disebut',
    mentionChoose: '— Pilih siapa yang disebut —',
    mentionNone: '— Tidak ada yang dapat membaca tabel ini —',
    mentionUnavailable: '— Orang tidak dapat ditampilkan —',
  },
  charts: {
    noField:
      'Grafik ini menampilkan kolom yang tidak dapat Anda lihat, atau yang sudah tidak ada.',
    recordCount: 'Jumlah catatan',
    type: 'Tampilkan sebagai',
    measure: 'Total',
    barsBy: 'Satu batang per pilihan',
    types: {
      number: 'Satu angka',
      bars: 'Batang',
    },
    totals: {
      sum: 'Jumlah {{field}}',
      avg: 'Rata-rata {{field}}',
      min: '{{field}} terendah',
      max: '{{field}} tertinggi',
      count: 'Catatan dengan {{field}}',
    },
  },
  calendar: {
    noField:
      'Kalender ini menempatkan catatan menurut kolom yang tidak dapat Anda lihat, atau yang sudah tidak ada.',
    previous: 'Bulan sebelumnya',
    next: 'Bulan berikutnya',
    today: 'Hari ini',
    add: 'Tambah catatan pada {{day}}',
    more_one:
      '{{count}} catatan lagi bulan ini tidak ditampilkan; persempit blok dengan kondisi.',
    more_other:
      '{{count}} catatan lagi bulan ini tidak ditampilkan; persempit blok dengan kondisi.',
  },
  kanban: {
    noField:
      'Kanban ini mengelompokkan menurut field yang tidak dapat Anda lihat atau sudah tidak ada.',
    noValue: 'Tanpa nilai',
    more_one: '{{count}} kartu lagi',
    more_other: '{{count}} kartu lagi',
    moveTo: 'Pindahkan record {{id}} ke',
    moveToPlaceholder: 'Pindahkan ke…',
  },
  templates: {
    title: 'Templat catatan',
    new: 'Templat baru',
    description:
      'Nilai awal untuk catatan baru di tabel ini, seperti tiket berulang atau pesanan standar. Siapa pun yang boleh membuat catatan memilihnya di formulir catatan baru; templat hanya mengisi kolom yang boleh diubah orang itu, dan catatan diperiksa seperti biasa saat disimpan.',
    empty: 'Belum ada templat.',
    edit: 'Edit templat «{{title}}»',
    delete: 'Hapus templat «{{title}}»',
    fieldsHint:
      'Centang kolom yang diisi templat. Berkas serta kolom bernomor, terhitung, atau unik tidak dapat menjadi bagian templat.',
    fill: 'Isi «{{field}}»',
    startFrom: 'Mulai dari templat',
    none: 'Tanpa templat',
  },
  batch: {
    select: 'Pilih catatan {{id}}',
    selectPage: 'Pilih semua catatan di halaman ini',
    selected_one: '{{count}} dipilih',
    selected_other: '{{count}} dipilih',
    edit: 'Edit yang dipilih',
    clear: 'Hapus pilihan',
    title_one: 'Edit {{count}} catatan',
    title_other: 'Edit {{count}} catatan',
    description:
      'Centang kolom yang akan diubah lalu isi; kolom lain tetap seperti di tiap catatan. Setiap catatan diubah seolah diedit sendiri, dengan riwayat dan aturannya.',
    change: 'Ubah «{{field}}»',
    chooseField: 'Centang setidaknya satu kolom untuk diubah.',
    noFields:
      'Tidak ada kolom yang dapat diubah di beberapa catatan sekaligus.',
    apply_one: 'Terapkan ke {{count}} catatan',
    apply_other: 'Terapkan ke {{count}} catatan',
    updated_one: '{{count}} catatan diubah.',
    updated_other: '{{count}} catatan diubah.',
    failed_one: '{{count}} catatan tidak diubah:',
    failed_other: '{{count}} catatan tidak diubah:',
  },
  trash: {
    button: 'Tempat sampah',
    title: 'Tempat sampah {{table}}',
    description:
      'Catatan yang dihapus, yang terbaru lebih dulu. Memulihkan mengembalikan catatan dengan nilai yang dimilikinya, diperiksa terhadap tabel saat ini; berkas dan komentarnya tidak kembali.',
    empty: 'Tempat sampah kosong.',
    deletedBy: 'Dihapus oleh {{who}} · {{when}}',
    restore: 'Pulihkan',
    newId:
      'Dipulihkan sebagai catatan {{id}}, karena catatan lain kini memakai id-nya.',
  },
  history: {
    title: 'Riwayat',
    byRule: 'Aturan «{{rule}}»',
    bySystem: 'Sistem',
    loadFailed: 'Riwayat tidak dapat dimuat.',
    empty: 'Belum ada perubahan tercatat.',
    events: {
      created: 'membuat catatan',
      updated: 'mengubah',
      deleted: 'menghapus catatan',
      restored: 'memulihkan catatan',
    },
    fromTo: '{{from}} → {{to}}',
    more_one: 'Tampilkan {{count}} perubahan lagi',
    more_other: 'Tampilkan {{count}} perubahan lagi',
  },
  publicForms: {
    title: 'Formulir publik',
    new: 'Formulir publik baru',
    description:
      'Formulir yang dapat diisi siapa saja tanpa masuk, seperti permintaan dukungan atau pendaftaran, yang masing-masing menambahkan catatan ke tabel ini. Bagikan alamatnya; pengunjung hanya melihat formulir, tidak pernah catatannya.',
    empty: 'Belum ada formulir publik.',
    off: 'Ditutup',
    usage_one:
      '{{count}} kiriman dalam sehari terakhir · paling banyak {{daily}} sehari dan {{hourly}} per jam dari satu pengirim',
    usage_other:
      '{{count}} kiriman dalam sehari terakhir · paling banyak {{daily}} sehari dan {{hourly}} per jam dari satu pengirim',
    copy: 'Salin alamat «{{title}}»',
    openForm: 'Buka «{{title}}»',
    edit: 'Ubah formulir publik «{{title}}»',
    delete: 'Hapus formulir publik «{{title}}»',
    guards:
      'Peramban menyelesaikan tantangan singkat sebelum mengirim, sebagai pengganti captcha, dan formulir menolak pengirim yang melebihi batasnya.',
    intro: 'Teks di atas kolom',
    fields: 'Kolom yang diisi',
    unreachable:
      'Tidak ada formulir publik yang dapat menambahkan catatan ke tabel ini: tabel mewajibkan kolom yang tidak dapat diisi pengunjung ({{fields}}). Beri nilai bawaan atau jadikan opsional.',
    required: 'wajib',
    fieldsHint:
      'Pengunjung hanya mengisi kolom teks, angka, ya/tidak, tanggal, dan pilihan yang tidak dibatasi. Kolom wajib selalu disertakan.',
    message: 'Pesan setelah mengirim',
    thanks: 'Terima kasih! Kiriman Anda sudah kami terima.',
    hourly: 'Kiriman per jam dari satu pengirim',
    daily: 'Kiriman per hari secara keseluruhan',
    enabled: 'Terima kiriman',
    closed: 'Formulir ini tidak tersedia.',
    loading: 'Memuat formulir…',
    fillIn: 'Isi kolom yang ditandai.',
    sending: 'Mengirim…',
    send: 'Kirim',
  },
  webhooks: {
    title: 'Webhook',
    new: 'Webhook baru',
    description:
      'Kirim perubahan catatan tabel ini ke sistem lain saat terjadi, seperti alat otomasi atau kanal obrolan. Setiap pengiriman adalah POST JSON bertanda tangan berisi seluruh catatan, termasuk kolom yang dibatasi.',
    empty: 'Belum ada webhook.',
    off: 'Nonaktif',
    ping: 'Kirim uji ke «{{title}}»',
    history: 'Pengiriman terakhir «{{title}}»',
    edit: 'Ubah webhook «{{title}}»',
    delete: 'Hapus webhook «{{title}}»',
    delivered: 'Terkirim ({{status}})',
    unreached: 'Tidak terjangkau',
    refused: 'Ditolak ({{status}})',
    duration: '{{duration}} md',
    noDeliveries: 'Belum ada yang dikirim.',
    safety:
      'Hanya alamat https di internet publik yang diterima, diperiksa lagi pada setiap pengiriman. Pengiriman menunggu paling lama 10 detik, tidak mengikuti pengalihan, dan tidak diulang.',
    url: 'Alamat',
    sends: 'Kirim saat',
    enabled: 'Kirim perubahan',
    secret: 'Kunci tanda tangan',
    copySecret: 'Salin kunci tanda tangan',
    rotate: 'Kunci baru',
    signature:
      'Setiap pengiriman membawa header {{header}}: t={detik},v1={HMAC-SHA256 dari «detik.isi» dengan kunci ini}. Periksa header ini, dan waktunya, sebelum memercayai pengiriman.',
    events: {
      created: 'Catatan dibuat',
      updated: 'Catatan diubah',
      deleted: 'Catatan dihapus',
      ping: 'Uji',
    },
  },
  documents: {
    title: 'Dokumen',
    description:
      'Dokumen yang dicetak dari catatan tabel ini, seperti perintah kerja atau kuitansi, diisi dengan nilainya. Siapa pun yang membaca catatan boleh mencetaknya dan hanya melihat bidang yang boleh dibacanya.',
    new: 'Dokumen baru',
    edit: 'Ubah «{{title}}»',
    delete: 'Hapus «{{title}}»',
    empty: 'Belum ada dokumen.',
    body: 'Teks',
    insert: 'Sisipkan',
    chooseField: 'Pilih bidang…',
    today: 'Tanggal hari ini',
    syntax:
      'Tulis {{field}} untuk nilai catatan, # atau ## di awal baris untuk judul, **kata** untuk tebal, dan --- untuk garis.',
    preview: 'Pratinjau',
    print: 'Cetak',
    printRecord: 'Cetak catatan {{id}}',
    printTitle: 'Cetak catatan {{id}}',
    document: 'Dokumen',
  },
};

export default idID;
