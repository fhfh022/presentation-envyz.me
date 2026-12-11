import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, BadgeCheck, Camera, ChevronRight, MessageSquareHeart, PenLine, ShieldCheck, Sparkles, Star, Store } from "lucide-react";
import { Container, Button, SelectField, Skeleton, cx } from "@/components/ui";
import ReviewCard from "./reviewCard";
import Pagination from "@/components/common/Ui/pagination";
import NoProductsFound from "@/components/common/Ui/noProductsFound";
import { getTopReviewedServices, loadLatestReviews } from "./latestReviews";
import { getMockReviewEnrichment } from "@/lib/qaMock";

const PER_PAGE = 12;
const STAR_FILTERS = [
  { id: "all", label: "ทั้งหมด" },
  { id: "5", label: "5 ดาว" },
  { id: "4", label: "4 ดาว" },
  { id: "3", label: "3 ดาว" },
  { id: "low", label: "1–2 ดาว" },
];

// หน้า /review — Review Landing Page พร้อม Filter ตามดาว / เฉพาะมีรูป / เรียงลำดับ
const ReviewComponent = () => {
  const { t } = useTranslation();
  const [currentPage, setCurrentPage] = useState(1);
  const [starFilter, setStarFilter] = useState("all");
  const [onlyPhoto, setOnlyPhoto] = useState(false);
  const [sortBy, setSortBy] = useState("latest");
  const [state, setState] = useState({
    items: [],
    total: 0,
    loading: true,
    error: "",
  });
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    loadLatestReviews({ page: 1, perPage: 100 })
      .then(({ items, total }) => alive && setState({ items, total, loading: false, error: "" }))
      .catch((err) =>
        alive &&
        setState({
          items: [],
          total: 0,
          loading: false,
          error: err?.message || "",
        })
      );
    return () => {
      alive = false;
    };
  }, [reload]);

  const filteredItems = useMemo(() => {
    let list = [...state.items];
    if (starFilter === "5" || starFilter === "4" || starFilter === "3") {
      const target = Number(starFilter);
      list = list.filter((r) => Math.round(Number(r.rating || 0)) === target);
    } else if (starFilter === "low") {
      list = list.filter((r) => Math.round(Number(r.rating || 0)) <= 2);
    }
    if (onlyPhoto) {
      list = list.filter((r) => {
        const hasReal = Array.isArray(r.photos) && r.photos.length > 0;
        const mock = getMockReviewEnrichment(r);
        return hasReal || Boolean(mock?.photos?.length);
      });
    }
    if (sortBy === "highest") list.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    else if (sortBy === "lowest") list.sort((a, b) => Number(a.rating || 0) - Number(b.rating || 0));
    return list;
  }, [state.items, starFilter, onlyPhoto, sortBy]);

  const topServices = useMemo(() => getTopReviewedServices(state.items, 4), [state.items]);
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PER_PAGE;
  const visibleItems = filteredItems.slice(startIndex, startIndex + PER_PAGE);
  const title = t("catalog_reviewsTitle", "รีวิวจากผู้ใช้บริการจริง");

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      document.getElementById("review-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <Container className="py-3.5 sm:py-8">
      {/* Breadcrumb */}
      <nav aria-label={t("breadcrumb_label", "เส้นทางนำทาง")} className="mb-4 hidden text-sm text-ink-500 sm:block">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <a href="/" className="hover:text-brand-600">
              {t("catalog_home", "หน้าแรก")}
            </a>
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true">/</span>
            <span className="text-ink-700">{t("catalog_reviews", "รีวิว")}</span>
          </li>
        </ol>
      </nav>

      {/* ส่วนที่ 1: Topic Header โทน Brand Teal สดใสสว่างตา */}
      <section className="relative mb-4 overflow-hidden rounded-card bg-linear-to-r from-brand-500 to-brand-400 px-4 py-3.5 text-white shadow-[var(--shadow-card)] sm:mb-7 sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-44 w-44 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-2 sm:gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 max-w-2xl space-y-1.5 sm:space-y-2.5">
            <span className="hidden items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-medium text-white ring-1 ring-inset ring-white/30 backdrop-blur-xs sm:inline-flex">
              <Sparkles className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
              {t("catalog_reviews", "รีวิว")}
            </span>
            <div className="flex items-center justify-between gap-2.5 sm:block">
              <h1 className="truncate text-lg font-semibold tracking-tight text-white sm:text-3xl">{title}</h1>
              <Button
                variant="secondary"
                size="sm"
                href="/profile/myreview"
                className="shrink-0 border-white/60 bg-white px-3 text-xs text-brand-700 hover:bg-brand-50 sm:hidden"
              >
                <PenLine className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                {t("review_write_btn", "เขียนรีวิว")}
              </Button>
            </div>
            <p className="line-clamp-2 text-xs leading-relaxed text-white/90 sm:line-clamp-none sm:text-base">
              {t("catalog_reviewsSub", "ประสบการณ์จริงจากผู้ที่จองและเข้ารับบริการกับคลินิกบน envyz.me")}
            </p>
          </div>

          <div className="hidden flex-wrap gap-2 sm:flex lg:justify-end">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-brand-700 shadow-xs">
              <BadgeCheck className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              {t("review_verified_badge", "ใช้บริการจริง")}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-brand-700 shadow-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              {t("promo_perk_price_title", "ราคาโปร่งใส จองออนไลน์ได้ทันที")}
            </span>
          </div>
        </div>
      </section>

      {/* ส่วนที่ 2: บริการยอดนิยมจากรีวิว */}
      {!state.loading && !state.error && topServices.length > 0 && (
        <section className="mb-5 sm:mb-8" aria-labelledby="popular-reviewed-heading">
          <div className="mb-2.5 flex items-center justify-between gap-3 sm:mb-3.5 sm:items-end">
            <h2 id="popular-reviewed-heading" className="text-base font-semibold text-ink-900 sm:text-xl">
              {t("review_popular_services", "บริการยอดนิยมจากรีวิว")}
            </h2>
            <a
              href="/service"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-brand-700 transition-colors hover:text-brand-800 sm:text-sm"
            >
              {t("catalog_browseServices", "ดูบริการทั้งหมด")}
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="no-scrollbar relative -mx-4 flex flex-nowrap gap-2.5 overflow-x-auto px-4 pb-1.5 scroll-px-4 snap-x snap-mandatory sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
            {topServices.map((svc) => {
              const href = svc.serviceId
                ? `/productdetail/${svc.serviceId}`
                : `/service?q=${encodeURIComponent(svc.serviceName)}`;
              return (
                <a
                  key={svc.key}
                  href={href}
                  className="group card card-hover flex w-[248px] shrink-0 snap-start items-center gap-3 p-3 sm:w-auto sm:p-3.5"
                >
                  {svc.serviceImage ? (
                    <img
                      src={svc.serviceImage}
                      alt=""
                      loading="lazy"
                      className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-1 ring-ink-900/5"
                    />
                  ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                      <Sparkles className="h-5 w-5" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-semibold text-ink-900 transition-colors group-hover:text-brand-700">
                      {svc.serviceName}
                    </p>
                    {svc.shopName && (
                      <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-500">
                        <Store className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{svc.shopName}</span>
                      </p>
                    )}
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                      <span className="font-semibold tabular-nums text-ink-900">{svc.avgRating.toFixed(1)}</span>
                      <span className="text-ink-300" aria-hidden="true">·</span>
                      <span className="tabular-nums text-ink-500">
                        {t("review_count_short", "{{count}} รีวิว", { count: svc.count })}
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600"
                    aria-hidden="true"
                  />
                </a>
              );
            })}
          </div>
        </section>
      )}

      {/* ส่วนที่ 3: แกลเลอรีรีวิวล่าสุด พร้อมแถบกรองตามดาว / มีรูป */}
      <section id="review-section" className="scroll-mt-28" aria-labelledby="latest-reviews-heading">
        {!state.loading && !state.error && state.items.length > 0 && (
          <div className="mb-4 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="latest-reviews-heading" className="text-base font-semibold text-ink-900 sm:text-xl">
                {t("review_latest_heading", "รีวิวล่าสุดจากผู้ใช้บริการ")}
              </h2>
              <span className="shrink-0 text-xs tabular-nums text-ink-500 sm:text-sm">
                {t("review_count_short", "{{count}} รีวิว", { count: filteredItems.length })}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-2xs">
              <div className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto">
                {STAR_FILTERS.map((sf) => {
                  const active = starFilter === sf.id;
                  return (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => {
                        setStarFilter(sf.id);
                        setCurrentPage(1);
                      }}
                      className={cx(
                        "inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-medium transition",
                        active ? "bg-brand-500 text-white shadow-xs" : "bg-surface text-ink-700 hover:bg-brand-50 hover:text-brand-700"
                      )}
                    >
                      {sf.id !== "all" && <Star className={cx("h-3 w-3", active ? "fill-white text-white" : "fill-amber-400 text-amber-400")} />}
                      {sf.label}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    setOnlyPhoto((v) => !v);
                    setCurrentPage(1);
                  }}
                  aria-pressed={onlyPhoto}
                  className={cx(
                    "inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-medium transition",
                    onlyPhoto
                      ? "border-brand-500 bg-brand-50 text-brand-700"
                      : "border-slate-200 bg-white text-ink-700 hover:border-brand-300"
                  )}
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("review_onlyPhotos", "มีรูปภาพ")}
                </button>
              </div>

              <SelectField
                pill
                size="compact"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label={t("catalog_sort", "เรียงตาม")}
              >
                <option value="latest">{t("catalog_sortLatest", "ล่าสุด")}</option>
                <option value="highest">{t("review_sortHighest", "คะแนนสูงสุด")}</option>
                <option value="lowest">{t("review_sortLowest", "คะแนนต่ำสุด")}</option>
              </SelectField>
            </div>
          </div>
        )}

        {state.loading ? (
          <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-52 rounded-card sm:h-56" />
            ))}
          </div>
        ) : state.error ? (
          <NoProductsFound
            title={t("catalog_loadError", "โหลดข้อมูลไม่สำเร็จ")}
            descript={t("catalog_loadErrorHint", "กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่อีกครั้ง")}
            Refresh={() => setReload((n) => n + 1)}
          />
        ) : visibleItems.length === 0 ? (
          <NoProductsFound
            icon={MessageSquareHeart}
            title={t("catalog_noReviews", "ไม่พบรีวิวตามเงื่อนไขที่เลือก")}
            descript={t("catalog_noReviewsHint", "ลองล้างตัวกรองเพื่อดูรีวิวทั้งหมดจากผู้ใช้บริการจริง")}
            action={
              state.items.length > 0 ? (
                <Button
                  onClick={() => {
                    setStarFilter("all");
                    setOnlyPhoto(false);
                    setCurrentPage(1);
                  }}
                >
                  {t("catalog_clearAll", "ล้างทั้งหมด")}
                </Button>
              ) : (
                <Button href="/service">{t("catalog_browseServices", "ดูบริการทั้งหมด")}</Button>
              )
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {visibleItems.map((item) => (
                <ReviewCard key={item.id} item={item} />
              ))}
            </div>
            {totalPages > 1 && (
              <Pagination currentPage={safePage} totalPages={totalPages} onPageChange={handlePageChange} />
            )}
            {totalPages > 1 && (
              <p className="mt-5 text-center text-sm text-ink-500">
                {t("catalog_reviewRange", "แสดง {{from}}-{{to}} จาก {{total}} รีวิว", {
                  from: startIndex + 1,
                  to: Math.min(startIndex + visibleItems.length, filteredItems.length),
                  total: filteredItems.length,
                })}
              </p>
            )}
          </>
        )}
      </section>
    </Container>
  );
};

export default ReviewComponent;
