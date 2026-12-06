import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-5 py-24 text-center">
      <img src="/brand/bolt.webp" alt="" className="h-32 w-auto animate-wiggle" />
      <h1 className="mt-6 text-5xl font-extrabold">404</h1>
      <p className="mt-2 text-lg font-bold">Tia sét đánh trượt rồi!</p>
      <p className="mt-1 text-ink-soft">Trang bạn tìm không tồn tại hoặc khảo sát đã bị gỡ.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className="btn-primary">Về trang chủ</Link>
        <Link href="/khao-sat" className="btn-ghost">Xem khảo sát</Link>
      </div>
    </div>
  );
}
