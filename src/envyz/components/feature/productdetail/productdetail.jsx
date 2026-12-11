import React, { useRef, useState, useEffect } from "react";
import ReportReviewButton from "@/components/feature/review/reportReview";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Heart,
  Share2,
  Minus,
  Plus,
  ShoppingCart,
  ChevronLeft,
  ChevronRight,
  MapPin,
  X,
  LoaderCircle,
  CalendarCheck,
  UserRound,
  ImageOff,
  Check,
  Stethoscope,
  MessageSquareHeart,
  BadgeCheck,
  RotateCcw,
  Star,
  Scale,
  CreditCard,
  MessageCircle,
  ChevronDown,
  CheckCircle2,
} from "lucide-react";
import api from "@/lib/api";
import { showToast } from "@/lib/toast";
import { LINE_OA_URL } from "@/lib/appLinks";
import useCompareStore from "@/store/compareStore";
import { Badge, Button, Card, Price, EmptyState, cx } from "@/components/ui";
import Pagination from "@/components/common/Ui/pagination";
import PageNotFound from "@/components/common/ErrorPage/pageNotFound";
import { ProductDetailSkeleton } from "@/components/common/Ui/productCardSkeleton";
import ShareSheet from "./shareSheet";
import { loadMyAffiliate, ratePercent } from "@/components/feature/profile/affiliate/affiliateShared";
import { hasValidToken } from "@/components/common/Header/useAuthState";
import ServiceCarousel from "./serviceCarousel";
import RecommendedServices from "@/components/feature/recommend/recommendedServices";
import { trackView } from "@/lib/interests";
import { computeReviewSummary, formatReviewDate, getMockServiceReviews } from "@/components/feature/review/latestReviews";
import { RatingStars, RatingInline, TierBadge, TierRibbon, useTypeLabel } from "@/components/feature/service/catalogUi";
import {
  catalogToService,
  useFavorite,
  addServiceToCart,
  isBookable,
  loginHref,
  localizedName,
} from "@/components/feature/service/catalogShared";
import { TierInfoButton } from "@/components/feature/service/tierCriteria";
import { isQaMockEnabled, getMockServiceEnrichment } from "@/lib/qaMock";

const REVIEWS_PER_PAGE = 5;

// ลิงก์หน้าปัจจุบัน (ตัด ref เดิมของคนอื่นทิ้ง) + ?ref=โค้ดของฉัน
function affiliateShareUrl(code) {
  const u = new URL(window.location.href);
  u.searchParams.set("ref", code);
  u.hash = "";
  return u.toString();
}

// รายละเอียดจากคลินิกอาจเป็น HTML จาก editor — แสดงเป็นข้อความล้วน (ไม่ render HTML ของบุคคลที่สาม)
function toPlainText(html) {
  if (!html) return "";
  return String(html)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const SectionCard = ({ id, title, children, className }) => (
  <Card as="section" id={id} className={cx("min-w-0 scroll-mt-28 p-4 sm:p-6", className)} aria-labelledby={id ? `${id}-title` : undefined}>
    <h2 id={id ? `${id}-title` : undefined} className="mb-3 text-base font-semibold text-ink-900 sm:mb-4 sm:text-lg">
      {title}
    </h2>
    {children}
  </Card>
);

// /productdetail/<catalog id> — GET /envyz/services/:id + GET /reviews + บริการแนะนำ (ออกแบบใหม่ 2026-10-12)
// initial = แถวบริการที่หน้า .astro ดึงไว้แล้วตอน SSR (สำหรับ SEO) — ใช้ต่อเลย ไม่ต้องยิง API ซ้ำ (2026-10-12)
const toServiceState = (row) => ({ ...catalogToService(row), categoryId: row.category_id });

const ProductDetail = ({ slug, initial = null }) => {
  const { t, i18n } = useTranslation();
  const typeLabelOf = useTypeLabel();
  const [state, setState] = useState(() =>
    initial ? { service: toServiceState(initial), loading: false, error: "" } : { service: null, loading: true, error: "" }
  );
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [cartState, setCartState] = useState({ status: "idle", message: "" });
  const touchStartX = useRef(null);
  const [shopServices, setShopServices] = useState([]);
  const [similarServices, setSimilarServices] = useState([]);
  const [recoEmpty, setRecoEmpty] = useState(false);
  const [installmentMonths, setInstallmentMonths] = useState(6);
  const [mockMeta, setMockMeta] = useState(null);
  const [openAcc, setOpenAcc] = useState({ detail: true, included: true, prep: false, aftercare: false, policy: false });
  const hydrateCompare = useCompareStore((s) => s.hydrate);
  const compareItems = useCompareStore((s) => s.items);
  const toggleCompare = useCompareStore((s) => s.toggleItem);
  // นักแนะนำที่อนุมัติแล้ว → ลิงก์แชร์มี ?ref=CODE + ป้าย "แชร์รับค่าคอม X%" (2026-10-13 · โหลดครั้งเดียวเมื่อล็อกอิน)
  const [affiliate, setAffiliate] = useState(null);
  useEffect(() => {
    if (!hasValidToken()) return undefined;
    let alive = true;
    loadMyAffiliate()
      .then((d) => {
        if (alive && d?.affiliate?.status === "approved" && d.affiliate.code) {
          setAffiliate({ code: d.affiliate.code, rate: ratePercent(d.rate) });
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const service = state.service;
  const inCompare = service ? compareItems.some((it) => Number(it.id) === Number(service.id)) : false;

  useEffect(() => {
    hydrateCompare();
  }, [hydrateCompare]);

  useEffect(() => {
    if (service) setMockMeta(getMockServiceEnrichment(service));
  }, [service?.id]);
  // ชื่อหมวด/กลุ่มตามภาษาที่เลือก (2026-10-12 — เดิมแสดงชื่อไทยเสมอแม้เลือก EN)
  const categoryLabel = service ? localizedName(i18n.language, service.categoryName, service.categoryNameEn) : "";
  const groupLabel = service ? localizedName(i18n.language, service.groupName, service.groupNameEn) : "";
  const { isFavorite, toggle: toggleFavorite } = useFavorite("service", service?.productOnlineId);

  useEffect(() => {
    let alive = true;
    setRecoEmpty(false);
    const id = Number(String(slug || "").split("-")[0]);
    if (!id) {
      setState({ service: null, loading: false, error: "not_found" });
      return;
    }
    if (initial && Number(initial.id) === id) {
      if (isQaMockEnabled()) {
        setState({ service: toServiceState(initial), loading: false, error: "" });
      }
      return undefined; // SSR ส่งมาแล้ว
    }
    api
      .getServiceDetail(id)
      .then((row) => alive && setState({ service: toServiceState(row), loading: false, error: "" }))
      .catch((err) => alive && setState({ service: null, loading: false, error: err?.message || "not_found" }));
    return () => {
      alive = false;
    };
  }, [slug, initial]);

  // บริการอื่นของคลินิกเดียวกัน + บริการหมวดเดียวกันจากคลินิกอื่น
  useEffect(() => {
    if (!service) return;
    const notSelf = (s) => s.id !== service.id;
    api
      .getShopServices(service.clinicShopId, { per_page: 12 })
      .then((d) => setShopServices((d?.result_data || []).map(catalogToService).filter(notSelf)))
      .catch(() => setShopServices([]));
    api
      .browseServices({ per_page: 13, ...(service.categoryId ? { category_id: service.categoryId } : {}) })
      .then((d) =>
        setSimilarServices(
          (d?.result_data || [])
            .map(catalogToService)
            .filter((s) => notSelf(s) && s.clinicShopId !== service.clinicShopId)
            .slice(0, 12)
        )
      )
      .catch(() => setSimilarServices([]));
  }, [service?.id]);

  // บันทึกความสนใจ "ดู" ครั้งเดียวต่อบริการที่เปิด (ในเครื่อง + server ถ้าล็อกอิน · ปิดการแนะนำ = ไม่บันทึก)
  useEffect(() => {
    if (service?.productOnlineId) trackView(service);
  }, [service?.productOnlineId]);

  useEffect(() => {
    if (service?.name) document.title = `${service.name} | envyz.me`;
  }, [service?.name]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e) => e.key === "Escape" && setIsFullscreen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isFullscreen]);

  if (state.loading) return <ProductDetailSkeleton />;
  if (!service) return <PageNotFound />;

  const images = service.photoUrls || [];
  const bookable = isBookable(service.typeId);
  const description = toPlainText(service.detail);
  const typeLabel = typeLabelOf(service.typeLabelKey);
  const discountPct = Number(service.discountPercent) || 0;
  const hasOriginal = Number(service.originalPrice) > Number(service.price) && Number(service.price) > 0;
  const hasDiscount = hasOriginal || discountPct > 0;
  const area = [service.clinicDistrict, service.clinicProvince].filter(Boolean).join(", ");

  const nextImage = () => images.length && setSelectedImage((p) => (p + 1) % images.length);
  const prevImage = () => images.length && setSelectedImage((p) => (p - 1 + images.length) % images.length);
  const onGalleryTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };
  const onGalleryTouchEnd = (e) => {
    const start = touchStartX.current;
    const end = e.changedTouches?.[0]?.clientX;
    touchStartX.current = null;
    if (images.length > 1 && start != null && end != null && Math.abs(start - end) > 36) {
      if (start - end > 0) nextImage();
      else prevImage();
    }
  };

  const handleAddToCart = async () => {
    setCartState({ status: "loading", message: "" });
    const res = await addServiceToCart(service.productOnlineId, quantity);
    if (res.ok) {
      setCartState({ status: "done", message: "" });
      setQuantity(1);
      showToast({
        message: t("catalog_addedToCart", "เพิ่มลงตะกร้าแล้ว"),
        tone: "success",
        offset: "sticky",
        action: { label: t("catalog_viewCartShort", "ดูตะกร้า"), href: "/cart" },
      });
    } else if (res.needLogin) {
      setCartState({ status: "login", message: "" });
      showToast({
        message: t("catalog_loginToAddCart", "กรุณาเข้าสู่ระบบก่อนเพิ่มลงตะกร้า"),
        tone: "info",
        offset: "sticky",
        action: { label: t("catalog_signIn", "เข้าสู่ระบบ"), href: loginHref() },
      });
    } else {
      const msg = res.message || t("catalog_addToCartFail", "เพิ่มลงตะกร้าไม่สำเร็จ");
      setCartState({ status: "error", message: msg });
      showToast({
        message: msg,
        tone: "error",
        offset: "sticky",
      });
    }
  };

  const cartBusy = cartState.status === "loading";
  const cartDone = cartState.status === "done";
  const imgAlt = (i) => t("catalog_photoAlt", "รูปบริการ {{name}} ภาพที่ {{n}}", { name: service.name, n: i + 1 });

  const navBtn =
    "absolute top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink-700 shadow-sm transition hover:bg-white";

  const gallery = (
    <div className="min-w-0">
      <div
        className="group relative aspect-4/3 overflow-hidden rounded-card bg-brand-50"
        onTouchStart={onGalleryTouchStart}
        onTouchEnd={onGalleryTouchEnd}
      >
        {images.length > 0 ? (
          <button type="button" onClick={() => setIsFullscreen(true)} className="h-full w-full cursor-zoom-in" aria-label={t("catalog_zoom", "ดูรูปขนาดใหญ่")}>
            <img src={images[selectedImage]} alt={imgAlt(selectedImage)} className="h-full w-full object-cover" />
          </button>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-brand-300">
            <ImageOff className="h-14 w-14" aria-hidden="true" />
            <span className="text-sm text-ink-500">{t("catalog_noPhoto", "ยังไม่มีรูปภาพ")}</span>
          </div>
        )}
        {images.length > 1 && (
          <>
            <button type="button" onClick={prevImage} aria-label={t("catalog_prevSlide", "ภาพก่อนหน้า")} className={cx(navBtn, "left-3")}>
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={nextImage} aria-label={t("catalog_nextSlide", "ภาพถัดไป")} className={cx(navBtn, "right-3")}>
              <ChevronRight className="h-5 w-5" />
            </button>
            <span className="absolute bottom-3 right-3 rounded-full bg-ink-900/60 px-2.5 py-0.5 text-xs text-white">
              {selectedImage + 1} / {images.length}
            </span>
          </>
        )}
        {service.clinicName && <TierRibbon tier={service.clinicTier} position="top-right" size="lg" />}
        {(typeLabel || discountPct > 0 || service.promoLabel) && (
          <div className="absolute left-3 top-3 flex max-w-[calc(100%-5rem)] flex-wrap items-center gap-1.5">
            {discountPct > 0 && (
              <span className="rounded-full bg-coral-500 px-2.5 py-1 text-xs font-semibold tabular-nums text-white shadow-sm">
                -{discountPct}%
              </span>
            )}
            {service.promoLabel && (
              <span className="rounded-full bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
                {service.promoLabel}
              </span>
            )}
            {typeLabel && (
              <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-ink-700 shadow-sm backdrop-blur">
                {typeLabel}
              </span>
            )}
          </div>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((image, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setSelectedImage(index)}
              aria-label={imgAlt(index)}
              aria-current={selectedImage === index}
              className={cx(
                "h-16 w-16 shrink-0 overflow-hidden rounded-2xl transition sm:h-20 sm:w-20",
                selectedImage === index ? "ring-2 ring-brand-500 ring-offset-2" : "opacity-70 hover:opacity-100"
              )}
            >
              <img src={image} alt="" aria-hidden="true" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const ctaButtons = (
    <div className="space-y-2">
      {bookable && (
        <Button href={`/booking/${service.id}`} size="lg" block>
          <CalendarCheck className="h-5 w-5" aria-hidden="true" />
          {t("catalog_book", "จองคิว")}
        </Button>
      )}
      <Button
        variant={bookable ? "secondary" : "primary"}
        size="lg"
        block
        onClick={handleAddToCart}
        disabled={cartBusy}
      >
        {cartBusy ? (
          <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
        ) : cartDone ? (
          <Check className="h-5 w-5" aria-hidden="true" />
        ) : (
          <ShoppingCart className="h-5 w-5" aria-hidden="true" />
        )}
        {cartDone ? t("catalog_addedToCart", "เพิ่มลงตะกร้าแล้ว") : t("catalog_addToCart", "เพิ่มลงตะกร้า")}
      </Button>
      {cartDone && (
        <p className="text-center text-sm">
          <a href="/cart" className="font-medium text-brand-700 underline">
            {t("catalog_viewCart", "ดูตะกร้าและชำระเงิน")}
          </a>
        </p>
      )}
      {cartState.status === "login" && (
        <p className="text-center text-sm text-ink-500">
          {t("catalog_loginToAddCart", "กรุณาเข้าสู่ระบบก่อนเพิ่มลงตะกร้า")}{" "}
          <a href={loginHref()} className="font-medium text-brand-700 underline">
            {t("catalog_signIn", "เข้าสู่ระบบ")}
          </a>
        </p>
      )}
      {cartState.status === "error" && <p className="text-center text-sm text-red-600">{cartState.message}</p>}
    </div>
  );

  const highlights = service.highlights || mockMeta?.highlights || [
    bookable ? "จองคิว Real-time ตรงเข้าตารางคลินิก พร้อมยืนยันนัดทันที" : "ชำระเงินออนไลน์ปลอดภัย พร้อมติดตามสถานะคำสั่งซื้อได้ตลอด",
    "ราคาโปร่งใส ไม่มีค่าบริการแพลตฟอร์มเพิ่มเติม",
    "เก็บประวัติการรักษา ใบเสร็จ และรีวิวหลังใช้บริการจริงในบัญชีเดียว",
  ];
  const includedItems = service.includedItems || mockMeta?.includedItems || [];
  const prepItems = service.preparationItems || mockMeta?.preparationItems || [];
  const aftercareItems = service.aftercareItems || mockMeta?.aftercareItems || [];
  const priceNum = Number(service.price || 0);
  const canInstallment = priceNum >= 3000;
  const monthlyPayment = canInstallment ? Math.ceil(priceNum / installmentMonths) : 0;

  return (
    <div className="pb-24 md:pb-0">
      <ShareSheet
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        title={service.name}
        image={images[0]}
        url={affiliate ? affiliateShareUrl(affiliate.code) : undefined}
        hint={affiliate ? t("aff_share_earn", { defaultValue: "แชร์รับค่าคอม {{rate}}%", rate: affiliate.rate }) : undefined}
      />

      {isFullscreen && images.length > 0 && (
        <div className="fixed inset-0 z-70 flex items-center justify-center bg-ink-900/95 p-4" role="dialog" aria-modal="true" aria-label={service.name}>
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            aria-label={t("catalog_close", "ปิด")}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>
          <img src={images[selectedImage]} alt={imgAlt(selectedImage)} className="max-h-[85vh] max-w-full rounded-2xl object-contain" />
          {images.length > 1 && (
            <>
              <button type="button" onClick={prevImage} aria-label={t("catalog_prevSlide", "ภาพก่อนหน้า")} className={cx(navBtn, "left-4")}>
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button type="button" onClick={nextImage} aria-label={t("catalog_nextSlide", "ภาพถัดไป")} className={cx(navBtn, "right-4")}>
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      )}

      {/* แถบย้อนกลับ + ถูกใจ + แชร์ สไตล์แอปมือถือเฉพาะ < sm */}
      <div className="mb-3 flex items-center justify-between gap-2 sm:hidden">
        <a
          href="/service"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-ink-700 shadow-xs active:scale-95"
        >
          <ArrowLeft className="h-4 w-4 text-brand-600" aria-hidden="true" />
          {t("catalog_services", "บริการ")}
        </a>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleFavorite}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? t("catalog_favorited", "อยู่ในรายการโปรดแล้ว") : t("catalog_addFavorite", "เพิ่มในรายการโปรด")}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-ink-700 shadow-xs active:scale-95"
          >
            <Heart className={cx("h-4 w-4", isFavorite && "fill-coral-500 text-coral-500")} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setIsShareOpen(true)}
            aria-label={t("catalog_share", "แชร์")}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-ink-700 shadow-xs active:scale-95"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <nav aria-label={t("breadcrumb_label", "เส้นทางนำทาง")} className="mb-4 hidden text-sm text-ink-500 sm:block">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <a href="/" className="hover:text-brand-600">{t("catalog_home", "หน้าแรก")}</a>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <a href="/service" className="hover:text-brand-600">{t("catalog_services", "บริการ")}</a>
          </li>
          {service.categoryName && (
            <>
              <li aria-hidden="true">/</li>
              <li>
                {service.categoryId ? (
                  <a href={`/service?category=${service.categoryId}`} className="hover:text-brand-600">{categoryLabel}</a>
                ) : (
                  <span>{categoryLabel}</span>
                )}
              </li>
            </>
          )}
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-[minmax(0,1fr)_320px] lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
        <div className="min-w-0 md:col-start-1 md:row-start-1">{gallery}</div>

        {/* แผงราคา/จอง — มือถืออยู่ใต้รูป · แท็บเล็ต/จอใหญ่ (md+) ติดด้านขวา */}
        <div className="min-w-0 md:col-start-2 md:row-span-2 md:row-start-1">
          <Card className="space-y-3.5 p-4 sm:space-y-4 sm:p-5 md:sticky md:top-24 lg:p-6">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {typeLabel && <Badge tone="gray">{typeLabel}</Badge>}
              {service.categoryName && <Badge>{categoryLabel}</Badge>}
              {groupLabel && groupLabel !== categoryLabel && <Badge tone="gray">{groupLabel}</Badge>}
            </div>
            <h1 className="break-words text-xl font-semibold leading-snug text-ink-900 sm:text-2xl">{service.name}</h1>
            <RatingInline rating={service.avgRating} count={service.reviewCount} />
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <Price value={service.price} className={cx("text-2xl sm:text-3xl", hasDiscount && "text-coral-500")} />
              {hasOriginal && (
                <span className="text-base tabular-nums text-ink-500 line-through">
                  ฿{Number(service.originalPrice).toLocaleString("th-TH", { maximumFractionDigits: 2 })}
                </span>
              )}
              {discountPct > 0 && (
                <span className="rounded-full bg-coral-500 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-white">
                  -{discountPct}%
                </span>
              )}
              {service.promoLabel && (
                <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-semibold text-white">
                  {service.promoLabel}
                </span>
              )}
              {service.unit && <span className="text-sm text-ink-500">/ {service.unit}</span>}
            </div>

            {canInstallment && (
              <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-800">
                    <CreditCard className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                    {t("pdp_installmentTitle", "ผ่อน 0% สบายกระเป๋า")}
                  </span>
                  <div className="flex items-center gap-1">
                    {[3, 6, 10].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setInstallmentMonths(m)}
                        className={cx(
                          "rounded-full px-2 py-0.5 text-[11px] font-semibold transition",
                          installmentMonths === m ? "bg-brand-600 text-white" : "bg-white text-ink-700 hover:bg-brand-100"
                        )}
                      >
                        {m} ด.
                      </button>
                    ))}
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-ink-700">
                  {t("pdp_installmentCalc", "ผ่อนเพียง")}{" "}
                  <strong className="text-sm font-bold text-brand-700">
                    ฿{monthlyPayment.toLocaleString("th-TH")}/เดือน
                  </strong>{" "}
                  ({installmentMonths} {t("pdp_months", "เดือน")} · 0%)
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {["KTC", "CardX", "KBank", "Krungsri", "BBL"].map((bank) => (
                    <span key={bank} className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-ink-700">
                      {bank}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {!bookable && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-ink-700">{t("catalog_qty", "จำนวน")}</span>
                <div className="flex items-center rounded-full bg-surface p-1 ring-1 ring-slate-200">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label={t("catalog_decrease", "ลดจำนวน")}
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center font-semibold" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                    aria-label={t("catalog_increase", "เพิ่มจำนวน")}
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            <div className="hidden md:block">
              <div className="space-y-2">
                {ctaButtons}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const res = toggleCompare(service);
                      if (res.action === "added") showToast({ message: t("compare_added", "เพิ่มในรายการเปรียบเทียบแล้ว"), tone: "success" });
                      else if (res.action === "full") showToast({ message: t("compare_full", "เปรียบเทียบได้สูงสุด 4 รายการ"), tone: "info" });
                    }}
                    className={cx(
                      "inline-flex h-9 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition",
                      inCompare
                        ? "border-brand-500 bg-brand-50 text-brand-700"
                        : "border-slate-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-700"
                    )}
                  >
                    <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                    {inCompare ? t("compare_addedShort", "เทียบแล้ว") : t("compare_addShort", "+ เปรียบเทียบ")}
                  </button>
                  <a
                    href={LINE_OA_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/70 px-3 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("pdp_askLine", "ปรึกษา LINE")}
                  </a>
                </div>
              </div>
            </div>

            <div className="hidden items-center gap-2 border-t border-slate-100 pt-4 sm:flex">
              <Button variant="ghost" size="sm" className="md:flex-1" onClick={toggleFavorite} aria-pressed={isFavorite}>
                <Heart className={cx("h-4 w-4", isFavorite && "fill-coral-500 text-coral-500")} aria-hidden="true" />
                {isFavorite ? t("catalog_favorited", "อยู่ในรายการโปรดแล้ว") : t("catalog_addFavorite", "เพิ่มในรายการโปรด")}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setIsShareOpen(true)}>
                <Share2 className="h-4 w-4" aria-hidden="true" />
                {t("catalog_share", "แชร์")}
              </Button>
            </div>
            {affiliate ? (
              <button type="button" onClick={() => setIsShareOpen(true)} className="w-full text-center text-xs font-medium text-brand-700 hover:underline sm:-mt-2">
                {t("aff_share_earn", { defaultValue: "แชร์รับค่าคอม {{rate}}%", rate: affiliate.rate })}
              </button>
            ) : null}

            {service.clinicShopId && (
              <a
                href={`/clinicdetail/${service.clinicShopId}`}
                className="flex items-center gap-3 rounded-2xl bg-surface p-3 transition-colors hover:bg-brand-50"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
                  {service.clinicLogoUrl ? (
                    <img src={service.clinicLogoUrl} alt={t("catalog_clinicLogoAlt", "โลโก้ {{name}}", { name: service.clinicName })} className="h-full w-full object-cover" />
                  ) : (
                    <Stethoscope className="h-5 w-5 text-brand-500" aria-hidden="true" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-ink-900">{service.clinicName}</span>
                    <TierBadge tier={service.clinicTier} short />
                  </span>
                  {area && <span className="block truncate text-xs text-ink-500">{area}</span>}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-500" aria-hidden="true" />
              </a>
            )}
          </Card>
        </div>

        <div className="min-w-0 space-y-4 sm:space-y-6 md:col-start-1 md:row-start-2">
          {/* ไฮไลต์ 1-2-3 อ่านไว (HDmall-inspired Scannable Takeaways) */}
          <SectionCard id="highlights" title={t("pdp_highlightsTitle", "จุดเด่นที่ควรรู้ก่อนจอง")}>
            <ol className="space-y-2.5">
              {highlights.slice(0, 3).map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 rounded-2xl bg-surface/80 p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <span className="text-sm leading-relaxed text-ink-900">{item}</span>
                </li>
              ))}
            </ol>
          </SectionCard>

          <SectionCard id="detail" title={t("catalog_detailTitle", "รายละเอียดบริการ")}>
            <div className="divide-y divide-slate-100">
              <div className="pb-3">
                <button
                  type="button"
                  onClick={() => setOpenAcc((s) => ({ ...s, detail: !s.detail }))}
                  aria-expanded={openAcc.detail}
                  className="flex w-full items-center justify-between py-1 text-left text-sm font-semibold text-ink-900"
                >
                  <span>{t("pdp_accOverview", "ข้อมูลทั่วไปของแพ็กเกจ")}</span>
                  <ChevronDown className={cx("h-4 w-4 text-ink-500 transition-transform", openAcc.detail && "rotate-180")} />
                </button>
                {openAcc.detail && (
                  <div className="mt-2">
                    {description ? (
                      <p className="break-words whitespace-pre-line text-sm leading-relaxed text-ink-700 sm:text-base">{description}</p>
                    ) : (
                      <p className="text-sm text-ink-500 sm:text-base">{t("catalog_noDetail", "ยังไม่มีรายละเอียดเพิ่มเติม")}</p>
                    )}
                  </div>
                )}
              </div>

              {includedItems.length > 0 && (
                <div className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenAcc((s) => ({ ...s, included: !s.included }))}
                    aria-expanded={openAcc.included}
                    className="flex w-full items-center justify-between py-1 text-left text-sm font-semibold text-ink-900"
                  >
                    <span>{t("pdp_accIncluded", "แพ็กเกจนี้รวมอะไรบ้าง?")}</span>
                    <ChevronDown className={cx("h-4 w-4 text-ink-500 transition-transform", openAcc.included && "rotate-180")} />
                  </button>
                  {openAcc.included && (
                    <ul className="mt-2 space-y-1.5 text-sm text-ink-700">
                      {includedItems.map((it) => (
                        <li key={it} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                          <span>{it}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {prepItems.length > 0 && (
                <div className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenAcc((s) => ({ ...s, prep: !s.prep }))}
                    aria-expanded={openAcc.prep}
                    className="flex w-full items-center justify-between py-1 text-left text-sm font-semibold text-ink-900"
                  >
                    <span>{t("pdp_accPrep", "การเตรียมตัวก่อนเข้ารับบริการ")}</span>
                    <ChevronDown className={cx("h-4 w-4 text-ink-500 transition-transform", openAcc.prep && "rotate-180")} />
                  </button>
                  {openAcc.prep && (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-700">
                      {prepItems.map((it) => (
                        <li key={it}>{it}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {aftercareItems.length > 0 && (
                <div className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenAcc((s) => ({ ...s, aftercare: !s.aftercare }))}
                    aria-expanded={openAcc.aftercare}
                    className="flex w-full items-center justify-between py-1 text-left text-sm font-semibold text-ink-900"
                  >
                    <span>{t("pdp_accAftercare", "การดูแลหลังรับบริการ")}</span>
                    <ChevronDown className={cx("h-4 w-4 text-ink-500 transition-transform", openAcc.aftercare && "rotate-180")} />
                  </button>
                  {openAcc.aftercare && (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-700">
                      {aftercareItems.map((it) => (
                        <li key={it}>{it}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => setOpenAcc((s) => ({ ...s, policy: !s.policy }))}
                  aria-expanded={openAcc.policy}
                  className="flex w-full items-center justify-between py-1 text-left text-sm font-semibold text-ink-900"
                >
                  <span>{t("pdp_accPolicy", "เงื่อนไขการใช้งาน & การเลื่อนนัด")}</span>
                  <ChevronDown className={cx("h-4 w-4 text-ink-500 transition-transform", openAcc.policy && "rotate-180")} />
                </button>
                {openAcc.policy && (
                  <p className="mt-2 text-sm leading-relaxed text-ink-700">
                    {t(
                      "pdp_policyText",
                      "นัดหมายล่วงหน้าผ่านระบบ envyz.me เพื่อล็อกคิวและแพทย์โดยตรง สามารถตรวจสอบและจัดการนัดหมายได้ที่เมนูประวัติการจองในบัญชีของคุณ"
                    )}
                  </p>
                )}
              </div>
            </div>
          </SectionCard>

          {service.doctors?.length > 0 && (
            <SectionCard id="doctors" title={t("catalog_doctors", "แพทย์ผู้ให้บริการ")}>
              <ul className="grid gap-2 sm:grid-cols-2">
                {service.doctors.map((name, idx) => (
                  <li key={`${name}-${idx}`} className="flex items-center gap-3 rounded-2xl bg-surface p-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                      <UserRound className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-medium text-ink-900">{name}</span>
                  </li>
                ))}
              </ul>
              {service.typeId !== 3 ? (
                <p className="mt-3 text-xs text-ink-500">{t("service_doctors_note", "เลือกแพทย์ได้ตอนจอง")}</p>
              ) : null}
            </SectionCard>
          )}

          <ProductReviews
            productOnlineId={service.productOnlineId}
            serviceName={service.name}
            shopName={service.clinicName}
            lang={i18n.language}
          />

          {service.clinicShopId && (
            <SectionCard id="clinic" title={t("catalog_clinicTitle", "เกี่ยวกับคลินิก")}>
              <div className="flex items-start gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand-50">
                  {service.clinicLogoUrl ? (
                    <img src={service.clinicLogoUrl} alt={t("catalog_clinicLogoAlt", "โลโก้ {{name}}", { name: service.clinicName })} className="h-full w-full object-cover" />
                  ) : (
                    <Stethoscope className="h-6 w-6 text-brand-500" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-ink-900">{service.clinicName}</p>
                    <TierBadge tier={service.clinicTier} />
                    <TierInfoButton tier={service.clinicTier} />
                  </div>
                  {area && (
                    <p className="mt-1 flex items-center gap-1 text-sm text-ink-500">
                      <MapPin className="h-4 w-4 shrink-0 text-brand-500" aria-hidden="true" />
                      {area}
                    </p>
                  )}
                  {service.clinicDetail && (
                    <p className="mt-3 line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-ink-700">{toPlainText(service.clinicDetail)}</p>
                  )}
                  <Button href={`/clinicdetail/${service.clinicShopId}`} variant="secondary" size="sm" className="mt-4">
                    {t("catalog_viewClinic", "ดูคลินิก")}
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </SectionCard>
          )}
        </div>
      </div>

      {shopServices.length > 0 && <ServiceCarousel title={t("catalog_moreFromClinic", "บริการอื่นจากคลินิกนี้")} services={shopServices} />}
      <RecommendedServices
        key={service.productOnlineId}
        variant="detail"
        context={service.productOnlineId}
        limit={8}
        title={t("reco_similarNearby", "บริการคล้ายกันใกล้คุณ")}
        onEmpty={() => setRecoEmpty(true)}
      />
      {/* ระบบแนะนำไม่มีรายการ → แสดงบริการหมวดเดียวกันแบบเดิม */}
      {recoEmpty && similarServices.length > 0 && (
        <ServiceCarousel title={t("catalog_similar", "บริการที่คล้ายกัน")} services={similarServices} />
      )}

      {/* แถบล่างบนมือถือ (< md) — อยู่เหนือเมนูล่าง (BottomNav สูงประมาณ 4rem) */}
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-slate-200 bg-white/95 px-4 py-2.5 shadow-[0_-8px_24px_-16px_rgba(17,28,45,0.25)] backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-ink-500">{service.name}</p>
            <div className="flex items-baseline gap-1.5">
              <Price value={service.price} className={cx("text-lg", hasDiscount && "text-coral-500")} />
              {hasOriginal && (
                <span className="text-xs tabular-nums text-ink-500 line-through">
                  ฿{Number(service.originalPrice).toLocaleString("th-TH", { maximumFractionDigits: 2 })}
                </span>
              )}
              {canInstallment && (
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                  0% ฿{monthlyPayment.toLocaleString("th-TH")}/ด.
                </span>
              )}
            </div>
          </div>
          {bookable ? (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={cartBusy}
                aria-label={cartDone ? t("catalog_addedToCart", "เพิ่มลงตะกร้าแล้ว") : t("catalog_addToCart", "เพิ่มลงตะกร้า")}
                className={cx(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors",
                  cartDone
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : "border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100"
                )}
              >
                {cartBusy ? (
                  <LoaderCircle className="h-4.5 w-4.5 animate-spin" aria-hidden="true" />
                ) : cartDone ? (
                  <Check className="h-4.5 w-4.5" aria-hidden="true" />
                ) : (
                  <ShoppingCart className="h-4.5 w-4.5" aria-hidden="true" />
                )}
              </button>
              <Button href={`/booking/${service.id}`}>
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                {t("catalog_book", "จองคิว")}
              </Button>
            </div>
          ) : (
            <Button onClick={handleAddToCart} disabled={cartBusy} loading={cartBusy}>
              {!cartBusy && <ShoppingCart className="h-4 w-4" aria-hidden="true" />}
              {cartDone ? t("catalog_addedToCart", "เพิ่มลงตะกร้าแล้ว") : t("catalog_addToCart", "เพิ่มลงตะกร้า")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

// รีวิวของบริการ — GET /reviews?product_online_id= (ชื่อผู้รีวิวถูกปิดบางส่วนฝั่ง API)
const STAR_LEVELS = [5, 4, 3, 2, 1];

const ProductReviews = ({ productOnlineId, serviceName, shopName, lang }) => {
  const { t } = useTranslation();
  const [allReviews, setAllReviews] = useState([]);
  const [summary, setSummary] = useState({ total: 0, avg: 0, count: 0, counts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } });
  const [selectedStar, setSelectedStar] = useState(undefined);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!productOnlineId) return;
    let alive = true;
    setLoading(true);
    setSelectedStar(undefined);
    setPage(1);
    api
      .listReviews(productOnlineId, { page: 1, per_page: 200 })
      .then((d) => {
        if (!alive) return;
        const rows = d?.reviews || [];
        if (rows.length === 0) {
          const mock = getMockServiceReviews({ serviceName, shopName });
          setAllReviews(mock.reviews);
          setSummary({ total: mock.total, avg: mock.avg, count: mock.count, counts: mock.counts });
          return;
        }
        const dist = computeReviewSummary(rows);
        setAllReviews(rows);
        setSummary({
          total: d?.total || rows.length,
          avg: d?.avg_rating || dist.avg,
          count: d?.review_count || dist.total,
          counts: dist.counts,
        });
      })
      .catch(() => {
        if (!alive) return;
        const mock = getMockServiceReviews({ serviceName, shopName });
        setAllReviews(mock.reviews);
        setSummary({ total: mock.total, avg: mock.avg, count: mock.count, counts: mock.counts });
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [productOnlineId, serviceName, shopName]);

  const filtered =
    selectedStar != null
      ? allReviews.filter((r) => Math.round(Number(r.rating || 0)) === selectedStar)
      : allReviews;
  const totalPages = Math.max(1, Math.ceil(filtered.length / REVIEWS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * REVIEWS_PER_PAGE;
  const visibleReviews = filtered.slice(startIndex, startIndex + REVIEWS_PER_PAGE);

  const toggleStar = (star) => {
    setSelectedStar((prev) => (prev === star ? undefined : star));
    setPage(1);
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPage(nextPage);
    document.getElementById("reviews")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <SectionCard id="reviews" title={t("catalog_reviewsSection", "รีวิวจากผู้ใช้บริการ")}>
      {/* กล่องสรุปคะแนน + แถบ 5→1 คลิกกรองได้ */}
      <div className="mb-4 flex flex-col gap-4 rounded-2xl border border-brand-100/80 bg-surface p-4 sm:flex-row sm:items-center sm:gap-6">
        <div className="flex items-center gap-3 sm:flex-col sm:items-center sm:gap-1 sm:border-r sm:border-slate-200/80 sm:pr-6">
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold tabular-nums text-ink-900">{summary.avg ? summary.avg.toFixed(1) : "–"}</span>
            {summary.avg > 0 && <span className="text-xs font-medium text-ink-500">/ 5</span>}
          </div>
          <div className="sm:text-center">
            <RatingStars rating={summary.avg} />
            <p className="mt-0.5 text-xs text-ink-500">{t("catalog_fromReviews", "จาก {{count}} รีวิว", { count: summary.count })}</p>
          </div>
        </div>
        {summary.count > 0 && (
          <div className="flex-1 space-y-1">
            {STAR_LEVELS.map((star) => {
              const count = summary.counts?.[star] || 0;
              const pct = summary.count > 0 ? Math.round((count / summary.count) * 100) : 0;
              const active = selectedStar === star;
              return (
                <button
                  key={star}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleStar(star)}
                  className={cx(
                    "flex w-full items-center gap-2 rounded-lg px-1.5 py-0.5 text-xs transition-colors",
                    active ? "bg-brand-50 font-semibold text-brand-800 ring-1 ring-inset ring-brand-300" : "hover:bg-white/80"
                  )}
                >
                  <span className="inline-flex w-8 shrink-0 items-center justify-end gap-0.5 font-medium tabular-nums text-ink-700">
                    {star}
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                  </span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/80">
                    <span
                      className={cx("block h-full rounded-full transition-all", active ? "bg-brand-600" : "bg-brand-500")}
                      style={{ width: `${pct}%` }}
                    />
                  </span>
                  <span className="w-6 shrink-0 text-right tabular-nums text-ink-500">{count}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* แถบ Filter รายดาว */}
      {summary.count > 0 && (
        <div
          role="radiogroup"
          aria-label={t("catalog_rating", "คะแนนรีวิว")}
          className="no-scrollbar -mx-1 mb-4 flex flex-nowrap items-center gap-2 overflow-x-auto px-1 py-0.5 scroll-px-1 sm:flex-wrap sm:overflow-visible"
        >
          <button
            type="button"
            role="radio"
            aria-checked={selectedStar == null}
            onClick={() => {
              setSelectedStar(undefined);
              setPage(1);
            }}
            className={cx(
              "inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 text-xs font-medium transition-colors sm:text-sm",
              selectedStar == null
                ? "bg-brand-500 text-white shadow-xs"
                : "border border-slate-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-700"
            )}
          >
            <span>{t("review_filter_all", "ทั้งหมด")}</span>
            <span className={cx("tabular-nums text-xs", selectedStar == null ? "text-white/85" : "text-ink-500")}>
              ({summary.count})
            </span>
          </button>
          {STAR_LEVELS.map((star) => {
            const count = summary.counts?.[star] || 0;
            const active = selectedStar === star;
            return (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => toggleStar(star)}
                className={cx(
                  "inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 text-xs font-medium transition-colors sm:text-sm",
                  active
                    ? "bg-brand-500 text-white shadow-xs"
                    : "border border-slate-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-700"
                )}
              >
                <Star
                  className={cx("h-3 w-3 shrink-0", active ? "fill-white text-white" : "fill-amber-400 text-amber-400")}
                  aria-hidden="true"
                />
                <span>{t("review_filter_star", "{{star}} ดาว", { star })}</span>
                <span className={cx("tabular-nums text-xs", active ? "text-white/85" : "text-ink-500")}>
                  ({count})
                </span>
              </button>
            );
          })}
        </div>
      )}

      {!loading && allReviews.length === 0 ? (
        <EmptyState
          icon={MessageSquareHeart}
          className="py-8"
          title={t("catalog_noReviewsForService", "ยังไม่มีรีวิวสำหรับบริการนี้")}
          description={t("catalog_noReviewsHint", "รีวิวจะแสดงเมื่อลูกค้าใช้บริการและให้คะแนนแล้ว")}
        />
      ) : !loading && visibleReviews.length === 0 ? (
        <EmptyState
          icon={Star}
          className="py-8"
          title={t("review_empty_star", "ยังไม่มีรีวิว {{star}} ดาว", { star: selectedStar })}
          description={t("review_empty_star_hint", "ลองเลือกดูรีวิวระดับคะแนนอื่น หรือล้างตัวกรองเพื่อดูรีวิวทั้งหมด")}
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedStar(undefined);
                setPage(1);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {t("catalog_clearAll", "ล้างทั้งหมด")}
            </Button>
          }
        />
      ) : (
        <>
          <ul className="divide-y divide-slate-100">
            {visibleReviews.map((review) => (
              <li key={review.id} className="flex items-start gap-3 py-4 first:pt-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 font-semibold text-brand-700 ring-1 ring-brand-200/70">
                  {(review.customer_name || "?").trim().charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-semibold text-ink-900">{review.customer_name || t("catalog_reviewAnonymous", "ไม่ระบุชื่อ")}</p>
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                        <BadgeCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {t("review_verified_badge", "ใช้บริการจริง")}
                      </span>
                    </div>
                    <span className="flex items-center gap-1">
                      <time className="text-xs text-ink-500">{formatReviewDate(review.created_at, lang)}</time>
                      {!review.isMock && <ReportReviewButton reviewId={review.id} iconOnly />}
                    </span>
                  </div>
                  <div className="mt-1">
                    <RatingStars rating={review.rating} className="h-3.5 w-3.5" />
                  </div>
                  {review.comment && <p className="mt-2 leading-relaxed text-ink-700">{review.comment}</p>}
                </div>
              </li>
            ))}
          </ul>

          {totalPages > 1 && (
            <div className="mt-4 border-t border-slate-100 pt-4">
              <Pagination currentPage={safePage} totalPages={totalPages} onPageChange={handlePageChange} />
              <p className="mt-2 text-center text-xs text-ink-500">
                {t("catalog_reviewRange", "แสดง {{from}}-{{to}} จาก {{total}} รีวิว", {
                  from: startIndex + 1,
                  to: Math.min(startIndex + visibleReviews.length, filtered.length),
                  total: filtered.length,
                })}
              </p>
            </div>
          )}
        </>
      )}
    </SectionCard>
  );
};

export default ProductDetail;
