import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { Store } from "lucide-react";
import api from "@/lib/api";
import { SelectField } from "@/components/ui";
import ProductCard from "@/components/common/Ui/productCard";
import Pagination from "@/components/common/Ui/pagination";
import NoProductsFound from "@/components/common/Ui/noProductsFound";
import { ProductListSkeleton, PRODUCT_GRID } from "@/components/common/Ui/productCardSkeleton";
import { catalogToService, useCatalogRefs, localizedName } from "@/components/feature/service/catalogShared";

const PER_PAGE = 20;

const isDiscounted = (s) =>
  Boolean(
    s &&
      ((Number(s.originalPrice) > Number(s.price) && Number(s.price) > 0) ||
        Number(s.discountPercent) > 0)
  );

// บริการของคลินิก (GET /envyz/services?shop_id=) — mode "all" แบ่งหน้า + กรองหมวดหมู่ + เรียง (ค่าเริ่มต้น "แนะนำ": ดันโปรโมชันขึ้นก่อน)
// mode "new" = 20 รายการล่าสุด (sort=newest)
const ClinicServiceGrid = ({ slug, mode = "all" }) => {
  const { t, i18n } = useTranslation();
  const shopId = Number(slug);
  const { categories } = useCatalogRefs();
  const [page, setPage] = useState(1);
  const [categoryId, setCategoryId] = useState("");
  const [sortBy, setSortBy] = useState("recommended");
  const [reload, setReload] = useState(0);
  const [state, setState] = useState({ rows: [], total: 0, loading: true, error: "" });

  useEffect(() => {
    if (!shopId) return;
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    const apiSort =
      mode === "new" || sortBy === "recommended" || sortBy === "discount_desc" ? "newest" : sortBy;
    api
      .getShopServices(shopId, {
        category_id: categoryId || undefined,
        active_page: mode === "new" ? 0 : page - 1,
        per_page: PER_PAGE,
        sort: apiSort,
      })
      .then(
        (d) =>
          alive &&
          setState({ rows: (d?.result_data || []).map(catalogToService), total: d?.count_all || 0, loading: false, error: "" })
      )
      .catch((err) => alive && setState({ rows: [], total: 0, loading: false, error: err?.message || "" }));
    return () => {
      alive = false;
    };
  }, [shopId, page, categoryId, mode, sortBy, reload]);

  const discountedCount = useMemo(() => state.rows.filter(isDiscounted).length, [state.rows]);

  const displayRows = useMemo(() => {
    if (mode !== "all") return state.rows;
    if (sortBy === "recommended" || sortBy === "discount_desc") {
      return [...state.rows].sort((a, b) => {
        const aDisc = isDiscounted(a) ? 1 : 0;
        const bDisc = isDiscounted(b) ? 1 : 0;
        if (aDisc !== bDisc) return bDisc - aDisc;
        return (Number(b.discountPercent) || 0) - (Number(a.discountPercent) || 0);
      });
    }
    return state.rows;
  }, [state.rows, mode, sortBy]);

  const totalPages = Math.max(1, Math.ceil(state.total / PER_PAGE));
  const title = mode === "new" ? t("catalog_newServices", "บริการมาใหม่") : t("catalog_allServices", "บริการทั้งหมด");

  return (
    <section aria-labelledby="clinic-services-title">
      <div className="mb-3 flex flex-col gap-2.5 sm:mb-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
        <h2 id="clinic-services-title" className="text-base font-semibold text-ink-900 sm:mr-auto sm:text-lg">
          {title}
          {!state.loading && state.total > 0 && <span className="ml-1.5 text-xs font-normal text-ink-500 sm:ml-2 sm:text-sm">({state.total})</span>}
        </h2>
        {mode === "all" && (
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
            <SelectField
              pill
              size="compact"
              className="w-full sm:w-auto"
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
              aria-label={t("catalog_category", "ประเภทบริการ")}
            >
              <option value="">{t("catalog_allCategories", "ทุกประเภท")}</option>
              {categories.map((c) => (
                <option key={c.category_id} value={c.category_id}>
                  {localizedName(i18n.language, c.category_name, c.category_name_en)}
                </option>
              ))}
            </SelectField>
            <SelectField
              pill
              size="compact"
              className="w-full sm:w-auto"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              aria-label={t("catalog_sort", "เรียงตาม")}
            >
              <option value="recommended">{t("catalog_sortRecommended", "แนะนำ")}</option>
              {discountedCount > 0 && <option value="discount_desc">{t("promo_sort_discount", "ส่วนลดสูงสุด")}</option>}
              <option value="newest">{t("catalog_sortLatest", "ล่าสุด")}</option>
              <option value="price_asc">{t("catalog_sortPriceAsc", "ราคาน้อยไปมาก")}</option>
              <option value="price_desc">{t("catalog_sortPriceDesc", "ราคามากไปน้อย")}</option>
              <option value="rating">{t("catalog_sortRating", "คะแนนรีวิว")}</option>
            </SelectField>
          </div>
        )}
      </div>

      {state.loading ? (
        <ProductListSkeleton count={8} />
      ) : state.error ? (
        <NoProductsFound
          title={t("catalog_loadError", "โหลดข้อมูลไม่สำเร็จ")}
          descript={t("catalog_loadErrorHint", "กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่อีกครั้ง")}
          Refresh={() => setReload((n) => n + 1)}
        />
      ) : displayRows.length > 0 ? (
        <div className={PRODUCT_GRID}>
          {displayRows.map((service) => (
            <ProductCard key={service.id} service={service} />
          ))}
        </div>
      ) : categoryId ? (
        <NoProductsFound
          title={t("catalog_noResults", "ไม่พบบริการที่ตรงกับเงื่อนไข")}
          actionLabel={t("catalog_allCategories", "ทุกประเภท")}
          Refresh={() => setCategoryId("")}
        />
      ) : (
        <NoProductsFound
          icon={Store}
          btn={false}
          title={t("catalog_clinicNoServices", "คลินิกนี้ยังไม่มีบริการ")}
          descript={t("catalog_clinicNoServicesHint", "คลินิกกำลังเตรียมเปิดบริการบน envyz.me กดเพิ่มในรายการโปรดเพื่อกลับมาดูภายหลัง")}
        />
      )}

      {mode === "all" && !state.loading && state.rows.length > 0 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={(p) => p >= 1 && p <= totalPages && setPage(p)} />
      )}
    </section>
  );
};

export default ClinicServiceGrid;
