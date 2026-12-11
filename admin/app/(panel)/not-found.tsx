import Link from 'next/link';
export default function NotFound() { return <div className="card p-10 text-center"><p className="font-bold">Không tìm thấy.</p><Link className="link" href="/">← Về dashboard</Link></div>; }
