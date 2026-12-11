// SideTabFilters — ตัวกรองหน้า catalog (จอใหญ่ = แถบข้างติดหน้าจอ · มือถือ = ลิ้นชักเลื่อนขึ้นจากด้านล่าง) — 2026-10-12
// props:
//   filters  — ตัวกรองปัจจุบัน {q, group, category, province, min, max, rating, tier}
//   onApply(filters) — กด "แสดงผล" / "ล้างทั้งหมด"
//   groupIds — (ไม่บังคับ) จำกัดหมวดหมู่ที่แสดง เช่นหน้า "สุขภาพ"
//   mobileOpen / onMobileOpenChange(bool) — ควบคุมลิ้นชักบนมือถือ (ปุ่มเปิดอยู่ที่แถบเครื่องมือของรายการ)
// หมวดหมู่บริการมาจากรายการคงที่ (types/group.js) เสมอ · หมวดย่อย/จังหวัด จาก envyz/api
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, SlidersHorizontal, X, Star } from "lucide-react";
import { Button, cx, fieldClass } from "@/components/ui";
import {
  useCatalogRefs,
  localizedName,
} from "@/components/feature/service/catalogShared";
import { useServiceGroups } from "@/components/feature/service/catalogGroups";

const RATINGS = [5, 4, 3];
const PRICE_MIN = 0;
const PRICE_MAX = 50000;
const PRICE_STEP = 100;
const TIERS = [
  { value: "gold", th: "ทอง", en: "Gold" },
  { value: "silver", th: "เงิน", en: "Silver" },
  { value: "bronze", th: "ทองแดง", en: "Bronze" },
];

const Section = ({ title, open, onToggle, children }) => (
  <div className="border-b border-slate-100 py-3 last:border-b-0">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className="flex w-full items-center justify-between rounded-xl py-1.5 text-left text-sm font-semibold text-ink-900"
    >
      {title}
      <ChevronDown
        className={cx(
          "h-4 w-4 text-ink-500 transition-transform",
          open && "rotate-180",
        )}
      />
    </button>
    {open && <div className="mt-2">{children}</div>}
  </div>
);

const Option = ({ name, checked, onChange, children, count }) => (
  <label
    className={cx(
      "flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm transition-colors",
      checked ? "bg-brand-50 text-brand-800" : "text-ink-700 hover:bg-slate-50",
    )}
  >
    <input
      type="radio"
      name={name}
      checked={checked}
      onChange={onChange}
      className="h-4 w-4 accent-brand-500"
    />
    <span className="flex-1">{children}</span>
    {count > 0 && <span className="text-xs text-ink-500">{count}</span>}
  </label>
);

const SideTabFilters = ({
  filters = {},
  onApply,
  groupIds,
  hideGroup = false,
  mobileOnly = false,
  mobileOpen = false,
  onMobileOpenChange,
}) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { categories, provinces, loading } = useCatalogRefs();
  const groupsAll = useServiceGroups(lang);
  const [draft, setDraft] = useState(filters);
  const [open, setOpen] = useState({
    group: false,
    category: false,
    province: false,
    price: false,
    rating: false,
    tier: false,
  });
  const [sheetMounted, setSheetMounted] = useState(mobileOpen);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const sheetPanelRef = useRef(null);
  const dragStartRef = useRef({ y: 0, time: 0 });

  useEffect(() => {
    setDraft(filters);
  }, [JSON.stringify(filters)]);

  // แอนิเมชันสไลด์ขึ้นจากด้านล่าง: แยก mount ออกจาก trigger เพื่อให้ DOM วาดสถานะ translate-y-full ก่อนทุกครั้ง (ไม่ข้าม transition ตอนกดครั้งแรก)
  useEffect(() => {
    if (mobileOpen) {
      setDragY(0);
      setDragging(false);
      setSheetMounted(true);
      return;
    }
    setSheetVisible(false);
    const timer = window.setTimeout(() => {
      setSheetMounted(false);
      setDragY(0);
      setDragging(false);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [mobileOpen]);

  useEffect(() => {
    if (!sheetMounted || !mobileOpen) return;
    sheetPanelRef.current?.getBoundingClientRect();
    const raf = window.requestAnimationFrame(() => setSheetVisible(true));
    return () => window.cancelAnimationFrame(raf);
  }, [sheetMounted, mobileOpen]);

  // ล็อกการเลื่อนพื้นหลังแบบสมบูรณ์บนมือถือ (iOS/Android) ป้องกันหน้าหลังขยับตอนปัดใน Bottom Sheet
  useEffect(() => {
    if (!sheetMounted) return;
    const scrollY = window.scrollY;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyLeft = body.style.left;
    const prevBodyRight = body.style.right;
    const prevBodyWidth = body.style.width;

    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";

    const onKeyDown = (e) => {
      if (e.key === "Escape") onMobileOpenChange?.(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      html.style.overflow = prevHtmlOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overflow = prevBodyOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.left = prevBodyLeft;
      body.style.right = prevBodyRight;
      body.style.width = prevBodyWidth;
      window.scrollTo(0, scrollY);
    };
  }, [sheetMounted, onMobileOpenChange]);

  const groups = groupIds?.length
    ? groupsAll.all.filter((g) => groupIds.includes(g.id))
    : groupsAll.all;
  const set = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }));
  const toggle = (key) => setOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  const close = () => onMobileOpenChange?.(false);

  const onDragStart = (e) => {
    if (e.target?.closest?.("button")) return;
    const y = e.touches?.[0]?.clientY;
    if (y == null) return;
    dragStartRef.current = { y, time: Date.now() };
    setDragging(true);
  };

  const onDragMove = (e) => {
    if (!dragging) return;
    const y = e.touches?.[0]?.clientY;
    if (y == null) return;
    const dy = y - dragStartRef.current.y;
    setDragY(Math.max(0, dy));
  };

  const onDragEnd = () => {
    if (!dragging) return;
    const elapsed = Math.max(1, Date.now() - dragStartRef.current.time);
    const velocity = dragY / elapsed;
    setDragging(false);
    setDragY(0);
    if (dragY > 90 || (dragY > 40 && velocity > 0.5)) {
      setSheetVisible(false);
      close();
    }
  };

  const apply = (e) => {
    e?.preventDefault?.();
    close();
    const next = { ...draft, page: 1 };
    if (
      next.min != null &&
      next.max != null &&
      Number(next.min) > Number(next.max)
    ) {
      [next.min, next.max] = [next.max, next.min];
    }
    onApply?.(next);
  };
  const clearFilters = () => {
    setDraft({});
    close();
    onApply?.({ page: 1 });
  };

  const allLabel = t("catalog_all", "ทั้งหมด");
  const radioList = (field, options) => (
    <div className="max-h-72 space-y-0.5 overflow-y-auto overscroll-contain pr-1">
      {[{ value: undefined, label: allLabel }, ...options].map((opt) => (
        <Option
          key={String(opt.value ?? "all")}
          name={`f-${field}`}
          checked={(draft[field] ?? undefined) === opt.value}
          onChange={() => set(field, opt.value)}
          count={opt.count}
        >
          {opt.label}
        </Option>
      ))}
    </div>
  );

  const TYPE_OPTIONS = [
    [undefined, "catalog_typeAll", "ทั้งหมด"],
    [1, "catalog_typeCheckup", "ตรวจ"],
    [2, "catalog_typeCourse", "คอร์ส"],
    [3, "catalog_typeProduct", "สินค้า"],
  ];

  const body = (
    <form onSubmit={apply} className="flex h-full flex-col">
      <div className="flex-1">
        {/* มือถือ (< sm): รวมตัวกรองประเภท (ทั้งหมด/ตรวจ/คอร์ส/สินค้า) ไว้ใน Bottom Sheet แทนแถบซ้อนด้านนอก */}
        <div className="border-b border-slate-100 py-3 sm:hidden">
          <p className="mb-2 text-sm font-semibold text-ink-900">
            {t("catalog_type", "ประเภท")}
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("catalog_type", "ประเภท")}>
            {TYPE_OPTIONS.map(([value, key, fallback]) => {
              const active =
                value === undefined
                  ? draft.type == null
                  : Number(draft.type) === Number(value);
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => set("type", value)}
                  className={cx(
                    "inline-flex h-9 items-center rounded-full px-3.5 text-sm transition",
                    active
                      ? "bg-brand-500 font-medium text-white shadow-xs"
                      : "bg-brand-50 text-brand-800 hover:bg-brand-100",
                  )}
                >
                  {t(key, fallback)}
                </button>
              );
            })}
          </div>
        </div>

        <div className={hideGroup ? "sm:hidden" : undefined}>
          <Section
            title={t("catalog_group", "หมวดหมู่บริการ")}
            open={open.group}
            onToggle={() => toggle("group")}
          >
            {radioList(
              "group",
              groups.map((g) => ({
                value: g.id,
                label: (
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <span className="truncate">{g.name}</span>
                    {g.image && (
                      <img
                        src={g.image}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        className="h-4.5 w-4.5 shrink-0 object-contain"
                      />
                    )}
                  </span>
                ),
                count: g.count,
              })),
            )}
          </Section>
        </div>

        {categories.length > 0 && (
          <Section
            title={t("catalog_category", "ประเภทบริการ")}
            open={open.category}
            onToggle={() => toggle("category")}
          >
            {radioList(
              "category",
              categories.map((c) => ({
                value: c.category_id,
                label: localizedName(lang, c.category_name, c.category_name_en),
                count: c.service_count,
              })),
            )}
          </Section>
        )}

        {(provinces.length > 0 || loading) && (
          <Section
            title={t("catalog_province", "จังหวัด")}
            open={open.province}
            onToggle={() => toggle("province")}
          >
            {loading ? (
              <p className="px-2 py-2 text-sm text-ink-500">
                {t("catalog_loading", "กำลังโหลด...")}
              </p>
            ) : (
              radioList(
                "province",
                provinces.map((p) => ({
                  value: p.province,
                  label: p.province,
                  count: p.service_count,
                })),
              )
            )}
          </Section>
        )}

        <Section
          title={t("catalog_priceRange", "ช่วงราคา (บาท)")}
          open={open.price}
          onToggle={() => toggle("price")}
        >
          {(() => {
            const rawMin = draft.min != null ? Number(draft.min) : PRICE_MIN;
            const rawMax = draft.max != null ? Number(draft.max) : PRICE_MAX;
            const sliderMin = Math.max(
              PRICE_MIN,
              Math.min(Number.isFinite(rawMin) ? rawMin : PRICE_MIN, PRICE_MAX),
            );
            const sliderMax = Math.max(
              PRICE_MIN,
              Math.min(Number.isFinite(rawMax) ? rawMax : PRICE_MAX, PRICE_MAX),
            );
            const lo = Math.min(sliderMin, sliderMax);
            const hi = Math.max(sliderMin, sliderMax);
            const leftPct = ((lo - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 100;
            const rightPct =
              100 - ((hi - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 100;
            return (
              <div className="space-y-3">
                <div className="px-0.5 pt-1.5">
                  <div className="relative flex h-5 items-center">
                    <div className="h-1.5 w-full rounded-full bg-slate-200" />
                    <div
                      className="pointer-events-none absolute h-1.5 rounded-full bg-brand-500"
                      style={{ left: `${leftPct}%`, right: `${rightPct}%` }}
                    />
                    <input
                      type="range"
                      min={PRICE_MIN}
                      max={PRICE_MAX}
                      step={PRICE_STEP}
                      value={lo}
                      aria-label={t("catalog_priceMin", "ต่ำสุด")}
                      onChange={(e) => {
                        const v = Math.min(Number(e.target.value), hi);
                        set("min", v <= PRICE_MIN ? undefined : v);
                      }}
                      className={cx(
                        "range-thumb absolute inset-0 h-5 w-full",
                        lo >= PRICE_MAX - PRICE_STEP ? "z-20" : "z-10",
                      )}
                    />
                    <input
                      type="range"
                      min={PRICE_MIN}
                      max={PRICE_MAX}
                      step={PRICE_STEP}
                      value={hi}
                      aria-label={t("catalog_priceMax", "สูงสุด")}
                      onChange={(e) => {
                        const v = Math.max(Number(e.target.value), lo);
                        set("max", v >= PRICE_MAX ? undefined : v);
                      }}
                      className="range-thumb absolute inset-0 z-10 h-5 w-full"
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] tabular-nums text-ink-500">
                    <span>฿{PRICE_MIN.toLocaleString("th-TH")}</span>
                    <span>฿{PRICE_MAX.toLocaleString("th-TH")}+</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    placeholder={t("catalog_priceMin", "ต่ำสุด")}
                    value={draft.min ?? ""}
                    onChange={(e) =>
                      set(
                        "min",
                        e.target.value !== ""
                          ? Math.max(0, Number(e.target.value))
                          : undefined,
                      )
                    }
                    className={fieldClass({
                      size: "compact",
                      className:
                        "tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                    })}
                  />
                  <span className="text-ink-500">–</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    placeholder={t("catalog_priceMax", "สูงสุด")}
                    value={draft.max ?? ""}
                    onChange={(e) =>
                      set(
                        "max",
                        e.target.value !== ""
                          ? Math.max(0, Number(e.target.value))
                          : undefined,
                      )
                    }
                    className={fieldClass({
                      size: "compact",
                      className:
                        "tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                    })}
                  />
                </div>
              </div>
            );
          })()}
        </Section>

        <Section
          title={t("catalog_rating", "คะแนนรีวิว")}
          open={open.rating}
          onToggle={() => toggle("rating")}
        >
          {radioList(
            "rating",
            RATINGS.map((r) => ({
              value: r,
              label: (
                <span className="inline-flex items-center gap-1">
                  <Star
                    className="h-4 w-4 fill-amber-400 text-amber-400"
                    aria-hidden="true"
                  />
                  {r === 5
                    ? "5"
                    : t("catalog_ratingUp", "{{n}} ขึ้นไป", { n: r })}
                </span>
              ),
            })),
          )}
        </Section>

        <Section
          title={t("catalog_tier", "ระดับคลินิก")}
          open={open.tier}
          onToggle={() => toggle("tier")}
        >
          {radioList(
            "tier",
            TIERS.map((x) => ({
              value: x.value,
              label: t(`catalog_tier_${x.value}`, x.th),
            })),
          )}
        </Section>
      </div>

      <div className="sticky bottom-0 mt-3 flex gap-2 bg-white pt-3">
        <Button variant="outline" className="flex-1" onClick={clearFilters}>
          {t("catalog_clearAll", "ล้างทั้งหมด")}
        </Button>
        <Button type="submit" className="flex-1">
          {t("catalog_showResults", "แสดงผล")}
        </Button>
      </div>
    </form>
  );

  return (
    <>
      {sheetMounted && (
        <div
          className="fixed inset-0 z-60 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t("catalog_filters", "ตัวกรอง")}
        >
          <div
            className={cx(
              "absolute inset-0 touch-none bg-ink-900/45 backdrop-blur-[1px] transition-opacity duration-250 ease-out",
              sheetVisible ? "opacity-100" : "opacity-0",
            )}
            onClick={close}
            aria-hidden="true"
          />
          <div
            ref={sheetPanelRef}
            style={dragging || dragY !== 0 ? { transform: `translateY(${dragY}px)` } : undefined}
            className={cx(
              "absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-3xl bg-white px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2.5 shadow-2xl will-change-transform",
              dragging ? "transition-none" : "transition-transform duration-300 ease-out",
              !dragging && dragY === 0 && (sheetVisible ? "translate-y-0" : "translate-y-full"),
            )}
          >
            <div
              className="shrink-0 touch-none select-none"
              onTouchStart={onDragStart}
              onTouchMove={onDragMove}
              onTouchEnd={onDragEnd}
              onTouchCancel={onDragEnd}
            >
              <div className="mx-auto mb-2 h-1.5 w-11 rounded-full bg-slate-300" aria-hidden="true" />
              <div className="mb-2 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-semibold text-ink-900">
                  <SlidersHorizontal className="h-4 w-4 text-brand-600" />
                  {t("catalog_filters", "ตัวกรอง")}
                </h2>
                <button
                  type="button"
                  onClick={close}
                  aria-label={t("catalog_close", "ปิด")}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-ink-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y">{body}</div>
          </div>
        </div>
      )}

      {!mobileOnly && (
        <aside className="hidden w-72 shrink-0 lg:block">
          <div className="card sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto p-4">
            <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-ink-900">
              <SlidersHorizontal className="h-4 w-4 text-brand-600" />
              {t("catalog_filters", "ตัวกรอง")}
            </h2>
            {body}
          </div>
        </aside>
      )}
    </>
  );
};

export default SideTabFilters;
