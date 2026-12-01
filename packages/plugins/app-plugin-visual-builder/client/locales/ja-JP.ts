import type { VisualBuilderResource } from './en-US.js';

const jaJP: VisualBuilderResource = {
  nav: {
    pages: 'ページ',
    visualBuilder: 'ビジュアルビルダー',
    visualBuilderDescription:
      'コードも AI も使わずに、テーブル、ページ、ルールを作成します。',
  },
  access: {
    tableActions: {
      read: '表示',
      create: '作成',
      update: '編集',
      delete: '削除',
    },
    section: 'ビジュアルビルダー',
    settings: {
      studio: 'ビジュアルビルダー',
    },
    actions: {
      use: '使用',
      manage: 'テーブルを管理',
    },
  },
  page: {
    title: 'ビジュアルビルダー',
    description:
      'コードも AI も使わずに、画面からシステムを構築します。既定の構築方法は引き続き AI アシスタントです。ビジュアルビルダーは AI を利用できないチーム向けです。',
    restricted:
      'このページは、管理者から「ビジュアルビルダー · 使用」を付与された人だけに表示されます。IT システムチームとシステムを設計する技術ユーザーに付与し、全メンバーには付与しないでください。',
    loading: '読み込み中…',
    loadFailed: '権限を読み込めませんでした。',
  },
  permissions: {
    title: 'あなたの権限',
    use: '使用',
    useGranted: 'ビジュアルビルダーを開けます。',
    manage: 'テーブルを管理',
    manageGranted: 'ビルダーのテーブルを作成、変更、削除できます。',
    manageMissing:
      'ビルダーのテーブルは表示できますが、変更はできません。管理者に「ビジュアルビルダー · テーブルを管理」を依頼してください。',
  },
  tables: {
    title: 'ビルダーのテーブル',
    empty: 'テーブルはまだありません',
    emptyDescription:
      'ビジュアルビルダーで作成したテーブルがここに表示されます。アプリケーションのコードで定義されたテーブルとは分けて管理されます。',
    tableTitle: 'タイトル',
    tableName: '名前',
    description: '説明',
    new: '新しいテーブル',
    loadFailed: 'テーブルを読み込めませんでした。',
  },
  table: {
    linksTo: '{{table}} へのリンク',
    tabs: {
      fields: 'フィールド',
      records: 'レコード',
    },
    systemTitles: {
      id: 'ID',
      createdAt: '作成日時',
      updatedAt: '更新日時',
    },
    physical: 'データベースのテーブル {{tableName}}',
    edit: '編集',
    drop: 'テーブルを削除',
    fields: 'フィールド',
    addField: 'フィールドを追加',
    system: '自動',
    actions: '操作',
    editField: '{{title}} を編集',
    dropField: '{{title}} を削除',
    loadFailed:
      'このテーブルを読み込めませんでした。削除された可能性があります。',
  },
  fields: {
    attachmentHint:
      'ファイルを保持します。必須にはできません。ファイルはレコードの保存時に送信されます。',
    indexed: '高速検索',
    indexedHint:
      '索引を保持し、大きなテーブルでもこの項目での絞り込みと並べ替えを速く保ちます。',
    unique: '一意',
    target: 'リンク先',
    chooseTarget: '— テーブルを選択 —',
    targetHint:
      '各レコードはそのテーブルのレコードを 1 件選びます。最初の短いテキスト項目で表示されます。',
    new: '新しいフィールド',
    title: 'タイトル',
    kind: '種類',
    name: '名前',
    nameHint: '小文字で始め、英字と数字のみ使えます。後から変更できません。',
    required: '必須',
    optionalWhenAdded:
      '既存のテーブルに追加するフィールドは任意です。既存のレコードには値がないためです。',
    remove: 'フィールドを外す',
    choices: '選択肢',
    choicesHint:
      '1 行に 1 つずつ。選択肢は後から追加できますが、削除はできません。',
  },
  kinds: {
    link: 'テーブルへのリンク',
    text: '短いテキスト',
    longText: '長いテキスト',
    integer: '整数',
    decimal: '小数',
    boolean: 'はい / いいえ',
    date: '日付',
    datetime: '日時',
    choice: '選択',
    attachment: '添付ファイル',
  },
  create: {
    title: '新しいテーブル',
    description:
      '確定するとすぐにデータベースにテーブルが作成されます。フィールドは後から追加できます。',
    fields: 'フィールド',
    systemFields: 'どのテーブルにも id、作成日時、更新日時が自動で入ります。',
    addField: 'フィールドをもう 1 つ追加',
    submit: 'テーブルを作成',
  },
  addField: {
    title: '{{table}} にフィールドを追加',
    submit: 'フィールドを追加',
  },
  edit: {
    title: '{{title}} を編集',
    choicesKept: '既存の選択肢はすべて残してください。追加のみ可能です。',
  },
  drop: {
    tableTitle: 'テーブル {{title}} を削除しますか？',
    fieldTitle: 'フィールド {{title}} を削除しますか？',
    tableWarning:
      'テーブルとそのすべてのレコードがデータベースから削除されます。元に戻せません。',
    fieldWarning:
      'フィールドと各レコードのその値がデータベースから削除されます。元に戻せません。',
    records_one: '{{count}} 件のレコードがこのデータを失います。',
    records_other: '{{count}} 件のレコードがこのデータを失います。',
    typeName: '確認のため {{name}} と入力してください',
    confirm: '完全に削除',
  },
  actions: {
    cancel: 'キャンセル',
    save: '保存',
    close: '閉じる',
  },
  errors: {
    FILE_TOO_LARGE: 'ファイルがストレージの上限を超えています。',
    FILES_UNAVAILABLE:
      'このアプリケーションはファイルを保存しません。管理者にファイルストレージの設定を依頼してください。',
    TOO_MANY_FILES: 'この項目のファイル数は上限（20）に達しています。',
    INVALID_FILE: 'ファイルを読み取れませんでした。もう一度選択してください。',
    FILE_NOT_FOUND: 'このファイルはもう存在しません。',
    IMPORT_TOO_LARGE:
      'ファイルが大きすぎてインポートできません（最大 20 MB）。',
    LINK_TARGET_NOT_EXPORTED:
      'これらの項目のリンク先テーブルも一緒にエクスポートしてください。',
    TABLE_LINKED:
      '他のテーブルがこのテーブルにリンクしています。先にそのリンク項目を削除してください。',
    RECORD_LINKED:
      '他のレコードがこのレコードにリンクしているため、削除できません。',
    VALUES_NOT_UNIQUE:
      '同じ値を持つレコードが既にあるため、この項目を一意にできません。',
    PAGE_EXISTS: 'この名前のページは既にあります。',
    PAGE_NOT_FOUND: 'このページはもうありません。',
    RULE_EXISTS: 'この名前のルールはすでにあります。',
    RULE_NOT_FOUND: 'このルールはもうありません。',
    RECORD_NOT_FOUND: 'このレコードはもう存在しません。',
    TABLE_EXISTS: '同じ名前のテーブルがすでにあります。',
    FIELD_EXISTS: 'このテーブルには同じ名前のフィールドがすでにあります。',
    CHOICES_REMOVED:
      '既存の選択肢はレコードで使われている可能性があるため削除できません。',
    CONFIRMATION_REQUIRED: '確認のため正確な名前を入力してください。',
    INVALID_INPUT:
      '無効な値があります。名前、タイトル、選択肢を確認してください。',
    AUTHORIZATION_DENIED:
      '「ビジュアルビルダー · テーブルを管理」の権限がありません。',
    unknown: '問題が発生しました。もう一度お試しください。',
  },
  files: {
    usage: 'ビジュアルビルダーの添付ファイル',
    count_one: '{{count}} 件のファイル',
    count_other: '{{count}} 件のファイル',
    download: '{{name}} をダウンロード',
    remove: '{{name}} を削除',
    openFailed: 'ファイルを開けませんでした。',
    add: 'ファイルを追加',
    uploading: 'ファイルを送信中…',
    afterSave: '保存時に送信されます。',
    notAllStored:
      'レコード {{id}} は保存されましたが、一部のファイルは保存されませんでした。ここで追加し直してください。',
  },
  import: {
    button: 'CSV をインポート',
    title: '{{table}} にインポート',
    description:
      '1 行目が項目名の CSV ファイルの各行からレコードを追加します（最大 {{max}} 行）。すべての行が追加されるか、1 行も追加されません。',
    choose: 'CSV ファイルを選択',
    chooseAnother: '別のファイルを選択',
    template: 'テンプレートをダウンロード',
    formats:
      '列は項目のタイトルで対応付けられます。日付は 2026-12-31 や 31/12/2026、数値は 1234.56、はい・いいえは true/false、リンクはレコード名で指定します。',
    checking: 'ファイルを確認中…',
    importing: 'インポート中…',
    done_one: '{{count}} 件のレコードをインポートしました。',
    done_other: '{{count}} 件のレコードをインポートしました。',
    rows_one: 'ファイルには {{count}} 行あります。',
    rows_other: 'ファイルには {{count}} 行あります。',
    columns: '列',
    ignored: '無視',
    problemsTitle_one: '{{count}} 個のセルをインポートできません',
    problemsTitle_other: '{{count}} 個のセルをインポートできません',
    line: '行',
    field: '項目',
    value: '値',
    problem: '問題',
    moreProblems_one: 'ほか {{count}} 件。',
    moreProblems_other: 'ほか {{count}} 件。',
    fixAndRetry:
      '何もインポートされていません。ファイルを修正してもう一度選択してください。',
    close: '閉じる',
    submit_one: '{{count}} 件のレコードをインポート',
    submit_other: '{{count}} 件のレコードをインポート',
    problems: {
      missingColumn: 'この必須項目の列がファイルにありません。',
      required: '値が必要です。',
      invalid: '{{expected}}が必要です。',
      tooLong: 'この項目には長すぎます。',
      unknownChoice: '項目の選択肢にありません。',
      linkNotFound: 'リンク先テーブルにこの名前のレコードがありません。',
      linkAmbiguous:
        'リンク先テーブルにこの名前のレコードが複数あります。#id を使ってください。',
      repeatedInFile: '別の行の値と重複しています。この項目は一意です。',
      alreadyExists:
        '既存のレコードがこの値を持っています。この項目は一意です。',
    },
    expected: {
      text: 'テキスト',
      longText: 'テキスト',
      integer: '整数',
      decimal: '数値（例：1234.56）',
      boolean: 'はい・いいえ',
      date: '日付（例：31/12/2026）',
      datetime: '日時（例：31/12/2026 14:30）',
      choice: '選択肢のいずれか',
      link: 'レコード名',
      attachment: 'なし',
    },
  },
  records: {
    search: 'レコードを検索',
    searchPlaceholder: '検索…',
    sortBy: '{{field}} で並べ替え',
    linkSearch: '{{field}} を検索',
    linkSearchPlaceholder: '検索…',
    linkUnavailable: '— このロールではそのテーブルを表示できません —',
    none: '— なし —',
    editTitle: 'レコード {{id}} を編集',
    newTitle: '{{table}} に新しいレコード',
    invalid: '次のフィールドを確認してください：{{fields}}。',
    deleteTitle: 'レコード {{id}} を削除',
    deleteWarning: 'レコードはデータベースから削除されます。元に戻せません。',
    delete: '削除',
    yes: 'はい',
    no: 'いいえ',
    noAccess: 'あなたのロールではこれらのレコードを表示できません',
    noAccessDescription:
      'テーブルを構築してもそのデータへのアクセス権は付与されません。管理者が「ロールと権限 › ロール › ビルダーのテーブル」でテーブルごとに付与します。',
    loadFailed: 'レコードを読み込めませんでした。',
    count_one: '{{count}} 件のレコード',
    count_other: '{{count}} 件のレコード',
    new: '新しいレコード',
    empty: 'まだレコードはありません。',
    previous: '前へ',
    next: '次へ',
    page: '{{page}} / {{pages}} ページ',
  },
  pages: {
    heading: 'ページ',
    new: '新しいページ',
    empty: 'まだページがありません',
    emptyDescription:
      'ページは、システムを使う人にテーブルをブロックで見せます。レコードの一覧、フォーム、レコードの詳細です。',
    loadFailed: 'ページを読み込めませんでした。',
    createTitle: '新しいページ',
    createDescription:
      'ページが表示するテーブルを選びます。テーブルのレコードと追加用のフォームから始まり、そのあとブロックを調整します。',
    pageTitle: 'タイトル',
    pageName: '名前',
    nameHint: 'キャメルケースで、ページのアドレスに使われ、変更できません。',
    table: 'テーブル',
    chooseTable: 'テーブルを選択',
    noTables:
      '先にテーブルを作成してください。各ページは 1 つのテーブルを表示します。',
    create: 'ページを作成',
    showsTable: '{{table}} を表示',
    open: 'ページを開く',
    delete: 'ページを削除',
    deleteTitle: 'ページ {{title}} を削除しますか?',
    deleteWarning:
      'ページは全員から見えなくなります。テーブルとレコードはそのまま残ります。',
    saved: 'ページを保存しました。',
    tableMissing:
      'このページが表示するテーブルはもうありません。ページを削除するか、テーブルを作り直してください。',
  },
  behaviour: {
    states: '状態',
    limitChanges: '選択肢間の変更を制限する',
    statesHint:
      '各選択肢から変更できる選択肢にチェックを付けます。何もチェックがない選択肢は最終状態で、その値のレコードは変更できません。新しいレコードはどの選択肢からでも始められます。',
    from: '変更元 → 変更先',
    final: '最終',
    allow: '{{from}} から {{to}} への変更を許可',
    requiredWhen: '条件付きで必須',
    onlyWhen: '別の項目に値があるときだけ必須',
  },
  ruleActions: {
    title: 'アクション',
    hint: '通知のほかにルールがレコードに対して行うこと。',
    addSet: '項目を入力',
    addCreate: 'レコードを追加',
    set: 'レコードの項目を入力',
    create: 'テーブルにレコードを追加',
    field: '入力する項目',
    table: 'テーブル',
    remove: 'アクションを削除',
    sourceOf: '{{field}} の値の取得元',
    valueOf: '{{field}} の値',
    templatePlaceholder: '{{example}} のような項目を含むテキスト',
    setHint: '同じ変更の中で、レコードの確認と保存の前に入力されます。',
    createHint:
      '変更の保存後に追加されます。追加されたレコードはルールを起動しません。',
    deletedHint:
      '削除されたレコードには入力する項目がありません。このアクションを削除するか、別のイベントを選んでください。',
    sources: {
      value: '値',
      template: '項目を含むテキスト',
      field: '項目の値',
      now: 'ルールが動いた時刻',
      record: 'ルールを起動したレコード',
      skip: '空のまま',
    },
  },
  rules: {
    notify: '通知する',
    heading: 'ルール',
    new: '新しいルール',
    empty: 'ルールはまだありません',
    emptyDescription:
      'ルールは、テーブルのレコードが作成・変更・削除されたときに人に通知します。例:「申請が承認されたら貸出チームに通知する」。',
    loadFailed: 'ルールを読み込めませんでした。',
    createTitle: '新しいルール',
    editTitle: 'ルール {{title}} を編集',
    createDescription:
      '通知を受け取るのはテーブルのレコードを閲覧できる人だけで、変更した本人には届きません。ルールのプッシュとメールは各自が通知設定で選びます。',
    ruleTitle: 'タイトル',
    ruleName: '名前',
    when: 'タイミング',
    table: 'テーブル',
    event: 'レコードが',
    events: {
      created: '作成されたとき',
      updated: '変更されたとき',
      deleted: '削除されたとき',
    },
    summary: {
      created: '{{table}} のレコードが作成されたとき',
      updated: '{{table}} のレコードが変更されたとき',
      deleted: '{{table}} のレコードが削除されたとき',
    },
    onlyWhen: 'フィールドが特定の値のときだけ',
    conditionField: 'フィールド',
    chooseField: 'フィールドを選択',
    conditionValue: '値',
    becomesHint:
      '変更では、レコードがこの値になったときに通知し、その値のままの後続の変更では通知しません。',
    recipients: '通知先',
    recipientsHint:
      'ロールは割り当てられた全員に届きます。テーブルのレコードを閲覧できない人は除かれます。',
    roles: 'ロール',
    people: 'ユーザー',
    searchPeople: '名前またはメールでユーザーを検索',
    noPeople: '該当する人はいません。',
    removePerson: '{{name}} を外す',
    message: 'メッセージ',
    messageHint:
      '{{example}} と書くとレコードの値を表示します。下のフィールドをクリックして追加することもできます。',
    messageTitle: '通知のタイトル',
    messageBody: '本文(任意)',
    insertField: 'フィールドを追加:',
    page: '通知が開くページ',
    noPage: 'ページなし',
    enabled: 'ルールを有効にする',
    off: '無効',
    create: 'ルールを作成',
    save: 'ルールを保存',
    delete: 'ルールを削除',
    confirmDelete: '完全に削除',
    deleteWarning:
      'ルールは削除され、今後だれにも通知しません。確認のためもう一度クリックしてください。',
  },
  ruleKind: {
    contributor: 'ビジュアルビルダー',
    category: 'ルール',
    name: 'ルール',
    trigger:
      'ビジュアルビルダーのルールが発動したとき:テーブルのレコードが作成・変更・削除され、条件を満たした場合。',
    recipients:
      'ルールが指定したロールと人のうち、テーブルを閲覧できる人。変更した本人は含みません。',
    businessRule:
      '変更ごとに1回送信。条件付きの変更ルールは、レコードが条件を満たすようになったときに発動します。',
    languagePolicy: 'ルールの作成者が書いた言語のまま送られます。',
    variables: {
      title: 'レコードの値を入れたルールのタイトル',
      body: 'レコードの値を入れたルールの本文',
    },
  },
  blocks: {
    relatedVia: 'レコードの元',
    relatedOption: '{{table}}（{{field}} で）',
    noLinks: 'このテーブルにリンクしているテーブルはまだありません。',
    heading: 'ブロック',
    description:
      'ページはブロックを上から順に表示します。各自ができることは、テーブルに対するロールの権限に従います。',
    label: 'ブロック {{index}}: {{kind}}',
    moveUp: '{{kind}} ブロックを上へ',
    moveDown: '{{kind}} ブロックを下へ',
    remove: '{{kind}} ブロックを削除',
    title: '見出し',
    titlePlaceholder: '見出しなし',
    fields: '表示するフィールド',
    required: '(必須)',
    add: 'ブロックを追加:',
    noFields: '少なくとも 1 つのフィールドを選んでください。',
    missingRequired: 'フォームにはすべての必須フィールドが必要です。',
    kinds: {
      related: '関連レコード',
      table: 'テーブル',
      form: 'フォーム',
      details: '詳細',
    },
    hints: {
      related:
        '選択したレコードにリンクしている別テーブルのレコードを一覧表示します',
      table: 'レコードを一覧表示し、行を選択できます',
      form: 'レコードを追加します',
      details: 'テーブルで選択したレコードを表示します',
    },
  },
  openPages: {
    addRelated: '追加',
    title: 'ページ',
    description: 'チームがシステム用に用意したページです。',
    loadFailed: 'ページを読み込めませんでした。',
    empty: '利用できるページはまだありません',
    emptyDescription:
      '管理者があなたのロールに、ページが表示するテーブルへのアクセスを付与すると、ここに表示されます。',
    notFound: 'このページは存在しません。',
    noAccess: 'あなたのロールではこのページを開けません',
    noAccessDescription:
      '管理者は、ロールと権限 › ロール › ビルダーのテーブル で、ページが表示するテーブルへのアクセスを付与します。',
    formTitle: '新しいレコード',
    formNoAccess: 'あなたのロールではここにレコードを追加できません。',
    submit: '追加',
    created: 'レコード {{id}} を追加しました。',
    detailsTitle: '詳細',
    selectRecord: 'テーブルの行を選ぶと詳細が表示されます。',
    edit: '編集',
  },
  conditions: {
    button: '絞り込み',
    clear: '絞り込みを解除',
    add: '条件を追加',
    remove: '条件を削除',
    field: '項目',
    operator: '比較',
    value: '値',
    chooseValue: '— 選択 —',
    buttonCount_one: '絞り込み（{{count}}）',
    buttonCount_other: '絞り込み（{{count}}）',
    ops: {
      eq: 'が次と等しい',
      ne: 'が次と等しくない',
      contains: 'が次を含む',
      notContains: 'が次を含まない',
      gt: 'が次より大きい',
      gte: 'が次以上',
      lt: 'が次より小さい',
      lte: 'が次以下',
      empty: 'が空',
      notEmpty: 'が入力済み',
    },
    dateOps: {
      eq: 'が次の日',
      ne: 'が次の日ではない',
      gt: 'が次の日より後',
      gte: 'が次の日以降',
      lt: 'が次の日より前',
      lte: 'が次の日以前',
    },
  },
  views: {
    label: 'ビュー',
    all: 'すべて',
    title: '保存済みビュー',
    hint: 'テーブルの上のタブで、それぞれ条件を満たすレコードをその順序で一覧表示します。',
    name: 'ビュー名',
    namePlaceholder: '例：未対応',
    remove: 'ビュー {{title}} を削除',
    sortField: '順序',
    newestFirst: '新しい順',
    sortBy: '{{field}} 順',
    sortDirection: '方向',
    ascending: '昇順',
    descending: '降順',
    add: 'ビューを追加',
  },
  roleTab: {
    title: 'ビルダーのテーブル',
    description:
      'このロールが、ビジュアルビルダーで作成したテーブルのレコードに対してできること。テーブルの構築はビジュアルビルダーで別に付与します。',
    everyTable: 'すべてのテーブル',
    everyTableHint: '後から作成されるテーブルも含みます。',
    droppedTable: '{{name}}（削除されたテーブル）',
    table: 'テーブル',
  },
  export: {
    behavioursLeftOut:
      '「{{table}}」の一部の項目（{{fields}}）は特定の変更のみ許可するか、条件付きで必須です。生成コードはこれを確認しません。',
    attachmentsLeftOut:
      '「{{table}}」の添付項目（{{fields}}）とそのファイルはエクスポートされません。',
    heading: 'コードにエクスポート',
    open: 'エクスポート…',
    summary:
      'テーブルとそれを表示するページを、既定のテンプレートで作ったアプリケーション向けの TypeScript として書き出します。育ったシステムを作り直さずに、AI の有無にかかわらずコードでの開発へ移せます。',
    title: 'コードにエクスポート',
    description:
      'ダウンロードには、テーブルごとのマイグレーション、権限付きのレコード API、ページが含まれます。開発者がファイルをアプリケーションに追加してマイグレーションを実行するまで、ここでは何も変わりません。',
    sectionTitle: 'セクションのタイトル',
    sectionTitleHint:
      'ロールと権限でテーブルがまとめられるセクションのタイトル（例：貸出）。',
    module: 'モジュール名',
    moduleHint:
      'キャメルケース。フォルダー、API のパス（/api/{モジュール}）、ロールエディターのセクションの名前になります。',
    tables: 'テーブル',
    tablesHint:
      '選んだテーブルを表示するページも一緒にエクスポートされます。ルールはエクスポートされません。',
    noTables: 'エクスポートできるテーブルはまだありません。',
    download: 'ダウンロード',
    done: '{{files}} 個のファイルを {{file}} としてダウンロードしました。',
    next: 'アプリケーションのルートで展開し、中の {{guide}} に従ってください。追加する行、実行するマイグレーション、付与する権限が書かれています。マイグレーションの実行後、ビルダーはこれらのテーブルを表示しなくなるため、ここでそのページとルールを削除してください。',
    rulesLeftOut:
      'これらのテーブルの {{rules}} 件のルールはエクスポートされません。コードは通知を送信しません。',
    fieldsLeftOut:
      'ページ {{page}} は、テーブルにもう存在しないフィールド（{{fields}}）を表示しています。これらは省かれます。',
    viewsLeftOut:
      'ページ {{page}} の保存済みビュー（{{views}}）、検索、列の並べ替えはエクスポートされません。',
    relatedLeftOut:
      'ページ {{page}} の関連レコードのブロック（{{blocks}} 件）はエクスポートされません。',
  },
};

export default jaJP;
