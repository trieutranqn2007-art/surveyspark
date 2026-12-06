'use client';

import { useActionState, useEffect, useState, startTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { register } from '../actions';
import AuthShell from '@/components/AuthShell';
import { Alert } from '@/components/ui';
import { Loader2, Sparkles, Eye, EyeOff } from 'lucide-react';
import { YEARS, GENDERS, REGIONS, checkName } from '@/lib/rules';
import { SCHOOLS, MAJORS } from '@/lib/vn-data';
import clsx from 'clsx';

type Errs = Partial<Record<string, string>>;

function validate(f: FormData): Errs {
  const e: Errs = {};
  const v = (k: string) => String(f.get(k) ?? '').trim();
  const nameErr = checkName(v('name'));
  if (nameErr) e.name = nameErr;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) e.email = 'Email chưa đúng định dạng, ví dụ: ten@gmail.com';
  if (String(f.get('password') ?? '').length < 8) e.password = 'Mật khẩu cần ít nhất 8 ký tự.';
  if (!v('school')) e.school = 'Nhập tên trường.';
  if (!v('major')) e.major = 'Nhập ngành học.';
  if (!v('year')) e.year = 'Chọn năm học.';
  if (!v('gender')) e.gender = 'Chọn giới tính.';
  const by = Number(v('birthYear'));
  const maxY = new Date().getFullYear() - 16;
  if (!(by >= 1960 && by <= maxY)) e.birthYear = `Năm sinh từ 1960 đến ${maxY}.`;
  if (!v('region')) e.region = 'Chọn khu vực.';
  if (f.get('agree') !== 'on') e.agree = 'Bạn cần đồng ý với Quy định cộng đồng.';
  if (f.get('privacy') !== 'on') e.privacy = 'Bạn cần đồng ý với Chính sách bảo mật.';
  return e;
}

function Err({ m }: { m?: string }) {
  return m ? <p className="mt-1 text-xs font-medium text-rose-600">{m}</p> : null;
}

export default function RegisterPage() {
  const [state, action, pending] = useActionState(register, null);
  const [errs, setErrs] = useState<Errs>({});
  const [show, setShow] = useState(false);
  const maxY = new Date().getFullYear() - 16;
  const [openedAt, setOpenedAt] = useState(0);
  const [ref, setRef] = useState('');
  useEffect(() => {
    setOpenedAt(Date.now());
    const r = new URLSearchParams(window.location.search).get('ref');
    if (r) setRef(r.toUpperCase().slice(0, 12));
  }, []);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    // Tự gọi action thay vì dùng <form action> để form KHÔNG bị xoá trắng khi máy chủ báo lỗi.
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const v = validate(fd);
    setErrs(v);
    if (Object.keys(v).length) {
      const first = e.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(v)[0]}"]`);
      first?.focus();
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    startTransition(() => action(fd));
  }

  const cls = (k: string) => clsx('input', errs[k] && 'border-rose-300 bg-rose-50/40 focus:border-rose-400 focus:ring-rose-100');

  return (
    <AuthShell
      title={<>Tham gia<br /><span className="text-gradient">cộng đồng nghiên cứu</span></>}
      sub="Nhận ngay điểm chào mừng. Hồ sơ giúp form đến đúng người, nên hãy điền chính xác nhé (giới tính, năm sinh không đổi được sau khi đăng ký)."
    >
      <form onSubmit={onSubmit} noValidate className="relative space-y-4">
        <h2 className="text-2xl font-extrabold">Đăng ký</h2>
        <p className="text-sm text-ink-soft">Đã có tài khoản? <Link href="/dang-nhap" className="font-semibold text-brand-600 hover:underline">Đăng nhập</Link></p>
        {state && !state.ok && <Alert>{state.error}</Alert>}
        {ref && <Alert tone="good">🤝 Bạn được bạn bè mời (mã <b>{ref}</b>). Cùng giúp nhau thu đủ phiếu nhé!</Alert>}
        <input type="hidden" name="t" value={openedAt} />
        <input type="hidden" name="ref" value={ref} />
        {/* ô bẫy cho bot: người thật không thấy, bot hay tự điền */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>Website<input name="website" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
        </div>

        <p className="pt-1 text-xs font-bold uppercase tracking-wider text-brand-600">1 · Tài khoản</p>
        <div>
          <label className="label">Họ và tên (tên thật, có dấu)</label>
          <input name="name" className={cls('name')} placeholder="Nguyễn Văn A" autoComplete="name" />
          <Err m={errs.name} />
        </div>
        <div>
          <label className="label">Email</label>
          <input name="email" type="email" inputMode="email" className={cls('email')} placeholder="ten@gmail.com" autoComplete="email" />
          <Err m={errs.email} />
        </div>
        <div>
          <label className="label">Mật khẩu (ít nhất 8 ký tự)</label>
          <div className="relative">
            <input name="password" type={show ? 'text' : 'password'} className={clsx(cls('password'), 'pr-12')} placeholder="••••••••" autoComplete="new-password" />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-mute hover:bg-brand-50" aria-label="Hiện mật khẩu">
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <Err m={errs.password} />
        </div>

        <p className="pt-2 text-xs font-bold uppercase tracking-wider text-brand-600">2 · Hồ sơ người trả lời</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">Trường</label>
            <input name="school" list="ds-truong" autoComplete="off" className={cls('school')} placeholder="Gõ vài chữ để chọn, VD: Ngoại thương" />
            <datalist id="ds-truong">{SCHOOLS.map((s) => <option key={s} value={s} />)}</datalist>
            <Err m={errs.school} />
          </div>
          <div>
            <label className="label">Ngành</label>
            <input name="major" list="ds-nganh" autoComplete="off" className={cls('major')} placeholder="Gõ để chọn, VD: Marketing" />
            <datalist id="ds-nganh">{MAJORS.map((s) => <option key={s} value={s} />)}</datalist>
            <Err m={errs.major} />
          </div>
          <div>
            <label className="label">Năm học</label>
            <select name="year" className={cls('year')} defaultValue="">
              <option value="" disabled>Chọn…</option>
              {YEARS.map((y) => <option key={y.v} value={y.v}>{y.l}</option>)}
            </select>
            <Err m={errs.year} />
          </div>
          <div>
            <label className="label">Giới tính</label>
            <select name="gender" className={cls('gender')} defaultValue="">
              <option value="" disabled>Chọn…</option>
              {GENDERS.map((y) => <option key={y.v} value={y.v}>{y.l}</option>)}
            </select>
            <Err m={errs.gender} />
          </div>
          <div>
            <label className="label">Năm sinh</label>
            <input name="birthYear" type="number" inputMode="numeric" min={1960} max={maxY} className={cls('birthYear')} placeholder="2005" />
            <Err m={errs.birthYear} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Khu vực đang sống</label>
            <div className="grid grid-cols-3 gap-2">
              {REGIONS.map((r) => (
                <label key={r.v} className="cursor-pointer">
                  <input type="radio" name="region" value={r.v} className="peer sr-only" />
                  <span className={clsx('block rounded-2xl border bg-white/70 py-2.5 text-center text-sm font-medium transition peer-checked:border-brand-500 peer-checked:bg-brand-50 peer-checked:text-brand-700 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-200', errs.region ? 'border-rose-300' : 'border-brand-100')}>{r.l}</span>
                </label>
              ))}
            </div>
            <Err m={errs.region} />
          </div>
        </div>
        <div>
          <label className="flex items-start gap-2 text-sm text-ink-soft">
            <input type="checkbox" name="agree" className="mt-1 accent-brand-600" />
            <span>Tôi cam kết dùng 1 tài khoản duy nhất, điền khảo sát trung thực và đồng ý với <Link href="/quy-dinh" target="_blank" className="font-semibold text-brand-600 underline">Quy định cộng đồng</Link>.</span>
          </label>
          <Err m={errs.agree} />
        </div>
        <div>
          <label className="flex items-start gap-2 text-sm text-ink-soft">
            <input type="checkbox" name="privacy" className="mt-1 accent-brand-600" />
            <span>Tôi đồng ý cho SurveySpark xử lý hồ sơ (trường, ngành, năm học, giới tính, năm sinh, khu vực) để ghép khảo sát phù hợp, theo <Link href="/chinh-sach-bao-mat" target="_blank" className="font-semibold text-brand-600 underline">Chính sách bảo mật</Link> và <Link href="/dieu-khoan" target="_blank" className="font-semibold text-brand-600 underline">Điều khoản sử dụng</Link>. Tôi có thể rút lại đồng ý bằng cách xoá tài khoản bất cứ lúc nào.</span>
          </label>
          <Err m={errs.privacy} />
        </div>
        {Object.keys(errs).length > 0 && <Alert>Còn {Object.keys(errs).length} ô chưa đúng, xem chữ đỏ ở trên nhé.</Alert>}
        <button disabled={pending} className="btn-primary w-full py-3.5 text-base">
          {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />} {pending ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}
        </button>
      </form>
    </AuthShell>
  );
}
