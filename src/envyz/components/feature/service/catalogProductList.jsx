import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { SlidersHorizontal, X, Store, MessageCircle, Info, Map as MapIcon, LayoutGrid, Sparkles } from "lucide-react";
import api from "@/lib/api";
import { Button, SelectField, cx } from "@/components/ui";
import Pagination from "@/components/common/Ui/pagination";
import ProductCard from "@/components/common/Ui/productCard";
import ClinicCard from "@/components/common/Ui/clinicCard";
import InteractiveClinicMap from "@/components/common/Ui/InteractiveClinicMap";
import { ProductListSkeleton, PRODUCT_GRID } from "@/components/common/Ui/productCardSkeleton";
import NoProductsFound from "@/components/common/Ui/noProductsFound";
import SideTabFilters from "@/components/common/Ui/SideTabFilters";
import { isQaMockEnabled } from "@/lib/qaMock";
import {
  PER_PAGE,
  catalogToService,
  catalogToClinic,
  readUrlFilters,
  writeUrlFilters,
  toApiParams,
  toPage,
  useCatalogRefs,
  localizedName,
  CATALOG_TYPES,
} from "@/components/feature/service/catalogShared";
import { useServiceGroups } from "@/components/feature/service/catalogGroups";

// รายการบริการพร้อมตัวกรอง + แบ่งหน้าจริง (GET /envyz/services) — ใช้ร่วมหน้า บริการ/สุขภาพ/ความงาม/โปรโมชัน
// ตัวกรองเก็บบน URL (?q=&group=&category=&province=&min=&max=&rating=&tier=&type=&sort=&page=) แชร์ลิงก์ได้
// type = ประเภท (pdo_type_id 1 ตรวจ · 2 คอร์ส · 3 สินค้า) — แถวชิป "ประเภท" ให้ลูกค้าหาสินค้าเจอ (2026-10-13)
// groupIds — ชุดกลุ่มของหน้า (เช่น "สุขภาพ") ส่งเป็น group_ids ให้ API กรองฝั่ง server ตอนยังไม่ได้เลือกกลุ่ม
// (เฉพาะ id ที่ API รู้จัก — ถ้าไม่ตรงเลยจะแสดงทุกบริการแทนหน้าว่าง)
const SORT_OPTIONS = [
  ["newest", "catalog_sortLatest", "ล่าสุด"],
  ["price_asc", "catalog_sortPriceAsc", "ราคาน้อยไปมาก"],
  ["price_desc", "catalog_sortPriceDesc", "ราคามากไปน้อย"],
  ["rating", "catalog_sortRating", "คะแนนรีวิว"],
];
const TYPE_OPTIONS = [
  [undefined, "catalog_typeAll", "ทั้งหมด"],
  [1, "catalog_typeCheckup", "ตรวจ"],
  [2, "catalog_typeCourse", "คอร์ส"],
  [3, "catalog_typeProduct", "สินค้า"],
];
const FILTER_KEYS = ["q", "group", "category", "province", "min", "max", "rating", "tier", "type"];
const RELATED_TAGS = ["ตรวจสุขภาพ", "โบท็อกซ์", "ฟิลเลอร์", "เลเซอร์", "ฟอกสีฟัน", "กายภาพ", "ดริปวิตามิน"];

const CatalogProductList = ({ groupIds, onFiltersChange, layout = "sidebar", defaultSort = "newest", fallbackNotice = "", hideGroup = false }) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const isToolbar = layout === "toolbar";
  const [filters, setFilters] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [viewMode, setViewMode] = useState("list"); // list | map
  const [mockActive, setMockActive] = useState(false);
  const [state, setState] = useState({ rows: [], total: 0, loading: true, error: "" });
  const [matchedClinics, setMatchedClinics] = useState([]);
  const [mapClinics, setMapClinics] = useState([]);
  const { groups, categories, provinces, loading: refsLoading } = useCatalogRefs();
  const serviceGroups = useServiceGroups(lang);
  const pageGroupIds = groupIds?.length ? groupIds.filter((id) => groups.some((g) => g.group_id === id)) : [];
  const waitRefs = !!groupIds?.length && refsLoading;
  const showingAllFallback = Boolean(fallbackNotice && groupIds?.length && !refsLoading && pageGroupIds.length === 0 && !filters?.group);

  useEffect(() => {
    setMockActive(isQaMockEnabled());
    const sync = () => setFilters(readUrlFilters());
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  useEffect(() => {
    if (viewMode !== "map" || mapClinics.length > 0) return;
    api
      .browseShops({ per_page: 50, province: filters?.province, tier: filters?.tier })
      .then((d) => setMapClinics((d?.result_data || []).map(catalogToClinic)))
      .catch(() => {});
  }, [viewMode, filters?.province, filters?.tier]);

  useEffect(() => {
    if (!filters || waitRefs) return;
    onFiltersChange?.(filters);
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    const effectiveFilters = filters.sort ? filters : { ...filters, sort: defaultSort };
    const params = toApiParams(effectiveFilters, PER_PAGE, pageGroupIds);
    const qNorm = (filters.q || "").trim().toLowerCase();

    const shopsPromise = qNorm
      ? api
          .browseShops({ per_page: 100, province: filters.province, tier: filters.tier })
          .then((d) =>
            (d?.result_data || []).filter((sh) => {
              const nameTh = String(sh.shop_name || "").toLowerCase();
              const nameEn = String(sh.shop_name_en || "").toLowerCase();
              return nameTh.includes(qNorm) || nameEn.includes(qNorm);
            })
          )
          .catch(() => [])
      : Promise.resolve([]);

    const req = filters.q ? api.searchServices(filters.q, params) : api.browseServices(params);

    Promise.all([req, shopsPromise])
      .then(async ([data, shops]) => {
        if (!alive) return;
        setMatchedClinics(shops.map(catalogToClinic));
        let pageData = toPage(data, catalogToService);
        // กรณีค้นหาด้วยชื่อคลินิกแล้ว /envyz/services/search ไม่คืนรายการบริการของคลินิกนั้น → ดึงบริการของคลินิกที่ตรงชื่อมาแสดงด้วย
        if (qNorm && pageData.rows.length === 0 && shops.length > 0 && (filters.page || 1) === 1) {
          try {
            const { search: _ignoreSearch, ...restParams } = params;
            const shopSvc = await api.getShopServices(shops[0].clinic_shop_id, restParams);
            const fallbackPage = toPage(shopSvc, catalogToService);
            if (alive && fallbackPage.rows.length > 0) {
              pageData = fallbackPage;
            }
          } catch {
            /* ignore fallback error */
          }
        }
        if (alive) setState({ ...pageData, loading: false, error: "" });
      })
      .catch((err) => {
        if (!alive) return;
        setMatchedClinics([]);
        setState({ rows: [], total: 0, loading: false, error: err?.message || "" });
      });
    return () => {
      alive = false;
    };
  }, [JSON.stringify(filters), waitRefs, pageGroupIds.join(",")]);

  const apply = useCallback((next) => {
    writeUrlFilters(next);
    setFilters({ ...next });
  }, []);

  const f = filters || {};
  const totalPages = Math.max(1, Math.ceil(state.total / PER_PAGE));
  const currentPage = f.page || 1;
  const activeCount = FILTER_KEYS.filter((k) => f[k] !== undefined && f[k] !== "").length;

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages) return;
    apply({ ...f, page });
    document.getElementById("catalog-list")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // ป้ายตัวกรองที่ใช้อยู่ (กดกากบาทเพื่อเอาออก)
  const chips = [];
  if (f.q) chips.push(["q", `“${f.q}”`]);
  if (CATALOG_TYPES.includes(f.type)) {
    const typeOpt = TYPE_OPTIONS.find(([val]) => val === f.type);
    if (typeOpt) chips.push(["type", t(typeOpt[1], typeOpt[2])]);
  }
  if (f.group) {
    const g = serviceGroups.all.find((x) => x.id === f.group);
    chips.push(["group", g?.name || `#${f.group}`]);
  }
  if (f.category) {
    const c = categories.find((x) => x.category_id === f.category);
    chips.push(["category", c ? localizedName(lang, c.category_name, c.category_name_en) : `#${f.category}`]);
  }
  if (f.province) chips.push(["province", f.province]);
  if (f.min || f.max) chips.push(["price", `฿${(f.min || 0).toLocaleString("th-TH")} – ${f.max ? `฿${f.max.toLocaleString("th-TH")}` : "∞"}`]);
  if (f.rating) chips.push(["rating", `★ ${f.rating}+`]);
  if (f.tier) chips.push(["tier", t(`catalog_tier_${f.tier}`, f.tier)]);
  const removeChip = (key) => {
    const next = { ...f, page: 1 };
    if (key === "price") {
      delete next.min;
      delete next.max;
    } else delete next[key];
    apply(next);
  };

  const showGrid = !state.loading && !state.error && state.rows.length > 0;
  const hasMatchedClinics = !state.loading && !state.error && matchedClinics.length > 0;
  const catalogEmpty = !state.loading && !state.error && state.rows.length === 0 && !hasMatchedClinics && activeCount === 0;

  return (
    <div className={cx(isToolbar ? "space-y-4" : "flex gap-6 lg:gap-8")}>
      <SideTabFilters
        filters={f}
        onApply={apply}
        groupIds={groupIds}
        hideGroup={hideGroup}
        mobileOnly={isToolbar}
        mobileOpen={mobileOpen}
        onMobileOpenChange={setMobileOpen}
      />

      <div className="min-w-0 flex-1">
        {showingAllFallback && (
          <p className="mb-3 flex items-start gap-2 rounded-2xl border border-brand-200/70 bg-brand-50/60 px-3 py-2 text-xs leading-relaxed text-brand-900 sm:mb-4 sm:px-4 sm:py-3 sm:text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
            <span>{fallbackNotice}</span>
          </p>
        )}

        {isToolbar ? (
          <>
            {/* มือถือ (< sm): ใช้แถบควบคุมเดียว + Bottom Sheet ตัวกรอง เข้าชุดกับ /service และ /health */}
            <div className="mb-4 flex flex-wrap items-center gap-2 sm:hidden">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-ink-300 bg-white px-4 text-sm font-medium text-ink-900 hover:border-brand-400"
              >
                <SlidersHorizontal className="h-4 w-4 text-brand-600" aria-hidden="true" />
                {t("catalog_filters", "ตัวกรอง")}
                {activeCount > 0 && (
                  <span className="rounded-full bg-brand-500 px-1.5 text-xs font-semibold text-white">{activeCount}</span>
                )}
              </button>
              <p className="text-sm text-ink-500" aria-live="polite">
                {!state.loading && !state.error && state.total > 0
                  ? t("catalog_resultCount", "พบ {{count}} รายการ", { count: state.total })
                  : ""}
              </p>
              <div className="ml-auto flex items-center gap-2">
                <SelectField
                  pill
                  size="compact"
                  value={f.sort || defaultSort}
                  onChange={(e) => apply({ ...f, sort: e.target.value === defaultSort ? undefined : e.target.value, page: 1 })}
                  aria-label={t("catalog_sort", "เรียงตาม")}
                >
                  {SORT_OPTIONS.map(([v, k, d]) => (
                    <option key={v} value={v}>
                      {t(k, d)}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>

            <div className="card mb-5 hidden flex-wrap items-center justify-between gap-3 p-3.5 sm:flex sm:p-4">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("catalog_type", "ประเภท")}>
              {TYPE_OPTIONS.map(([value, key, fallback]) => {
                const active = CATALOG_TYPES.includes(f.type) ? f.type === value : value === undefined;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => !active && apply({ ...f, type: value, page: 1 })}
                    className={cx(
                      "inline-flex h-8 items-center rounded-full px-3 text-sm transition",
                      active ? "bg-brand-500 font-medium text-white" : "bg-slate-100 text-ink-700 hover:bg-brand-50 hover:text-brand-700"
                    )}
                  >
                    {t(key, fallback)}
                  </button>
                );
              })}
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">
              <p className="mr-1 text-sm text-ink-500" aria-live="polite">
                {!state.loading && !state.error && state.total > 0
                  ? t("catalog_resultCount", "พบ {{count}} รายการ", { count: state.total })
                  : ""}
              </p>
              {provinces.length > 0 && (
                <SelectField
                  pill
                  size="compact"
                  value={f.province || ""}
                  onChange={(e) => apply({ ...f, province: e.target.value || undefined, page: 1 })}
                  aria-label={t("catalog_province", "จังหวัด")}
                  className="max-w-44 truncate"
                >
                  <option value="">{t("promo_all_provinces", "ทุกจังหวัด")}</option>
                  {provinces.map((p) => (
                    <option key={p.province} value={p.province}>
                      {p.province}
                    </option>
                  ))}
                </SelectField>
              )}
              <SelectField
                id="catalog-sort"
                pill
                size="compact"
                value={f.sort || defaultSort}
                onChange={(e) => apply({ ...f, sort: e.target.value === defaultSort ? undefined : e.target.value, page: 1 })}
                aria-label={t("catalog_sort", "เรียงตาม")}
              >
                {SORT_OPTIONS.map(([v, k, d]) => (
                  <option key={v} value={v}>
                    {t(k, d)}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>
          </>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-ink-300 bg-white px-4 text-sm font-medium text-ink-900 hover:border-brand-400 lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4 text-brand-600" aria-hidden="true" />
                {t("catalog_filters", "ตัวกรอง")}
                {activeCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1 text-xs text-white">
                    {activeCount}
                  </span>
                )}
              </button>
              <p className="text-sm text-ink-500" aria-live="polite">
                {!state.loading && !state.error && state.total > 0
                  ? t("catalog_resultCount", "พบ {{count}} รายการ", { count: state.total })
                  : ""}
              </p>
              <div className="ml-auto flex items-center gap-2 text-sm text-ink-500">
                <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={cx(
                      "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition",
                      viewMode === "list" ? "bg-brand-500 text-white" : "text-ink-700 hover:text-ink-900"
                    )}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{t("catalog_viewList", "รายการ")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("map")}
                    className={cx(
                      "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition",
                      viewMode === "map" ? "bg-brand-500 text-white" : "text-ink-700 hover:text-ink-900"
                    )}
                  >
                    <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{t("catalog_viewMap", "แผนที่")}</span>
                  </button>
                </div>
                <label htmlFor="catalog-sort" className="hidden sm:inline">
                  {t("catalog_sort", "เรียงตาม")}
                </label>
                <SelectField
                  id="catalog-sort"
                  pill
                  size="compact"
                  value={f.sort || defaultSort}
                  onChange={(e) => apply({ ...f, sort: e.target.value === defaultSort ? undefined : e.target.value, page: 1 })}
                  aria-label={t("catalog_sort", "เรียงตาม")}
                >
                  {SORT_OPTIONS.map(([v, k, d]) => (
                    <option key={v} value={v}>
                      {t(k, d)}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>

            <div className="mb-4 hidden flex-wrap items-center gap-2 sm:flex" role="group" aria-label={t("catalog_type", "ประเภท")}>
              <span className="mr-1 text-sm font-medium text-ink-700">{t("catalog_type", "ประเภท")}</span>
              {TYPE_OPTIONS.map(([value, key, fallback]) => {
                const active = CATALOG_TYPES.includes(f.type) ? f.type === value : value === undefined;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => !active && apply({ ...f, type: value, page: 1 })}
                    className={cx(
                      "inline-flex h-8 items-center rounded-full px-3 text-sm transition",
                      active ? "bg-brand-500 font-medium text-white" : "bg-brand-50 text-brand-800 hover:bg-brand-100"
                    )}
                  >
                    {t(key, fallback)}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {chips.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {chips.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => removeChip(key)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand-50 pl-3 pr-2 text-sm text-brand-800 hover:bg-brand-100"
                aria-label={`${t("catalog_removeFilter", "เอาตัวกรองออก")}: ${label}`}
              >
                {label}
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ))}
            <button type="button" onClick={() => apply({ page: 1 })} className="h-8 px-2 text-sm font-medium text-ink-500 hover:text-brand-700">
              {t("catalog_clearAll", "ล้างทั้งหมด")}
            </button>
          </div>
        )}

        {/* Search Bento Header (HDmall/Fresha-inspired curated search summary) */}
        {f.q && !state.loading && (
          <div className="mb-5 rounded-card border border-brand-200/80 bg-linear-to-r from-brand-50/70 via-white to-brand-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-800">
                <Sparkles className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                {t("search_bentoTitle", "สรุปผลการค้นหาสำหรับ “{{q}}”", { q: f.q })}
              </p>
              <span className="text-xs text-ink-500">
                {t("search_bentoCount", "{{services}} บริการ · {{clinics}} คลินิก", {
                  services: state.rows.length,
                  clinics: matchedClinics.length,
                })}
              </span>
            </div>
            <div className="no-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <span className="shrink-0 text-[11px] font-medium text-ink-500">{t("search_relatedTags", "ยอดฮิต:")}</span>
              {RELATED_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => apply({ ...f, q: tag, page: 1 })}
                  className="shrink-0 rounded-full border border-brand-200 bg-white px-2.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}

        {viewMode === "map" && mapClinics.length > 0 && (
          <div className="mb-5">
            <InteractiveClinicMap clinics={matchedClinics.length > 0 ? matchedClinics : mapClinics} />
          </div>
        )}

        {hasMatchedClinics && (
          <div className="mb-8 space-y-3">
            <h3 className="text-base font-semibold text-ink-900">
              {t("catalog_matchedClinics", "คลินิกที่ตรงกับคำค้นหา")} ({matchedClinics.length})
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {matchedClinics.map((clinic) => (
                <ClinicCard key={clinic.id} clinic={clinic} />
              ))}
            </div>
          </div>
        )}

        {state.loading ? (
          <ProductListSkeleton count={8} />
        ) : state.error ? (
          <NoProductsFound
            title={t("catalog_loadError", "โหลดข้อมูลไม่สำเร็จ")}
            descript={t("catalog_loadErrorHint", "กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่อีกครั้ง")}
            Refresh={() => setFilters({ ...f })}
          />
        ) : showGrid ? (
          <div className="space-y-3">
            {hasMatchedClinics && (
              <h3 className="text-base font-semibold text-ink-900">
                {t("catalog_servicesFromMatchedClinics", "บริการที่เกี่ยวข้อง")}
              </h3>
            )}
            <div className={cx(PRODUCT_GRID)}>
              {state.rows.map((service) => (
                <ProductCard key={service.id} service={service} showInlineSlots={mockActive} />
              ))}
            </div>
          </div>
        ) : hasMatchedClinics ? null : catalogEmpty ? (
          <NoProductsFound
            icon={Store}
            title={t("catalog_comingSoon", "คลินิกกำลังทยอยเปิดบริการ")}
            descript={t(
              "catalog_comingSoonHint",
              "ขณะนี้ยังไม่มีบริการในหมวดนี้ เรากำลังเพิ่มคลินิกและบริการใหม่อย่างต่อเนื่อง กลับมาดูอีกครั้งเร็ว ๆ นี้"
            )}
            action={
              <Button variant="secondary" href="https://line.me/R/ti/p/@apsth" target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {t("catalog_contactLine", "สอบถามทาง LINE @apsth")}
              </Button>
            }
          />
        ) : (
          <NoProductsFound
            title={t("catalog_noResults", "ไม่พบบริการที่ตรงกับเงื่อนไข")}
            descript={t("catalog_noResultsHint", "ลองปรับคำค้นหาหรือตัวกรองใหม่")}
            actionLabel={t("catalog_clearAll", "ล้างทั้งหมด")}
            Refresh={() => apply({ page: 1 })}
          />
        )}

        {showGrid && <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={handlePageChange} />}
      </div>
    </div>
  );
};

export default CatalogProductList;
