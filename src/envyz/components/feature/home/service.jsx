// service.jsx — รวมหมวดหมู่บริการยอดนิยมไว้ใน Section เดียวแบบสลับแท็บ (แทนการซ้อน 3 แถวที่มีอย่างละ 1 การ์ด)
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import api from "@/lib/api";
import { Button, Container, Section, SectionHeader, cx } from "@/components/ui";
import ProductCard from "@/components/common/Ui/productCard";
import { ProductCardSkeleton } from "@/components/common/Ui/productCardSkeleton";
import { CAROUSEL_LIST, CAROUSEL_PRODUCT_ITEM, useCarouselScroll, CarouselArrows } from "@/components/common/Ui/carouselControls";
import { catalogToService, localizedName } from "@/components/feature/service/catalogShared";

const MAX_TABS = 6;
const LIST = CAROUSEL_LIST;
const ITEM = CAROUSEL_PRODUCT_ITEM;

const Service = () => {
  const { t, i18n } = useTranslation();
  const [categories, setCategories] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [cache, setCache] = useState({});
  const [loadingItems, setLoadingItems] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    let alive = true;
    api
      .listCategories()
      .then((rows) => {
        if (!alive) return;
        const list = (rows || [])
          .filter((c) => c.service_count == null || c.service_count > 0)
          .sort((a, b) => (b.service_count || 0) - (a.service_count || 0))
          .slice(0, MAX_TABS);
        setCategories(list);
        if (list.length > 0) setActiveId(list[0].category_id);
      })
      .catch(() => alive && setCategories([]));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  }, [activeId]);

  useEffect(() => {
    if (!activeId || cache[activeId]) return;
    let alive = true;
    setLoadingItems(true);
    api
      .browseServices({ category_id: activeId, per_page: 12 })
      .then((data) => {
        if (!alive) return;
        const rows = (data?.result_data || []).map(catalogToService);
        setCache((prev) => ({ ...prev, [activeId]: rows }));
      })
      .catch(() => alive && setCache((prev) => ({ ...prev, [activeId]: [] })))
      .finally(() => alive && setLoadingItems(false));
    return () => {
      alive = false;
    };
  }, [activeId, cache]);

  const activeCat = categories?.find((c) => c.category_id === activeId) || categories?.[0];
  const items = activeId ? cache[activeId] || [] : [];
  const isFetching = loadingItems && !cache[activeId];
  const { canPrev, canNext, scrollBy } = useCarouselScroll(listRef, `${activeId}-${isFetching}-${items.length}`);

  if (!categories?.length) return null;

  return (
    <Section className="border-y border-slate-100 bg-white">
      <Container>
        <SectionHeader
          eyebrow={t("home_catSectionEyebrow", "หมวดยอดนิยม")}
          title={t("home_catTabTitle", "เลือกดูตามประเภทบริการยอดนิยม")}
          subtitle={t("home_catTabSub", "สลับดูคอร์สและบริการยอดนิยมในแต่ละหมวดได้ทันที")}
          action={
            activeCat ? (
              <div className="flex items-center gap-2">
                <CarouselArrows
                  className="hidden lg:inline-flex"
                  canPrev={canPrev}
                  canNext={canNext}
                  onPrev={() => scrollBy(-1)}
                  onNext={() => scrollBy(1)}
                />
                <Button href={`/service?category=${activeCat.category_id}`} variant="secondary" size="sm">
                  {t("home_viewAll", "ดูทั้งหมด")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            ) : null
          }
        />

        <div
          role="tablist"
          aria-label={t("home_catSectionEyebrow", "หมวดยอดนิยม")}
          className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar"
        >
          {categories.map((c) => {
            const active = c.category_id === activeId;
            return (
              <button
                key={c.category_id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveId(c.category_id)}
                className={cx(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors sm:h-10 sm:gap-2 sm:px-4 sm:text-sm",
                  active
                    ? "bg-brand-500 text-white shadow-sm shadow-brand-500/25"
                    : "border border-slate-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-700"
                )}
              >
                <span>{localizedName(i18n.language, c.category_name, c.category_name_en)}</span>
                {c.service_count > 0 ? (
                  <span className={cx("rounded-full px-1.5 text-xs tabular-nums", active ? "bg-white/25" : "bg-slate-100 text-ink-500")}>
                    {c.service_count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {isFetching ? (
          <ul className={LIST} aria-busy="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <li key={i} className={ITEM}>
                <ProductCardSkeleton />
              </li>
            ))}
          </ul>
        ) : items.length > 0 ? (
          <ul ref={listRef} className={LIST}>
            {items.map((service) => (
              <li key={service.id} className={ITEM}>
                <ProductCard service={service} />
              </li>
            ))}
          </ul>
        ) : null}
      </Container>
    </Section>
  );
};

export default Service;
