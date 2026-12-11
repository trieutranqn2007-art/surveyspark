'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import { LayoutDashboard, Users, ClipboardList, FileCheck2, Scale, CreditCard, LineChart, ArrowLeftRight, ShieldAlert, Megaphone, Settings, LogOut, ExternalLink, Menu } from 'lucide-react';
import { useState } from 'react';
import { logout } from '@/app/actions';

type Counts = { payments: number; disputes: number; moderation: number; pending: number };

const GROUPS = (c: Counts) => [
  { title: 'Tổng quan', items: [{ href: '/', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    title: 'Vận hành',
    items: [
      { href: '/thanh-toan', label: 'Duyệt thanh toán', icon: CreditCard, badge: c.payments, hot: true },
      { href: '/khieu-nai', label: 'Khiếu nại', icon: Scale, badge: c.disputes, hot: true },
      { href: '/kiem-duyet', label: 'Kiểm duyệt & rủi ro', icon: ShieldAlert, badge: c.moderation },
    ],
  },
  {
    title: 'Dữ liệu',
    items: [
      { href: '/nguoi-dung', label: 'Người dùng', icon: Users },
      { href: '/khao-sat', label: 'Khảo sát', icon: ClipboardList },
      { href: '/phieu', label: 'Phiếu điền', icon: FileCheck2, badge: c.pending },
    ],
  },
  {
    title: 'Tài chính',
    items: [
      { href: '/tai-chinh', label: 'Báo cáo tài chính', icon: LineChart },
      { href: '/giao-dich', label: 'Sổ giao dịch điểm', icon: ArrowLeftRight },
    ],
  },
  {
    title: 'Hệ thống',
    items: [
      { href: '/thong-bao', label: 'Gửi thông báo', icon: Megaphone },
      { href: '/cai-dat', label: 'Cài đặt & nhật ký', icon: Settings },
    ],
  },
];

export default function Sidebar({ counts, me, userAppUrl }: { counts: Counts; me: { name: string; email: string }; userAppUrl: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === '/' ? path === '/' : path.startsWith(href));
  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-ink/10 bg-white px-4 py-2.5 lg:hidden">
        <Brand />
        <button className="btn" onClick={() => setOpen(!open)} aria-label="Menu"><Menu size={16} /></button>
      </div>
      <aside className={clsx('fixed inset-y-0 left-0 z-40 flex w-[244px] flex-col border-r border-ink/10 bg-white transition-transform lg:translate-x-0', open ? 'translate-x-0 shadow-2xl' : '-translate-x-full')}>
        <div className="hidden px-4 pb-2 pt-4 lg:block"><Brand /></div>
        <nav className="flex-1 overflow-y-auto px-2.5 py-2" onClick={() => setOpen(false)}>
          {GROUPS(counts).map((g) => (
            <div key={g.title} className="mb-3">
              <div className="px-2.5 pb-1 text-[10.5px] font-bold uppercase tracking-wider text-ink-mute/80">{g.title}</div>
              {g.items.map((it) => {
                const Icon = it.icon;
                const b = 'badge' in it ? it.badge : 0;
                return (
                  <Link key={it.href} href={it.href} className={clsx('mb-0.5 flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-semibold transition', active(it.href) ? 'bg-ink text-white' : 'text-ink-soft hover:bg-brand-50 hover:text-ink')}>
                    <Icon size={16} strokeWidth={2.2} />
                    <span className="flex-1">{it.label}</span>
                    {!!b && <span className={clsx('min-w-[20px] rounded-full px-1.5 text-center text-[11px] font-bold', 'hot' in it && it.hot ? 'bg-peach-500 text-white' : active(it.href) ? 'bg-white/20' : 'bg-brand-100 text-brand-800')}>{b}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="border-t border-ink/10 p-3">
          <a href={userAppUrl} target="_blank" className="mb-2 flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold text-ink-mute hover:bg-brand-50 hover:text-ink">
            <ExternalLink size={14} /> Mở app người dùng
          </a>
          <div className="flex items-center gap-2 px-2.5">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-bold">{me.name}</div>
              <div className="truncate text-[11px] text-ink-mute">{me.email}</div>
            </div>
            <form action={logout}><button className="btn px-2" title="Đăng xuất"><LogOut size={14} /></button></form>
          </div>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-ink/30 lg:hidden" onClick={() => setOpen(false)} />}
    </>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2">
      <img src="/icon.png" alt="" className="h-8 w-8 rounded-lg" />
      <div className="leading-tight">
        <div className="text-[15px] font-bold">SurveySpark</div>
        <div className="text-[10.5px] font-bold uppercase tracking-wider text-peach-600">Quản trị</div>
      </div>
    </div>
  );
}
