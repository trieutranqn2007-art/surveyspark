import { readDB } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { toCSV } from '@/lib/csv';
import { GENDERS, REGIONS, YEARS, surveyCounts } from '@/lib/rules';

const ST: Record<string, string> = { started: 'Đang làm', pending: 'Chờ duyệt', approved: 'Hợp lệ', rejected: 'Bị loại (chủ form)', auto_rejected: 'Bị loại (tự động)' };

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) return new Response('Unauthorized', { status: 401 });
  const db = await readDB();
  const s = db.surveys[id];
  if (!s || (s.ownerId !== user.id && user.role !== 'admin')) return new Response('Not found', { status: 404 });
  const c = surveyCounts(db, s.id);
  const rs = Object.values(db.responses).filter((r) => r.surveyId === s.id && r.status !== 'expired').sort((a, b) => a.startedAt - b.startedAt);
  const total = c.approved + c.rejected + c.auto;
  const rows: (string | number | null)[][] = [
    ['BÁO CÁO CHẤT LƯỢNG DỮ LIỆU – SurveySpark'],
    ['Khảo sát', s.title],
    ['Xuất lúc', new Date().toLocaleString('vi-VN')],
    ['Tổng phiếu đã xét', total],
    ['Phiếu hợp lệ', c.approved, total ? `${((c.approved / total) * 100).toFixed(1)}%` : ''],
    ['Loại tự động (quá nhanh / sai mã / sai câu kiểm tra)', c.auto, total ? `${((c.auto / total) * 100).toFixed(1)}%` : ''],
    ['Loại thủ công bởi chủ form', c.rejected, total ? `${((c.rejected / total) * 100).toFixed(1)}%` : ''],
    ['Thời gian tối thiểu áp dụng (giây)', s.minSeconds],
    [],
    ['Mã theo dõi', 'Trạng thái', 'Lý do loại', 'Thời gian làm (giây)', 'Bắt đầu', 'Nộp', 'Duyệt', 'Giới tính', 'Năm học', 'Khu vực', 'Năm sinh', 'Uy tín người điền'],
    ...rs.map((r) => {
      const u = db.users[r.userId];
      return [
        r.token, ST[r.status] ?? r.status, r.autoReason ?? r.rejectReason ?? '', r.seconds ?? '',
        new Date(r.startedAt).toLocaleString('vi-VN'), r.submittedAt ? new Date(r.submittedAt).toLocaleString('vi-VN') : '',
        r.reviewedAt ? new Date(r.reviewedAt).toLocaleString('vi-VN') : '',
        GENDERS.find((g) => g.v === u?.gender)?.l ?? '', YEARS.find((g) => g.v === u?.year)?.l ?? '', REGIONS.find((g) => g.v === u?.region)?.l ?? '',
        u?.birthYear ?? '', u?.reputation ?? '',
      ];
    }),
  ];
  return new Response(toCSV(rows), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="surveyspark-${s.id}.csv"`,
    },
  });
}
