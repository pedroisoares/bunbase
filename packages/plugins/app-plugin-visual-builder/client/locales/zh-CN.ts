import type { VisualBuilderResource } from './en-US.js';

const zhCN: VisualBuilderResource = {
  nav: {
    visualBuilder: '可视化构建器',
    visualBuilderDescription: '无需代码或 AI，即可创建数据表、页面和规则。',
  },
  access: {
    tableActions: {
      read: '查看',
      create: '创建',
      update: '编辑',
      delete: '删除',
    },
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
    tableTitle: '标题',
    tableName: '名称',
    description: '描述',
    new: '新建表',
    loadFailed: '无法加载数据表。',
  },
  table: {
    tabs: {
      fields: '字段',
      records: '记录',
    },
    systemTitles: {
      id: 'ID',
      createdAt: '创建时间',
      updatedAt: '更新时间',
    },
    physical: '数据库表 {{tableName}}',
    edit: '编辑',
    drop: '删除表',
    fields: '字段',
    addField: '添加字段',
    system: '自动',
    actions: '操作',
    editField: '编辑 {{title}}',
    dropField: '删除 {{title}}',
    loadFailed: '无法加载此表，它可能已被删除。',
  },
  fields: {
    new: '新字段',
    title: '标题',
    kind: '类型',
    name: '名称',
    nameHint: '以小写字母开头，只能包含字母和数字。创建后不能修改。',
    required: '必填',
    optionalWhenAdded:
      '向已有表添加的字段为选填，因为表中已有的记录没有该字段的值。',
    remove: '移除字段',
    choices: '选项',
    choicesHint: '每行一个选项。之后可以添加选项，但不能删除。',
  },
  kinds: {
    text: '短文本',
    longText: '长文本',
    integer: '整数',
    decimal: '小数',
    boolean: '是 / 否',
    date: '日期',
    datetime: '日期时间',
    choice: '单选',
  },
  create: {
    title: '新建表',
    description: '确认后即在数据库中创建该表。之后可以继续添加字段。',
    fields: '字段',
    systemFields: '每张表还会自动获得 id、创建时间和更新时间。',
    addField: '再添加一个字段',
    submit: '创建表',
  },
  addField: {
    title: '向 {{table}} 添加字段',
    submit: '添加字段',
  },
  edit: {
    title: '编辑 {{title}}',
    choicesKept: '请保留所有已有选项，只能添加新选项。',
  },
  drop: {
    tableTitle: '删除表 {{title}}？',
    fieldTitle: '删除字段 {{title}}？',
    tableWarning: '该表及其所有记录将从数据库中删除，且无法撤销。',
    fieldWarning: '该字段及其在每条记录中的值将从数据库中删除，且无法撤销。',
    records_one: '{{count}} 条记录将丢失这些数据。',
    records_other: '{{count}} 条记录将丢失这些数据。',
    typeName: '输入 {{name}} 以确认',
    confirm: '永久删除',
  },
  actions: {
    cancel: '取消',
    save: '保存',
  },
  errors: {
    RECORD_NOT_FOUND: '该记录已不存在。',
    TABLE_EXISTS: '已存在同名的表。',
    FIELD_EXISTS: '该表已有同名字段。',
    CHOICES_REMOVED: '已有选项不能删除，因为记录可能正在使用它们。',
    CONFIRMATION_REQUIRED: '请输入完全一致的名称以确认。',
    INVALID_INPUT: '部分值无效，请检查名称、标题和选项。',
    AUTHORIZATION_DENIED: '你没有「可视化构建器 · 管理数据表」权限。',
    unknown: '出错了，请重试。',
  },
  records: {
    none: '— 无 —',
    editTitle: '编辑记录 {{id}}',
    newTitle: '在 {{table}} 中新建记录',
    invalid: '请检查这些字段：{{fields}}。',
    deleteTitle: '删除记录 {{id}}',
    deleteWarning: '该记录将从数据库中删除，且无法撤销。',
    delete: '删除',
    yes: '是',
    no: '否',
    noAccess: '你的角色无法查看这些记录',
    noAccessDescription:
      '构建数据表并不授予其数据的访问权限。管理员可在「角色和权限 › 某个角色 › 构建器数据表」中按表授予。',
    loadFailed: '无法加载记录。',
    count_one: '{{count}} 条记录',
    count_other: '{{count}} 条记录',
    new: '新建记录',
    empty: '还没有记录。',
    previous: '上一页',
    next: '下一页',
    page: '第 {{page}} / {{pages}} 页',
  },
  roleTab: {
    title: '构建器数据表',
    description:
      '该角色可以对可视化构建器中创建的数据表的记录做什么。构建数据表的权限在「可视化构建器」中单独授予。',
    everyTable: '所有数据表',
    everyTableHint: '包括之后创建的数据表。',
    droppedTable: '{{name}}（已删除的表）',
    table: '数据表',
  },
};

export default zhCN;
