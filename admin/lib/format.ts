export const vnd = (n: number) => n.toLocaleString('vi-VN') + 'đ';
export const num = (n: number) => n.toLocaleString('vi-VN');
export const pct = (n: number, d = 0) => (Number.isFinite(n) ? (n * 100).toFixed(d) : '0') + '%';
export const dt = (t?: number) => (t ? new Date(t).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '—');
export const day = (t?: number) => (t ? new Date(t).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '—');
export function ago(t?: number) {
  if (!t) return '—';
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'vừa xong';
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} ngày trước`;
  return day(t);
}
/** Khoá ngày theo giờ Việt Nam, dạng YYYY-MM-DD. */
export const dayKey = (t: number) => new Date(t + 7 * 3600_000).toISOString().slice(0, 10);
export const monthKey = (t: number) => dayKey(t).slice(0, 7);
