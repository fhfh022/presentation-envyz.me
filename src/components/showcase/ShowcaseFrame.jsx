import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, RefreshCw, Smartphone, Monitor } from 'lucide-react';

export function ShowcaseSlide({ kicker, title, badge, footerLeft, footerRight, rightSlot, children }) {
  return (
    <div className="showcase-slide">
      <header className="flex shrink-0 items-center justify-between gap-4">
        <div className="min-w-0 flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-brand-700 border border-brand-200/70">
              {kicker}
            </span>
            {badge && (
              <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-ink-600 border border-slate-200 shadow-2xs">
                {badge}
              </span>
            )}
          </div>
          <h2 className="truncate text-[23px] font-bold leading-tight text-ink-900">{title}</h2>
        </div>

        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </header>

      <div className="showcase-stage">{children}</div>

      <footer className="flex shrink-0 items-center justify-between text-[11.5px] text-ink-500">
        <span>{footerLeft}</span>
        <span className="font-medium text-ink-700">{footerRight}</span>
      </footer>
    </div>
  );
}

export function BrowserViewport({ src, urlLabel = 'envyz.me', virtualWidth = 1280, className = '' }) {
  const bodyRef = useRef(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [box, setBox] = useState({ width: 1220, height: 540 });

  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return undefined;
    const measure = () => {
      setBox({
        width: el.clientWidth || 1220,
        height: el.clientHeight || 540,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = Math.min(1, box.width / virtualWidth);
  const iframeHeight = Math.max(400, Math.round(box.height / scale));

  return (
    <div className={`browser-frame ${className}`}>
      <div className="browser-chrome">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </div>

        <div className="flex flex-1 max-w-md items-center justify-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11.5px] font-medium text-ink-600 border border-slate-200">
          <Monitor className="h-3 w-3 text-brand-600" />
          <span className="truncate">{urlLabel}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            title="รีเฟรชตัวอย่าง"
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-ink-700 hover:bg-slate-100 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Reset</span>
          </button>
          <a
            href={src}
            target="_blank"
            rel="noreferrer"
            title="เปิดหน้าเต็มในแท็บใหม่"
            className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700 hover:bg-brand-100"
          >
            <ExternalLink className="h-3 w-3" />
            <span>เต็มจอ</span>
          </a>
        </div>
      </div>

      <div ref={bodyRef} className="relative flex-1 min-h-0 overflow-hidden bg-surface">
        <iframe
          key={`${src}-${reloadNonce}`}
          src={src}
          title={urlLabel}
          style={{
            width: `${virtualWidth}px`,
            height: `${iframeHeight}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            border: 0,
          }}
          className="block bg-surface"
        />
      </div>
    </div>
  );
}

export function PhoneViewport({ src, label = 'Mobile <sm (390px)', className = '' }) {
  const hostRef = useRef(null);
  const [scale, setScale] = useState(0.72);
  const phoneW = 410;
  const phoneH = 780;

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return undefined;
    const measure = () => {
      const s = Math.min(1, (el.clientHeight || 560) / phoneH, (el.clientWidth || 360) / phoneW);
      setScale(s > 0.3 ? s : 0.72);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={hostRef} className={`flex flex-col items-center justify-center h-full min-h-0 ${className}`}>
      <div
        style={{
          width: `${Math.round(phoneW * scale)}px`,
          height: `${Math.round(phoneH * scale)}px`,
        }}
        className="relative shrink-0"
      >
        <div
          style={{
            width: `${phoneW}px`,
            height: `${phoneH}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          className="phone-bezel"
        >
          <div className="mb-1.5 flex items-center justify-center gap-2 text-[10px] font-medium text-slate-400">
            <Smartphone className="h-3 w-3 text-brand-400" />
            <span>{label}</span>
          </div>
          <div className="phone-screen">
            <iframe
              src={src}
              title={label}
              className="h-full w-full border-0 bg-surface"
              style={{ width: '390px', height: '100%' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
