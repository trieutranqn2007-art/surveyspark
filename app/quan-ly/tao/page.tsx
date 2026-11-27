import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { isPremium } from '@/lib/rules';
import { PageHeader } from '@/components/ui';
import CreateSurveyForm from '@/components/CreateSurveyForm';

export default async function CreatePage() {
  const user = await currentUser();
  if (!user) redirect('/dang-nhap?next=/quan-ly/tao');
  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <PageHeader eyebrow="Đăng khảo sát" title={<>Tìm người trả lời <span className="text-gradient">đúng đối tượng</span></>} sub="Mất khoảng 3 phút. Thiết lập kỹ các lớp kiểm tra để dữ liệu thu về sạch nhất." />
      <CreateSurveyForm points={user.points} premium={isPremium(user)} />
    </div>
  );
}
