/** Gợi ý khi gõ (vẫn cho nhập tự do nếu không có trong danh sách). */
export const SCHOOLS = [
  'Đại học Ngoại thương', 'Đại học Ngoại thương - Cơ sở II TP.HCM', 'Đại học Kinh tế Quốc dân', 'Đại học Kinh tế TP.HCM (UEH)', 'Học viện Tài chính',
  'Học viện Ngân hàng', 'Đại học Thương mại', 'Học viện Ngoại giao', 'Đại học Kinh tế - ĐHQG Hà Nội', 'Đại học Kinh tế - Luật (ĐHQG TP.HCM)',
  'Đại học Bách khoa Hà Nội', 'Đại học Bách khoa TP.HCM', 'Đại học Bách khoa - Đại học Đà Nẵng', 'Đại học Công nghệ - ĐHQG Hà Nội', 'Đại học Công nghệ Thông tin (ĐHQG TP.HCM)',
  'Đại học Khoa học Tự nhiên - ĐHQG Hà Nội', 'Đại học Khoa học Tự nhiên TP.HCM', 'Đại học Khoa học Xã hội và Nhân văn - ĐHQG Hà Nội', 'Đại học Khoa học Xã hội và Nhân văn TP.HCM',
  'Đại học Ngoại ngữ - ĐHQG Hà Nội', 'Đại học Giáo dục - ĐHQG Hà Nội', 'Đại học Quốc tế (ĐHQG TP.HCM)', 'Đại học Luật Hà Nội', 'Đại học Luật TP.HCM',
  'Đại học Sư phạm Hà Nội', 'Đại học Sư phạm TP.HCM', 'Đại học Y Hà Nội', 'Đại học Y Dược TP.HCM', 'Đại học Dược Hà Nội', 'Đại học Y khoa Phạm Ngọc Thạch',
  'Đại học Xây dựng Hà Nội', 'Đại học Kiến trúc Hà Nội', 'Đại học Kiến trúc TP.HCM', 'Đại học Giao thông Vận tải', 'Đại học Giao thông Vận tải TP.HCM',
  'Đại học Thủy lợi', 'Đại học Mỏ - Địa chất', 'Đại học Điện lực', 'Đại học Công nghiệp Hà Nội', 'Đại học Công nghiệp TP.HCM (IUH)',
  'Học viện Công nghệ Bưu chính Viễn thông', 'Học viện Báo chí và Tuyên truyền', 'Học viện Hành chính Quốc gia', 'Học viện Nông nghiệp Việt Nam', 'Học viện Kỹ thuật Mật mã',
  'Đại học Hà Nội', 'Đại học Mở Hà Nội', 'Đại học Mở TP.HCM', 'Đại học Lao động - Xã hội', 'Đại học Văn hóa Hà Nội', 'Đại học Sân khấu Điện ảnh Hà Nội',
  'Đại học Mỹ thuật Công nghiệp', 'Đại học Tài chính - Marketing', 'Đại học Ngân hàng TP.HCM', 'Đại học Tôn Đức Thắng', 'Đại học Sài Gòn', 'Đại học Nông Lâm TP.HCM',
  'Đại học Sư phạm Kỹ thuật TP.HCM', 'Đại học Kinh tế - Tài chính TP.HCM (UEF)', 'Đại học Văn Lang', 'Đại học Hoa Sen', 'Đại học Nguyễn Tất Thành', 'Đại học Công nghệ TP.HCM (HUTECH)',
  'Đại học Văn Hiến', 'Đại học Gia Định', 'Đại học Hồng Bàng', 'Đại học Quốc tế Hồng Bàng', 'Đại học Kinh tế - Đại học Đà Nẵng', 'Đại học Sư phạm - Đại học Đà Nẵng',
  'Đại học Ngoại ngữ - Đại học Đà Nẵng', 'Đại học Duy Tân', 'Đại học Đông Á', 'Đại học Huế', 'Đại học Kinh tế - Đại học Huế', 'Đại học Y Dược - Đại học Huế',
  'Đại học Cần Thơ', 'Đại học Y Dược Cần Thơ', 'Đại học Vinh', 'Đại học Quy Nhơn', 'Đại học Nha Trang', 'Đại học Đà Lạt', 'Đại học Tây Nguyên', 'Đại học An Giang',
  'Đại học Thái Nguyên', 'Đại học Kinh tế và Quản trị Kinh doanh - Đại học Thái Nguyên', 'Đại học Hải Phòng', 'Đại học Hàng hải Việt Nam', 'Đại học Phenikaa',
  'Đại học FPT', 'Đại học RMIT Việt Nam', 'Đại học Fulbright Việt Nam', 'Đại học VinUni', 'Đại học Anh Quốc Việt Nam (BUV)', 'Đại học Thăng Long', 'Đại học Đại Nam',
  'Đại học Kinh doanh và Công nghệ Hà Nội', 'Đại học Thủ Dầu Một', 'Đại học Lạc Hồng', 'Đại học Đồng Nai', 'Đại học Trà Vinh', 'Học viện Hàng không Việt Nam',
  'Đại học Quốc gia Hà Nội', 'Đại học Quốc gia TP.HCM', 'Cao đẳng', 'Trường THPT', 'Đã tốt nghiệp / Đi làm',
];

export const MAJORS = [
  'Kinh tế', 'Kinh tế quốc tế', 'Kinh tế đối ngoại', 'Kinh doanh quốc tế', 'Quản trị kinh doanh', 'Marketing', 'Digital Marketing', 'Logistics và Quản lý chuỗi cung ứng',
  'Tài chính - Ngân hàng', 'Kế toán', 'Kiểm toán', 'Thương mại điện tử', 'Quản trị khách sạn', 'Quản trị du lịch và lữ hành', 'Quản trị nhân lực', 'Bất động sản',
  'Luật', 'Luật kinh tế', 'Luật quốc tế', 'Quan hệ quốc tế', 'Truyền thông đa phương tiện', 'Báo chí', 'Quan hệ công chúng (PR)', 'Ngôn ngữ Anh', 'Ngôn ngữ Trung Quốc',
  'Ngôn ngữ Nhật', 'Ngôn ngữ Hàn Quốc', 'Ngôn ngữ Pháp', 'Tâm lý học', 'Xã hội học', 'Giáo dục học', 'Sư phạm', 'Công nghệ thông tin', 'Khoa học máy tính',
  'Kỹ thuật phần mềm', 'Hệ thống thông tin quản lý', 'Khoa học dữ liệu', 'Trí tuệ nhân tạo', 'An toàn thông tin', 'Kỹ thuật điện - điện tử', 'Kỹ thuật cơ khí',
  'Kỹ thuật xây dựng', 'Kiến trúc', 'Thiết kế đồ họa', 'Y khoa', 'Dược học', 'Điều dưỡng', 'Răng hàm mặt', 'Y tế công cộng', 'Dinh dưỡng', 'Công nghệ sinh học',
  'Công nghệ thực phẩm', 'Khoa học môi trường', 'Nông nghiệp', 'Toán học', 'Thống kê', 'Vật lý', 'Hóa học', 'Văn học', 'Lịch sử', 'Việt Nam học', 'Khác',
];
