import type { VisualBuilderResource } from './en-US.js';

const zhTW: VisualBuilderResource = {
  nav: {
    visualBuilder: '視覺化建構器',
    visualBuilderDescription: '無需程式碼或 AI，即可建立資料表、頁面和規則。',
  },
  access: {
    tableActions: {
      read: '檢視',
      create: '建立',
      update: '編輯',
      delete: '刪除',
    },
    section: '視覺化建構器',
    settings: {
      studio: '視覺化建構器',
    },
    actions: {
      use: '使用',
      manage: '管理資料表',
    },
  },
  page: {
    title: '視覺化建構器',
    description:
      '透過介面建構系統，無需程式碼，也無需 AI。AI 助理仍是預設的建構方式；視覺化建構器適用於無法使用 AI 的團隊。',
    restricted:
      '只有管理員授予「視覺化建構器 · 使用」的人才能看到此頁面。請將其授予 IT 系統團隊和設計系統的技術使用者，切勿授予所有成員。',
    loading: '載入中…',
    loadFailed: '無法載入你的權限。',
  },
  permissions: {
    title: '你的權限',
    use: '使用',
    useGranted: '你可以開啟視覺化建構器。',
    manage: '管理資料表',
    manageGranted: '你可以建立、修改和刪除建構器的資料表。',
    manageMissing:
      '你可以檢視建構器的資料表，但不能修改。請向管理員申請「視覺化建構器 · 管理資料表」。',
  },
  tables: {
    title: '建構器資料表',
    empty: '尚無資料表',
    emptyDescription:
      '在視覺化建構器中建立的資料表會列在這裡。它們與應用程式程式碼定義的資料表分開存放。',
    tableTitle: '標題',
    tableName: '名稱',
    description: '描述',
    new: '新增資料表',
    loadFailed: '無法載入資料表。',
  },
  table: {
    tabs: {
      fields: '欄位',
      records: '記錄',
    },
    systemTitles: {
      id: 'ID',
      createdAt: '建立時間',
      updatedAt: '更新時間',
    },
    physical: '資料庫表 {{tableName}}',
    edit: '編輯',
    drop: '刪除資料表',
    fields: '欄位',
    addField: '新增欄位',
    system: '自動',
    actions: '操作',
    editField: '編輯 {{title}}',
    dropField: '刪除 {{title}}',
    loadFailed: '無法載入此資料表，它可能已被刪除。',
  },
  fields: {
    new: '新欄位',
    title: '標題',
    kind: '類型',
    name: '名稱',
    nameHint: '以小寫字母開頭，只能包含字母和數字。建立後不能修改。',
    required: '必填',
    optionalWhenAdded:
      '新增到既有資料表的欄位為選填，因為表中已有的記錄沒有此欄位的值。',
    remove: '移除欄位',
    choices: '選項',
    choicesHint: '每行一個選項。之後可以新增選項，但不能刪除。',
  },
  kinds: {
    text: '短文字',
    longText: '長文字',
    integer: '整數',
    decimal: '小數',
    boolean: '是 / 否',
    date: '日期',
    datetime: '日期時間',
    choice: '單選',
  },
  create: {
    title: '新增資料表',
    description: '確認後即在資料庫中建立該表。之後可以繼續新增欄位。',
    fields: '欄位',
    systemFields: '每張表還會自動取得 id、建立時間和更新時間。',
    addField: '再新增一個欄位',
    submit: '建立資料表',
  },
  addField: {
    title: '向 {{table}} 新增欄位',
    submit: '新增欄位',
  },
  edit: {
    title: '編輯 {{title}}',
    choicesKept: '請保留所有既有選項，只能新增選項。',
  },
  drop: {
    tableTitle: '刪除資料表 {{title}}？',
    fieldTitle: '刪除欄位 {{title}}？',
    tableWarning: '該表及其所有記錄將從資料庫中刪除，且無法復原。',
    fieldWarning: '該欄位及其在每筆記錄中的值將從資料庫中刪除，且無法復原。',
    records_one: '{{count}} 筆記錄將遺失這些資料。',
    records_other: '{{count}} 筆記錄將遺失這些資料。',
    typeName: '輸入 {{name}} 以確認',
    confirm: '永久刪除',
  },
  actions: {
    cancel: '取消',
    save: '儲存',
  },
  errors: {
    RECORD_NOT_FOUND: '這筆記錄已不存在。',
    TABLE_EXISTS: '已有同名的資料表。',
    FIELD_EXISTS: '此資料表已有同名欄位。',
    CHOICES_REMOVED: '既有選項不能刪除，因為記錄可能正在使用。',
    CONFIRMATION_REQUIRED: '請輸入完全一致的名稱以確認。',
    INVALID_INPUT: '部分值無效，請檢查名稱、標題和選項。',
    AUTHORIZATION_DENIED: '你沒有「視覺化建構器 · 管理資料表」權限。',
    unknown: '發生錯誤，請重試。',
  },
  records: {
    none: '— 無 —',
    editTitle: '編輯記錄 {{id}}',
    newTitle: '在 {{table}} 中新增記錄',
    invalid: '請檢查這些欄位：{{fields}}。',
    deleteTitle: '刪除記錄 {{id}}',
    deleteWarning: '這筆記錄將從資料庫中刪除，且無法復原。',
    delete: '刪除',
    yes: '是',
    no: '否',
    noAccess: '你的角色無法檢視這些記錄',
    noAccessDescription:
      '建構資料表並不授予其資料的存取權。管理員可在「角色與權限 › 某個角色 › 建構器資料表」中逐表授予。',
    loadFailed: '無法載入記錄。',
    count_one: '{{count}} 筆記錄',
    count_other: '{{count}} 筆記錄',
    new: '新增記錄',
    empty: '還沒有記錄。',
    previous: '上一頁',
    next: '下一頁',
    page: '第 {{page}} / {{pages}} 頁',
  },
  roleTab: {
    title: '建構器資料表',
    description:
      '此角色可以對視覺化建構器中建立的資料表記錄做什麼。建構資料表的權限在「視覺化建構器」中另行授予。',
    everyTable: '所有資料表',
    everyTableHint: '包括之後建立的資料表。',
    droppedTable: '{{name}}（已刪除的資料表）',
    table: '資料表',
  },
};

export default zhTW;
