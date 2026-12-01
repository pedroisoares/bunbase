import type { VisualBuilderResource } from './en-US.js';

const viVN: VisualBuilderResource = {
  nav: {
    pages: 'Trang',
    visualBuilder: 'Trình dựng trực quan',
    visualBuilderDescription:
      'Tạo bảng, trang và quy tắc mà không cần mã hay AI.',
  },
  access: {
    tableActions: {
      read: 'Xem',
      create: 'Tạo',
      update: 'Sửa',
      delete: 'Xóa',
    },
    section: 'Trình dựng trực quan',
    settings: {
      studio: 'Trình dựng trực quan',
    },
    actions: {
      use: 'Sử dụng',
      manage: 'Quản lý bảng',
    },
  },
  page: {
    title: 'Trình dựng trực quan',
    description:
      'Xây dựng hệ thống qua giao diện, không cần mã và không cần AI. Trợ lý AI vẫn là cách xây dựng mặc định; trình dựng trực quan dành cho các nhóm không có quyền truy cập AI.',
    restricted:
      'Chỉ những người được quản trị viên cấp quyền «Trình dựng trực quan · Sử dụng» mới thấy trang này. Hãy cấp quyền cho nhóm hệ thống CNTT và người dùng kỹ thuật thiết kế hệ thống, không bao giờ cấp cho mọi thành viên.',
    loading: 'Đang tải…',
    loadFailed: 'Không thể tải quyền của bạn.',
  },
  permissions: {
    title: 'Quyền của bạn',
    use: 'Sử dụng',
    useGranted: 'Bạn có thể mở trình dựng trực quan.',
    manage: 'Quản lý bảng',
    manageGranted: 'Bạn có thể tạo, thay đổi và xóa các bảng của trình dựng.',
    manageMissing:
      'Bạn xem được các bảng của trình dựng nhưng không thể thay đổi. Hãy yêu cầu quản trị viên cấp «Trình dựng trực quan · Quản lý bảng».',
  },
  tables: {
    title: 'Bảng của trình dựng',
    empty: 'Chưa có bảng nào',
    emptyDescription:
      'Các bảng tạo trong trình dựng trực quan sẽ được liệt kê ở đây. Chúng được tách riêng khỏi các bảng do mã của ứng dụng định nghĩa.',
    tableTitle: 'Tiêu đề',
    tableName: 'Tên',
    description: 'Mô tả',
    new: 'Bảng mới',
    loadFailed: 'Không thể tải các bảng.',
  },
  table: {
    linksTo: 'Liên kết đến {{table}}',
    tabs: {
      fields: 'Trường',
      records: 'Bản ghi',
    },
    systemTitles: {
      id: 'ID',
      createdAt: 'Ngày tạo',
      updatedAt: 'Ngày cập nhật',
    },
    physical: 'bảng {{tableName}} trong cơ sở dữ liệu',
    edit: 'Sửa',
    drop: 'Xóa bảng',
    fields: 'Trường',
    addField: 'Thêm trường',
    system: 'Tự động',
    actions: 'Thao tác',
    editField: 'Sửa {{title}}',
    dropField: 'Xóa {{title}}',
    loadFailed: 'Không thể tải bảng này. Có thể bảng đã bị xóa.',
  },
  fields: {
    indexed: 'Tìm kiếm nhanh',
    indexedHint:
      'Giữ một chỉ mục để lọc và sắp xếp theo trường này vẫn nhanh trên bảng lớn.',
    unique: 'Duy nhất',
    target: 'Liên kết đến',
    chooseTarget: '— Chọn một bảng —',
    targetHint:
      'Mỗi bản ghi chọn một bản ghi của bảng đó, hiển thị theo trường văn bản ngắn đầu tiên của nó.',
    new: 'Trường mới',
    title: 'Tiêu đề',
    kind: 'Kiểu',
    name: 'Tên',
    nameHint:
      'Bắt đầu bằng chữ thường; chỉ gồm chữ và số. Không thể đổi sau này.',
    required: 'Bắt buộc',
    optionalWhenAdded:
      'Trường thêm vào bảng đã có là không bắt buộc, vì các bản ghi hiện có chưa có giá trị cho trường đó.',
    remove: 'Bỏ trường',
    choices: 'Lựa chọn',
    choicesHint:
      'Mỗi dòng một lựa chọn. Có thể thêm lựa chọn sau nhưng không bao giờ xóa được.',
  },
  kinds: {
    link: 'Liên kết đến bảng',
    text: 'Văn bản ngắn',
    longText: 'Văn bản dài',
    integer: 'Số nguyên',
    decimal: 'Số thập phân',
    boolean: 'Có / không',
    date: 'Ngày',
    datetime: 'Ngày giờ',
    choice: 'Lựa chọn',
  },
  create: {
    title: 'Bảng mới',
    description:
      'Bảng được tạo trong cơ sở dữ liệu ngay khi bạn xác nhận. Bạn có thể thêm trường sau.',
    fields: 'Trường',
    systemFields:
      'Mỗi bảng còn có id, ngày tạo và ngày cập nhật, được điền tự động.',
    addField: 'Thêm một trường nữa',
    submit: 'Tạo bảng',
  },
  addField: {
    title: 'Thêm trường vào {{table}}',
    submit: 'Thêm trường',
  },
  edit: {
    title: 'Sửa {{title}}',
    choicesKept: 'Giữ mọi lựa chọn hiện có; bạn chỉ có thể thêm mới.',
  },
  drop: {
    tableTitle: 'Xóa bảng {{title}}?',
    fieldTitle: 'Xóa trường {{title}}?',
    tableWarning:
      'Bảng và mọi bản ghi trong đó bị xóa khỏi cơ sở dữ liệu. Không thể hoàn tác.',
    fieldWarning:
      'Trường và giá trị của nó trong mọi bản ghi bị xóa khỏi cơ sở dữ liệu. Không thể hoàn tác.',
    records_one: '{{count}} bản ghi sẽ mất dữ liệu này.',
    records_other: '{{count}} bản ghi sẽ mất dữ liệu này.',
    typeName: 'Nhập {{name}} để xác nhận',
    confirm: 'Xóa vĩnh viễn',
  },
  actions: {
    cancel: 'Hủy',
    save: 'Lưu',
    close: 'Đóng',
  },
  errors: {
    LINK_TARGET_NOT_EXPORTED:
      'Hãy xuất cả các bảng mà các trường này liên kết đến.',
    TABLE_LINKED:
      'Các bảng khác liên kết đến bảng này. Hãy xóa trường liên kết của chúng trước.',
    RECORD_LINKED:
      'Các bản ghi khác liên kết đến bản ghi này nên không thể xóa.',
    VALUES_NOT_UNIQUE:
      'Một số bản ghi đã lặp lại một giá trị nên trường không thể là duy nhất.',
    PAGE_EXISTS: 'Đã có trang với tên này.',
    PAGE_NOT_FOUND: 'Trang này không còn tồn tại.',
    RULE_EXISTS: 'Đã có quy tắc với tên này.',
    RULE_NOT_FOUND: 'Quy tắc này không còn tồn tại.',
    RECORD_NOT_FOUND: 'Bản ghi này không còn tồn tại.',
    TABLE_EXISTS: 'Đã có bảng trùng tên.',
    FIELD_EXISTS: 'Bảng này đã có trường trùng tên.',
    CHOICES_REMOVED:
      'Không thể xóa lựa chọn hiện có vì bản ghi có thể đang dùng.',
    CONFIRMATION_REQUIRED: 'Nhập đúng tên để xác nhận.',
    INVALID_INPUT:
      'Một số giá trị không hợp lệ. Hãy kiểm tra tên, tiêu đề và lựa chọn.',
    AUTHORIZATION_DENIED:
      'Bạn không có quyền «Trình dựng trực quan · Quản lý bảng».',
    unknown: 'Đã xảy ra lỗi. Hãy thử lại.',
  },
  records: {
    search: 'Tìm bản ghi',
    searchPlaceholder: 'Tìm…',
    sortBy: 'Sắp xếp theo {{field}}',
    linkSearch: 'Tìm {{field}}',
    linkSearchPlaceholder: 'Tìm…',
    linkUnavailable: '— Vai trò của bạn không xem được bảng đó —',
    none: '— Không —',
    editTitle: 'Sửa bản ghi {{id}}',
    newTitle: 'Bản ghi mới trong {{table}}',
    invalid: 'Hãy kiểm tra các trường: {{fields}}.',
    deleteTitle: 'Xóa bản ghi {{id}}',
    deleteWarning: 'Bản ghi bị xóa khỏi cơ sở dữ liệu. Không thể hoàn tác.',
    delete: 'Xóa',
    yes: 'Có',
    no: 'Không',
    noAccess: 'Vai trò của bạn không xem được các bản ghi này',
    noAccessDescription:
      'Dựng một bảng không cho quyền truy cập dữ liệu của nó. Quản trị viên cấp quyền theo từng bảng tại Vai trò và quyền › một vai trò › Bảng của trình dựng.',
    loadFailed: 'Không thể tải các bản ghi.',
    count_one: '{{count}} bản ghi',
    count_other: '{{count}} bản ghi',
    new: 'Bản ghi mới',
    empty: 'Chưa có bản ghi nào.',
    previous: 'Trước',
    next: 'Sau',
    page: 'Trang {{page}} / {{pages}}',
  },
  pages: {
    heading: 'Trang',
    new: 'Trang mới',
    empty: 'Chưa có trang nào',
    emptyDescription:
      'Một trang hiển thị một bảng cho người dùng hệ thống bằng các khối: bảng bản ghi, biểu mẫu và chi tiết của một bản ghi.',
    loadFailed: 'Không tải được các trang.',
    createTitle: 'Trang mới',
    createDescription:
      'Chọn bảng mà trang hiển thị. Trang bắt đầu với các bản ghi của bảng và một biểu mẫu để thêm; sau đó chỉnh các khối.',
    pageTitle: 'Tiêu đề',
    pageName: 'Tên',
    nameHint: 'Dạng camelCase, dùng trong địa chỉ trang; không thay đổi.',
    table: 'Bảng',
    chooseTable: 'Chọn bảng',
    noTables: 'Hãy tạo bảng trước: mỗi trang hiển thị một bảng.',
    create: 'Tạo trang',
    showsTable: 'hiển thị {{table}}',
    open: 'Mở trang',
    delete: 'Xóa trang',
    deleteTitle: 'Xóa trang {{title}}?',
    deleteWarning:
      'Trang biến mất với mọi người. Bảng và bản ghi vẫn giữ nguyên.',
    saved: 'Đã lưu trang.',
    tableMissing:
      'Bảng mà trang này hiển thị không còn tồn tại. Hãy xóa trang hoặc tạo lại bảng.',
  },
  rules: {
    heading: 'Quy tắc',
    new: 'Quy tắc mới',
    empty: 'Chưa có quy tắc nào',
    emptyDescription:
      'Quy tắc thông báo cho mọi người khi một bản ghi của bảng được tạo, thay đổi hoặc xóa, ví dụ «khi yêu cầu được duyệt, báo cho nhóm cho mượn».',
    loadFailed: 'Không thể tải các quy tắc.',
    createTitle: 'Quy tắc mới',
    editTitle: 'Sửa quy tắc {{title}}',
    createDescription:
      'Chỉ những người được xem bản ghi của bảng mới nhận được, và không bao giờ là người thực hiện thay đổi. Mỗi người chọn push và email cho quy tắc trong cài đặt thông báo của mình.',
    ruleTitle: 'Tiêu đề',
    ruleName: 'Tên',
    when: 'Khi nào',
    table: 'Bảng',
    event: 'Một bản ghi được',
    events: {
      created: 'tạo',
      updated: 'thay đổi',
      deleted: 'xóa',
    },
    summary: {
      created: 'Khi một bản ghi của {{table}} được tạo',
      updated: 'Khi một bản ghi của {{table}} thay đổi',
      deleted: 'Khi một bản ghi của {{table}} bị xóa',
    },
    onlyWhen: 'Chỉ khi một trường có giá trị',
    conditionField: 'Trường',
    chooseField: 'Chọn trường',
    conditionValue: 'Giá trị',
    becomesHint:
      'Một thay đổi sẽ thông báo khi bản ghi bắt đầu có giá trị này, không phải ở mỗi thay đổi sau đó khi nó vẫn giữ giá trị.',
    recipients: 'Thông báo cho',
    recipientsHint:
      'Vai trò đến với tất cả những người được gán vai trò đó. Ai không được xem bản ghi của bảng sẽ bị bỏ qua.',
    roles: 'Vai trò',
    people: 'Người',
    searchPeople: 'Tìm người theo tên hoặc email',
    noPeople: 'Không có ai phù hợp.',
    removePerson: 'Bỏ {{name}}',
    message: 'Tin nhắn',
    messageHint:
      'Viết {{example}} để hiển thị một giá trị của bản ghi, hoặc bấm vào một trường bên dưới để thêm.',
    messageTitle: 'Tiêu đề thông báo',
    messageBody: 'Nội dung (không bắt buộc)',
    insertField: 'Thêm trường:',
    page: 'Trang mà thông báo mở',
    noPage: 'Không có trang',
    enabled: 'Bật quy tắc',
    off: 'Tắt',
    create: 'Tạo quy tắc',
    save: 'Lưu quy tắc',
    delete: 'Xóa quy tắc',
    confirmDelete: 'Xóa vĩnh viễn',
    deleteWarning:
      'Quy tắc bị xóa và không thông báo cho ai nữa. Bấm lần nữa để xác nhận.',
  },
  ruleKind: {
    contributor: 'Trình dựng trực quan',
    category: 'Quy tắc',
    name: 'Quy tắc',
    trigger:
      'Một quy tắc của trình dựng trực quan được kích hoạt: bản ghi của bảng được tạo, thay đổi hoặc xóa và thỏa điều kiện.',
    recipients:
      'Các vai trò và người mà quy tắc nêu tên và được xem bảng; không bao giờ là người thực hiện thay đổi.',
    businessRule:
      'Gửi một lần cho mỗi thay đổi. Quy tắc thay đổi có điều kiện kích hoạt khi bản ghi bắt đầu thỏa điều kiện.',
    languagePolicy: 'Do người tạo quy tắc viết, bằng ngôn ngữ họ đã dùng.',
    variables: {
      title: 'Tiêu đề quy tắc, với các giá trị của bản ghi',
      body: 'Nội dung quy tắc, với các giá trị của bản ghi',
    },
  },
  blocks: {
    relatedVia: 'Bản ghi của',
    relatedOption: '{{table}} (theo {{field}})',
    noLinks: 'Chưa có bảng nào liên kết đến bảng này.',
    heading: 'Khối',
    description:
      'Trang hiển thị các khối từ trên xuống dưới. Mỗi người làm được gì trong đó tùy theo quyền của vai trò trên bảng.',
    label: 'Khối {{index}}: {{kind}}',
    moveUp: 'Đưa khối {{kind}} lên',
    moveDown: 'Đưa khối {{kind}} xuống',
    remove: 'Bỏ khối {{kind}}',
    title: 'Tiêu đề khối',
    titlePlaceholder: 'Không có tiêu đề',
    fields: 'Trường hiển thị',
    required: '(bắt buộc)',
    add: 'Thêm khối:',
    noFields: 'Chọn ít nhất một trường.',
    missingRequired: 'Biểu mẫu phải có mọi trường bắt buộc.',
    kinds: {
      related: 'Bản ghi liên kết',
      table: 'Bảng',
      form: 'Biểu mẫu',
      details: 'Chi tiết',
    },
    hints: {
      related: 'Liệt kê các bản ghi của bảng khác liên kết đến bản ghi đã chọn',
      table: 'Liệt kê bản ghi; có thể chọn một dòng',
      form: 'Thêm một bản ghi',
      details: 'Hiển thị bản ghi được chọn trong bảng',
    },
  },
  openPages: {
    addRelated: 'Thêm',
    title: 'Trang',
    description: 'Các trang nhóm của bạn đã thiết lập cho hệ thống.',
    loadFailed: 'Không tải được các trang.',
    empty: 'Chưa có trang nào cho bạn',
    emptyDescription:
      'Trang sẽ xuất hiện ở đây khi quản trị viên cấp cho vai trò của bạn quyền truy cập bảng mà trang hiển thị.',
    notFound: 'Trang này không tồn tại.',
    noAccess: 'Vai trò của bạn không mở được trang này',
    noAccessDescription:
      'Quản trị viên cấp quyền truy cập bảng của trang tại Vai trò và quyền › một vai trò › Bảng của trình dựng.',
    formTitle: 'Bản ghi mới',
    formNoAccess: 'Vai trò của bạn không thể thêm bản ghi ở đây.',
    submit: 'Thêm',
    created: 'Đã thêm bản ghi {{id}}.',
    detailsTitle: 'Chi tiết',
    selectRecord: 'Chọn một dòng trong bảng để xem chi tiết.',
    edit: 'Sửa',
  },
  conditions: {
    button: 'Lọc',
    clear: 'Xóa bộ lọc',
    add: 'Thêm điều kiện',
    remove: 'Xóa điều kiện',
    field: 'Trường',
    operator: 'So sánh',
    value: 'Giá trị',
    chooseValue: '— Chọn —',
    buttonCount_one: 'Lọc ({{count}})',
    buttonCount_other: 'Lọc ({{count}})',
    ops: {
      eq: 'là',
      ne: 'không là',
      contains: 'chứa',
      notContains: 'không chứa',
      gt: 'lớn hơn',
      gte: 'ít nhất là',
      lt: 'nhỏ hơn',
      lte: 'nhiều nhất là',
      empty: 'trống',
      notEmpty: 'đã điền',
    },
    dateOps: {
      eq: 'vào ngày',
      ne: 'không vào ngày',
      gt: 'sau ngày',
      gte: 'từ ngày',
      lt: 'trước ngày',
      lte: 'đến ngày',
    },
  },
  views: {
    label: 'Chế độ xem',
    all: 'Tất cả',
    title: 'Chế độ xem đã lưu',
    hint: 'Các thẻ phía trên bảng, mỗi thẻ liệt kê các bản ghi thỏa điều kiện của nó, theo thứ tự của nó.',
    name: 'Tên chế độ xem',
    namePlaceholder: 'Ví dụ: Đang mở',
    remove: 'Xóa chế độ xem {{title}}',
    sortField: 'Thứ tự',
    newestFirst: 'Mới nhất trước',
    sortBy: 'Theo {{field}}',
    sortDirection: 'Chiều',
    ascending: 'Tăng dần',
    descending: 'Giảm dần',
    add: 'Thêm chế độ xem',
  },
  roleTab: {
    title: 'Bảng của trình dựng',
    description:
      'Những gì vai trò này được làm với bản ghi của các bảng tạo trong trình dựng trực quan. Quyền dựng bảng được cấp riêng, trong Trình dựng trực quan.',
    everyTable: 'Mọi bảng',
    everyTableHint: 'Kể cả các bảng tạo sau này.',
    droppedTable: '{{name}} (bảng đã xóa)',
    table: 'Bảng',
  },
  export: {
    heading: 'Xuất ra mã',
    open: 'Xuất…',
    summary:
      'Ghi các bảng và các trang hiển thị chúng thành TypeScript cho ứng dụng tạo từ mẫu mặc định, để một hệ thống đã lớn có thể chuyển sang con đường viết mã, có hoặc không có AI, mà không phải làm lại.',
    title: 'Xuất ra mã',
    description:
      'Tệp tải về gồm một migration cho mỗi bảng, một API bản ghi kèm quyền, và các trang. Ở đây không có gì thay đổi cho đến khi nhà phát triển thêm các tệp vào ứng dụng và chạy migration.',
    sectionTitle: 'Tiêu đề nhóm',
    sectionTitleHint:
      'Tiêu đề của nhóm mà các bảng thuộc về trong Vai trò và quyền, ví dụ Mượn thiết bị.',
    module: 'Tên mô-đun',
    moduleHint:
      'Dạng camelCase. Đặt tên cho thư mục, đường dẫn API (/api/{mô-đun}) và nhóm trong trình sửa vai trò.',
    tables: 'Bảng',
    tablesHint:
      'Các trang hiển thị những bảng đã chọn được xuất kèm. Quy tắc không được xuất.',
    noTables: 'Chưa có bảng nào để xuất.',
    download: 'Tải xuống',
    done: 'Đã tải {{files}} tệp trong {{file}}.',
    next: 'Giải nén ở thư mục gốc của ứng dụng và làm theo {{guide}} bên trong: tệp liệt kê các dòng cần thêm, migration cần chạy và quyền cần cấp. Khi migration chạy xong, trình dựng không còn liệt kê các bảng này nữa, nên hãy xóa các trang và quy tắc của chúng tại đây.',
    rulesLeftOut:
      '{{rules}} quy tắc của các bảng này không được xuất: mã không gửi thông báo.',
    fieldsLeftOut:
      'Trang {{page}} hiển thị các trường mà bảng của nó không còn nữa ({{fields}}); chúng bị bỏ qua.',
    viewsLeftOut:
      'Trang {{page}} có chế độ xem đã lưu ({{views}}), tìm kiếm và sắp xếp theo cột, những thứ này không được xuất.',
    relatedLeftOut:
      'Trang {{page}} có {{blocks}} khối bản ghi liên kết, không được xuất.',
  },
};

export default viVN;
