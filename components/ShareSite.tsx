'use client';

import { useState } from 'react';
import { Copy, Check, Share2 } from 'lucide-react';

export default function ShareSite({ url }: { url: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="flex flex-wrap gap-3">
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer" className="btn-primary"><Share2 className="h-4 w-4" /> Chia sẻ lên Facebook</a>
      <button type="button" onClick={() => { navigator.clipboard?.writeText(url); setOk(true); setTimeout(() => setOk(false), 1500); }} className="btn-ghost">
        {ok ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {ok ? 'Đã chép link' : 'Chép link gửi nhóm Zalo'}
      </button>
    </div>
  );
}
