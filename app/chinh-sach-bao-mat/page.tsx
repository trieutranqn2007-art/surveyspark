import Link from 'next/link';
import { PageHeader } from '@/components/ui';
import DocSections, { type DocSection } from '@/components/DocSections';
import { POLICY_VERSION } from '@/lib/rules';

export const metadata = { title: 'Chính sách bảo mật · SurveySpark' };

const L = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="font-semibold text-brand-600 underline">{children}</Link>
);

const sections: DocSection[] = [
  {
    t: '1. Ai chịu trách nhiệm dữ liệu của bạn',
    items: [
      'SurveySpark là dự án của nhóm sinh viên, đóng vai trò bên kiểm soát và xử lý dữ liệu cá nhân của người dùng theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 (hiệu lực từ 01/01/2026).',
      'Liên hệ về dữ liệu: Zalo / điện thoại 0816 133 458, hoặc mục Hỗ trợ (bong bóng chat ở góc màn hình).',
    ],
  },
  {
    t: '2. Chúng tôi thu thập những gì (và không thu thập gì)',
    items: [
      <><b>Tài khoản:</b> họ tên, email, mật khẩu (chỉ lưu bản băm bcrypt, không ai đọc được mật khẩu gốc).</>,
      <><b>Hồ sơ người trả lời:</b> trường, ngành, năm học, giới tính, năm sinh, khu vực. Dùng để ghép bạn với khảo sát đúng đối tượng.</>,
      <><b>Dữ liệu kỹ thuật chống gian lận:</b> một mã thiết bị ngẫu nhiên lưu trong cookie, và địa chỉ IP đã băm một chiều (không lưu IP gốc).</>,
      <><b>Hoạt động:</b> khảo sát đã điền, thời gian làm bài, trạng thái phiếu, điểm, cảnh cáo, khiếu nại.</>,
      <><b>Thanh toán:</b> mã đơn, gói, số tiền và thời điểm. Chúng tôi <b>không</b> lưu số thẻ hay mật khẩu ngân hàng; bạn chuyển khoản trực tiếp qua app ngân hàng của mình.</>,
      <><b>Không thu thập:</b> CCCD/ảnh giấy tờ, số điện thoại, vị trí chính xác, danh bạ, dữ liệu sức khoẻ hay bất kỳ dữ liệu nhạy cảm nào.</>,
      <><b>Câu trả lời khảo sát không nằm trên SurveySpark.</b> Bạn trả lời trực tiếp trên Google Forms / Microsoft Forms của chủ khảo sát; chủ khảo sát chịu trách nhiệm về dữ liệu đó.</>,
    ],
  },
  {
    t: '3. Dùng dữ liệu để làm gì',
    items: [
      'Lọc đối tượng: chỉ cho bạn điền khảo sát mà hồ sơ của bạn phù hợp, để nhóm nghiên cứu nhận đúng mẫu và bạn không mất thời gian.',
      'Chống gian lận: phát hiện nhiều tài khoản trên một thiết bị, điền quá nhanh, điền bừa.',
      'Vận hành: tính điểm, uy tín, gửi email xác nhận, thông báo kết quả thanh toán.',
      'Thống kê tổng hợp ẩn danh trên trang Thống kê (không thể truy ra từng người).',
      'Chúng tôi không dùng dữ liệu của bạn cho quảng cáo và không ra quyết định tự động nào ngoài các luật chống gian lận được công khai ở trang Quy định.',
    ],
  },
  {
    t: '4. Ai được thấy dữ liệu của bạn',
    items: [
      <><b>Chủ khảo sát</b> chỉ thấy bí danh “Người điền #mã”, trường, năm học và điểm uy tín của bạn, đủ để duyệt phiếu. Họ <b>không</b> thấy họ tên hay email của bạn.</>,
      <><b>Nhà cung cấp hạ tầng</b> xử lý thay mặt chúng tôi: Vercel (máy chủ và kho dữ liệu riêng tư) và Google (gửi email).</>,
      <><b>Không mua bán, không cho thuê</b> dữ liệu cá nhân dưới bất kỳ hình thức nào. Việc mua bán dữ liệu cá nhân bị Luật 91/2025/QH15 nghiêm cấm.</>,
      'Chỉ cung cấp cho cơ quan nhà nước có thẩm quyền khi có yêu cầu hợp pháp.',
    ],
  },
  {
    t: '5. Bảo vệ dữ liệu như thế nào',
    items: [
      'Toàn bộ kết nối qua HTTPS; kho dữ liệu ở chế độ riêng tư, không có đường dẫn công khai.',
      'Phiên đăng nhập là cookie HttpOnly có chữ ký; mật khẩu băm bcrypt; IP băm SHA-256 kèm khoá bí mật.',
      'Chỉ quản trị viên được cấp quyền mới vào được trang quản trị.',
      'Nếu xảy ra sự cố lộ lọt, chúng tôi thông báo cho người dùng bị ảnh hưởng và cơ quan chức năng theo thời hạn luật định (trong vòng 72 giờ).',
    ],
  },
  {
    t: '6. Quyền của bạn',
    items: [
      <><b>Được biết và đồng ý:</b> bạn đồng ý khi đăng ký (ô đồng ý riêng, không được đánh dấu sẵn). Bạn có thể rút lại đồng ý bằng cách xoá tài khoản.</>,
      <><b>Truy cập và tải về:</b> vào <L href="/ho-so">Hồ sơ</L> → “Tải dữ liệu của tôi” để nhận toàn bộ dữ liệu dưới dạng file JSON.</>,
      <><b>Chỉnh sửa:</b> Hồ sơ → “Sửa hồ sơ”. Giới tính và năm sinh khoá sau đăng ký để chống khai gian; cần sửa thì liên hệ hỗ trợ.</>,
      <><b>Xoá:</b> Hồ sơ → “Xoá tài khoản”. Thông tin định danh bị xoá ngay; các phiếu cũ chỉ còn ở dạng ẩn danh để không làm sai điểm của người khác.</>,
      <><b>Phản đối và khiếu nại:</b> liên hệ 0816 133 458. Chúng tôi phản hồi trong vòng 7 ngày.</>,
    ],
  },
  {
    t: '7. Lưu trữ, cookie và độ tuổi',
    items: [
      'Dữ liệu được lưu tới khi bạn xoá tài khoản. Phiếu và giao dịch đã ẩn danh được giữ để đối soát.',
      'Chỉ dùng cookie cần thiết: cookie phiên đăng nhập và cookie mã thiết bị. Không có cookie quảng cáo hay theo dõi của bên thứ ba.',
      'Chỉ người từ 16 tuổi trở lên được đăng ký.',
    ],
  },
  {
    t: '8. Trách nhiệm của chủ khảo sát',
    items: [
      'Ghi rõ mục đích nghiên cứu và xin đồng ý của người trả lời ở đầu form.',
      'Không hỏi thông tin định danh hay nhạy cảm (CCCD, số tài khoản, sức khoẻ…) nếu không thật sự cần và không có đồng ý rõ ràng.',
      'Chỉ dùng dữ liệu cho mục đích học thuật đã nêu, báo cáo ở dạng tổng hợp, xoá dữ liệu gốc khi hoàn thành đề tài.',
      <>Khảo sát vi phạm có thể bị báo cáo, ẩn và chủ khảo sát bị xử lý theo <L href="/dieu-khoan">Điều khoản sử dụng</L>.</>,
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <PageHeader
        eyebrow={`Phiên bản ${POLICY_VERSION}`}
        title={<>Chính sách <span className="text-brand-500">bảo mật</span></>}
        sub="Viết ngắn gọn, dễ hiểu: chúng tôi lấy gì, dùng để làm gì, ai thấy được, và bạn có quyền gì với dữ liệu của mình."
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {[
          ['Không bán dữ liệu', 'Không bao giờ, dưới mọi hình thức.'],
          ['Chủ form không biết bạn là ai', 'Chỉ thấy bí danh, trường, năm học.'],
          ['Tải về hoặc xoá bất cứ lúc nào', 'Ngay trong trang Hồ sơ.'],
        ].map(([a, b], i) => (
          <div key={a} className={`rounded-3xl border-2 border-ink p-4 shadow-sticker ${['bg-white', 'bg-peach', 'bg-brand-100'][i]}`}>
            <p className="font-extrabold">{a}</p>
            <p className="mt-1 text-sm text-ink-soft">{b}</p>
          </div>
        ))}
      </div>
      <DocSections sections={sections} />
    </div>
  );
}
