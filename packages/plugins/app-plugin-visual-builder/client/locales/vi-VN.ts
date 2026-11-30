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
  },
};

export default viVN;
