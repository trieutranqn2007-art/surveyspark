'use client';

import { useActionState, useEffect, useState, startTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { Loader2, Rocket, Wand2, Crown, Info, Coins } from 'lucide-react';
import clsx from 'clsx';
import { createSurvey } from '@/app/actions';
import { Alert } from './ui';
import { FIELDS, YEARS, GENDERS, REGIONS, costFor, feeFor } from '@/lib/rules';

function Section({ n, title, sub, children }: { n: number; title: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }} className="card">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-500 font-extrabold text-white">{n}</span>
        <div><h2 className="text-lg font-bold">{title}</h2>{sub && <p className="text-sm text-ink-soft">{sub}</p>}</div>
      </div>
      <div className="space-y-4">{children}</div>
    </motion.section>
  );
}

function Pills({ name, items }: { name: string; items: readonly { v: string; l: string }[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((i) => (
        <label key={i.v} className="cursor-pointer">
          <input type="checkbox" name={name} value={i.v} className="peer sr-only" />
          <span className="block rounded-full border border-brand-100 bg-white/70 px-4 py-2 text-sm transition peer-checked:border-brand-500 peer-checked:bg-brand-600 peer-checked:text-white">{i.l}</span>
        </label>
      ))}
    </div>
  );
}

export default function CreateSurveyForm({ points, premium }: { points: number; premium: boolean }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(createSurvey, null);
  const [est, setEst] = useState(5);
  const [target, setTarget] = useState(100);
  const [prefill, setPrefill] = useState('');
  const [entry, setEntry] = useState('');
  const [useScreen, setUseScreen] = useState(false);
  const [useCheck, setUseCheck] = useState(true);
  const [ansIdx, setAnsIdx] = useState(0);
  const reward = Math.max(2, est);
  const cost = costFor(reward);
  const total = cost * target;

  useEffect(() => { if (state?.ok) router.push(`/quan-ly/${state.id}`); }, [state, router]);

  useEffect(() => {
    const m = [...prefill.matchAll(/entry\.(\d+)=([^&]*)/g)];
    if (!m.length) return;
    const pick = m.find((x) => /ss|ma|code|spark/i.test(decodeURIComponent(x[2]))) ?? m[0];
    setEntry(pick[1]);
  }, [prefill]);

  return (
    <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }} className="space-y-6">
      <Section n={1} title="Thông tin khảo sát" sub="Viết rõ mục đích để người điền hiểu và tin tưởng.">
        <div>
          <label className="label">Tiêu đề</label>
          <input name="title" required minLength={8} maxLength={140} className="input" placeholder="VD: Khảo sát thói quen mua sắm online của Gen Z" />
        </div>
        <div>
          <label className="label">Mô tả (mục đích, đối tượng, cam kết bảo mật)</label>
          <textarea name="description" required minLength={30} rows={4} className="input" placeholder="Nhóm mình là sinh viên năm 3 ngành Marketing, đang làm đề tài NCKH về… Dữ liệu chỉ dùng cho mục đích học thuật và được ẩn danh." />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Lĩnh vực</label>
            <select name="field" className="input">{FIELDS.map((f) => <option key={f}>{f}</option>)}</select>
          </div>
          <div>
            <label className="label">Thời gian ước tính (phút)</label>
            <input name="estMinutes" type="number" min={2} max={30} value={est} onChange={(e) => setEst(Number(e.target.value))} className="input" />
          </div>
          <div>
            <label className="label">Số phiếu cần</label>
            <input name="target" type="number" min={10} max={1000} value={target} onChange={(e) => setTarget(Number(e.target.value))} className="input" />
          </div>
        </div>
        <div className="sm:w-1/3">
          <label className="label">Hạn chót (tuỳ chọn)</label>
          <input name="deadline" type="date" className="input" />
        </div>
      </Section>

      <Section n={2} title="Link form & mã xác minh" sub="Chấp nhận Google Forms và Microsoft Forms.">
        <div>
          <label className="label">Link form</label>
          <input name="url" type="url" required className="input" placeholder="https://docs.google.com/forms/d/e/…/viewform" />
        </div>
        <div className="rounded-2xl bg-brand-50/70 p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold"><Info className="h-4 w-4 text-brand-600" /> Đặt mã hoàn thành</p>
          <p className="mt-1 text-ink-soft">Trong Google Form: <b>Cài đặt → Bản trình bày → Thông báo xác nhận</b>, ghi “Mã hoàn thành SurveySpark: <i>MÃ_CỦA_BẠN</i>”. Người điền chỉ thấy mã sau khi bấm Gửi.</p>
        </div>
        <div>
          <label className="label">Mã hoàn thành (bí mật, không chia sẻ)</label>
          <input name="completionCode" required minLength={4} maxLength={40} className="input font-mono uppercase" placeholder="VD: SPARK2026" />
        </div>
        <details className="group rounded-2xl border border-brand-100 bg-white/60 p-4 text-sm">
          <summary className="flex cursor-pointer items-center gap-2 font-semibold"><Wand2 className="h-4 w-4 text-pink-500" /> Khuyến nghị: gắn mã theo dõi riêng cho từng người điền</summary>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-ink-soft">
            <li>Thêm 1 câu trả lời ngắn vào form, đặt tên “Mã SurveySpark”.</li>
            <li>Bấm <b>⋮ → Lấy đường liên kết điền sẵn</b>, gõ “SS” vào ô đó, bấm <b>Lấy đường liên kết</b> rồi sao chép.</li>
            <li>Dán link đó vào ô bên dưới, hệ thống tự nhận mã ô.</li>
          </ol>
          <p className="mt-2 text-ink-soft">Mỗi người điền sẽ có mã riêng (VD: SS-7KQ2MX) tự điền vào form. Bạn đối chiếu được từng dòng trong Google Sheet với từng người, và phát hiện ai khai đã điền nhưng thực ra không nộp.</p>
          <input value={prefill} onChange={(e) => setPrefill(e.target.value)} className="input mt-3" placeholder="Dán link điền sẵn (có chứa entry.123456789=SS)" />
          <input name="trackingEntryId" value={entry} onChange={(e) => setEntry(e.target.value.replace(/\D/g, ''))} className="input mt-2 font-mono" placeholder="hoặc nhập mã ô: 123456789" />
          {entry && <p className="mt-2 font-semibold text-emerald-600">✓ Đã nhận ô entry.{entry}. Hãy dùng link docs.google.com đầy đủ ở trên (không dùng forms.gle).</p>}
        </details>
      </Section>

      <Section n={3} title="Đối tượng khảo sát" sub="Để trống nghĩa là không giới hạn. Chỉ ai khớp hồ sơ mới thấy nút Bắt đầu.">
        <div><label className="label">Giới tính</label><Pills name="genders" items={GENDERS} /></div>
        <div><label className="label">Năm học</label><Pills name="years" items={YEARS} /></div>
        <div><label className="label">Khu vực</label><Pills name="regions" items={REGIONS} /></div>
        <div className={clsx('grid gap-4 sm:grid-cols-2', !premium && 'opacity-60')}>
          <div>
            <label className="label flex items-center gap-1.5">Trường <Crown className="h-3.5 w-3.5 text-amber-500" /> <span className="text-xs font-normal text-ink-mute">(Premium)</span></label>
            <input name="schools" disabled={!premium} className="input" placeholder="Ngoại thương, Kinh tế Quốc dân (cách nhau dấu phẩy)" />
          </div>
          <div>
            <label className="label flex items-center gap-1.5">Ngành <Crown className="h-3.5 w-3.5 text-amber-500" /> <span className="text-xs font-normal text-ink-mute">(Premium)</span></label>
            <input name="majors" disabled={!premium} className="input" placeholder="Marketing, Kinh doanh quốc tế" />
          </div>
        </div>
        <div className="sm:w-1/2">
          <label className="label">Uy tín tối thiểu của người điền</label>
          <select name="minReputation" defaultValue="30" className="input">
            <option value="0">Không yêu cầu</option>
            <option value="30">30 – Loại người đang bị hạn chế</option>
            <option value="60">60 – Chỉ người tin cậy</option>
            <option value="85">85 – Chỉ người uy tín cao</option>
          </select>
        </div>
      </Section>

      <Section n={4} title="Câu hỏi kiểm tra sự chú ý" sub="Hỏi lại 1 chi tiết chỉ người thật sự đọc form mới biết. Trả lời sai sẽ bị loại tự động.">
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={useCheck} onChange={(e) => setUseCheck(e.target.checked)} className="accent-brand-600" /> Bật câu hỏi kiểm tra (khuyến nghị)</label>
        {useCheck && (
          <>
            <input name="checkQuestion" className="input" placeholder="VD: Câu hỏi số 5 trong form hỏi về chủ đề gì?" />
            <div className="grid gap-2 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-2">
                  <input type="radio" name="checkAnswer" value={i} checked={ansIdx === i} onChange={() => setAnsIdx(i)} className="accent-emerald-600" title="Đáp án đúng" />
                  <input name={`checkOpt${i}`} className={clsx('input', ansIdx === i && 'border-emerald-400 bg-emerald-50/50')} placeholder={`Đáp án ${i + 1}${i < 2 ? '' : ' (tuỳ chọn)'}`} />
                </div>
              ))}
            </div>
            <p className="text-xs text-ink-mute">Chọn nút tròn ở đáp án đúng. Thứ tự hiển thị giữ nguyên.</p>
          </>
        )}
      </Section>

      <Section n={5} title="Câu hỏi sàng lọc đối tượng" sub="Hỏi trước khi cho điền. Ai chọn đáp án không phù hợp sẽ bị từ chối, không tốn điểm của bạn. VD: “Bạn đã từng mua hàng trên TikTok Shop chưa?”">
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={useScreen} onChange={(e) => setUseScreen(e.target.checked)} className="accent-brand-600" /> Bật câu hỏi sàng lọc</label>
        {useScreen && (
          <>
            <input name="screenQuestion" className="input" placeholder="VD: Trong 3 tháng qua bạn có mua hàng online không?" />
            <div className="grid gap-2 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-2">
                  <label className="flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700" title="Đáp án được nhận"><input type="checkbox" name={`screenOk${i}`} defaultChecked={i === 0} className="accent-emerald-600" /> Nhận</label>
                  <input name={`screenOpt${i}`} className="input" placeholder={`Đáp án ${i + 1}${i < 2 ? '' : ' (tuỳ chọn)'}`} />
                </div>
              ))}
            </div>
            <p className="text-xs text-ink-mute">Tích “Nhận” ở các đáp án được phép điền tiếp. Người trả lời không biết đáp án nào được nhận và chỉ được trả lời 1 lần.</p>
          </>
        )}
      </Section>

      <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="card sticky bottom-4 z-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="flex flex-1 items-center gap-4">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-pink-400 text-white"><Coins className="h-6 w-6" /></span>
            <div className="text-sm">
              <p><b>{cost} điểm/phiếu</b> ({reward} cho người điền + {feeFor(reward)} phí sàn) × {target} phiếu = <b className="text-brand-700">{total.toLocaleString('vi-VN')} điểm</b> nếu đủ phiếu</p>
              <p className="text-ink-mute">Ví hiện có <b className={points < cost ? 'text-rose-600' : ''}>{points}</b> điểm. Điểm chỉ bị trừ khi có người điền; khảo sát tự tạm dừng khi ví hết.{points < total && <> Thiếu điểm? <a href="/nang-cap" className="font-bold text-brand-600 underline">Mua gói từ 29.000đ</a>.</>}</p>
            </div>
          </div>
          <div className="space-y-2">
            <label className="flex items-start gap-2 text-xs text-ink-soft md:max-w-xs">
              <input type="checkbox" name="ethics" required className="mt-0.5 accent-brand-600" />
              <span>Tôi cam kết form không thu thập thông tin nhạy cảm (CCCD, mật khẩu, tài khoản ngân hàng, sức khoẻ…), có ghi rõ mục đích ở đầu form, dữ liệu chỉ dùng cho học thuật và tuân thủ <a href="/chinh-sach-bao-mat" target="_blank" className="font-semibold text-brand-600 underline">Chính sách bảo mật</a>.</span>
            </label>
            <button disabled={pending} className="btn-primary shine w-full px-8 py-3.5 text-base">
              {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Rocket className="h-5 w-5" />} Đăng khảo sát
            </button>
          </div>
        </div>
        {state && !state.ok && <div className="mt-3"><Alert>{state.error}</Alert></div>}
      </motion.div>
    </form>
  );
}
