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
    close: 'Tutup',
  },
  errors: {
    FILE_TOO_LARGE: 'Berkas lebih besar dari yang diizinkan penyimpanan.',
    FILES_UNAVAILABLE:
      'Aplikasi ini tidak menyimpan berkas. Minta administrator menyiapkan penyimpanan berkas.',
    TOO_MANY_FILES: 'Kolom ini sudah berisi berkas maksimum (20).',
    INVALID_FILE: 'Berkas tidak dapat dibaca. Pilih lagi.',
    FILE_NOT_FOUND: 'Berkas ini sudah tidak ada.',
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
    CHOICES_REMOVED:
      'Pilihan yang ada tidak dapat dihapus karena mungkin dipakai catatan.',
    CONFIRMATION_REQUIRED: 'Ketik nama yang persis untuk mengonfirmasi.',
    INVALID_INPUT:
      'Beberapa nilai tidak valid. Periksa nama, judul, dan pilihan.',
    AUTHORIZATION_DENIED:
      'Anda tidak memiliki «Pembangun visual · Kelola tabel».',
    unknown: 'Terjadi kesalahan. Coba lagi.',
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
    problems: {
      missingColumn: 'Berkas tidak punya kolom untuk bidang wajib ini.',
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
    },
  },
  rules: {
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
      title: 'Judul aturan, dengan nilai catatan',
      body: 'Teks aturan, dengan nilai catatan',
    },
  },
  blocks: {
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
    kinds: {
      related: 'Catatan tertaut',
      table: 'Tabel',
      form: 'Formulir',
      details: 'Detail',
    },
    hints: {
      related:
        'Mencantumkan catatan tabel lain yang tertaut ke catatan yang dipilih',
      table: 'Menampilkan catatan; satu baris dapat dipilih',
      form: 'Menambahkan catatan',
      details: 'Menampilkan catatan yang dipilih di tabel',
    },
  },
  openPages: {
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
  conditions: {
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
    title: 'Tabel pembangun',
    description:
      'Apa yang boleh dilakukan peran ini dengan catatan tabel yang dibuat di pembangun visual. Membangun tabel diberikan terpisah, di Pembangun visual.',
    everyTable: 'Semua tabel',
    everyTableHint: 'Termasuk tabel yang dibuat kemudian.',
    droppedTable: '{{name}} (tabel dihapus)',
    table: 'Tabel',
  },
  export: {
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
    viewsLeftOut:
      'Halaman {{page}} memiliki tampilan tersimpan ({{views}}), pencarian, dan pengurutan kolom, yang tidak diekspor.',
    relatedLeftOut:
      'Halaman {{page}} memiliki {{blocks}} blok catatan tertaut, yang tidak diekspor.',
  },
};

export default idID;
