'use client';

import { useEffect } from 'react';

/**
 * Hiệu ứng "chấn động" toàn trang: bấm vào nút / thẻ tương tác -> nút rung nhẹ,
 * vòng sóng lan ra và tia lửa (ngôi sao 4 cánh) bắn tung toé quanh con trỏ.
 */
const STAR = 'M12 0c.9 6.4 3.6 9.1 12 12-8.4 2.9-11.1 5.6-12 12-.9-6.4-3.6-9.1-12-12C8.4 9.1 11.1 6.4 12 0z';
const COLORS = ['#8F7CFF', '#FFBE9E', '#2B2758', '#8F7CFF', '#FFBE9E'];

export default function SparkClicks() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const onDown = (e: PointerEvent) => {
      const el = (e.target as HTMLElement)?.closest?.('.btn, .btn-primary, .btn-ghost, .btn-peach, [data-spark]') as HTMLElement | null;
      if (!el || el.hasAttribute('disabled')) return;
      el.classList.remove('zap-shake');
      void el.offsetWidth;
      el.classList.add('zap-shake');
      setTimeout(() => el.classList.remove('zap-shake'), 340);

      const ring = document.createElement('span');
      ring.className = 'spark-ring';
      ring.style.left = e.clientX + 'px';
      ring.style.top = e.clientY + 'px';
      document.body.appendChild(ring);
      setTimeout(() => ring.remove(), 500);

      const n = 9;
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.5;
        const dist = 34 + Math.random() * 34;
        const s = 8 + Math.random() * 10;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('class', 'spark-particle');
        svg.style.left = e.clientX + 'px';
        svg.style.top = e.clientY + 'px';
        svg.style.setProperty('--dx', Math.cos(a) * dist + 'px');
        svg.style.setProperty('--dy', Math.sin(a) * dist + 'px');
        svg.style.setProperty('--rot', (Math.random() * 180 - 90) + 'deg');
        svg.style.setProperty('--s', s + 'px');
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', STAR);
        p.setAttribute('fill', COLORS[i % COLORS.length]);
        svg.appendChild(p);
        document.body.appendChild(svg);
        setTimeout(() => svg.remove(), 650);
      }
    };
    document.addEventListener('pointerdown', onDown, { passive: true });
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);
  return null;
}
