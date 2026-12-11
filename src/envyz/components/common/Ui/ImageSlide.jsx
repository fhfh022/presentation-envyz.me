// ImageSlide — แบนเนอร์โปรโมตแบบเลื่อน (ภาพการตลาดใน public/images) — 2026-10-12
// props: slides [{image, title}] (ไม่ส่ง = ใช้แบนเนอร์ชุดหน้าแรก), autoPlayInterval (ms), className
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx } from "@/components/ui";

// [key i18n, ข้อความไทยตั้งต้น]
const BANNER_ALTS = [
  ["banner_alt_new_customer", "แบนเนอร์ สิทธิพิเศษสำหรับลูกค้าใหม่ ดาวน์โหลดแอป envyz รับโค้ดส่วนลด"],
  ["banner_alt_ulthera_thermage", "แบนเนอร์ Ulthera และ Thermage ดาวน์โหลดแอป envyz รับโค้ดส่วนลด"],
  ["banner_alt_acne", "แบนเนอร์ Acne Treatment ดาวน์โหลดแอป envyz รับโค้ดส่วนลด"],
  ["banner_alt_ultraformer", "แบนเนอร์ Ultraformer ยกกระชับใบหน้า ดาวน์โหลดแอป envyz รับโค้ดส่วนลด"],
];
export const DEFAULT_BANNERS = BANNER_ALTS.map(([titleKey, title], i) => ({
  image: `/images/home-banner-0${i + 1}.webp`, // 2026-10-12: webp 45-56 KB (เดิม jpg 190-228 KB)
  title,
  titleKey,
}));

const ImageSlide = ({ slides, autoPlayInterval = 5000, className }) => {
  const { t } = useTranslation();
  const list = slides?.length ? slides : DEFAULT_BANNERS;
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);

  useEffect(() => {
    if (paused || list.length < 2) return;
    const id = setInterval(() => setCurrent((p) => (p + 1) % list.length), autoPlayInterval);
    return () => clearInterval(id);
  }, [paused, list.length, autoPlayInterval]);

  const go = (d) => setCurrent((p) => (p + d + list.length) % list.length);

  const onTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
    setPaused(true);
  };

  const onTouchEnd = (e) => {
    const start = touchStartX.current;
    const end = e.changedTouches?.[0]?.clientX;
    touchStartX.current = null;
    if (start != null && end != null && Math.abs(start - end) > 36) {
      go(start - end > 0 ? 1 : -1);
    }
    setPaused(false);
  };

  return (
    <div
      className={cx("group relative overflow-hidden rounded-card bg-brand-50 shadow-card", className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      aria-roledescription="carousel"
    >
      <div className="flex aspect-5/2 transition-transform duration-700 ease-out sm:aspect-6/1" style={{ transform: `translateX(-${current * 100}%)` }}>
        {list.map((s, i) => (
          <img
            key={i}
            src={s.image}
            alt={s.titleKey ? t(s.titleKey, s.title) : s.title || ""}
            loading={i === 0 ? "eager" : "lazy"}
            aria-hidden={i !== current}
            className="h-full w-full shrink-0 object-cover object-[48%_center] sm:object-center"
          />
        ))}
      </div>
      {list.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={t("catalog_prevSlide", "ภาพก่อนหน้า")}
            className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-ink-700 shadow-sm opacity-0 transition group-hover:opacity-100 sm:flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={t("catalog_nextSlide", "ภาพถัดไป")}
            className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-ink-700 shadow-sm opacity-0 transition group-hover:opacity-100 sm:flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
            {list.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrent(i)}
                aria-label={`${i + 1} / ${list.length}`}
                className={cx("h-1.5 rounded-full transition-all", i === current ? "w-5 bg-white" : "w-1.5 bg-white/60")}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default ImageSlide;
