import React from "react";
import { FlaskConical, Store } from "lucide-react";
import { RatingInline } from "@/components/feature/service/catalogUi";
import { QA_MOCK_SERVICES } from "@/lib/qaMockData";

export const baht = (n) => `฿${Number(n || 0).toLocaleString("th-TH")}`;

export const serviceById = (id) => QA_MOCK_SERVICES.find((s) => Number(s.id) === Number(id)) || QA_MOCK_SERVICES[0];

export function MockBadge({ className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 ${className}`}
    >
      <FlaskConical className="h-3 w-3" aria-hidden="true" />
      Mock แนวคิด · ยังไม่มีในระบบจริง
    </span>
  );
}

export function SectionHeading({ eyebrow, title, subtitle, right }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow ? <div className="text-xs font-semibold uppercase tracking-wide text-brand-700">{eyebrow}</div> : null}
        <h2 className="mt-0.5 text-xl font-semibold text-ink-900 sm:text-2xl">{title}</h2>
        {subtitle ? <p className="mt-1 text-sm text-ink-500">{subtitle}</p> : null}
      </div>
      {right}
    </div>
  );
}

/** การ์ดบริการขนาดย่อ (สไตล์เดียวกับการ์ดบริการบน envyz) */
export function ServiceMiniCard({ service, onBook, footer, compact = false }) {
  const s = service;
  return (
    <div className="card card-hover flex h-full flex-col overflow-hidden">
      <div className={`relative overflow-hidden bg-slate-100 ${compact ? "aspect-[16/9]" : "aspect-[4/3]"}`}>
        <img src={s.image} alt={s.name} className="h-full w-full object-cover" loading="lazy" />
        {s.discount_percent ? (
          <span className="absolute left-2 top-2 rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
            -{s.discount_percent}%
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="line-clamp-2 text-sm font-semibold leading-snug text-ink-900">{s.name}</div>
        <div className="flex items-center gap-1 text-[11.5px] text-ink-500">
          <Store className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{s.shop_name}</span>
        </div>
        {s.avg_rating ? <RatingInline rating={s.avg_rating} count={s.review_count} className="text-xs" /> : null}
        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <div>
            {s.original_price ? <div className="text-[11px] text-ink-400 line-through">{baht(s.original_price)}</div> : null}
            <div className="text-base font-bold text-brand-700">{baht(s.price)}</div>
          </div>
          {onBook ? (
            <button
              type="button"
              onClick={() => onBook(s)}
              className="rounded-full bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-brand-600 cursor-pointer"
            >
              จองเลย
            </button>
          ) : null}
        </div>
        {footer}
      </div>
    </div>
  );
}
