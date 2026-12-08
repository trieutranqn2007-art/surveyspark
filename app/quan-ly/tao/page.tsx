import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { isPremium, costFor } from '@/lib/rules';
import { mailEnabled } from '@/lib/mail';
import { Alert } from '@/components/ui';
import Link from 'next/link';
import { PageHeader } from '@/components/ui';
import CreateSurveyForm from '@/components/CreateSurveyForm';

export default async function CreatePage() {
  const user = await currentUser();
  if (!user) redirect('/dang-nhap?next=/quan-ly/tao');
  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <PageHeader eyebrow="Đăng khảo sát" title={<>Tìm người trả lời <span className="text-gradient">đúng đối tượng</span></>} sub="Mất khoảng 3 phút. Thiết lập kỹ các lớp kiểm tra để dữ liệu thu về sạch nhất." />
      {mailEnabled() && !user.emailVerified && (
        <div className="mb-6"><Alert tone="warn">Bạn cần <b>xác nhận email</b> trước khi đăng khảo sát (chống tài khoản rác). Mở hộp thư và bấm “Xác nhận email”, hoặc vào <Link href="/ho-so" className="font-bold underline">Hồ sơ</Link> để gửi lại thư.</Alert></div>
      )}
      {user.points < costFor(2) && (
        <div className="mb-6"><Alert tone="info">
          <b>Đăng khảo sát cần điểm trong ví</b> để trả cho người điền (mỗi phiếu = số phút ước tính, tối thiểu 2 điểm, cộng 20% phí sàn). Bạn đang có <b>{user.points}</b> điểm.
          Cách có điểm: xác nhận email (+15), <Link href="/khao-sat" className="font-bold underline">điền khảo sát của bạn bè</Link>, mời bạn bè, hoặc <Link href="/nang-cap" className="font-bold underline">mua gói</Link>.
          Gói miễn phí được chạy tối đa 3 khảo sát cùng lúc.
        </Alert></div>
      )}
      <CreateSurveyForm points={user.points} premium={isPremium(user)} />
    </div>
  );
}
