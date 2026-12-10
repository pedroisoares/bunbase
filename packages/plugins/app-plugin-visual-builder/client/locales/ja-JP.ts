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
      readOwn: '自分のものを表示',
      updateOwn: '自分のものを編集',
      deleteOwn: '自分のものを削除',
    },
    fieldActions: {
      read: '表示',
      update: '編集',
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
      documents: 'ドキュメント',
      forms: '公開フォーム',
      templates: 'テンプレート',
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
    renameField: '{{title}} の名前を変更',
    loadFailed:
      'このテーブルを読み込めませんでした。削除された可能性があります。',
  },
  fields: {
    restricted: '制限付き項目',
    restrictedHint:
      'ロールと権限 › ビルダーのテーブル で許可されたロールだけがこの項目を表示・変更できます。',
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
    user: 'ユーザー（担当者）',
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
  rename: {
    title: 'フィールド「{{title}}」の名前を変更',
    description:
      'フィールドの内部名を変更します。値はそのまま残り、それを使うビルダーのページ、ルール、ドキュメントは新しい名前に追従します。',
    current: '現在の名前:',
    name: '新しい名前',
    warning:
      '開発とテスト専用です。運用中のシステムでは、新しいフィールドを作りデータを移してください。',
    save: '名前を変更',
    done: 'フィールド名は {{name}} になりました。',
    updated:
      '同時に更新: ページ {{pages}} 件、ルール {{rules}} 件、ドキュメント {{documents}} 件、公開フォーム {{forms}} 件、テンプレート {{templates}} 件、フィールド設定 {{behaviours}} 件、履歴 {{history}} 件、ファイル {{files}} 件。',
    notUpdated: 'まだ古い名前を使っているため、手動で変更してください:',
    leftovers: {
      restrictedGrants:
        'この制限付きフィールドに対するロールの権限: もう一度付与してください。',
      outsideBuilder:
        'ビルダー外のすべて: API 連携、インポート用に保存した CSV、以前にエクスポートしたシステム。',
    },
    close: '閉じる',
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
  empty: {
    button: 'テーブルを空にする',
    title: 'テーブル {{title}} を空にしますか？',
    warning:
      'テーブルのすべてのレコードが、履歴とファイルとともにデータベースから削除されます。テーブル、フィールド、ページ、ルール、ドキュメントは残ります。元に戻せません。',
    records_one: '{{count}} 件のレコードが削除されます。',
    records_other: '{{count}} 件のレコードが削除されます。',
    restartsIds: '次のレコードは再び ID 1 になります。',
    keepsIds:
      'このデータベースでは ID はリセットされず、次のレコードは最後の ID から続きます。',
    linked:
      '他のテーブルのレコードがこれらにリンクしているため、テーブルを空にできません：',
    linkedItem: '{{table}} · {{field}}：{{n}}',
    linkedHint:
      '先にそれらのテーブルを空にするか、それらのレコードのフィールドを空にしてください。',
    confirm: '完全に空にする',
    done_one: '{{count}} 件のレコードを削除しました。',
    done_other: '{{count}} 件のレコードを削除しました。',
    idsRestarted: '次のレコードは ID 1 になります。',
    idsKept: 'ID は最後の値から続きます。',
  },
  actions: {
    cancel: 'キャンセル',
    save: '保存',
    close: '閉じる',
  },
  errors: {
    TEMPLATE_EXISTS: 'この名前のテンプレートは既にあります。',
    TEMPLATE_NOT_FOUND: 'テンプレートはもう存在しません。',
    BATCH_UNIQUE_FIELD:
      '一意のフィールドは複数のレコードで同じ値にできません。',
    FIELD_IN_FORMULA:
      'ほかの計算項目がこの項目を読んでいます。先にそれらの数式を変更してください。',
    TABLE_RECORDS_LINKED:
      '他のテーブルのレコードがこのテーブルのレコードにリンクしています。先にそれらのテーブルを空にするか、それらのフィールドを空にしてください。',
    DOCUMENT_EXISTS: 'この名前のドキュメントは既にあります。',
    DOCUMENT_NOT_FOUND: 'ドキュメントはもう存在しません。',
    FORM_EXISTS: 'この名前の公開フォームはすでに存在します。',
    FORM_NOT_FOUND: 'フォームは存在しないか、受付を終了しています。',
    CHALLENGE_FAILED:
      'フォームを検証できませんでした。もう一度送信してください。',
    TOO_MANY_SUBMISSIONS:
      'このフォームへの送信が多すぎます。しばらくしてからお試しください。',
    SUBMISSION_TOO_LARGE: 'フォームが大きすぎて送信できません。',
    NOT_RECORD_OWNER: '変更できるのは自分が作成したレコードだけです。',
    FIELD_NOT_CHANGEABLE: 'この項目は変更できません。',
    FILE_TOO_LARGE: 'ファイルがストレージの上限を超えています。',
    FILES_UNAVAILABLE:
      'このアプリケーションはファイルを保存しません。管理者にファイルストレージの設定を依頼してください。',
    TOO_MANY_FILES: 'この項目のファイル数は上限（20）に達しています。',
    INVALID_FILE: 'ファイルを読み取れませんでした。もう一度選択してください。',
    FILE_NOT_FOUND: 'このファイルはもう存在しません。',
    EXPORT_TOO_LARGE:
      '一覧に該当するレコードが 50,000 件を超えています。検索や条件で絞り込んでからエクスポートしてください。',
    NOT_IN_TRASH: 'このレコードはもうごみ箱にありません。',
    TRASH_NOT_ALLOWED:
      'このテーブルのすべてのレコードを読める人だけがごみ箱を見られます。',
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
    FIELD_RENAME_DISABLED:
      'このアプリケーションではフィールド名の変更が無効です。開発またはテスト環境で、config.yml の visualBuilder.allowFieldRename を有効にした場合のみ許可されます。',
    UNRESTRICTED_REQUIRED: 'フィールド名を変更できるのは root 管理者だけです。',
    CHOICES_REMOVED:
      '既存の選択肢はレコードで使われている可能性があるため削除できません。',
    CONFIRMATION_REQUIRED: '確認のため正確な名前を入力してください。',
    INVALID_INPUT:
      '無効な値があります。名前、タイトル、選択肢を確認してください。',
    AUTHORIZATION_DENIED:
      '「ビジュアルビルダー · テーブルを管理」の権限がありません。',
    unknown: '問題が発生しました。もう一度お試しください。',
    server: 'サーバーで予期しないエラーが発生しました（HTTP {{status}}）。',
    requestId:
      '管理者にこのコードを伝えてください。サーバーログで原因を特定できます：{{requestId}}。',
    noResponse: 'サーバーが応答しませんでした。接続を確認してください。',
    violations: {
      formula:
        '数式は使える項目を読み、既知の関数を正しい値で呼び、項目が保持する型を返す必要があります。自分自身は読めず、計算項目同士の循環参照もできません。必須または一意の項目は計算できません。',
      sequence:
        '採番は一意のテキスト項目だけで使え、接頭辞は 20 文字以内の文字・数字・空白・- / . _ #、桁数は 1〜10 です。形式や既定値は設定できません。',
      defaultValue:
        '既定値が項目に合いません。種類・形式・選択肢を確認してください。一意の項目とリンク項目には設定できません。',
      format: '形式を設定できるのはテキスト項目だけです。',
      requiredWhen:
        '「別のフィールドに値があるときだけ必須」は、常に必須ではなく値を持つフィールドにのみ設定できます。',
      requiredWhenField:
        '条件にはこのテーブルの別のフィールド（テキスト、選択肢、数値、はい/いいえ、日付）を選んでください。',
      requiredWhenEquals:
        '条件の値が比較するフィールドに合いません。その選択肢のいずれか、または有効な値を選んでください。',
      transitions: '状態に、このフィールドにない選択肢が含まれています。',
      choices: '選択肢を持てるのは選択フィールドだけです。',
      indexed: 'このフィールドにはインデックスを付けられません。',
    },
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
  exportCsv: {
    button: 'CSV をエクスポート',
    busy: 'エクスポート中…',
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
    replace: 'インポート前にテーブルを空にする',
    replaceHint:
      '既存のレコードを履歴とファイルとともに削除し、代わりにファイルをインポートするので、ID は 1 から始まります。ファイルに問題がある場合は何も削除されません。',
    submitReplace_one: '空にして {{count}} 件をインポート',
    submitReplace_other: '空にして {{count}} 件をインポート',
    problems: {
      userNotFound: 'この名前、ユーザー名、メールのユーザーはいません。',
      userAmbiguous:
        'この名前のユーザーが複数います。ユーザー名かメールを使ってください。',
      format: '項目の形式に合っていません。',
      missingColumn: 'この必須項目の列がファイルにありません。',
      columnNameMismatch:
        'この列は項目名と異なるため無視されます。列名を項目のタイトルに変えるか、列を削除してください。',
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
      user: 'ユーザーの名前、ユーザー名またはメール',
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
    someone: 'だれか',
    personSearch: '{{field}} の担当者を検索',
    personSearchPlaceholder: '名前、ユーザー名、メール…',
    peopleUnavailable: '— あなたのロールは担当者を選べません —',
    nobody: '— なし —',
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
    deleteWarning:
      'レコードはごみ箱に移り、テーブルのすべてのレコードを読める人が復元できます。ファイルとコメントは削除されます。',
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
    formula: '計算項目',
    formulaOn: 'この項目を数式で計算する',
    formulaExpression: '数式',
    formulaFields: '数式が読める項目',
    formulaInvalid: 'この数式は使えません：',
    formulaValid: '数式の結果は{{type}}です。',
    formulaHelp: '数式で使えるもの',
    formulaSyntax:
      '{項目} は項目を読みます。数値、"テキスト"、TRUE と FALSE、+ - * /、& はテキストの連結、= <> < <= > >= は比較。例：IF({urgent}, "高", "通常")、DAYS({closedOn}, {openedOn})。',
    formulaHint:
      '値はレコードを保存するたびに計算され、数式を保存するとすぐに全レコードで計算されます。手入力はしません。TODAY() はありません：保存した値が古くなるためです。',
    formulaTypes: {
      number: '数値',
      text: 'テキスト',
      boolean: 'はい／いいえ',
      date: '日付',
    },
    sequence: '自動採番',
    sequenceOn: '新しいレコードに自動で番号を付ける（受付番号）',
    sequencePrefix: '接頭辞',
    sequenceDigits: '桁数',
    sequenceYearly: '毎年 1 から振り直し、番号に年を含める',
    sequenceExample: '最初の番号の例:',
    sequenceHint:
      '新しいレコードは保存時に次の番号を受け取り、誰も入力・変更しません。既に使われている番号は飛ばし、同じ番号は二度と付けません。テーブルを空にすると 1 から再開します。',
    defaultValue: '既定値',
    defaultOn: '新しいレコードに値を入れる',
    default_today: 'レコードが作成された日',
    default_now: 'レコードが作成された時刻',
    defaultFixed: '固定値',
    defaultHint:
      '値なしで作成された新しいレコードの項目を、フォーム・API・CSV インポート・ルールで埋めます。保存済みのレコードは値を保持します。',
    format: '形式',
    formatAny: '任意のテキスト',
    formatHint:
      '値はこの形式で入力する必要があります。保存済みのレコードは、項目が変更されるまで値を保持します。',
    formats: {
      email: 'メールアドレス',
      phone: '電話番号',
      url: 'Web アドレス（http または https）',
      cpf: 'CPF',
      cnpj: 'CNPJ',
      cpfCnpj: 'CPF または CNPJ',
      cep: 'CEP',
    },
    formatInvalid: {
      email: '有効なメールアドレスではありません。',
      phone: '有効な電話番号ではありません（8〜15 桁）。',
      url: 'http:// または https:// で始まる Web アドレスではありません。',
      cpf: '有効な CPF ではありません。',
      cnpj: '有効な CNPJ ではありません。',
      cpfCnpj: '有効な CPF または CNPJ ではありません。',
      cep: '00000-000 形式の CEP ではありません。',
    },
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
    setHintScheduled:
      'ルールが対象とする各レコードに保存されます。ほかのルールは起動しません。',
    addEmail: 'メールを送信',
    email: 'メールを送信',
    emailTo: '宛先',
    emailInvalid: 'メールアドレスではありません: {{addresses}}',
    emailFields: '次の項目のアドレスにも送信:',
    emailSubject: '件名',
    emailBody: '本文',
    emailHint:
      '変更の保存後、通知設定のメールチャネルで送信されます。{{example}} と書くとレコードの値を表示します。',
    title: 'アクション',
    hint: '通知のほかにルールがレコードに対して行うこと。',
    addSet: '項目を入力',
    addCreate: 'レコードを追加',
    addUpdate: 'リンク先のレコードを変更',
    update: 'リンク先のレコードを変更',
    via: 'リンク項目',
    chooseLink: 'リンク項目を選択…',
    updateHint:
      '変更の保存後に、人が変更するのと同じように変更されます。テーブルの必須条件と状態を満たす必要があり、それ自体のルールは発動しません。',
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
      keep: 'そのままにする',
    },
  },
  rules: {
    placeholders: {
      noField:
        '{{placeholder}}：「{{table}}」に「{{field}}」という名前のフィールドはありません。タイトルではなくフィールドの名前を書いてください。',
      noLink:
        '{{placeholder}}：「{{table}}」に「{{field}}」という名前のリンクフィールドはありません。ドットの前には、タイトルではなくリンクフィールドの名前を書いてください。',
      noLinkedField:
        '{{placeholder}}：「{{link}}」のリンク先「{{table}}」に「{{field}}」という名前のフィールドはありません。タイトルではなくフィールドの名前を書いてください。',
    },
    where: {
      line: '{{where}}：{{description}}',
      action: 'アクション {{number}}（{{kind}}）',
      actionField: 'アクション {{number}}（{{kind}}）、フィールド「{{field}}」',
      condition: '条件',
      schedule: 'スケジュール',
      recipients: '通知先',
      message: 'メッセージ',
      page: '開くページ',
      other: '{{path}}',
    },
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
      scheduled: 'スケジュールで確認される',
    },
    summary: {
      created: '{{table}} のレコードが作成されたとき',
      updated: '{{table}} のレコードが変更されたとき',
      deleted: '{{table}} のレコードが削除されたとき',
      scheduled: 'スケジュールで、{{table}} のレコードに対して',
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
  schedule: {
    every: '繰り返し',
    weekday: '曜日',
    day: '日',
    minute: '毎時の分',
    at: '時刻',
    timezone: '時刻は {{timezone}} です。',
    next: '次回の実行: {{at}}。',
    last: '前回の実行: {{at}}。',
    dated: '日付が次の条件のレコードのみ…',
    dateField: '日付',
    dateIs: '条件',
    days: '日数',
    hint: '各実行は条件を満たすすべてのレコード（最大 500 件）に対して行われ、指定時刻から最大 5 分後に始まります。',
    runNow: '今すぐ実行',
    runNowHint: 'スケジュールを変えずに、今すぐ一度ルールを実行します。',
    ran_one: '{{count}} 件のレコードに実行しました。',
    ran_other: '{{count}} 件のレコードに実行しました。',
    periods: {
      hour: '毎時',
      day: '毎日',
      week: '毎週',
      month: '毎月',
    },
    relations: {
      olderThan: '次の日数より前に過ぎた',
      within: '今後の日数以内に来る',
    },
    dateHints: {
      olderThan: '例: 2 日以上前に起票。0 の場合、すでに過ぎたすべての日付。',
      within: '例: 今日を含め今後 3 日以内が期限。',
    },
  },
  ruleKind: {
    mentionName: 'コメントでメンションされました',
    mentionTrigger:
      'ビルダーテーブルのレコードへのコメントが @ で人をメンションします。',
    mentionRecipients:
      'メンションされ、テーブルを閲覧できる人。投稿者本人には送りません。',
    mentionBusinessRule:
      'コメントごとに 1 回、先頭 200 文字を引用して送信します。',
    mentionLanguagePolicy:
      'その人の言語（英語またはポルトガル語）。コメントは書かれたまま引用します。',
    assignmentName: 'あなたに割り当てられたレコード',
    assignmentTrigger:
      '変更によってビルダーテーブルのレコードのユーザーフィールドに人が入ります。例：チケットの担当者。',
    assignmentRecipients:
      'フィールドが新たに指す人（テーブルを閲覧できる場合）。変更した本人には送りません。',
    assignmentBusinessRule: 'フィールドが別の人を指すたびに 1 回送信します。',
    assignmentLanguagePolicy:
      'その人の言語（英語またはポルトガル語）。テーブルとフィールドはタイトルのままです。',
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
      author: 'コメントの投稿者',
      excerpt: 'コメントのテキスト',
      table: 'テーブル',
      field: 'ユーザーフィールド',
      record: 'レコード（番号と名前）',
      by: '変更した人',
      title: 'レコードの値を入れたルールのタイトル',
      body: 'レコードの値を入れたルールの本文',
    },
  },
  blocks: {
    groupRows: '行のグループ化',
    groupRowsHint:
      'レコードを選択肢ごとのグループで表示し、それぞれの件数と合計を示します。',
    noGroups: 'グループなし',
    noDateField:
      'このテーブルにはまだレコードを配置できる日付フィールドがありません。',
    dateField: '日付の基準',
    dateFieldHint:
      '日付または日時のフィールドです。各レコードはその日に表示され、別の日に移動すると変更されます（日時は時刻を保ちます）。',
    noChoiceField: 'このテーブルにはまだグループ化できる選択項目がありません。',
    groupBy: '列の基準',
    groupByHint:
      '選択項目：選択肢ごとに列になり、カードを移動すると状態の許す範囲でその項目が変わります。',
    filter: '次の条件を満たすレコードだけを表示',
    filterHint:
      'このブロックが一覧するレコードは、どのビューや検索を選んでも、これらの条件を満たします（例：未完了のチケットだけ）。権限ではありません。権限にはロールを使ってください。',
    readOnly: '{{field}} をここで変更できないようにする',
    opens: '行をクリックすると開く',
    opensNothing: 'なし：行が選択されます',
    opensHint:
      'このテーブルのページを、クリックしたレコードで開きます。詳細ブロックと関連ブロックはそのレコードを表示します。',
    editInPlace: 'ダイアログではなくブロック上で編集する',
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
    fieldsHint: 'この順に表示されます。矢印で項目を移動できます。',
    otherFields: 'その他の項目',
    fieldUp: '{{field}} を上へ',
    fieldDown: '{{field}} を下へ',
    width: '幅',
    widths: {
      w12: '行全体',
      w9: '4 分の 3',
      w8: '3 分の 2',
      w6: '半分',
      w4: '3 分の 1',
      w3: '4 分の 1',
    },
    columns: '項目の列数',
    columnCounts: {
      c1: '1 列',
      c2: '2 列',
      c3: '3 列',
      c4: '4 列',
    },
    fieldSpan: '{{field}} の列幅',
    spanCounts: {
      s1: '1 列',
      s2: '2 列',
      s3: '3 列',
      s4: '4 列',
    },
    colorsOf: '{{field}} の色',
    colorOf: '{{field}} の {{value}} の色',
    noColor: '色なし',
    colorNames: {
      gray: 'グレー',
      red: '赤',
      orange: 'オレンジ',
      yellow: '黄',
      green: '緑',
      blue: '青',
      purple: '紫',
    },
    counts: '各ビューのレコード数を表示',
    kinds: {
      chart: 'グラフ',
      calendar: 'カレンダー',
      kanban: 'カンバン',
      related: '関連レコード',
      table: 'テーブル',
      form: 'フォーム',
      details: '詳細',
    },
    hints: {
      chart:
        'レコードの集計を 1 つの数値または選択肢ごとの棒で表示します。グラフを並べるとダッシュボードになります',
      calendar:
        '日付でレコードを月間カレンダーに表示します。別の日にドラッグすると変更できます',
      kanban:
        '選択肢ごとの列にレコードをカードで表示。カードをドラッグして変更',
      related:
        '選択したレコードにリンクしている別テーブルのレコードを一覧表示します',
      table: 'レコードを一覧表示し、行を選択できます',
      form: 'レコードを追加します',
      details: 'テーブルで選択したレコードを表示します',
    },
  },
  tabs: {
    label: 'ページのタブ',
    drag: '別のタブへドラッグして順序を変更',
    moveLeft: 'このタブを左へ移動',
    moveRight: 'このタブを右へ移動',
    blockTab: 'タブ',
    noTab: 'タブなし：すべてのタブに表示',
    blockTabHint: '同じタブのブロックはそのタブにまとめて表示されます。',
    rename: 'このタブの名前を変更',
    add: '新しいタブ',
    newName: 'タブ {{number}}',
    empty: 'このタブにはまだブロックがありません。',
  },
  buttons: {
    title: 'ボタン',
    hint: '各ボタンは、表示中のレコードのフィールド（ステータスなど）を設定します。テーブルのルールは通常の変更と同様に実行されます。',
    noFields:
      'ボタンで設定できる選択肢またははい/いいえのフィールドがテーブルにありません。',
    label: 'ボタン {{index}}',
    buttonTitle: 'ボタン {{index}} のタイトル',
    titlePlaceholder: '例：レベル 0 に戻す',
    untitled: '無題のボタン',
    color: '{{button}} の色',
    colors: {
      default: '既定',
      green: '緑',
      yellow: '黄',
      red: '赤',
    },
    remove: '{{button}} を削除',
    sets: '{{field}} を次に設定',
    value: '{{button}} が {{field}} に設定する値',
    removeField: '{{button}} で {{field}} を設定しない',
    addField: '{{button}} が設定する別のフィールド',
    addFieldOption: '+ 別のフィールドを設定',
    add: 'ボタンを追加',
    untitledProblem: 'すべてのボタンにタイトルを付けてください。',
  },
  designer: {
    wide: '全幅',
    drag: '{{kind}}ブロックをドラッグ',
    edit: 'ページを編集',
    editOnPage: 'ページ上で編集',
    editing: 'このページを編集中',
    hint: '保存すると、ここに見えるとおりに利用者に表示されます。',
    addHere: 'ここにブロックを追加',
    chooseKind: 'ブロックの種類を選択',
    full: '1 ページのブロックは最大 10 個です。',
    configure: '{{kind}}ブロックを設定',
    configureShort: '設定',
    blockInvalid: '要修正',
    settings: 'ブロックの設定',
    settingsOf: '{{kind}}ブロック',
    pickBlock: 'ブロックをクリックして設定します。',
    descriptionPlaceholder: '説明なし',
    relatedAfterSave: 'このブロックはページの保存後にレコードを表示します。',
    formPreview: 'ページの編集中、フォームは何も追加しません。',
    detailsSample:
      '最新のレコード {{id}} でプレビューしています。テーブルの行から開くと、その行のレコードを表示します。',
    detailsNoRecord:
      'レコードがまだありません。レコードができるとフィールドの値が表示されます。',
  },
  openPages: {
    editInPlace: 'レコード {{id}} を変更中',
    recordNotFound: 'このレコードのアドレスは無効です。',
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
  totals: {
    title: '合計',
    hint: '検索と条件を含む一覧のすべてのレコードについて、列の下に表示します。',
    none: '合計なし',
    of: '{{field}} の合計',
    all: 'すべてのグループ',
    kinds: {
      sum: 'Σ',
      avg: '平均',
      min: '最小',
      max: '最大',
      count: '件数',
    },
    names: {
      sum: '合計',
      avg: '平均',
      min: '最小',
      max: '最大',
      count: '値のある件数',
    },
  },
  rowColors: {
    title: '行の色',
    hint: 'すべての条件を満たすレコードの行に色を付けます。例えば期限が今日より前なら赤。最初に一致したものが使われます。',
    color: '色',
    remove: 'この色を削除',
    add: '行の色を追加',
  },
  conditions: {
    today: '今日',
    me: '自分（ログイン中の人）',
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
    levels: {
      none: 'なし',
      own: '自分のもののみ',
      all: 'すべて',
    },
    levelsHint:
      '「自分のもののみ」は本人が作成したレコードに及びます。ルールが作成したレコードや、作成者を記録する前のレコードには所有者がいません。',
    fieldsTitle: '制限付き項目',
    fieldsDescription:
      'ここでチェックしたロールだけが、テーブルに対する権限にかかわらず、これらの項目を表示・変更できます。',
    field: '項目',
    droppedField: '{{name}}（削除された項目）',
    title: 'ビルダーのテーブル',
    description:
      'このロールが、ビジュアルビルダーで作成したテーブルのレコードに対してできること。テーブルの構築はビジュアルビルダーで別に付与します。',
    everyTable: 'すべてのテーブル',
    everyTableHint: '後から作成されるテーブルも含みます。',
    droppedTable: '{{name}}（削除されたテーブル）',
    table: 'テーブル',
  },
  export: {
    listFormatLeftOut:
      'ページ {{page}} は {{blocks}} 個のテーブルブロックでグループ化、合計、行の色を使っています。書き出したページではそれらなしで一覧表示します。',
    formulasLeftOut:
      '«{{table}}» の計算項目（{{fields}}）は値とともにエクスポートされますが、生成されたコードは計算しません。',
    chartsLeftOut:
      'ページ {{page}} のグラフブロック {{blocks}} 件はエクスポートしたページには含まれません。',
    calendarAsTable:
      'ページ {{page}} のカレンダーブロック {{blocks}} 件はテーブルブロックとしてエクスポートされます。',
    kanbanAsTable:
      'ページ {{page}} のカンバンブロック {{blocks}} 個は、テーブルブロックとしてエクスポートされます。',
    usersAsText:
      '«{{table}}» のユーザーフィールド（{{fields}}）はユーザー ID を保持するテキストになります。生成されたコードはユーザーを確認せず、通知もしません。',
    documentsLeftOut:
      'これらのテーブルの印刷用ドキュメント {{documents}} 件はエクスポートされません。',
    publicFormsLeftOut:
      'これらのテーブルの公開フォーム {{forms}} 件はエクスポートされません。',
    restrictedLeftOut:
      '「{{table}}」の一部の項目（{{fields}}）は制限付きです。生成されたコードではテーブルを読める人全員に表示され、履歴も残りません。',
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
    filterLeftOut:
      'ページ「{{page}}」のテーブルブロックは一部のレコードだけを一覧します。エクスポートしたページはすべてを一覧します。',
    viewsLeftOut:
      'ページ {{page}} の保存済みビュー（{{views}}）、検索、列の並べ替えはエクスポートされません。',
    relatedLeftOut:
      'ページ {{page}} の関連レコードのブロック（{{blocks}} 件）はエクスポートされません。',
  },
  comments: {
    title: 'コメント',
    new: '新しいコメント',
    placeholder: 'コメントを書く…「メンション」で相手に通知できます。',
    send: 'コメントする',
    failed: 'コメントを保存できませんでした。',
    delete: 'コメントを削除',
    empty: 'まだコメントはありません。',
    loadFailed: 'コメントを読み込めませんでした。',
    earlier_one: '以前のコメントを {{count}} 件表示',
    earlier_other: '以前のコメントを {{count}} 件表示',
    mention: 'メンション',
    mentionSearch: 'メンションする人を検索',
    mentionChoose: '— メンションする人を選択 —',
    mentionNone: '— このテーブルを閲覧できる人が見つかりません —',
    mentionUnavailable: '— 人を一覧表示できません —',
  },
  charts: {
    noField:
      'このグラフは、表示できないフィールドか、もう存在しないフィールドを表示しています。',
    recordCount: 'レコード数',
    type: '表示形式',
    measure: '集計',
    barsBy: '棒の基準となる選択項目',
    types: {
      number: '1 つの数値',
      bars: '棒グラフ',
    },
    totals: {
      sum: '{{field}} の合計',
      avg: '{{field}} の平均',
      min: '{{field}} の最小',
      max: '{{field}} の最大',
      count: '{{field}} のあるレコード',
    },
  },
  calendar: {
    noField:
      'このカレンダーは、表示できないフィールドか、もう存在しないフィールドでレコードを配置しています。',
    previous: '前の月',
    next: '次の月',
    today: '今日',
    add: '{{day}} にレコードを追加',
    more_one:
      '今月のレコードがあと {{count}} 件表示されていません。条件でブロックを絞り込んでください。',
    more_other:
      '今月のレコードがあと {{count}} 件表示されていません。条件でブロックを絞り込んでください。',
  },
  kanban: {
    noField:
      'このカンバンは、表示できないか存在しなくなった項目でグループ化しています。',
    noValue: '値なし',
    more_one: 'ほかに {{count}} 枚',
    more_other: 'ほかに {{count}} 枚',
    moveTo: 'レコード {{id}} の移動先',
    moveToPlaceholder: '移動先…',
  },
  templates: {
    title: 'レコードテンプレート',
    new: '新しいテンプレート',
    description:
      'このテーブルの新しいレコードの初期値です（定期的なチケットや標準的な注文など）。レコードを作成できる人が新規レコードのフォームで選びます。その人が変更できるフィールドだけが入力され、保存時には通常どおり検証されます。',
    empty: 'テンプレートはまだありません。',
    edit: 'テンプレート「{{title}}」を編集',
    delete: 'テンプレート「{{title}}」を削除',
    fieldsHint:
      'テンプレートが入力するフィールドにチェックを入れてください。ファイル、採番・計算・一意のフィールドはテンプレートに含められません。',
    fill: '「{{field}}」を入力',
    startFrom: 'テンプレートから始める',
    none: 'テンプレートなし',
  },
  batch: {
    select: 'レコード {{id}} を選択',
    selectPage: 'このページのすべてのレコードを選択',
    selected_one: '{{count}} 件選択中',
    selected_other: '{{count}} 件選択中',
    edit: '選択したレコードを編集',
    clear: '選択を解除',
    title_one: '{{count}} 件のレコードを編集',
    title_other: '{{count}} 件のレコードを編集',
    description:
      '変更するフィールドにチェックを入れて入力してください。その他のフィールドは各レコードのままです。各レコードは単独で編集したときと同様に、履歴とルールとともに変更されます。',
    change: '「{{field}}」を変更',
    chooseField: '変更するフィールドを少なくとも 1 つ選んでください。',
    noFields: '複数のレコードで同時に変更できるフィールドはありません。',
    apply_one: '{{count}} 件に適用',
    apply_other: '{{count}} 件に適用',
    updated_one: '{{count}} 件のレコードを変更しました。',
    updated_other: '{{count}} 件のレコードを変更しました。',
    failed_one: '{{count}} 件のレコードは変更されませんでした:',
    failed_other: '{{count}} 件のレコードは変更されませんでした:',
  },
  trash: {
    button: 'ごみ箱',
    title: '{{table}} のごみ箱',
    description:
      '削除されたレコード（新しい順）。復元すると、レコードは削除時の値で戻り、現在のテーブルに照らして確認されます。ファイルとコメントは戻りません。',
    empty: 'ごみ箱は空です。',
    deletedBy: '{{who}} が削除 · {{when}}',
    restore: '復元',
    newId:
      '別のレコードがその ID を使っているため、レコード {{id}} として復元しました。',
  },
  history: {
    title: '履歴',
    byRule: 'ルール「{{rule}}」',
    bySystem: 'システム',
    loadFailed: '履歴を読み込めませんでした。',
    empty: 'まだ変更の記録はありません。',
    events: {
      created: 'がレコードを作成',
      updated: 'が変更',
      deleted: 'がレコードを削除',
      restored: 'がレコードを復元',
    },
    fromTo: '{{from}} → {{to}}',
    more_one: 'さらに {{count}} 件の変更を表示',
    more_other: 'さらに {{count}} 件の変更を表示',
  },
  publicForms: {
    title: '公開フォーム',
    new: '新しい公開フォーム',
    description:
      'サポート依頼や申し込みなど、サインインせずに誰でも入力でき、このテーブルにレコードを追加するフォームです。アドレスを共有してください。訪問者に見えるのはフォームだけで、レコードは見えません。',
    empty: '公開フォームはまだありません。',
    off: '受付終了',
    usage_one:
      '直近 1 日の送信 {{count}} 件 · 1 日最大 {{daily}} 件、同じ送信者から 1 時間最大 {{hourly}} 件',
    usage_other:
      '直近 1 日の送信 {{count}} 件 · 1 日最大 {{daily}} 件、同じ送信者から 1 時間最大 {{hourly}} 件',
    copy: '「{{title}}」のアドレスをコピー',
    openForm: '「{{title}}」を開く',
    edit: '公開フォーム「{{title}}」を編集',
    delete: '公開フォーム「{{title}}」を削除',
    guards:
      '送信前にブラウザーがキャプチャの代わりに短い課題を解き、上限を超えた送信者は拒否されます。',
    intro: 'フィールドの上に表示するテキスト',
    fields: '入力するフィールド',
    unreachable:
      'このテーブルにレコードを追加できる公開フォームはありません。訪問者が入力できない必須フィールド（{{fields}}）があります。既定値を設定するか、任意にしてください。',
    required: '必須',
    fieldsHint:
      '訪問者が入力できるのは、制限されていないテキスト、数値、はい/いいえ、日付、選択のフィールドだけです。必須フィールドは常に含まれます。',
    message: '送信後のメッセージ',
    thanks: 'ありがとうございます。送信を受け付けました。',
    hourly: '同じ送信者からの 1 時間あたりの送信数',
    daily: '全体の 1 日あたりの送信数',
    enabled: '送信を受け付ける',
    closed: 'このフォームは利用できません。',
    loading: 'フォームを読み込んでいます…',
    fillIn: '強調表示されたフィールドを入力してください。',
    sending: '送信中…',
    send: '送信',
  },
  documents: {
    title: 'ドキュメント',
    description:
      'このテーブルのレコードから印刷するドキュメント（作業指示書や受領書など）。レコードの値が差し込まれます。レコードを読める人は印刷でき、読める項目だけが表示されます。',
    new: '新しいドキュメント',
    edit: '「{{title}}」を編集',
    delete: '「{{title}}」を削除',
    empty: 'まだドキュメントはありません。',
    body: '本文',
    insert: '挿入',
    chooseField: '項目を選択…',
    today: '今日の日付',
    syntax:
      'レコードの値は {{field}}、見出しは行頭に # または ##、太字は **語句**、線は --- と書きます。',
    preview: 'プレビュー',
    print: '印刷',
    printRecord: 'レコード {{id}} を印刷',
    printTitle: 'レコード {{id}} を印刷',
    document: 'ドキュメント',
  },
};

export default jaJP;
