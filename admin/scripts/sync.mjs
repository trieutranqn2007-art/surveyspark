// Giữ lib/shared đồng bộ với app người dùng (../lib) mỗi lần build, nếu thư mục đó có mặt.
import { existsSync, copyFileSync } from 'fs';
for (const f of ['types.ts', 'rules.ts']) {
  const src = new URL(`../../lib/${f}`, import.meta.url);
  if (existsSync(src)) { copyFileSync(src, new URL(`../lib/shared/${f}`, import.meta.url)); console.log('[sync]', f); }
}
