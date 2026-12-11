// carouselControls.jsx — แถบเลื่อนแนวนอน 1 แถว (4 ใบต่อหน้าบน Desktop) พร้อมปุ่ม < > และสถานะเลื่อนอัตโนมัติ
import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx } from "@/components/ui";

export const CAROUSEL_LIST =
  "relative -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pt-1 pb-3 no-scrollbar sm:mx-0 sm:gap-4 sm:px-0 lg:pb-2";

export const CAROUSEL_PRODUCT_ITEM =
  "w-[46%] shrink-0 snap-start sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)]";

export const CAROUSEL_CLINIC_ITEM =
  "w-[78%] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-3rem)/4)]";

export function useCarouselScroll(listRef, depKey) {
  const [nav, setNav] = useState({ canPrev: false, canNext: false });

  const sync = useCallback(() => {
    const el = listRef.current;
    if (!el) {
      setNav({ canPrev: false, canNext: false });
      return;
    }
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const canPrev = el.scrollLeft > 8;
    const canNext = maxScroll > 8 && el.scrollLeft < maxScroll - 8;
    setNav((prev) => (prev.canPrev === canPrev && prev.canNext === canNext ? prev : { canPrev, canNext }));
  }, [listRef]);

  useEffect(() => {
    const el = listRef.current;
    const raf = window.requestAnimationFrame(sync);
    if (!el) return () => window.cancelAnimationFrame(raf);

    el.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    let ro;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(sync);
      ro.observe(el);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      el.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      ro?.disconnect();
    };
  }, [listRef, sync, depKey]);

  const scrollBy = useCallback(
    (dir) => {
      const el = listRef.current;
      if (!el) return;
      el.scrollBy({ left: dir * (el.clientWidth * 0.85), behavior: "smooth" });
    },
    [listRef]
  );

  return { ...nav, scrollBy, sync };
}

export function CarouselArrows({ canPrev, canNext, onPrev, onNext, className }) {
  const { t } = useTranslation();
  if (!canPrev && !canNext) return null;
  const btnCls =
    "inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-ink-700 shadow-xs transition hover:border-brand-300 hover:text-brand-700 disabled:pointer-events-none disabled:opacity-35";

  return (
    <div className={cx("inline-flex items-center gap-1.5", className)}>
      <button
        type="button"
        onClick={onPrev}
        disabled={!canPrev}
        aria-label={t("catalog_scrollLeft", "เลื่อนไปทางซ้าย")}
        className={btnCls}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onNext}
        disabled={!canNext}
        aria-label={t("catalog_scrollRight", "เลื่อนไปทางขวา")}
        className={btnCls}
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
