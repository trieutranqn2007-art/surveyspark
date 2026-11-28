'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Bell, Home, LogOut, Menu, Shield, User as UserIcon, X, BarChart3, FileText, Zap, BookOpen, CreditCard } from 'lucide-react';
import clsx from 'clsx';
import { Avatar, Brand } from './ui';
import { logout, markNotifsRead } from '@/app/actions';

type NavUser = { name: string; avatarHue: number; points: number; role: string; reputation: number } | null;
type N = { id: string; text: string; href?: string; tone: string; at: number; read: boolean };

const LINKS = [
  { href: '/', label: 'Trang chủ', icon: Home },
  { href: '/khao-sat', label: 'Khảo sát' },
  { href: '/quan-ly', label: 'Tìm người trả lời' },
  { href: '/bang-xep-hang', label: 'Bảng xếp hạng' },
  { href: '/nang-cap', label: 'Nâng cấp' },
];

function ago(t: number) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'vừa xong';
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`;
  return `${Math.floor(s / 86400)} ngày trước`;
}

function useClickOutside(cb: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) cb(); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [cb]);
  return ref;
}

export default function Navbar({ user, notifs }: { user: NavUser; notifs: N[] }) {
  const path = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [bell, setBell] = useState(false);
  const [menu, setMenu] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [list, setList] = useState(notifs);
  useEffect(() => setList(notifs), [notifs]);
  const unread = list.filter((n) => !n.read).length;
  const bellRef = useClickOutside(() => setBell(false));
  const menuRef = useClickOutside(() => setMenu(false));

  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 8);
    f();
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);
  useEffect(() => { setMobile(false); setMenu(false); setBell(false); }, [path]);

  const active = (href: string) => (href === '/' ? path === '/' : path.startsWith(href));

  return (
    <header className={clsx('sticky top-0 z-50 transition-all duration-300', scrolled ? 'border-b-2 border-ink bg-cream' : 'border-b-2 border-transparent bg-transparent')}>
      <div className="mx-auto flex h-[78px] max-w-7xl items-center justify-between gap-3 px-5">
        <Link href="/" className="shrink-0" aria-label="SurveySpark – Trang chủ"><Brand className="h-12 sm:h-14" /></Link>

        <nav className="hidden items-center gap-0.5 rounded-full border-2 border-ink bg-white p-1 shadow-sticker lg:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="relative rounded-full px-4 py-2 text-[14px] font-semibold text-ink transition hover:text-brand-600">
              {active(l.href) && (
                <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-brand-500" transition={{ type: 'spring', stiffness: 420, damping: 30 }} />
              )}
              <span className={clsx('relative flex items-center gap-1.5', active(l.href) && 'text-white')}>
                {l.label}
              </span>
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link href="/ho-so" className="hidden items-center gap-1.5 rounded-full border-2 border-ink bg-peach px-3 py-1.5 text-sm font-extrabold text-ink shadow-sticker transition hover:-translate-y-0.5 sm:flex" title="Điểm hiện có">
                <Zap className="h-4 w-4" fill="currentColor" /> {user.points.toLocaleString('vi-VN')}
              </Link>
              <div ref={bellRef} className="relative">
                <button
                  aria-label="Thông báo"
                  className="relative grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-white shadow-sticker transition hover:-translate-y-0.5"
                  onClick={async () => {
                    setBell((b) => !b);
                    if (!bell && unread) {
                      await markNotifsRead();
                      setTimeout(() => setList((l) => l.map((n) => ({ ...n, read: true }))), 2500);
                    }
                  }}
                >
                  <motion.span animate={unread ? { rotate: [0, -14, 12, -8, 6, 0] } : {}} transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 4 }}>
                    <Bell className="h-5 w-5" />
                  </motion.span>
                  {unread > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full border-2 border-ink bg-rose-400 px-1 text-[10px] font-extrabold text-white">
                      {unread > 9 ? '9+' : unread}
                    </span>
                  )}
                </button>
                <AnimatePresence>
                  {bell && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.97 }}
                      className="glass-strong absolute right-0 top-14 w-[min(92vw,380px)] overflow-hidden rounded-3xl"
                    >
                      <div className="border-b border-brand-100 px-5 py-3 font-bold">Thông báo</div>
                      <div className="max-h-[420px] overflow-y-auto">
                        {list.length === 0 && <p className="p-6 text-center text-sm text-ink-mute">Chưa có thông báo nào.</p>}
                        {list.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => { setBell(false); if (n.href) router.push(n.href); }}
                            className={clsx('flex w-full gap-3 border-b border-brand-50 px-5 py-3 text-left text-sm transition hover:bg-brand-50/60', !n.read && 'bg-brand-50/70')}
                          >
                            <span className={clsx('mt-1.5 h-2 w-2 shrink-0 rounded-full', { good: 'bg-emerald-500', warn: 'bg-amber-500', bad: 'bg-rose-500', info: 'bg-brand-500' }[n.tone])} />
                            <span>
                              <span className="block leading-snug">{n.text}</span>
                              <span className="text-xs text-ink-mute">{ago(n.at)}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <div ref={menuRef} className="relative">
                <button onClick={() => setMenu((m) => !m)} className="rounded-full shadow-sticker transition hover:-translate-y-0.5" aria-label="Tài khoản">
                  <Avatar name={user.name} hue={0} size={44} />
                </button>
                <AnimatePresence>
                  {menu && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.97 }}
                      className="glass-strong absolute right-0 top-14 w-64 overflow-hidden rounded-3xl p-2"
                    >
                      <div className="px-3 py-2">
                        <p className="font-bold">{user.name}</p>
                        <p className="text-xs text-ink-mute">Uy tín {user.reputation}/100 · {user.points} điểm</p>
                      </div>
                      {[
                        { href: '/ho-so', label: 'Hồ sơ & lịch sử', icon: UserIcon },
                        { href: '/quan-ly', label: 'Khảo sát của tôi', icon: FileText },
                        { href: '/thong-ke', label: 'Thống kê nền tảng', icon: BarChart3 },
                        { href: '/quy-dinh', label: 'Quy định cộng đồng', icon: BookOpen },
                        ...(user.role === 'admin' ? [{ href: '/admin', label: 'Quản trị', icon: Shield }, { href: '/quan-tri/thanh-toan', label: 'Duyệt thanh toán', icon: CreditCard }] : []),
                      ].map((i) => (
                        <Link key={i.href} href={i.href} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition hover:bg-brand-50">
                          <i.icon className="h-4 w-4 text-brand-600" /> {i.label}
                        </Link>
                      ))}
                      <form action={logout}>
                        <button className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm text-rose-600 transition hover:bg-rose-50">
                          <LogOut className="h-4 w-4" /> Đăng xuất
                        </button>
                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/dang-nhap" className="btn-ghost py-2">Đăng nhập</Link>
              <Link href="/dang-ky" className="btn-primary py-2">Đăng ký</Link>
            </div>
          )}
          <button className="grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-white shadow-sticker lg:hidden" onClick={() => setMobile((m) => !m)} aria-label="Menu">
            {mobile ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {mobile && (
          <motion.nav initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="glass-strong mx-4 mb-3 overflow-hidden rounded-3xl lg:hidden">
            <div className="flex flex-col p-2">
              {LINKS.map((l) => (
                <Link key={l.href} href={l.href} className={clsx('rounded-2xl px-4 py-3 font-bold', active(l.href) ? 'bg-brand-500 text-white' : 'hover:bg-brand-50')}>{l.label}</Link>
              ))}
              {!user && (
                <div className="flex gap-2 p-2">
                  <Link href="/dang-nhap" className="btn-ghost flex-1">Đăng nhập</Link>
                  <Link href="/dang-ky" className="btn-primary flex-1">Đăng ký</Link>
                </div>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
