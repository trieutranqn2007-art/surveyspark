/** Biểu đồ SVG nhẹ, vẽ ở máy chủ; rê chuột vào cột để xem số chính xác. */
const fmtShort = (n: number) => (n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'tr' : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + 'k' : String(n));

export function BarChart({ values, labels, color = '#8F7CFF', height = 160, format = (n: number) => n.toLocaleString('vi-VN'), every = 5 }: {
  values: number[]; labels: string[]; color?: string; height?: number; format?: (n: number) => string; every?: number;
}) {
  const W = 600, H = height, pad = { l: 34, r: 6, t: 8, b: 20 };
  const max = Math.max(1, ...values);
  const nice = niceMax(max);
  const bw = (W - pad.l - pad.r) / values.length;
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / nice);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img">
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line x1={pad.l} x2={W - pad.r} y1={y(nice * f)} y2={y(nice * f)} stroke="#2B2758" strokeOpacity={f === 0 ? 0.2 : 0.07} />
          <text x={pad.l - 6} y={y(nice * f) + 3.5} textAnchor="end" fontSize="10" fill="#7C789F">{fmtShort(nice * f)}</text>
        </g>
      ))}
      {values.map((v, i) => (
        <g key={i}>
          <rect x={pad.l + i * bw + bw * 0.15} y={y(v)} width={bw * 0.7} height={Math.max(0, H - pad.b - y(v))} rx={Math.min(4, bw * 0.2)} fill={color} opacity={v ? 1 : 0}>
            <title>{`${labels[i]}: ${format(v)}`}</title>
          </rect>
          <rect x={pad.l + i * bw} y={pad.t} width={bw} height={H - pad.t - pad.b} fill="transparent"><title>{`${labels[i]}: ${format(v)}`}</title></rect>
          {(i % every === 0 || i === values.length - 1) && <text x={pad.l + i * bw + bw / 2} y={H - 5} textAnchor="middle" fontSize="10" fill="#7C789F">{labels[i]}</text>}
        </g>
      ))}
    </svg>
  );
}

export function LineChart({ series, labels, height = 170, every = 5 }: { series: { name: string; values: number[]; color: string }[]; labels: string[]; height?: number; every?: number }) {
  const W = 600, H = height, pad = { l: 34, r: 8, t: 10, b: 20 };
  const nice = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
  const n = labels.length;
  const x = (i: number) => pad.l + ((W - pad.l - pad.r) * i) / Math.max(1, n - 1);
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / nice);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={pad.l} x2={W - pad.r} y1={y(nice * f)} y2={y(nice * f)} stroke="#2B2758" strokeOpacity={f === 0 ? 0.2 : 0.07} />
            <text x={pad.l - 6} y={y(nice * f) + 3.5} textAnchor="end" fontSize="10" fill="#7C789F">{fmtShort(nice * f)}</text>
          </g>
        ))}
        {series.map((s, si) => (
          <g key={s.name}>
            {si === 0 && <path d={`M${x(0)},${y(0)} ` + s.values.map((v, i) => `L${x(i)},${y(v)}`).join(' ') + ` L${x(n - 1)},${y(0)} Z`} fill={s.color} opacity={0.1} />}
            <polyline points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" />
          </g>
        ))}
        {labels.map((l, i) => (
          <g key={i}>
            <rect x={x(i) - (W / n) / 2} y={pad.t} width={W / n} height={H - pad.t - pad.b} fill="transparent">
              <title>{`${l}\n` + series.map((s) => `${s.name}: ${s.values[i].toLocaleString('vi-VN')}`).join('\n')}</title>
            </rect>
            {(i % every === 0 || i === n - 1) && <text x={x(i)} y={H - 5} textAnchor="middle" fontSize="10" fill="#7C789F">{l}</text>}
          </g>
        ))}
      </svg>
      <div className="mt-1 flex flex-wrap gap-3 text-[12px] text-ink-soft">
        {series.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: s.color }} />{s.name}</span>
        ))}
      </div>
    </div>
  );
}

/** Thanh tỉ lệ ngang cho phân bổ (gói bán chạy, nguồn điểm...). */
export function Bars({ rows, format = (n: number) => n.toLocaleString('vi-VN'), color = '#8F7CFF' }: { rows: { label: string; value: number; sub?: string }[]; format?: (n: number) => string; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-2.5">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="mb-1 flex justify-between gap-2 text-[12px]">
            <span className="font-semibold">{r.label}</span>
            <span className="text-ink-mute">{r.sub ? r.sub + ' · ' : ''}<b className="text-ink">{format(r.value)}</b></span>
          </div>
          <div className="h-2 rounded-full bg-ink/[.06]"><div className="h-2 rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: color }} /></div>
        </div>
      ))}
    </div>
  );
}

function niceMax(v: number) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}
