'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { register } from '../actions';
import AuthShell from '@/components/AuthShell';
import { Alert } from '@/components/ui';
import { ArrowLeft, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { YEARS, GENDERS, REGIONS } from '@/lib/rules';
import clsx from 'clsx';

export default function RegisterPage() {
  const [state, action, pending] = useActionState(register, null);
  const [step, setStep] = useState(0);
  return (
    <AuthShell
      title={<>Tham gia<br /><span className="text-gradient">cộng đồng nghiên cứu</span></>}
      sub="Nhận ngay điểm chào mừng. Hồ sơ giúp form đến đúng người, nên hãy điền chính xác nhé (không thay đổi được giới tính, năm sinh sau khi đăng ký)."
    >
      <form action={action} className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-extrabold">Đăng ký</h2>
          <div className="flex gap-1.5">
            {[0, 1].map((i) => <span key={i} className={clsx('h-2 rounded-full transition-all', step === i ? 'w-8 bg-gradient-to-r from-brand-500 to-pink-500' : 'w-2 bg-brand-200')} />)}
          </div>
        </div>
        <p className="text-sm text-ink-soft">Đã có tài khoản? <Link href="/dang-nhap" className="font-semibold text-brand-600 hover:underline">Đăng nhập</Link></p>
        {state && !state.ok && <Alert>{state.error}</Alert>}

        <div className="relative overflow-hidden">
          {/* Both steps stay mounted so every field submits; only visibility changes */}
          <motion.div animate={{ opacity: step === 0 ? 1 : 0, x: step === 0 ? 0 : -40 }} className={clsx('space-y-4', step !== 0 && 'pointer-events-none absolute inset-x-0 top-0')}>
            <div>
              <label className="label">Họ và tên</label>
              <input name="name" required minLength={2} className="input" placeholder="Nguyễn Văn A" />
            </div>
            <div>
              <label className="label">Email</label>
              <input name="email" type="email" required className="input" placeholder="ban@truong.edu.vn" />
            </div>
            <div>
              <label className="label">Mật khẩu (ít nhất 8 ký tự)</label>
              <input name="password" type="password" required minLength={8} className="input" placeholder="••••••••" />
            </div>
            <button type="button" className="btn-primary w-full py-3.5" onClick={(e) => {
              const form = (e.currentTarget as HTMLButtonElement).form!;
              const ok = ['name', 'email', 'password'].every((n) => (form.elements.namedItem(n) as HTMLInputElement).reportValidity());
              if (ok) setStep(1);
            }}>
              Tiếp tục <ArrowRight className="h-4 w-4" />
            </button>
          </motion.div>

          <motion.div animate={{ opacity: step === 1 ? 1 : 0, x: step === 1 ? 0 : 40 }} className={clsx('space-y-4', step !== 1 && 'pointer-events-none absolute inset-x-0 top-0')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">Trường</label>
                <input name="school" required={step === 1} className="input" placeholder="VD: Đại học Ngoại thương" />
              </div>
              <div>
                <label className="label">Ngành</label>
                <input name="major" required={step === 1} className="input" placeholder="VD: Marketing" />
              </div>
              <div>
                <label className="label">Năm học</label>
                <select name="year" required={step === 1} className="input" defaultValue="">
                  <option value="" disabled>Chọn…</option>
                  {YEARS.map((y) => <option key={y.v} value={y.v}>{y.l}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Giới tính</label>
                <select name="gender" required={step === 1} className="input" defaultValue="">
                  <option value="" disabled>Chọn…</option>
                  {GENDERS.map((y) => <option key={y.v} value={y.v}>{y.l}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Năm sinh</label>
                <input name="birthYear" type="number" min={1960} max={2011} required={step === 1} className="input" placeholder="2005" />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Khu vực đang sống</label>
                <div className="grid grid-cols-3 gap-2">
                  {REGIONS.map((r) => (
                    <label key={r.v} className="cursor-pointer">
                      <input type="radio" name="region" value={r.v} className="peer sr-only" required={step === 1} />
                      <span className="block rounded-2xl border border-brand-100 bg-white/70 py-2.5 text-center text-sm font-medium transition peer-checked:border-brand-500 peer-checked:bg-brand-50 peer-checked:text-brand-700">{r.l}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <label className="flex items-start gap-2 text-sm text-ink-soft">
              <input type="checkbox" name="agree" className="mt-1 accent-brand-600" required={step === 1} />
              <span>Tôi cam kết dùng 1 tài khoản duy nhất, điền khảo sát trung thực và đồng ý với <Link href="/quy-dinh" target="_blank" className="font-semibold text-brand-600 underline">Quy định cộng đồng</Link>.</span>
            </label>
            <div className="flex gap-3">
              <button type="button" className="btn-soft" onClick={() => setStep(0)}><ArrowLeft className="h-4 w-4" /></button>
              <button disabled={pending} className="btn-primary flex-1 py-3.5 text-base">
                {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />} Tạo tài khoản
              </button>
            </div>
          </motion.div>
        </div>
      </form>
    </AuthShell>
  );
}
