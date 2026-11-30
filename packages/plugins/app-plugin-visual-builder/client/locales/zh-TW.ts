import type { VisualBuilderResource } from './en-US.js';

const zhTW: VisualBuilderResource = {
  nav: {
    visualBuilder: '視覺化建構器',
    visualBuilderDescription: '無需程式碼或 AI，即可建立資料表、頁面和規則。',
  },
  access: {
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
  },
};

export default zhTW;
