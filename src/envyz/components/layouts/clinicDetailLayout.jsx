import React, { useState, useEffect } from "react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import { Share2, MapPin, Store, Heart, Stethoscope, X, LayoutGrid, Sparkles, Map as MapIcon, Users, MessageSquareHeart, BadgeCheck, Clock } from "lucide-react";
import { Container, Button, Card, EmptyState, Skeleton, cx } from "@/components/ui";
import ShareSheet from "@/components/feature/productdetail/shareSheet";
import AllProducts from "@/components/feature/clinicdetail/allProducts";
import NewProducts from "@/components/feature/clinicdetail/newProducts";
import Branch from "@/components/feature/clinicdetail/branch";
import ClinicDoctorsTab from "@/components/feature/clinicdetail/ClinicDoctorsTab";
import ClinicReviewsTab from "@/components/feature/clinicdetail/ClinicReviewsTab";
import { loadClinicInfo, catalogToClinic, useFavorite } from "@/components/feature/service/catalogShared";
import { RatingInline, TierBadge, TierRibbon } from "@/components/feature/service/catalogUi";
import { TierInfoButton } from "@/components/feature/service/tierCriteria";
import { getMockClinicEnrichment } from "@/lib/qaMock";

const tabFromPath = (p) => {
  if (/\/newProducts\//i.test(p || "")) return "new";
  if (/\/branch\//i.test(p || "")) return "branch";
  if (/\/doctors\//i.test(p || "")) return "doctors";
  if (/\/reviews\//i.test(p || "")) return "reviews";
  return "all";
};

// โครงหน้าคลินิก /clinicdetail/<clinic_shop_id> — หัวคลินิก (ปก/โลโก้/ยศ/คะแนน) จาก envyz/api
// (GET /envyz/shops หรือแถวบริการแรกของร้าน) + แท็บ บริการทั้งหมด / มาใหม่ / ที่ตั้ง (ออกแบบใหม่ 2026-10-12)
const ClinicDetailLayout = ({ slug, initialTab = "all", children }) => {
  const { t } = useTranslation();
  const shopId = Number(slug);
  const [state, setState] = useState({ clinic: null, loading: true });
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const syncTab = () => setActiveTab(tabFromPath(window.location.pathname));
    syncTab();
    window.addEventListener("popstate", syncTab);
    return () => window.removeEventListener("popstate", syncTab);
  }, []);

  useEffect(() => {
    let alive = true;
    loadClinicInfo(shopId)
      .then((row) => alive && setState({ clinic: row ? { ...catalogToClinic(row), raw: row } : null, loading: false }))
      .catch(() => alive && setState({ clinic: null, loading: false }));
    return () => {
      alive = false;
    };
  }, [shopId]);

  useEffect(() => {
    if (state.clinic?.name) document.title = `${state.clinic.name} | envyz.me`;
  }, [state.clinic?.name]);

  const switchTab = (nextId, href) => {
    if (nextId === activeTab) return;
    setActiveTab(nextId);
    if (typeof window !== "undefined") window.history.pushState(null, "", href);
  };

  const tabs = [
    { id: "all", href: `/clinicdetail/allProducts/${slug}`, label: t("catalog_allServices", "บริการทั้งหมด"), icon: LayoutGrid },
    { id: "new", href: `/clinicdetail/newProducts/${slug}`, label: t("catalog_newServices", "บริการมาใหม่"), icon: Sparkles },
    { id: "doctors", href: `/clinicdetail/${slug}?tab=doctors`, label: t("clinic_tabDoctors", "ทีมแพทย์"), icon: Users },
    { id: "reviews", href: `/clinicdetail/${slug}?tab=reviews`, label: t("clinic_tabReviews", "รีวิวคลินิก"), icon: MessageSquareHeart },
    { id: "branch", href: `/clinicdetail/branch/${slug}`, label: t("catalog_location", "ที่ตั้งคลินิก"), icon: MapIcon },
  ];

  useEffect(() => {
    if (typeof window === "undefined") return;
    const qp = new URLSearchParams(window.location.search).get("tab");
    if (qp === "doctors" || qp === "reviews") setActiveTab(qp);
  }, []);

  if (!state.loading && !state.clinic) return <NoClinicPage />;

  return (
    <Container className="py-4 sm:py-8">
      {state.loading ? <HeaderSkeleton /> : <ClinicHeader clinic={state.clinic} slug={slug} />}

      <nav aria-label={t("catalog_clinicTabs", "เมนูคลินิก")} className="sticky top-16 sm:top-18 z-20 -mx-4 mt-3 bg-surface/95 px-4 py-2 backdrop-blur sm:mx-0 sm:mt-6 sm:px-0">
        <ul className="flex gap-1.5 overflow-x-auto no-scrollbar sm:gap-2">
          {tabs.map(({ id, href, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <li key={href} className="shrink-0">
                <a
                  href={href}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    switchTab(id, href);
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={cx(
                    "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors sm:h-10 sm:gap-2 sm:px-4 sm:text-sm",
                    isActive ? "bg-brand-500 text-white shadow-sm shadow-brand-500/30" : "bg-white text-ink-700 ring-1 ring-slate-200 hover:text-brand-700"
                  )}
                >
                  <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                  {label}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-4">
        {activeTab === "doctors" ? (
          <ClinicDoctorsTab slug={slug} clinic={state.clinic} />
        ) : activeTab === "reviews" ? (
          <ClinicReviewsTab slug={slug} clinic={state.clinic} />
        ) : (
          children ??
          (activeTab === "new" ? (
            <NewProducts slug={slug} />
          ) : activeTab === "branch" ? (
            <Branch slug={slug} />
          ) : (
            <AllProducts slug={slug} />
          ))
        )}
      </div>
    </Container>
  );
};

const HeaderSkeleton = () => (
  <Card className="overflow-hidden" aria-hidden="true">
    <Skeleton className="aspect-3/1 w-full rounded-none sm:aspect-4/1" />
    <div className="space-y-3 p-5 pt-12 sm:p-6 sm:pt-14">
      <Skeleton className="h-7 w-1/2" />
      <Skeleton className="h-4 w-1/3" />
    </div>
  </Card>
);

const ClinicHeader = ({ clinic, slug }) => {
  const { t } = useTranslation();
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [detailExpanded, setDetailExpanded] = useState(false);
  const [mockMeta, setMockMeta] = useState(null);
  const { isFavorite, toggle } = useFavorite("shop", clinic.id);
  const isLongDetail = Boolean(clinic.detail && clinic.detail.length > 110);

  useEffect(() => {
    if (clinic?.id) setMockMeta(getMockClinicEnrichment(clinic.id));
  }, [clinic?.id]);

  const licenseNo = clinic.licenseNo || mockMeta?.license_no;
  const openHours = clinic.openHours || mockMeta?.open_hours;

  return (
    <Card className="overflow-hidden">
      <ShareSheet isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} title={clinic.name} image={clinic.coverUrl || clinic.logoUrl} />

      {zoom && clinic.coverUrl && (
        <div className="fixed inset-0 z-70 flex items-center justify-center bg-ink-900/95 p-4" role="dialog" aria-modal="true" onClick={() => setZoom(false)}>
          <button
            type="button"
            onClick={() => setZoom(false)}
            aria-label={t("catalog_close", "ปิด")}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>
          <img src={clinic.coverUrl} alt={t("catalog_clinicCoverAlt", "ภาพหน้าปกคลินิก {{name}}", { name: clinic.name })} className="max-h-[85vh] max-w-full rounded-2xl object-contain" />
        </div>
      )}

      <div className="relative aspect-3/1 bg-linear-to-br from-brand-100 via-brand-50 to-white sm:aspect-4/1">
        {clinic.coverUrl && (
          <button type="button" onClick={() => setZoom(true)} className="h-full w-full cursor-zoom-in" aria-label={t("catalog_zoom", "ดูรูปขนาดใหญ่")}>
            <img
              src={clinic.coverUrl}
              alt={t("catalog_clinicCoverAlt", "ภาพหน้าปกคลินิก {{name}}", { name: clinic.name })}
              className="h-full w-full object-cover"
            />
          </button>
        )}
        <TierRibbon tier={clinic.tier} position="top-right" size="lg" />
      </div>

      <div className="relative p-4 pt-13 sm:p-6 sm:pt-14">
        <span className="absolute -top-9 left-4 flex h-18 w-18 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-card ring-4 ring-white sm:-top-10 sm:left-6 sm:h-24 sm:w-24 sm:rounded-3xl">
          {clinic.logoUrl ? (
            <img src={clinic.logoUrl} alt={t("catalog_clinicLogoAlt", "โลโก้ {{name}}", { name: clinic.name })} className="h-full w-full object-cover" />
          ) : (
            <Stethoscope className="h-8 w-8 text-brand-500 sm:h-9 sm:w-9" aria-hidden="true" />
          )}
        </span>

        {/* ปุ่มถูกใจ + แชร์ มุมขวาบนข้างโลโก้ เฉพาะมือถือ (< sm) สไตล์ Mobile App */}
        <div className="absolute right-4 top-2.5 flex items-center gap-1.5 sm:hidden">
          <button
            type="button"
            onClick={toggle}
            aria-pressed={isFavorite}
            className={cx(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition active:scale-95",
              isFavorite
                ? "border-coral-200 bg-coral-50 text-coral-600"
                : "border-slate-200 bg-white text-ink-700"
            )}
          >
            <Heart className={cx("h-3.5 w-3.5", isFavorite && "fill-coral-500 text-coral-500")} aria-hidden="true" />
            {isFavorite ? t("catalog_favoritedShort", "ถูกใจแล้ว") : t("catalog_favoriteShort", "ถูกใจ")}
          </button>
          <button
            type="button"
            onClick={() => setIsShareOpen(true)}
            aria-label={t("catalog_share", "แชร์")}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-ink-700 transition active:scale-95"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-3 sm:gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <h1 className="text-xl font-semibold text-ink-900 sm:text-3xl">{clinic.name}</h1>
              <TierBadge tier={clinic.tier} />
              <TierInfoButton tier={clinic.tier} />
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500 sm:mt-2 sm:gap-x-4 sm:text-sm">
              {clinic.area && (
                <a href={`/clinicdetail/branch/${slug}`} className="inline-flex items-center gap-1 hover:text-brand-700">
                  <MapPin className="h-3.5 w-3.5 text-brand-500 sm:h-4 sm:w-4" aria-hidden="true" />
                  {clinic.area}
                </a>
              )}
              <span className="inline-flex items-center gap-1">
                <Store className="h-3.5 w-3.5 text-brand-500 sm:h-4 sm:w-4" aria-hidden="true" />
                {t("catalog_serviceCount", "{{count}} บริการ", { count: clinic.serviceCount || 0 })}
              </span>
              {clinic.reviewCount > 0 ? (
                <RatingInline rating={clinic.avgRating} count={clinic.reviewCount} />
              ) : (
                <span>{t("catalog_noReviewsYetShort", "ยังไม่มีรีวิว")}</span>
              )}
              {openHours && (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("clinic_openHours", "เปิด {{hours}}", { hours: openHours })}
                </span>
              )}
            </div>
            {licenseNo && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {licenseNo}
                </span>
              </div>
            )}
          </div>
          <div className="hidden shrink-0 gap-2 sm:flex">
            <Button variant={isFavorite ? "secondary" : "outline"} onClick={toggle} aria-pressed={isFavorite}>
              <Heart className={cx("h-4 w-4", isFavorite && "fill-coral-500 text-coral-500")} aria-hidden="true" />
              {isFavorite ? t("catalog_favorited", "อยู่ในรายการโปรดแล้ว") : t("catalog_addFavorite", "เพิ่มในรายการโปรด")}
            </Button>
            <Button variant="outline" onClick={() => setIsShareOpen(true)} aria-label={t("catalog_share", "แชร์")}>
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t("catalog_share", "แชร์")}</span>
            </Button>
          </div>
        </div>

        {clinic.detail && (
          <div className="mt-3 sm:mt-4">
            <p
              className={cx(
                "max-w-3xl whitespace-pre-line text-xs leading-relaxed text-ink-700 sm:text-sm",
                !detailExpanded && "line-clamp-3 sm:line-clamp-none"
              )}
            >
              {clinic.detail}
            </p>
            {isLongDetail && (
              <button
                type="button"
                onClick={() => setDetailExpanded((v) => !v)}
                className="mt-1 text-xs font-medium text-brand-700 sm:hidden"
              >
                {detailExpanded ? t("common_showLess", "ย่อลง") : t("common_readMore", "อ่านเพิ่มเติม")}
              </button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
};

const NoClinicPage = () => {
  const { t } = useTranslation();
  return (
    <Container className="py-12">
      <h1 className="sr-only">{t("catalog_clinicNotFound", "ไม่พบคลินิกที่คุณค้นหา")}</h1>
      <EmptyState
        icon={Store}
        title={t("catalog_clinicNotFound", "ไม่พบคลินิกที่คุณค้นหา")}
        description={t("catalog_clinicNotFoundHint", "คลินิกนี้อาจยังไม่เปิดให้บริการบน envyz.me")}
        action={<Button href="/service">{t("catalog_browseServices", "ดูบริการทั้งหมด")}</Button>}
      />
    </Container>
  );
};

export default ClinicDetailLayout;
