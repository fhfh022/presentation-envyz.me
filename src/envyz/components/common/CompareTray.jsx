// CompareTray.jsx — แถบลอยแสดงรายการที่เลือกเปรียบเทียบ (ซ่อนอัตโนมัติบนหน้า /compare หรือเมื่อยังไม่ได้เลือก)
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { Scale, X, ArrowRight, ImageOff } from "lucide-react";
import useCompareStore, { COMPARE_MAX } from "@/store/compareStore";

export default function CompareTray() {
  const { t } = useTranslation();
  const items = useCompareStore((s) => s.items);
  const hydrate = useCompareStore((s) => s.hydrate);
  const removeItem = useCompareStore((s) => s.removeItem);
  const clear = useCompareStore((s) => s.clear);
  const [hideOnComparePage, setHideOnComparePage] = useState(false);

  useEffect(() => {
    hydrate();
    setHideOnComparePage(window.location.pathname.startsWith("/compare"));
  }, [hydrate]);

  if (hideOnComparePage || items.length === 0) return null;

  return (
    <div className="fixed bottom-22 left-1/2 z-45 w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 md:bottom-5">
      <div className="flex items-center justify-between gap-2.5 rounded-full border border-brand-200 bg-white/95 px-3 py-2 shadow-xl backdrop-blur">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <Scale className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="hidden items-center -space-x-1.5 sm:flex">
            {items.map((it) => (
              <div
                key={it.id}
                className="group relative h-8 w-8 overflow-hidden rounded-full border-2 border-white bg-slate-100 shadow-2xs"
                title={it.name}
              >
                {it.photoUrl ? (
                  <img src={it.photoUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <ImageOff className="m-auto h-3.5 w-3.5 text-ink-500" aria-hidden="true" />
                )}
                <button
                  type="button"
                  onClick={() => removeItem(it.id)}
                  aria-label={t("compare_remove", "นำออก")}
                  className="absolute inset-0 hidden items-center justify-center bg-ink-900/65 text-white group-hover:flex"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
          <span className="truncate text-xs font-semibold text-ink-900 sm:text-sm">
            {t("compare_tray_count", "เปรียบเทียบ ({{count}}/{{max}})", { count: items.length, max: COMPARE_MAX })}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={clear}
            className="rounded-full px-2.5 py-1.5 text-xs font-medium text-ink-500 hover:bg-slate-100 hover:text-ink-900"
          >
            {t("catalog_clear", "ล้าง")}
          </button>
          <a
            href="/compare"
            className="inline-flex h-8 items-center gap-1 rounded-full bg-brand-500 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-600"
          >
            {t("compare_now", "เทียบเลย")}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
