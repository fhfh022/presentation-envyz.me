import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Grid, Maximize2, MessageSquareText, Minimize2, Printer, X } from 'lucide-react';
import { SLIDES } from './slides/slidesData.jsx';

export default function PresentationDeck() {
  const total = SLIDES.length;
  const stageHostRef = useRef(null);

  const [index, setIndex] = useState(() => {
    if (typeof window === 'undefined') return 0;
    const raw = window.location.hash.replace('#', '').trim();
    const num = Number.parseInt(raw, 10);
    if (!Number.isNaN(num) && num >= 1 && num <= total) return num - 1;
    return 0;
  });

  const [scale, setScale] = useState(1);
  const [notesOpen, setNotesOpen] = useState(false);
  const [gridOpen, setGridOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const goTo = useCallback(
    (nextIdx) => {
      const clamped = Math.max(0, Math.min(total - 1, nextIdx));
      setIndex(clamped);
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', `#${clamped + 1}`);
      }
    },
    [total]
  );

  // Sync URL hash back on popstate/hashchange
  useEffect(() => {
    function onHashChange() {
      const num = Number.parseInt(window.location.hash.replace('#', '').trim(), 10);
      if (!Number.isNaN(num) && num >= 1 && num <= total) setIndex(num - 1);
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [total]);

  // Fit 1280x720 stage cleanly into viewport
  useEffect(() => {
    function updateScale() {
      const host = stageHostRef.current;
      const w = host ? host.clientWidth : window.innerWidth;
      const h = host ? host.clientHeight : window.innerHeight;
      const padW = Math.max(0, w - 24);
      const padH = Math.max(0, h - 24);
      const next = Math.min(padW / 1280, padH / 720);
      setScale(next > 0 ? next : 1);
    }
    updateScale();
    const ro = new ResizeObserver(updateScale);
    if (stageHostRef.current) ro.observe(stageHostRef.current);
    window.addEventListener('resize', updateScale);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [notesOpen]);

  // Fullscreen listener
  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  // Keyboard navigation (skip when typing in inputs/textareas/selects)
  useEffect(() => {
    function onKeyDown(e) {
      const target = e.target;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      if (e.key === 'Escape') {
        if (gridOpen) {
          setGridOpen(false);
          e.preventDefault();
        } else if (notesOpen) {
          setNotesOpen(false);
          e.preventDefault();
        }
        return;
      }

      if (gridOpen) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goTo(index + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goTo(index - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        goTo(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goTo(total - 1);
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setNotesOpen((v) => !v);
      } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        setGridOpen((v) => !v);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [index, total, goTo, gridOpen, notesOpen, toggleFullscreen]);

  const currentSlide = SLIDES[index];

  return (
    <>
      {/* Screen Interactive Deck */}
      <div className="print:hidden flex h-screen w-screen flex-col overflow-hidden bg-[#0f172a] select-none">
        <div className="flex flex-1 min-h-0">
          {/* Main Stage */}
          <div ref={stageHostRef} className="relative flex flex-1 items-center justify-center overflow-hidden">
            <div
              className="shrink-0 overflow-hidden rounded-lg shadow-[0_24px_60px_rgba(0,0,0,0.5)] select-text"
              style={{
                width: '1280px',
                height: '720px',
                transform: `scale(${scale})`,
                transformOrigin: 'center center',
              }}
            >
              {currentSlide.render()}
            </div>

            {/* Subtle Floating Bottom Controls */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 rounded-full border border-white/15 bg-ink-900/85 px-2.5 py-1.5 text-xs text-slate-200 shadow-xl backdrop-blur-md">
              <button
                type="button"
                title="สไลด์ก่อนหน้า (←)"
                disabled={index === 0}
                onClick={() => goTo(index - 1)}
                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/15 disabled:opacity-35 cursor-pointer disabled:cursor-default"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                title="ดูภาพรวมสไลด์ทั้งหมด (G)"
                onClick={() => setGridOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium hover:bg-white/15 cursor-pointer"
              >
                <Grid className="h-3.5 w-3.5 text-brand-300" />
                <span>
                  {index + 1} / {total}
                </span>
              </button>

              <button
                type="button"
                title="สไลด์ถัดไป (→)"
                disabled={index === total - 1}
                onClick={() => goTo(index + 1)}
                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/15 disabled:opacity-35 cursor-pointer disabled:cursor-default"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <span className="mx-1 h-4 w-px bg-white/15" />

              <button
                type="button"
                title="สคริปต์พูด (N)"
                onClick={() => setNotesOpen((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium cursor-pointer transition ${
                  notesOpen ? 'bg-brand-500 text-white' : 'hover:bg-white/15 text-slate-200'
                }`}
              >
                <MessageSquareText className="h-3.5 w-3.5" />
                <span>Notes</span>
              </button>

              <button
                type="button"
                title="พิมพ์ / ส่งออก PDF"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium hover:bg-white/15 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>PDF</span>
              </button>

              <button
                type="button"
                title="เต็มหน้าจอ (F)"
                onClick={toggleFullscreen}
                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/15 cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {/* Optional Speaker Notes Side Drawer */}
          {notesOpen && (
            <aside className="flex w-80 shrink-0 flex-col border-l border-white/10 bg-[#111c2d] p-4 text-slate-100">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-300">
                    Speaker Notes · หน้า {index + 1} / {total}
                  </div>
                  <div className="text-sm font-bold text-white leading-snug mt-0.5">{currentSlide.title}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setNotesOpen(false)}
                  className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 flex-1 overflow-y-auto text-sm leading-relaxed text-slate-200 select-text">
                {currentSlide.notes}
              </div>
              <div className="mt-3 border-t border-white/10 pt-2.5 text-[11px] text-slate-400">
                คีย์ลัด: ← / → เปลี่ยนหน้า · G ภาพรวม · N สคริปต์พูด · F เต็มจอ
              </div>
            </aside>
          )}
        </div>

        {/* Overview / Goto Grid Modal */}
        {gridOpen && (
          <div
            className="fixed inset-0 z-50 flex flex-col bg-ink-900/95 p-6 backdrop-blur-md"
            onClick={(e) => {
              if (e.target === e.currentTarget) setGridOpen(false);
            }}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">ภาพรวมสไลด์ทั้งหมด ({total} หน้า)</h3>
                <p className="text-xs text-slate-400">คลิกเพื่อข้ามไปยังหน้าที่ต้องการได้ทันที</p>
              </div>
              <button
                type="button"
                onClick={() => setGridOpen(false)}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" /> ปิด (Esc)
              </button>
            </div>

            <div className="grid grid-cols-5 gap-3 overflow-y-auto pb-4">
              {SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    goTo(idx);
                    setGridOpen(false);
                  }}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition cursor-pointer ${
                    idx === index
                      ? 'border-brand-400 bg-brand-900/60 text-white shadow-lg'
                      : 'border-white/10 bg-white/5 text-slate-200 hover:border-brand-400/60 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-brand-500/20 px-2.5 py-0.5 text-xs font-bold text-brand-300">
                      หน้า {idx + 1}
                    </span>
                    {idx === index && <span className="text-[11px] font-semibold text-emerald-400">กำลังแสดง</span>}
                  </div>
                  <div className="mt-2 text-sm font-semibold leading-snug">{s.title}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Print / Export PDF View (all 15 slides at 1280x720) */}
      <div className="hidden print:block">
        {SLIDES.map((s) => (
          <div key={s.id} className="print-slide-page">
            {s.render()}
          </div>
        ))}
      </div>
    </>
  );
}
