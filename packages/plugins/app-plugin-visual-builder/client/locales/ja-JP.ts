import type { VisualBuilderResource } from './en-US.js';

const jaJP: VisualBuilderResource = {
  nav: {
    visualBuilder: 'ビジュアルビルダー',
    visualBuilderDescription:
      'コードも AI も使わずに、テーブル、ページ、ルールを作成します。',
  },
  access: {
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
  },
};

export default jaJP;
