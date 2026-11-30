import type { VisualBuilderResource } from './en-US.js';

const viVN: VisualBuilderResource = {
  nav: {
    visualBuilder: 'Trình dựng trực quan',
    visualBuilderDescription:
      'Tạo bảng, trang và quy tắc mà không cần mã hay AI.',
  },
  access: {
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
  },
  errors: {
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
};

export default viVN;
