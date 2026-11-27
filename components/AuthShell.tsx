'use client';

import { motion } from 'motion/react';
import Image from 'next/image';
import type { ReactNode } from 'react';
import { Sparkles, Star4 } from './ui';

export default function AuthShell({ title, sub, children }: { title: ReactNode; sub: ReactNode; children: ReactNode }) {
  return (
    <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 py-10 lg:grid-cols-2">
      <Sparkles count={10} />
      <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="relative hidden lg:block">
        <h1 className="text-5xl font-extrabold leading-tight">{title}</h1>
        <p className="mt-4 max-w-md text-lg text-ink-soft">{sub}</p>
        <div className="animate-float-slow mt-6">
          <Image src="/hero.webp" alt="" width={840} height={545} className="sparkle-mask h-auto w-full" />
        </div>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="glass-strong relative rounded-[2rem] p-7 md:p-9">
        <Star4 className="absolute -right-3 -top-3 h-8 w-8 animate-twinkle text-pink-400" />
        {children}
      </motion.div>
    </div>
  );
}
