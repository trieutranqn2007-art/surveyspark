import Link from 'next/link';
import { PageHeader } from '@/components/ui';
import DocSections, { type DocSection } from '@/components/DocSections';
import { POLICY_VERSION, RULES } from '@/lib/rules';

export const metadata = { title: 'Điều khoản sử dụng · SurveySpark' };

const sections: DocSection[] = [
  {
    t: '1. Dịch vụ',
    items: [
      'SurveySpark là nền tảng trao đổi khảo sát cho sinh viên: điền khảo sát của người khác để nhận điểm, dùng điểm để tìm người trả lời cho khảo sát của mình.',
      'SurveySpark chỉ kết nối người điền với link Google Forms / Microsoft Forms; không lưu và không chịu trách nhiệm về nội dung câu trả lời trong các form đó.',
    ],
  },
  {
    t: '2. Tài khoản',
    items: [
      'Từ 16 tuổi trở lên, dùng tên thật và email thật; mỗi người một tài khoản.',
      'Bạn chịu trách nhiệm giữ bí mật mật khẩu và mọi hoạt động trên tài khoản của mình.',
      <>Các luật chống gian lận (giới hạn thiết bị, thời gian tối thiểu, câu kiểm tra, cảnh cáo, khoá) được công bố tại <Link href="/quy-dinh" className="font-semibold text-brand-600 underline">Quy định cộng đồng</Link> và là một phần của điều khoản này.</>,
    ],
  },
  {
    t: '3. Điểm',
    items: [
      'Điểm chỉ có giá trị trong SurveySpark: không quy đổi ra tiền mặt, không chuyển nhượng, không mua bán giữa người dùng.',
      'Điểm nhận được do gian lận sẽ bị thu hồi; điểm ký quỹ cho phiếu bị loại hợp lệ được hoàn cho chủ khảo sát.',
      'Khi xoá tài khoản, điểm còn lại bị huỷ.',
    ],
  },
  {
    t: '4. Gói trả phí và hoàn tiền',
    items: [
      `Gói được kích hoạt sau khi quản trị viên đối chiếu giao dịch chuyển khoản VietQR và gửi email xác nhận. Đổi điểm lấy Premium: ${RULES.premiumByPoints.cost} điểm = ${RULES.premiumByPoints.days} ngày.`,
      'Chuyển khoản sai nội dung hoặc sai số tiền: liên hệ 0816 133 458 (Zalo) để được đối soát.',
      'Hoàn tiền 100% nếu gói chưa được kích hoạt sau 3 ngày kể từ khi bạn bấm “Tôi đã chuyển khoản”, hoặc khi giao dịch bị từ chối do lỗi của chúng tôi.',
    ],
  },
  {
    t: '5. Nội dung bị cấm',
    items: [
      'Khảo sát thu thập CCCD, mật khẩu, số tài khoản ngân hàng, dữ liệu sức khoẻ hoặc dữ liệu nhạy cảm khác mà không có lý do nghiên cứu chính đáng và đồng ý rõ ràng.',
      'Khảo sát giả danh để quảng cáo, bán hàng, lừa đảo, thu thập dữ liệu để bán, hoặc có nội dung xúc phạm, phân biệt đối xử, vi phạm pháp luật.',
      'Điền bừa, dùng nhiều tài khoản, dùng công cụ tự động, hoặc thông đồng để cày điểm.',
    ],
  },
  {
    t: '6. Nghĩa vụ đạo đức nghiên cứu của chủ khảo sát',
    items: [
      'Giới thiệu mục đích, thời lượng và cách dùng dữ liệu ở đầu form; người trả lời có quyền dừng bất cứ lúc nào.',
      'Giữ câu trả lời ẩn danh, báo cáo ở dạng tổng hợp, chỉ dùng cho đề tài đã nêu.',
      'Duyệt phiếu công bằng, có lý do; tỉ lệ duyệt được công khai và khiếu nại được admin xem xét.',
    ],
  },
  {
    t: '7. Xử lý vi phạm',
    items: [
      'Tuỳ mức độ: cảnh cáo, trừ uy tín, khoá nhận điểm, ẩn khảo sát, đình chỉ tài khoản.',
      'Người dùng có thể khiếu nại quyết định trong vòng 7 ngày.',
    ],
  },
  {
    t: '8. Giới hạn trách nhiệm',
    items: [
      'Người trả lời trên SurveySpark chủ yếu là sinh viên, nên mẫu thu được là mẫu thuận tiện. Chủ khảo sát cần nêu rõ giới hạn này trong báo cáo nghiên cứu.',
      'Chúng tôi cố gắng duy trì dịch vụ liên tục nhưng không cam kết không gián đoạn; dữ liệu quan trọng (form, câu trả lời) luôn nằm trong tài khoản Google/Microsoft của bạn.',
    ],
  },
  {
    t: '9. Luật áp dụng và liên hệ',
    items: [
      'Điều khoản này tuân theo pháp luật Việt Nam, gồm Luật Giao dịch điện tử 2023, Nghị định 52/2013/NĐ-CP về thương mại điện tử (đã sửa đổi) và Luật Bảo vệ dữ liệu cá nhân 2025.',
      'Khi điều khoản thay đổi, chúng tôi thông báo trên website trước khi áp dụng. Liên hệ: 0816 133 458.',
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <PageHeader eyebrow={`Phiên bản ${POLICY_VERSION}`} title={<>Điều khoản <span className="text-brand-500">sử dụng</span></>} sub="Thoả thuận giữa bạn và SurveySpark khi dùng dịch vụ. Đọc cùng Chính sách bảo mật và Quy định cộng đồng." />
      <DocSections sections={sections} />
    </div>
  );
}
