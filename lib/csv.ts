/** Minimal RFC4180 CSV parser (handles quotes, commas, newlines in quotes). */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let q = false;
  const t = text.replace(/^﻿/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"') {
        if (t[i + 1] === '"') { cell += '"'; i++; } else q = false;
      } else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

export function toCSV(rows: (string | number | null | undefined)[][]) {
  return '﻿' + rows.map((r) => r.map((v) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(',')).join('\n');
}

export type ScanFlag = { token: string | null; row: number; flags: string[] };

/**
 * Quét chất lượng dữ liệu từ file kết quả Google Form:
 * - "chọn lụi" (straight-lining): ≥ 90% câu dạng thang đo cùng một đáp án
 * - phiếu trùng lặp hoàn toàn
 * - sai câu kiểm tra chú ý (nếu chủ form chỉ định cột + đáp án)
 */
export function scan(rows: string[][], opts: { tokenCol: number; attnCol: number | null; attnValue: string }) {
  const [header, ...data] = rows;
  const ncol = header.length;
  // cột dạng thang đo: ít giá trị khác nhau, giá trị ngắn, không phải cột mã / thời gian
  const scaleCols: number[] = [];
  for (let c = 0; c < ncol; c++) {
    if (c === opts.tokenCol || c === opts.attnCol) continue;
    if (/dấu thời gian|timestamp|email/i.test(header[c] ?? '')) continue;
    const vals = data.map((r) => (r[c] ?? '').trim()).filter(Boolean);
    const distinct = new Set(vals);
    if (vals.length && distinct.size <= 7 && distinct.size >= 2 && vals.every((v) => v.length <= 40)) scaleCols.push(c);
  }
  const seen = new Map<string, number>();
  const out: ScanFlag[] = data.map((r, i) => {
    const flags: string[] = [];
    if (scaleCols.length >= 5) {
      const vals = scaleCols.map((c) => (r[c] ?? '').trim()).filter(Boolean);
      const freq = new Map<string, number>();
      vals.forEach((v) => freq.set(v, (freq.get(v) ?? 0) + 1));
      const top = Math.max(0, ...freq.values());
      if (vals.length >= 5 && top / vals.length >= 0.9) flags.push(`Chọn lụi: ${Math.round((top / vals.length) * 100)}% câu thang đo cùng một đáp án`);
    }
    const sig = r.filter((_, c) => c !== opts.tokenCol && !/dấu thời gian|timestamp/i.test(header[c] ?? '')).join('|');
    if (seen.has(sig)) flags.push(`Trùng hoàn toàn với dòng ${seen.get(sig)! + 2}`);
    else seen.set(sig, i);
    if (opts.attnCol != null && opts.attnValue && (r[opts.attnCol] ?? '').trim().toLowerCase() !== opts.attnValue.trim().toLowerCase())
      flags.push(`Sai câu kiểm tra chú ý (trả lời “${(r[opts.attnCol] ?? '').trim() || 'trống'}”)`);
    const token = opts.tokenCol >= 0 ? ((r[opts.tokenCol] ?? '').trim().toUpperCase() || null) : null;
    return { token, row: i + 2, flags };
  });
  return { scaleCols: scaleCols.length, total: data.length, rows: out };
}
