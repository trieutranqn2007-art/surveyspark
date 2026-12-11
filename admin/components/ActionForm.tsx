'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import clsx from 'clsx';
import type { Result } from '@/app/actions';

type Act = (prev: Result, f: FormData) => Promise<Result>;

/**
 * Form gọi server action, hiện kết quả ngay dưới form.
 * `confirm`: hỏi lại trước khi gửi (dùng cho thao tác nặng như đình chỉ, từ chối thanh toán).
 */
export function ActionForm({ action, children, className, confirm, resetOnOk }: { action: Act; children: React.ReactNode; className?: string; confirm?: string; resetOnOk?: boolean }) {
  const [state, run] = useActionState(async (prev: Result, f: FormData) => {
    const r = await action(prev, f);
    // báo ở góc màn hình ngay khi có kết quả: thẻ chứa form có thể biến mất sau khi xử lý xong (ví dụ đơn vừa duyệt)
    if (r?.msg) window.dispatchEvent(new CustomEvent('admin-toast', { detail: r }));
    return r;
  }, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnOk) ref.current?.reset();
  }, [state, resetOnOk]);
  return (
    <form
      ref={ref}
      action={run}
      className={className}
      onSubmit={(e) => {
        const op = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('data-confirm') ?? confirm;
        if (op && !window.confirm(op)) e.preventDefault();
      }}
    >
      <input type="hidden" name="op" data-op="" />
      {children}
      {state?.msg && (
        <p key={state.at} className={clsx('mt-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium', state.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700')}>
          {state.ok ? '✓ ' : '⚠ '}
          {state.msg}
        </p>
      )}
    </form>
  );
}

/** Nút gửi: ghi thao tác (value) vào ô ẩn "op" của form trước khi gửi. */
export function Submit({ children, className, value, confirm }: { children: React.ReactNode; className?: string; value?: string; confirm?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      data-confirm={confirm}
      disabled={pending}
      className={clsx('btn', className)}
      onClick={(e) => {
        const h = e.currentTarget.form?.querySelector<HTMLInputElement>('input[data-op]');
        if (h) h.value = value ?? '';
      }}
    >
      {pending ? 'Đang xử lý…' : children}
    </button>
  );
}
