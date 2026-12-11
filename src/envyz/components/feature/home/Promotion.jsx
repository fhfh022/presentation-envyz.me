// Promotion.jsx — โซน "โปรโมชันและดีลพิเศษ" บนหน้าแรก (เข้าชุดกับหน้า /promotion ใหม่)
// กรองดูตามงบประมาณได้ทันที (ไม่เกิน ฿500 / ฿1,500 / ฿3,000) และเรียงจากราคาเริ่มต้นต่ำสุด (หรือลดราคาสูงสุดเมื่อ API ส่งส่วนลดมา)
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Percent, Store, Tag } from "lucide-react";
import api from "@/lib/api";
import { Button, Container, EmptyState, Section, SectionHeader, cx } from "@/components/ui";
import ProductCard from "@/components/common/Ui/productCard";
import { ProductCardSkeleton } from "@/components/common/Ui/productCardSkeleton";
import { CAROUSEL_LIST, CAROUSEL_PRODUCT_ITEM, useCarouselScroll, CarouselArrows } from "@/components/common/Ui/carouselControls";
import { catalogToService } from "@/components/feature/service/catalogShared";

const LIST = CAROUSEL_LIST;
const ITEM = CAROUSEL_PRODUCT_ITEM;

const BUDGET_TABS = [
  { id: "all", key: "promo_budget_all", fallback: "ดีลทั้งหมด" },
  { id: "under500", key: "promo_budget_500", fallback: "ไม่เกิน ฿500", max: 500 },
  { id: "under1500", key: "promo_budget_1500", fallback: "ไม่เกิน ฿1,500", max: 1500 },
  { id: "under3000", key: "promo_budget_3000", fallback: "ไม่เกิน ฿3,000", max: 3000 },
];

const isDiscounted = (s) =>
  Boolean(s && ((Number(s.originalPrice) > Number(s.price) && Number(s.price) > 0) || Number(s.discountPercent) > 0));

const Promotion = () => {
  const { t } = useTranslation();
  const [budget, setBudget] = useState("all");
  const [onlyDiscount, setOnlyDiscount] = useState(false);
  const [state, setState] = useState({ items: [], loading: true });
  const [inView, setInView] = useState(false);
  const listRef = useRef(null);
  const pausedRef = useRef(false);
  const resumeTimerRef = useRef(null);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    api
      .browseServices({ sort: "price_asc", per_page: 24 })
      .then((data) => {
        if (!alive) return;
        const rows = (data?.result_data || []).map(catalogToService);
        setState({ items: rows, loading: false });
      })
      .catch(() => alive && setState({ items: [], loading: false }));
    return () => {
      alive = false;
    };
  }, []);

  const discountedCount = useMemo(() => state.items.filter(isDiscounted).length, [state.items]);
  const activeTab = BUDGET_TABS.find((b) => b.id === budget) || BUDGET_TABS[0];

  const visible = useMemo(() => {
    return state.items
      .filter((s) => {
        if (onlyDiscount && !isDiscounted(s)) return false;
        if (activeTab.max != null && Number(s.price) > activeTab.max) return false;
        return true;
      })
      .slice(0, 12);
  }, [state.items, onlyDiscount, activeTab.max]);

  const catalogEmpty = !state.loading && state.items.length === 0;
  const { canPrev, canNext, scrollBy } = useCarouselScroll(listRef, `${state.loading}-${visible.length}-${budget}-${onlyDiscount}`);

  // เริ่ม auto-slide เฉพาะตอนเลื่อนมาเห็นในหน้าจอ
  useEffect(() => {
    const el = listRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => setInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible.length]);

  // รีเซ็ตตำแหน่งเลื่อนเมื่อสลับแท็บงบประมาณ
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTo({ left: 0, behavior: "smooth" });
  }, [budget, onlyDiscount]);

  // Auto-slide ช้าๆ บน < lg (ทุก 4.5 วินาที) · หยุดเมื่อแตะ/ชี้เมาส์ และเคารพ prefers-reduced-motion
  useEffect(() => {
    if (!inView || state.loading || visible.length <= 2) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      if (pausedRef.current || window.innerWidth >= 1024) return;
      const el = listRef.current;
      if (!el || el.scrollWidth <= el.clientWidth + 8) return;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
      if (atEnd) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        const firstCard = el.firstElementChild;
        const step = firstCard ? firstCard.getBoundingClientRect().width + 12 : el.clientWidth * 0.5;
        el.scrollBy({ left: step, behavior: "smooth" });
      }
    }, 4500);

    return () => window.clearInterval(timer);
  }, [inView, state.loading, visible.length]);

  useEffect(() => () => window.clearTimeout(resumeTimerRef.current), []);

  const pauseSlide = () => {
    pausedRef.current = true;
    window.clearTimeout(resumeTimerRef.current);
  };
  const resumeSlideLater = () => {
    window.clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = window.setTimeout(() => {
      pausedRef.current = false;
    }, 5000);
  };

  return (
    <Section>
      <Container>
        <SectionHeader
          eyebrow={t("Promotion", "โปรโมชัน")}
          title={t("promo_page_title", "โปรโมชันและดีลพิเศษ")}
          subtitle={t("promo_value_hint", "เรียงจากราคาเริ่มต้นคุ้มค่าที่สุด เพื่อให้เปรียบเทียบและเลือกจองได้ง่าย")}
          action={
            !catalogEmpty ? (
              <div className="flex items-center gap-2">
                <CarouselArrows
                  className="hidden lg:inline-flex"
                  canPrev={canPrev}
                  canNext={canNext}
                  onPrev={() => scrollBy(-1)}
                  onNext={() => scrollBy(1)}
                />
                <Button href="/promotion" variant="secondary" size="sm">
                  <Tag className="h-4 w-4 text-coral-500" aria-hidden="true" />
                  {t("home_viewAll", "ดูทั้งหมด")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            ) : null
          }
        />

        {!state.loading && !catalogEmpty ? (
          <div className="-mx-1 mb-5 flex items-center gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
            {discountedCount > 0 ? (
              <button
                type="button"
                aria-pressed={onlyDiscount}
                onClick={() => setOnlyDiscount((v) => !v)}
                className={cx(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors",
                  onlyDiscount
                    ? "bg-coral-500 text-white shadow-sm"
                    : "border border-coral-500/30 bg-red-50/70 text-coral-500 hover:bg-red-50"
                )}
              >
                <Percent className="h-3.5 w-3.5" aria-hidden="true" />
                {t("promo_only_discounted", "เฉพาะลดราคา")}
                <span className={cx("rounded-full px-1.5 text-xs tabular-nums", onlyDiscount ? "bg-white/25" : "bg-white")}>
                  {discountedCount}
                </span>
              </button>
            ) : null}
            {BUDGET_TABS.map((b) => {
              const active = budget === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setBudget(b.id)}
                  className={cx(
                    "inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-brand-500 text-white shadow-sm shadow-brand-500/25"
                      : "border border-slate-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-700"
                  )}
                >
                  {t(b.key, b.fallback)}
                </button>
              );
            })}
          </div>
        ) : null}

        {state.loading ? (
          <ul className={LIST} aria-busy="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <li key={i} className={ITEM}>
                <ProductCardSkeleton />
              </li>
            ))}
          </ul>
        ) : catalogEmpty ? (
          <EmptyState
            icon={Store}
            title={t("catalog_comingSoon", "คลินิกกำลังทยอยเปิดบริการ")}
            description={t("home_recEmpty", "บริการจากคลินิกที่เข้าร่วมจะแสดงที่นี่เร็ว ๆ นี้ ระหว่างนี้เลือกดูตามหมวดหมู่ด้านบนได้เลย")}
            action={
              <Button variant="secondary" href="/service">
                {t("catalog_browseServices", "ดูบริการทั้งหมด")}
              </Button>
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Tag}
            title={t("catalog_noResults", "ไม่พบบริการที่ตรงกับเงื่อนไข")}
            description={t("promo_empty_hint", "ลองเปลี่ยนช่วงงบประมาณหรือล้างตัวกรอง เพื่อดูดีลทั้งหมด")}
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setBudget("all");
                  setOnlyDiscount(false);
                }}
              >
                {t("catalog_clearAll", "ล้างทั้งหมด")}
              </Button>
            }
          />
        ) : (
          <ul
            ref={listRef}
            className={LIST}
            onTouchStart={pauseSlide}
            onTouchEnd={resumeSlideLater}
            onPointerDown={pauseSlide}
            onMouseEnter={pauseSlide}
            onMouseLeave={resumeSlideLater}
            onFocusCapture={pauseSlide}
            onBlurCapture={resumeSlideLater}
          >
            {visible.map((service) => (
              <li key={service.id} className={ITEM}>
                <ProductCard service={service} />
              </li>
            ))}
          </ul>
        )}
      </Container>
    </Section>
  );
};

export default Promotion;
