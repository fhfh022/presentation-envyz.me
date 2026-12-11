// serviceBlogs.jsx — ไทล์หมวดหมู่บริการ (ไอคอนในกรอบโค้งสีอ่อนของแบรนด์ + ชื่อไทย/อังกฤษ)
// data = ไทล์จาก useServiceGroups() ({id, name, nameTh, nameEn, image, count, kind})
// ส่ง hrefFor(tile) เพื่อเป็นลิงก์ หรือ onClick(tile) เพื่อเลือกตัวกรองในหน้าเดียวกัน
// layout: "scroll" (มือถือเลื่อนแนวนอน, จอใหญ่เป็นกริด — ค่าเริ่มต้น) | "grid" (กริดทุกขนาดจอ)
import React from "react";
import { useTranslation } from "react-i18next";
import { cx } from "@/components/ui";

const TILE_TONE = {
  health: {
    idle: "bg-brand-50 group-hover:bg-brand-100",
    active: "bg-brand-100 ring-2 ring-brand-400",
    count: "bg-brand-50 text-brand-700",
    cardActive: "ring-brand-300",
  },
  beauty: {
    idle: "bg-brand-50 group-hover:bg-brand-100",
    active: "bg-brand-100 ring-2 ring-brand-400",
    count: "bg-brand-50 text-brand-700",
    cardActive: "ring-brand-300",
  },
  brand: {
    idle: "bg-brand-50 group-hover:bg-brand-100",
    active: "bg-brand-100 ring-2 ring-brand-400",
    count: "bg-brand-50 text-brand-700",
    cardActive: "ring-brand-300",
  },
};

function ServiceBlogs({ data = [], onClick, hrefFor, activeId, layout = "scroll", tone = "brand", className }) {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith("en");
  const tt = TILE_TONE[tone] || TILE_TONE.brand;

  const wrapper =
    layout === "grid"
      ? "grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7"
      : "-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 sm:pb-0 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7";

  return (
    <ul className={cx(wrapper, className)}>
      {data.map((tile) => {
        const active = activeId != null && Number(activeId) === Number(tile.id);
        const sub = isEn ? "" : tile.nameEn && tile.nameEn !== tile.nameTh ? tile.nameEn : "";
        const inner = (
          <>
            <span
              className={cx(
                "flex h-16 w-16 items-center justify-center rounded-2xl transition-colors duration-200",
                active ? tt.active : tt.idle
              )}
            >
              <img
                src={tile.image}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="h-10 w-10 object-contain transition-transform duration-300 group-hover:scale-110"
              />
            </span>
            <span className="mt-3 line-clamp-2 text-center text-sm font-medium leading-snug text-ink-900">
              {tile.name}
            </span>
            {sub && <span className="mt-0.5 line-clamp-1 text-center text-[11px] text-ink-500">{sub}</span>}
            {tile.count > 0 && (
              <span className={cx("mt-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium", tt.count)}>
                {t("catalog_serviceCount", "{{count}} บริการ", { count: tile.count })}
              </span>
            )}
          </>
        );
        const cls = cx(
          "group flex h-full w-full flex-col items-center rounded-card bg-white px-2 py-4 text-center shadow-card ring-1 transition-all duration-200 hover:-translate-y-1 hover:shadow-card-hover focus-visible:outline-2 focus-visible:outline-brand-500",
          active ? tt.cardActive : "ring-slate-100"
        );
        return (
          <li key={tile.id} className={layout === "grid" ? "" : "w-29 shrink-0 snap-start sm:w-auto"}>
            {hrefFor ? (
              <a href={hrefFor(tile)} className={cls} aria-current={active ? "true" : undefined}>
                {inner}
              </a>
            ) : (
              <button type="button" onClick={() => onClick?.(tile)} className={cls} aria-pressed={active}>
                {inner}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default ServiceBlogs;
