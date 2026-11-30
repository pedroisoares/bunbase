import type { VisualBuilderResource } from './en-US.js';

const zhCN: VisualBuilderResource = {
  nav: {
    visualBuilder: '可视化构建器',
    visualBuilderDescription: '无需代码或 AI，即可创建数据表、页面和规则。',
  },
  access: {
    section: '可视化构建器',
    settings: {
      studio: '可视化构建器',
    },
    actions: {
      use: '使用',
      manage: '管理数据表',
    },
  },
  page: {
    title: '可视化构建器',
    description:
      '通过界面构建系统，无需代码，也无需 AI。AI 助手仍是默认的构建方式；可视化构建器面向无法使用 AI 的团队。',
    restricted:
      '只有管理员授予了「可视化构建器 · 使用」的人才能看到此页面。请将其授予 IT 系统团队和设计系统的技术用户，切勿授予所有成员。',
    loading: '加载中…',
    loadFailed: '无法加载你的权限。',
  },
  permissions: {
    title: '你的权限',
    use: '使用',
    useGranted: '你可以打开可视化构建器。',
    manage: '管理数据表',
    manageGranted: '你可以创建、修改和删除构建器的数据表。',
    manageMissing:
      '你可以查看构建器的数据表，但不能修改。请向管理员申请「可视化构建器 · 管理数据表」。',
  },
  tables: {
    title: '构建器数据表',
    empty: '暂无数据表',
    emptyDescription:
      '在可视化构建器中创建的数据表会列在这里。它们与应用代码定义的数据表分开存放。',
  },
};

export default zhCN;
