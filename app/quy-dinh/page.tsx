import { RULES } from '@/lib/rules';
import { PageHeader, Reveal } from '@/components/ui';

const sections = [
  {
    t: '1. Một người, một tài khoản',
    items: [
      `Mỗi người chỉ được dùng một tài khoản. Mỗi thiết bị tối đa ${RULES.accountsPerDevice} tài khoản, mỗi mạng tối đa ${RULES.signupPerIpPerDay} tài khoản mỗi ngày.`,
      'Tài khoản tạo trên cùng thiết bị với tài khoản khác không nhận điểm chào mừng và bị gắn cờ cho admin.',
      'Các tài khoản dùng chung thiết bị không được điền khảo sát của nhau.',
      'Phải xác nhận email (liên kết gửi về hộp thư) mới được điền và đăng khảo sát; điểm chào mừng cũng cộng lúc này.',
      'Không chấp nhận email tạm thời / mail rác; họ tên phải là tên thật (chữ cái, có họ và tên).',
      'Hồ sơ (giới tính, năm sinh) không sửa được sau khi đăng ký để tránh khai gian để lọt bộ lọc đối tượng.',
    ],
  },
  {
    t: '2. Điền khảo sát',
    items: [
      `Tối đa ${RULES.dailyCap} phiếu mỗi ngày (Premium: ${RULES.dailyCapPremium}) để chống cày điểm bằng điền bừa hàng loạt. Mỗi khảo sát chỉ điền một lần.`,
      `Mỗi ngày kiếm tối đa ${RULES.dailyEarnCap} điểm từ điền khảo sát (Premium: ${RULES.dailyEarnCapPremium}).`,
      'Thời gian dự kiến, tối thiểu và tối đa hiện rõ trước khi bắt đầu; chỉ tính giờ khi bạn bấm “Bắt đầu tính giờ”.',
      'Quá thời gian tối đa (gấp 4 lần dự kiến, trong khoảng 15–90 phút) phiên tự huỷ, uy tín −1. Bấm nhầm thì huỷ phiên ngay, không bị phạt.',
      'Khảo sát bật “đồng bộ tự động” chỉ xác nhận được khi Google Form đã thật sự ghi nhận phiếu của bạn.',
      'Hệ thống bấm giờ từ lúc bấm Bắt đầu. Nộp nhanh hơn thời gian tối thiểu (khoảng 35% thời gian ước tính) sẽ bị loại tự động.',
      `Nhập sai mã hoàn thành ${RULES.maxCodeAttempts} lần sẽ bị loại. Sai câu hỏi kiểm tra sự chú ý sẽ bị loại.`,
      'Phiên làm bài tự hết hạn sau 3 giờ. Đã huỷ hoặc nhập sai mã thì không làm lại được khảo sát đó.',
      'Điểm được giữ ở trạng thái chờ cho đến khi chủ form duyệt. Sau 72 giờ không được xét sẽ tự động cộng.',
    ],
  },
  {
    t: '3. Cảnh cáo, khoá và đình chỉ',
    items: [
      'Mỗi phiếu bị loại (tự động hoặc bởi chủ form) = 1 cảnh cáo.',
      `Uy tín bắt đầu ở ${RULES.rep.start}: +1 mỗi phiếu hợp lệ, −5 khi bị hệ thống loại, −10 khi bị chủ form loại.`,
      `${RULES.strikesToLock} cảnh cáo trong 30 ngày: khoá nhận điểm ${RULES.lockMs / 86400000} ngày.`,
      `Uy tín dưới ${RULES.rep.lockBelow}: khoá nhận điểm ${RULES.lockMsLowRep / 86400000} ngày.`,
      `Bị khoá ${RULES.locksToBan} lần: đình chỉ tài khoản.`,
      `Chuộc lỗi: ${RULES.redeemAfter} phiếu hợp lệ liên tiếp sẽ tự gỡ 1 cảnh cáo.`,
    ],
  },
  {
    t: '4. Trách nhiệm của chủ khảo sát',
    items: [
      'Chỉ đăng link Google Forms hoặc Microsoft Forms. Không thu thập CCCD, mật khẩu, số tài khoản ngân hàng hay thông tin nhạy cảm khác.',
      `Mỗi phiếu trả cho người điền số điểm bằng số phút ước tính (tối thiểu 2). Chủ form trả thêm ${Math.round(RULES.platformFee * 100)}% phí sàn (tối thiểu 1 điểm), ví dụ khảo sát 5 phút: trừ 6 điểm, người điền nhận 5.`,
      'Điểm được ký quỹ khi có người bắt đầu và hoàn lại toàn bộ (kể cả phí sàn) nếu phiếu bị loại hoặc hết hạn.',
      'Loại phiếu phải chọn lý do cụ thể, người điền thấy lý do đó.',
      'Tỉ lệ duyệt của chủ form được công khai. Loại trên 40% phiếu (từ 10 phiếu trở lên) sẽ bị gắn cờ.',
      `Khảo sát bị ${RULES.reportsToHide} người báo cáo sẽ tạm ẩn chờ admin xem xét.`,
    ],
  },
  {
    t: '5. Khiếu nại',
    items: [
      'Người điền được khiếu nại phiếu bị chủ form loại trong vòng 7 ngày, ngay trên trang khảo sát hoặc trong Hồ sơ → Phiếu đã điền.',
      'Nếu admin đảo quyết định: người điền được cộng điểm và gỡ cảnh cáo; chủ form bị thu lại điểm đã hoàn và trừ 10 uy tín.',
      'Phiếu bị hệ thống loại tự động (quá nhanh, sai mã, sai câu kiểm tra) không khiếu nại được vì dựa trên dữ liệu khách quan.',
    ],
  },
  {
    t: '6. Điểm, mời bạn và thanh toán',
    items: [
      `Điểm dư có thể đổi Premium (${RULES.premiumByPoints.cost} điểm = ${RULES.premiumByPoints.days} ngày) hoặc đẩy tin khảo sát lên đầu.`,
      `Mời bạn bè: +${RULES.referralReward} điểm khi bạn được mời xác nhận email và có ${RULES.referralNeedApproved} phiếu hợp lệ.`,
      'Thanh toán bằng chuyển khoản VietQR; gói được kích hoạt sau khi shop đối chiếu giao dịch và gửi email xác nhận. Hỗ trợ: 0816 133 458 (Zalo).',
    ],
  },
  {
    t: '7. Đúng đối tượng và quyền riêng tư',
    items: [
      'Khảo sát chỉ mở cho người có hồ sơ khớp đối tượng; chủ form có thể thêm câu hỏi sàng lọc (trả lời 1 lần, không đổi được).',
      'Chủ form chỉ thấy bí danh “Người điền #mã”, trường, năm học, uy tín; không thấy họ tên và email người điền.',
      'Bạn có thể tải về hoặc xoá dữ liệu của mình trong Hồ sơ. Chi tiết ở trang Chính sách bảo mật.',
    ],
  },
  {
    t: '8. Giới hạn về mẫu nghiên cứu',
    items: [
      'Người trả lời trên SurveySpark chủ yếu là sinh viên, nên phù hợp nhất với đề tài về sinh viên hoặc Gen Z.',
      'Hãy ghi rõ phương pháp chọn mẫu (mẫu thuận tiện qua nền tảng trao đổi khảo sát) và dùng báo cáo phiếu hợp lệ / bị loại khi viết phần làm sạch dữ liệu.',
    ],
  },
];

export default function RulesPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <PageHeader eyebrow="Minh bạch & công bằng" title={<>Quy định <span className="text-gradient">cộng đồng</span></>} sub="Luật chơi giống nhau cho cả người điền và người đăng. Mọi con số dưới đây chính là cấu hình đang chạy trên hệ thống." />
      <div className="space-y-4">
        {sections.map((s, i) => (
          <Reveal key={s.t} delay={i * 0.05}>
            <div className="card">
              <h2 className="text-lg font-bold">{s.t}</h2>
              <ul className="mt-3 space-y-2 text-ink-soft">
                {s.items.map((x) => <li key={x} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />{x}</li>)}
              </ul>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
