import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Play, X } from 'lucide-react';
import { BrowserViewport } from './ShowcaseFrame.jsx';

export default function PrtExtraModalTrigger({ tab = 'review', label, urlLabel = 'https://envyz.me/' }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800 transition hover:bg-brand-500 hover:text-white cursor-pointer"
      >
        <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
        <span className="truncate">{label}</span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[999] flex items-center justify-center bg-ink-900/80 p-5 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
          >
            <div className="flex h-[88vh] w-full max-w-[1160px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="flex shrink-0 items-center justify-between bg-ink-900 px-5 py-3 text-white">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-full bg-brand-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-brand-300 border border-brand-400/30">
                    Branch: PRT · Real Component Preview
                  </span>
                  <span className="text-sm font-bold">{label}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold hover:bg-white/20 cursor-pointer"
                >
                  <X className="h-4 w-4" /> ปิด
                </button>
              </div>

              <div className="flex flex-1 min-h-0 flex-col p-3 bg-slate-100">
                <BrowserViewport src={`/preview/prt-extra?tab=${tab}`} urlLabel={urlLabel} />
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
