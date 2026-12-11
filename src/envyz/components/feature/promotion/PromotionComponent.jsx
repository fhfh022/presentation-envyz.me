// PromotionComponent.jsx — หน้า /promotion "โปรโมชันและดีลพิเศษ"
// แยกโครงสร้างจาก /service อย่างชัดเจน:
// - ไม่มี sidebar กรองด้านซ้าย → เปิดกว้าง 4 คอลัมน์เต็มหน้า (Discovery / Deals Hub)
// - แถบสิทธิประโยชน์จริงของ envyz (แต้มคลินิก / สิทธิ์สมาชิก / จองออนไลน์)
// - แถบกรองดีลด่วนแนวนอนตามงบประมาณ + ประเภท + จังหวัด + เรียงราคาเริ่มต้นต่ำสุดเป็นค่าเริ่มต้น
// - พร้อมรองรับสินค้าลดราคาจริง (original_price / discount_percent) อัตโนมัติทันทีเมื่อ API ส่งมา
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Crown,
  Flame,
  Percent,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Ticket,
  Clock,
  Check,
  X,
} from "lucide-react";
import api from "@/lib/api";
import { showToast } from "@/lib/toast";
import { Button, Container, SelectField, cx } from "@/components/ui";
import { getMockCoupons, getSavedMockCoupons, toggleSaveMockCoupon } from "@/lib/qaMock";
import ImageSlide from "@/components/common/Ui/ImageSlide";
import ProductCard from "@/components/common/Ui/productCard";
import { CAROUSEL_LIST, CAROUSEL_PRODUCT_ITEM } from "@/components/common/Ui/carouselControls";
import Pagination from "@/components/common/Ui/pagination";
import NoProductsFound from "@/components/common/Ui/noProductsFound";
import { ProductListSkeleton, PRODUCT_GRID } from "@/components/common/Ui/productCardSkeleton";
import { catalogToService, toPage, useCatalogRefs } from "@/components/feature/service/catalogShared";
import { useServiceGroups } from "@/components/feature/service/catalogGroups";

const PER_PAGE = 16;

const BUDGET_PRESETS = [
  { id: "all", key: "promo_budget_all", fallback: "ทั้งหมด" },
  { id: "under500", key: "promo_budget_500", fallback: "≤ ฿500", max: 500 },
  { id: "under1500", key: "promo_budget_1500", fallback: "≤ ฿1,500", max: 1500 },
  { id: "under3000", key: "promo_budget_3000", fallback: "≤ ฿3,000", max: 3000 },
  { id: "over3000", key: "promo_budget_3000plus", fallback: "฿3,000+", min: 3000 },
];

const TYPE_OPTIONS = [
  { id: "", key: "catalog_all", fallback: "ทั้งหมด" },
  { id: "1", key: "catalog_typeChecking", fallback: "ตรวจ" },
  { id: "2", key: "catalog_typeCourse", fallback: "คอร์ส" },
  { id: "3", key: "catalog_typeProduct", fallback: "สินค้า" },
];

const DISCOUNT_PRESETS = [
  { value: 0, key: "catalog_all", fallback: "ทั้งหมด" },
  { value: 10, key: "promo_discount_10", fallback: "ลด 10%+" },
  { value: 20, key: "promo_discount_20", fallback: "ลด 20%+" },
  { value: 30, key: "promo_discount_30", fallback: "ลด 30%+" },
];

const RATING_OPTIONS = [
  { value: "", key: "catalog_all", fallback: "ทั้งหมด" },
  { value: "5", label: "5" },
  { value: "4", key: "catalog_ratingUp", fallback: "4 ขึ้นไป", n: 4 },
  { value: "3", key: "catalog_ratingUp", fallback: "3 ขึ้นไป", n: 3 },
];

const TIER_OPTIONS = [
  { value: "", key: "catalog_all", fallback: "ทั้งหมด" },
  { value: "gold", key: "catalog_tier_gold", fallback: "ทอง" },
  { value: "silver", key: "catalog_tier_silver", fallback: "เงิน" },
  { value: "bronze", key: "catalog_tier_bronze", fallback: "ทองแดง" },
];

const discountPctOf = (s) => {
  if (!s) return 0;
  if (Number(s.discountPercent) > 0) return Number(s.discountPercent);
  const orig = Number(s.originalPrice);
  const price = Number(s.price);
  if (orig > price && price > 0) return Math.round(((orig - price) / orig) * 100);
  return 0;
};

const isDiscountedService = (s) => discountPctOf(s) > 0;

const PromotionComponent = () => {
  const { t, i18n } = useTranslation();
  const { provinces } = useCatalogRefs();
  const serviceGroups = useServiceGroups(i18n.language);

  const [budget, setBudget] = useState("all");
  const [onlyDiscount, setOnlyDiscount] = useState(false);
  const [minDiscount, setMinDiscount] = useState(0);
  const [groupId, setGroupId] = useState("");
  const [typeId, setTypeId] = useState("");
  const [province, setProvince] = useState("");
  const [minRating, setMinRating] = useState("");
  const [tier, setTier] = useState("");
  const [sort, setSort] = useState("price_asc");
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [state, setState] = useState({ rows: [], total: 0, loading: true, error: "" });
  const [filterOpen, setFilterOpen] = useState(false);
  const [groupAccordionOpen, setGroupAccordionOpen] = useState(false);
  const [draft, setDraft] = useState({
    minDiscount: 0,
    groupId: "",
    typeId: "",
    province: "",
    minRating: "",
    tier: "",
  });
  const [sheetMounted, setSheetMounted] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const sheetPanelRef = useRef(null);
  const dragStartRef = useRef({ y: 0, time: 0 });
  const [coupons, setCoupons] = useState([]);
  const [savedCodes, setSavedCodes] = useState([]);
  const [countdownText, setCountdownText] = useState("05 : 42 : 18");

  useEffect(() => {
    setCoupons(getMockCoupons());
    setSavedCodes(getSavedMockCoupons());
    const updateTimer = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      const sec = Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
      const h = String(Math.floor(sec / 3600)).padStart(2, "0");
      const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
      const s = String(sec % 60).padStart(2, "0");
      setCountdownText(`${h} : ${m} : ${s}`);
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleToggleCoupon = (code) => {
    const next = toggleSaveMockCoupon(code);
    setSavedCodes(next);
    const saved = next.includes(code);
    showToast({
      message: saved
        ? t("promo_couponSaved", "เก็บโค้ด {{code}} แล้ว — ใช้ได้ในหน้าตะกร้า", { code })
        : t("promo_couponRemoved", "นำโค้ด {{code}} ออกแล้ว", { code }),
      tone: saved ? "success" : "info",
    });
  };

  const openFilterSheet = () => {
    setDraft({ minDiscount, groupId, typeId, province, minRating, tier });
    setFilterOpen(true);
  };

  const applyDraft = () => {
    setMinDiscount(draft.minDiscount);
    setGroupId(draft.groupId);
    setTypeId(draft.typeId);
    setProvince(draft.province);
    setMinRating(draft.minRating);
    setTier(draft.tier);
    setPage(1);
    setFilterOpen(false);
  };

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
      setFilterOpen(false);
    }
  };

  // แอนิเมชันสไลด์ขึ้น-ลงของ Bottom Sheet: แยก mount ออกจาก trigger เพื่อให้ DOM วาดสถานะ translate-y-full ก่อนทุกครั้ง
  useEffect(() => {
    if (filterOpen) {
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
  }, [filterOpen]);

  useEffect(() => {
    if (!sheetMounted || !filterOpen) return;
    sheetPanelRef.current?.getBoundingClientRect();
    const raf = window.requestAnimationFrame(() => setSheetVisible(true));
    return () => window.cancelAnimationFrame(raf);
  }, [sheetMounted, filterOpen]);

  // ล็อกการเลื่อนพื้นหลังแบบสมบูรณ์บนมือถือเมื่อเปิด Bottom Sheet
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
      if (e.key === "Escape") setFilterOpen(false);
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
  }, [sheetMounted]);

  const activeBudget = BUDGET_PRESETS.find((b) => b.id === budget) || BUDGET_PRESETS[0];

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    const apiSort = sort === "discount_desc" ? "price_asc" : sort;
    api
      .browseServices({
        group_id: groupId ? Number(groupId) : undefined,
        pdo_type_id: typeId ? Number(typeId) : undefined,
        province: province || undefined,
        price_min: activeBudget.min,
        price_max: activeBudget.max,
        min_rating: minRating ? Number(minRating) : undefined,
        tier: tier || undefined,
        sort: apiSort,
        active_page: page - 1,
        per_page: PER_PAGE,
      })
      .then((data) => {
        if (!alive) return;
        const pageData = toPage(data, catalogToService);
        setState({ ...pageData, loading: false, error: "" });
      })
      .catch((err) => {
        if (!alive) return;
        setState({ rows: [], total: 0, loading: false, error: err?.message || "" });
      });
    return () => {
      alive = false;
    };
  }, [groupId, typeId, province, activeBudget.min, activeBudget.max, minRating, tier, sort, page, reload]);

  const discountedCount = useMemo(
    () => state.rows.filter(isDiscountedService).length,
    [state.rows]
  );

  const topDeals = useMemo(() => {
    return state.rows
      .filter(isDiscountedService)
      .sort(
        (a, b) =>
          discountPctOf(b) - discountPctOf(a) ||
          (Number(b.discountAmount) || 0) - (Number(a.discountAmount) || 0)
      )
      .slice(0, 4);
  }, [state.rows]);

  const dealStats = useMemo(() => {
    let maxPct = 0;
    let maxSave = 0;
    for (const s of state.rows) {
      const pct = discountPctOf(s);
      const save = Number(s.discountAmount) || 0;
      if (pct > maxPct) maxPct = pct;
      if (save > maxSave) maxSave = save;
    }
    return { maxPct, maxSave };
  }, [state.rows]);

  const visibleRows = useMemo(() => {
    const base = state.rows.filter((s) => {
      if (onlyDiscount && !isDiscountedService(s)) return false;
      if (minDiscount > 0 && discountPctOf(s) < minDiscount) return false;
      return true;
    });
    if (sort === "discount_desc") {
      return [...base].sort((a, b) => discountPctOf(b) - discountPctOf(a));
    }
    return base;
  }, [state.rows, onlyDiscount, minDiscount, sort]);

  const clientFiltered = onlyDiscount || minDiscount > 0;
  const displayTotal = clientFiltered ? visibleRows.length : state.total;
  const totalPages = clientFiltered ? 1 : Math.max(1, Math.ceil(state.total / PER_PAGE));
  const hasFilters =
    budget !== "all" ||
    onlyDiscount ||
    minDiscount > 0 ||
    Boolean(groupId) ||
    Boolean(typeId) ||
    Boolean(province) ||
    Boolean(minRating) ||
    Boolean(tier);
  const mobileSheetFilterCount =
    (minDiscount > 0 ? 1 : 0) +
    (groupId ? 1 : 0) +
    (typeId ? 1 : 0) +
    (province ? 1 : 0) +
    (minRating ? 1 : 0) +
    (tier ? 1 : 0);

  const resetFilters = () => {
    setBudget("all");
    setOnlyDiscount(false);
    setMinDiscount(0);
    setGroupId("");
    setTypeId("");
    setProvince("");
    setMinRating("");
    setTier("");
    setSort("price_asc");
    setPage(1);
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPage(nextPage);
    document.getElementById("promo-deals")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const title = t("promo_page_title", "โปรโมชันและดีลพิเศษ");

  const perks = [
    {
      icon: Sparkles,
      tone: "bg-brand-50 text-brand-700",
      title: t("promo_perk_points_title", "ใช้แต้มคลินิกเป็นส่วนลดได้"),
      desc: t("promo_perk_points_desc", "แลกแต้มคลินิกเป็นส่วนลดตอนชำระเงิน"),
      href: "/profile/envyzmember",
    },
    {
      icon: Crown,
      tone: "bg-brand-100/75 text-brand-800",
      title: t("promo_perk_member_title", "สิทธิประโยชน์สมาชิก envyz"),
      desc: t("promo_perk_member_desc", "สะสมระดับ Silver–Diamond รับสิทธิพิเศษ"),
      href: "/profile/envyzmember",
    },
    {
      icon: ShieldCheck,
      tone: "bg-brand-50 text-brand-600",
      title: t("promo_perk_price_title", "ราคาโปร่งใส จองออนไลน์ได้ทันที"),
      desc: t("promo_perk_price_desc", "เทียบราคาและรีวิวจริง ไม่มีบวกเพิ่ม"),
      onClick: () => document.getElementById("promo-deals")?.scrollIntoView({ behavior: "smooth", block: "start" }),
    },
  ];

  return (
    <Container className="py-3.5 sm:py-8">
      <nav aria-label={t("breadcrumb_label", "เส้นทางนำทาง")} className="mb-3 hidden text-sm text-ink-500 sm:block">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <a href="/" className="hover:text-brand-600">
              {t("catalog_home", "หน้าแรก")}
            </a>
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true">/</span>
            <span className="text-ink-700">{t("Promotion", "โปรโมชัน")}</span>
          </li>
        </ol>
      </nav>

      <section className="relative mb-3.5 overflow-hidden rounded-card bg-linear-to-r from-brand-500 to-brand-400 px-4 py-3.5 text-white shadow-[var(--shadow-card)] sm:mb-6 sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-44 w-44 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-2 sm:gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 max-w-2xl space-y-1.5 sm:space-y-2.5">
            <span className="hidden items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white ring-1 ring-inset ring-white/30 backdrop-blur-xs sm:inline-flex">
              <Tag className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
              {t("Promotion", "โปรโมชัน")}
            </span>
            <div className="flex items-center justify-between gap-2.5 sm:block">
              <h1 className="truncate text-lg font-semibold tracking-tight text-white sm:text-3xl">{title}</h1>
              <Button
                variant="secondary"
                size="sm"
                href="/service"
                className="shrink-0 border-white/60 bg-white px-3 text-xs text-brand-700 hover:bg-brand-50 sm:hidden"
              >
                {t("nav_services", "บริการ")}
                <ArrowRight className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              </Button>
            </div>
            <p className="line-clamp-2 text-xs leading-relaxed text-white/90 sm:line-clamp-none sm:text-base">
              {t(
                "promo_page_subtitle",
                "รวมดีลคุ้มค่า คอร์สราคาพิเศษ และบริการยอดนิยมจากคลินิกบน envyz.me — เปรียบเทียบและจองออนไลน์ได้ทันที"
              )}
            </p>
          </div>
          <div className="hidden shrink-0 flex-wrap gap-2 sm:flex">
            <Button variant="secondary" href="/service" className="border-white/60 bg-white text-brand-700 hover:bg-brand-50">
              {t("promo_browse_all", "ดูบริการทั้งหมด")}
              <ArrowRight className="h-4 w-4 text-brand-600" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>

      <ImageSlide autoPlayInterval={6000} />

      {/* แถบสิทธิประโยชน์จริงของ envyz (เลื่อนแนวนอนบนมือถือ, 3 คอลัมน์ตั้งแต่แท็บเล็ต md: ขึ้นไป) */}
      <section
        className="no-scrollbar relative -mx-4 mt-3.5 flex flex-nowrap gap-2.5 overflow-x-auto px-4 pb-1 scroll-px-4 snap-x snap-mandatory sm:-mx-6 sm:mt-5 sm:gap-3 sm:px-6 sm:pb-1.5 sm:scroll-px-6 md:mx-0 md:mt-6 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0"
        aria-label={t("promo_perks_aria", "สิทธิพิเศษและส่วนลด")}
      >
        {perks.map((p) => {
          const Icon = p.icon;
          const inner = (
            <>
              <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl sm:h-10 sm:w-10", p.tone)}>
                <Icon className="h-4.5 w-4.5 sm:h-5 sm:w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold leading-snug text-ink-900 sm:whitespace-normal sm:text-sm">{p.title}</p>
                <p className="mt-0.5 line-clamp-1 text-[11px] leading-relaxed text-ink-500 sm:line-clamp-none sm:text-xs">{p.desc}</p>
              </div>
              {p.href ? (
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600"
                  aria-hidden="true"
                />
              ) : null}
            </>
          );
          const cardCls =
            "group card card-hover flex w-[252px] shrink-0 snap-start items-center gap-2.5 self-stretch p-3 text-left sm:w-[276px] sm:gap-3 sm:p-3.5 md:w-auto lg:p-4";
          if (p.href) {
            return (
              <a key={p.title} href={p.href} className={cardCls}>
                {inner}
              </a>
            );
          }
          return (
            <button key={p.title} type="button" onClick={p.onClick} className={cardCls}>
              {inner}
            </button>
          );
        })}
      </section>

      {/* แถบเก็บคูปองส่วนลด (Collect Vouchers — แสดงในโหมด QA Mock) */}
      {coupons.length > 0 && (
        <section className="mt-4 sm:mt-6" aria-label={t("promo_couponsAria", "คูปองส่วนลดพิเศษ")}>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-ink-900 sm:text-base">
              <Ticket className="h-4 w-4 text-coral-500" aria-hidden="true" />
              {t("promo_collectCoupons", "เก็บโค้ดส่วนลดเพิ่ม")}
            </h2>
            <span className="text-xs text-ink-500">{t("promo_couponHint", "ใช้ลดเพิ่มได้ที่หน้าตะกร้า")}</span>
          </div>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
            {coupons.map((cp) => {
              const saved = savedCodes.includes(cp.code);
              return (
                <div
                  key={cp.code}
                  className="flex w-72 shrink-0 items-center justify-between gap-3 rounded-2xl border border-dashed border-coral-500/40 bg-linear-to-r from-brand-50/60 via-white to-white p-3.5 shadow-2xs sm:w-auto"
                >
                  <div className="min-w-0">
                    <span className="inline-block rounded-full bg-coral-500 px-2 py-0.5 text-[11px] font-bold text-white">
                      {cp.badge}
                    </span>
                    <p className="mt-1 line-clamp-1 text-xs font-semibold text-ink-900 sm:text-sm">
                      {i18n.language?.startsWith("en") ? cp.titleEn : cp.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-500">
                      โค้ด: <strong className="font-mono text-ink-900">{cp.code}</strong> · {cp.expiryLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleCoupon(cp.code)}
                    className={cx(
                      "inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-semibold transition",
                      saved
                        ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "bg-coral-500 text-white hover:bg-coral-500/90"
                    )}
                  >
                    {saved && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    {saved ? t("promo_savedBtn", "เก็บแล้ว") : t("promo_saveBtn", "เก็บโค้ด")}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* โซนดีลลดแรงสุด (Top Deals Spotlight — แสดงเมื่อมีบริการลดราคา ≥ 2 รายการและยังไม่ได้ติดตัวกรอง) */}
      {!state.loading && !state.error && !hasFilters && page === 1 && topDeals.length >= 2 ? (
        <section
          className="mt-4 rounded-card border border-coral-500/20 bg-linear-to-br from-red-50/60 via-white to-amber-50/40 p-4 sm:mt-8 sm:p-5"
          aria-labelledby="promo-top-deals-heading"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="promo-top-deals-heading" className="flex items-center gap-1.5 text-base font-semibold text-ink-900 sm:gap-2 sm:text-xl">
                  <Flame className="h-5 w-5 shrink-0 text-coral-500" aria-hidden="true" />
                  <span>{t("promo_top_deals_title", "ดีลลดแรงสุด")}</span>
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-ink-900 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-white">
                  <Clock className="h-3 w-3 text-amber-glow" aria-hidden="true" />
                  {countdownText}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-ink-500 sm:text-sm">
                {t("promo_top_deals_sub", "คัดดีลที่ลดราคาสูงสุดให้เลือกจองได้ทันที")}
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setOnlyDiscount(true);
                setSort("discount_desc");
                setPage(1);
                document.getElementById("promo-deals")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              <Percent className="h-3.5 w-3.5 text-coral-500" aria-hidden="true" />
              {t("promo_sort_discount", "ส่วนลดสูงสุด")}
            </Button>
          </div>
          <ul className={CAROUSEL_LIST}>
            {topDeals.map((service) => (
              <li key={`top-${service.id}`} className={CAROUSEL_PRODUCT_ITEM}>
                <ProductCard service={service} showSavings />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* โซนดีลเต็มความกว้าง (ไม่มี sidebar เหมือน /service) */}
      <section id="promo-deals" className="mt-4 scroll-mt-28 space-y-3 sm:mt-8 sm:space-y-5" aria-labelledby="promo-deals-heading">
        <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3">
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h2 id="promo-deals-heading" className="flex items-center gap-1.5 text-base font-semibold text-ink-900 sm:gap-2 sm:text-xl">
                <Tag className="h-4.5 w-4.5 shrink-0 text-coral-500 sm:h-5 sm:w-5" aria-hidden="true" />
                <span className="truncate">
                  {onlyDiscount
                    ? t("promo_section_discounted", "ดีลลดราคาพิเศษ")
                    : t("promo_section_deals", "ดีลคุ้มค่าตามงบประมาณ")}
                </span>
              </h2>
              {!state.loading && !state.error && displayTotal > 0 ? (
                <p className="shrink-0 text-xs text-ink-500 sm:hidden" aria-live="polite">
                  {t("catalog_resultCount", "พบ {{count}} รายการ", { count: displayTotal })}
                </p>
              ) : null}
            </div>
            <p className="mt-0.5 text-xs text-ink-500 sm:text-sm">
              {discountedCount > 0
                ? t("promo_discounted_found", "พบ {{count}} รายการที่มีราคาพิเศษลดจากราคาปกติ", { count: discountedCount })
                : t("promo_value_hint", "เรียงจากราคาเริ่มต้นคุ้มค่าที่สุด เพื่อให้เปรียบเทียบและเลือกจองได้ง่าย")}
            </p>
          </div>
          {!state.loading && !state.error && displayTotal > 0 ? (
            <p className="hidden text-sm text-ink-500 sm:block" aria-live="polite">
              {t("catalog_resultCount", "พบ {{count}} รายการ", { count: displayTotal })}
            </p>
          ) : null}
        </div>

        {/* มือถือ (< sm): แถบควบคุมเดียว (ตัวกรอง Bottom Sheet + เฉพาะลดราคา + เรียงตาม) + แถบงบด่วน 1 แถว */}
        <div className="space-y-2.5 sm:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openFilterSheet}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-ink-300 bg-white px-3.5 text-sm font-medium text-ink-900 hover:border-brand-400"
            >
              <SlidersHorizontal className="h-4 w-4 text-brand-600" aria-hidden="true" />
              {t("catalog_filters", "ตัวกรอง")}
              {mobileSheetFilterCount > 0 && (
                <span className="rounded-full bg-brand-500 px-1.5 text-xs font-semibold text-white">
                  {mobileSheetFilterCount}
                </span>
              )}
            </button>

            {discountedCount > 0 ? (
              <button
                type="button"
                aria-pressed={onlyDiscount}
                onClick={() => {
                  setOnlyDiscount((v) => !v);
                  setPage(1);
                }}
                className={cx(
                  "inline-flex h-10 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 text-xs font-medium transition-colors",
                  onlyDiscount
                    ? "bg-coral-500 text-white shadow-xs"
                    : "border border-slate-200 bg-white text-ink-700"
                )}
              >
                <Percent className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t("promo_only_discounted", "เฉพาะลดราคา")}
              </button>
            ) : null}

            <div className="ml-auto shrink-0">
              <SelectField
                pill
                size="compact"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                aria-label={t("catalog_sort", "เรียงตาม")}
                className="max-w-36 truncate pl-3 pr-8 text-xs"
              >
                {discountedCount > 0 ? (
                  <option value="discount_desc">{t("promo_sort_discount", "ส่วนลดสูงสุด")}</option>
                ) : null}
                <option value="price_asc">{t("catalog_sortPriceAsc", "ราคาน้อยไปมาก")}</option>
                <option value="rating">{t("catalog_sortRating", "คะแนนรีวิว")}</option>
                <option value="newest">{t("catalog_sortLatest", "ล่าสุด")}</option>
                <option value="price_desc">{t("catalog_sortPriceDesc", "ราคามากไปน้อย")}</option>
              </SelectField>
            </div>
          </div>

          <div
            className="no-scrollbar relative -mx-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-4 py-0.5 scroll-px-4"
            role="group"
            aria-label={t("promo_section_deals", "ดีลคุ้มค่าตามงบประมาณ")}
          >
            {BUDGET_PRESETS.map((b) => {
              const active = budget === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setBudget(b.id);
                    setPage(1);
                  }}
                  className={cx(
                    "inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-full px-3 text-xs font-medium tabular-nums transition-colors",
                    active
                      ? "bg-brand-500 text-white shadow-xs shadow-brand-500/25"
                      : "border border-slate-200 bg-white text-ink-700"
                  )}
                >
                  {t(b.key, b.fallback)}
                </button>
              );
            })}
          </div>

          {mobileSheetFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {minDiscount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMinDiscount(0);
                    setPage(1);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-coral-500 ring-1 ring-inset ring-coral-500/30"
                >
                  <span>{t(`promo_discount_${minDiscount}`, `ลด ${minDiscount}%+`)}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
              {groupId && (
                <button
                  type="button"
                  onClick={() => {
                    setGroupId("");
                    setPage(1);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-200"
                >
                  <span>
                    {serviceGroups.all.find((g) => Number(g.id) === Number(groupId))?.name || `#${groupId}`}
                  </span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
              {typeId && (
                <button
                  type="button"
                  onClick={() => {
                    setTypeId("");
                    setPage(1);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-200"
                >
                  <span>
                    {(() => {
                      const opt = TYPE_OPTIONS.find((x) => x.id === typeId);
                      return opt ? t(opt.key, opt.fallback) : typeId;
                    })()}
                  </span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
              {province && (
                <button
                  type="button"
                  onClick={() => {
                    setProvince("");
                    setPage(1);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-200"
                >
                  <span>{province}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
              {minRating && (
                <button
                  type="button"
                  onClick={() => {
                    setMinRating("");
                    setPage(1);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-200"
                >
                  <span>★ {minRating === "5" ? "5" : `${minRating}+`}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
              {tier && (
                <button
                  type="button"
                  onClick={() => {
                    setTier("");
                    setPage(1);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-200"
                >
                  <span>{t(`catalog_tier_${tier}`, TIER_OPTIONS.find((x) => x.value === tier)?.fallback || tier)}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* แถบตัวกรองสำหรับ sm: ขึ้นไป */}
        <div className="card hidden flex-col gap-2 p-2.5 sm:flex sm:p-3">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
            <div
              className="no-scrollbar -mx-1 flex min-w-0 flex-nowrap items-center gap-1.5 overflow-x-auto px-1 py-0.5 scroll-px-1 lg:mx-0 lg:overflow-visible lg:px-0"
              role="group"
              aria-label={t("promo_section_deals", "ดีลคุ้มค่าตามงบประมาณ")}
            >
              {BUDGET_PRESETS.map((b) => {
                const active = budget === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setBudget(b.id);
                      setPage(1);
                    }}
                    className={cx(
                      "inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-full px-2.5 text-xs font-medium tabular-nums transition-colors sm:h-9 sm:px-3 sm:text-[13px]",
                      active
                        ? "bg-brand-500 text-white shadow-xs shadow-brand-500/25"
                        : "border border-slate-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-700"
                    )}
                  >
                    {t(b.key, b.fallback)}
                  </button>
                );
              })}
            </div>

            <div className="no-scrollbar -mx-1 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-1 py-0.5 scroll-px-1 lg:mx-0 lg:shrink-0 lg:overflow-visible lg:px-0">
              {discountedCount > 0 ? (
                <button
                  type="button"
                  aria-pressed={onlyDiscount}
                  onClick={() => {
                    setOnlyDiscount((v) => !v);
                    setPage(1);
                  }}
                  className={cx(
                    "inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-xs font-medium transition-colors sm:px-3 sm:text-[13px]",
                    onlyDiscount
                      ? "bg-coral-500 text-white shadow-xs"
                      : "border border-slate-200 bg-white text-ink-700 hover:border-coral-500/40 hover:text-coral-500"
                  )}
                >
                  <Percent className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {t("promo_only_discounted", "เฉพาะลดราคา")}
                  <span
                    className={cx(
                      "rounded-full px-1.5 py-0.5 text-[11px] leading-none tabular-nums",
                      onlyDiscount ? "bg-white/25 text-white" : "bg-red-50 text-coral-500"
                    )}
                  >
                    {discountedCount}
                  </span>
                </button>
              ) : null}

              <SelectField
                pill
                size="sm"
                value={typeId}
                onChange={(e) => {
                  setTypeId(e.target.value);
                  setPage(1);
                }}
                aria-label={t("catalog_type", "ประเภท")}
                wrapperClassName="shrink-0"
                className="pl-3 pr-8 text-xs sm:text-[13px]"
              >
                {TYPE_OPTIONS.map((opt) => (
                  <option key={opt.id || "all"} value={opt.id}>
                    {opt.id === "" ? t("promo_all_types", "ทุกประเภท") : t(opt.key, opt.fallback)}
                  </option>
                ))}
              </SelectField>

              {provinces.length > 0 ? (
                <SelectField
                  pill
                  size="sm"
                  value={province}
                  onChange={(e) => {
                    setProvince(e.target.value);
                    setPage(1);
                  }}
                  aria-label={t("catalog_province", "จังหวัด")}
                  wrapperClassName="shrink-0"
                  className="max-w-36 truncate pl-3 pr-8 text-xs sm:text-[13px]"
                >
                  <option value="">{t("promo_all_provinces", "ทุกจังหวัด")}</option>
                  {provinces.map((p) => (
                    <option key={p.province} value={p.province}>
                      {p.province}
                    </option>
                  ))}
                </SelectField>
              ) : null}

              <SelectField
                pill
                size="sm"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                aria-label={t("catalog_sort", "เรียงตาม")}
                wrapperClassName="shrink-0"
                className="pl-3 pr-8 text-xs sm:text-[13px]"
              >
                {discountedCount > 0 ? (
                  <option value="discount_desc">{t("promo_sort_discount", "ส่วนลดสูงสุด")}</option>
                ) : null}
                <option value="price_asc">{t("catalog_sortPriceAsc", "ราคาน้อยไปมาก")}</option>
                <option value="rating">{t("catalog_sortRating", "คะแนนรีวิว")}</option>
                <option value="newest">{t("catalog_sortLatest", "ล่าสุด")}</option>
                <option value="price_desc">{t("catalog_sortPriceDesc", "ราคามากไปน้อย")}</option>
              </SelectField>

              {hasFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  title={t("catalog_clearAll", "ล้างทั้งหมด")}
                  aria-label={t("catalog_clearAll", "ล้างทั้งหมด")}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-brand-700 transition-colors hover:border-brand-300 hover:bg-brand-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          {discountedCount > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("promo_filter_discount", "ระดับส่วนลด")}>
                <span className="mr-1 text-xs font-medium text-ink-500">{t("promo_filter_discount", "ระดับส่วนลด")}:</span>
                {DISCOUNT_PRESETS.filter((d) => d.value > 0).map((d) => {
                  const active = minDiscount === d.value;
                  return (
                    <button
                      key={d.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setMinDiscount(active ? 0 : d.value);
                        setPage(1);
                      }}
                      className={cx(
                        "inline-flex h-7 items-center rounded-full px-2.5 text-xs font-medium tabular-nums transition-colors",
                        active
                          ? "bg-coral-500 text-white shadow-xs"
                          : "border border-slate-200 bg-white text-ink-700 hover:border-coral-500/40 hover:text-coral-500"
                      )}
                    >
                      {t(d.key, d.fallback)}
                    </button>
                  );
                })}
              </div>
              {dealStats.maxSave > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50/80 px-2.5 py-1 text-xs font-medium tabular-nums text-coral-500">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("promo_max_saving_summary", "ลดสูงสุด {{pct}}% · ประหยัดสูงสุด ฿{{amount}}", {
                    pct: dealStats.maxPct,
                    amount: dealStats.maxSave.toLocaleString("th-TH", { maximumFractionDigits: 0 }),
                  })}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* รายการดีล 4 คอลัมน์เต็มหน้า */}
        {state.loading ? (
          <ProductListSkeleton count={8} />
        ) : state.error ? (
          <NoProductsFound
            title={t("catalog_loadError", "โหลดข้อมูลไม่สำเร็จ")}
            descript={t("catalog_loadErrorHint", "กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่อีกครั้ง")}
            Refresh={() => setReload((n) => n + 1)}
          />
        ) : visibleRows.length > 0 ? (
          <>
            <div className={PRODUCT_GRID}>
              {visibleRows.map((service) => (
                <ProductCard key={service.id} service={service} showSavings />
              ))}
            </div>
            {totalPages > 1 ? (
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                className="mt-8"
              />
            ) : null}
          </>
        ) : (
          <NoProductsFound
            title={t("catalog_noResults", "ไม่พบบริการที่ตรงกับเงื่อนไข")}
            descript={t("promo_empty_hint", "ลองเปลี่ยนช่วงงบประมาณหรือล้างตัวกรอง เพื่อดูดีลทั้งหมด")}
            actionLabel={hasFilters ? t("catalog_clearAll", "ล้างทั้งหมด") : undefined}
            Refresh={hasFilters ? resetFilters : () => setReload((n) => n + 1)}
          />
        )}
      </section>
      {/* Bottom Sheet ตัวกรองสำหรับมือถือ (< sm) */}
      {sheetMounted && (
        <div
          className="fixed inset-0 z-60 sm:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t("catalog_filters", "ตัวกรอง")}
        >
          <div
            className={cx(
              "absolute inset-0 touch-none bg-ink-900/45 backdrop-blur-[1px] transition-opacity duration-250 ease-out",
              sheetVisible ? "opacity-100" : "opacity-0"
            )}
            onClick={() => setFilterOpen(false)}
            aria-hidden="true"
          />
          <div
            ref={sheetPanelRef}
            style={dragging || dragY !== 0 ? { transform: `translateY(${dragY}px)` } : undefined}
            className={cx(
              "absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-3xl bg-white px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2.5 shadow-2xl will-change-transform",
              dragging ? "transition-none" : "transition-transform duration-300 ease-out",
              !dragging && dragY === 0 && (sheetVisible ? "translate-y-0" : "translate-y-full")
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
                  <SlidersHorizontal className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  {t("catalog_filters", "ตัวกรอง")}
                </h2>
                <button
                  type="button"
                  onClick={() => setFilterOpen(false)}
                  aria-label={t("catalog_close", "ปิด")}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-ink-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto overscroll-contain touch-pan-y">
              {/* 1. ระดับส่วนลด (จุดเด่นเฉพาะหน้า /promotion) */}
              <div className="py-3">
                <p className="mb-2 text-sm font-semibold text-ink-900">
                  {t("promo_filter_discount", "ระดับส่วนลด")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {DISCOUNT_PRESETS.map((d) => {
                    const active = draft.minDiscount === d.value;
                    return (
                      <button
                        key={d.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setDraft((prev) => ({ ...prev, minDiscount: d.value }))}
                        className={cx(
                          "inline-flex h-9 items-center gap-1 rounded-full px-3.5 text-sm transition",
                          active
                            ? d.value > 0
                              ? "bg-coral-500 font-medium text-white shadow-xs"
                              : "bg-brand-500 font-medium text-white shadow-xs"
                            : "bg-brand-50 text-brand-800 hover:bg-brand-100"
                        )}
                      >
                        {d.value > 0 && <Percent className="h-3.5 w-3.5" aria-hidden="true" />}
                        {t(d.key, d.fallback)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. ประเภท */}
              <div className="py-3">
                <p className="mb-2 text-sm font-semibold text-ink-900">{t("catalog_type", "ประเภท")}</p>
                <div className="flex flex-wrap gap-2">
                  {TYPE_OPTIONS.map((opt) => {
                    const active = draft.typeId === opt.id;
                    return (
                      <button
                        key={opt.id || "all"}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setDraft((prev) => ({ ...prev, typeId: opt.id }))}
                        className={cx(
                          "inline-flex h-9 items-center rounded-full px-3.5 text-sm transition",
                          active
                            ? "bg-brand-500 font-medium text-white shadow-xs"
                            : "bg-brand-50 text-brand-800 hover:bg-brand-100"
                        )}
                      >
                        {t(opt.key, opt.fallback)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. หมวดหมู่บริการ (พร้อมไอคอนต่อท้าย เหมือน /service) */}
              <div className="py-3">
                <button
                  type="button"
                  onClick={() => setGroupAccordionOpen((v) => !v)}
                  aria-expanded={groupAccordionOpen}
                  className="flex w-full items-center justify-between text-left text-sm font-semibold text-ink-900"
                >
                  <span className="flex items-center gap-2">
                    {t("catalog_group", "หมวดหมู่บริการ")}
                    {draft.groupId && (
                      <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                        {serviceGroups.all.find((g) => Number(g.id) === Number(draft.groupId))?.name}
                      </span>
                    )}
                  </span>
                  <ChevronDown
                    className={cx("h-4 w-4 text-ink-500 transition-transform", groupAccordionOpen && "rotate-180")}
                    aria-hidden="true"
                  />
                </button>
                {groupAccordionOpen && (
                  <div className="mt-2 max-h-60 space-y-0.5 overflow-y-auto overscroll-contain pr-1">
                    {[{ id: "", name: t("catalog_all", "ทั้งหมด") }, ...serviceGroups.all].map((g) => {
                      const val = g.id === "" ? "" : String(g.id);
                      const checked = String(draft.groupId) === val;
                      return (
                        <label
                          key={val || "all"}
                          className={cx(
                            "flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm transition-colors",
                            checked ? "bg-brand-50 text-brand-800" : "text-ink-700 hover:bg-slate-50"
                          )}
                        >
                          <input
                            type="radio"
                            name="promo-group"
                            checked={checked}
                            onChange={() => setDraft((prev) => ({ ...prev, groupId: val }))}
                            className="h-4 w-4 accent-brand-500"
                          />
                          <span className="inline-flex min-w-0 flex-1 items-center gap-2">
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
                          {g.count > 0 && <span className="text-xs text-ink-500">{g.count}</span>}
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 4. จังหวัด */}
              {provinces.length > 0 && (
                <div className="py-3">
                  <label htmlFor="promo-mobile-province" className="mb-2 block text-sm font-semibold text-ink-900">
                    {t("catalog_province", "จังหวัด")}
                  </label>
                  <SelectField
                    id="promo-mobile-province"
                    value={draft.province}
                    onChange={(e) => setDraft((prev) => ({ ...prev, province: e.target.value }))}
                  >
                    <option value="">{t("promo_all_provinces", "ทุกจังหวัด")}</option>
                    {provinces.map((p) => (
                      <option key={p.province} value={p.province}>
                        {p.province}
                      </option>
                    ))}
                  </SelectField>
                </div>
              )}

              {/* 5. คะแนนรีวิว */}
              <div className="py-3">
                <p className="mb-2 text-sm font-semibold text-ink-900">{t("catalog_rating", "คะแนนรีวิว")}</p>
                <div className="flex flex-wrap gap-2">
                  {RATING_OPTIONS.map((r) => {
                    const active = draft.minRating === r.value;
                    return (
                      <button
                        key={r.value || "all"}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setDraft((prev) => ({ ...prev, minRating: r.value }))}
                        className={cx(
                          "inline-flex h-9 items-center gap-1 rounded-full px-3.5 text-sm transition",
                          active
                            ? "bg-brand-500 font-medium text-white shadow-xs"
                            : "bg-brand-50 text-brand-800 hover:bg-brand-100"
                        )}
                      >
                        {r.value && (
                          <Star
                            className={cx("h-3.5 w-3.5", active ? "fill-white text-white" : "fill-amber-400 text-amber-400")}
                            aria-hidden="true"
                          />
                        )}
                        {r.label ? r.label : r.n ? t(r.key, r.fallback, { n: r.n }) : t(r.key, r.fallback)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6. ระดับคลินิก */}
              <div className="py-3">
                <p className="mb-2 text-sm font-semibold text-ink-900">{t("catalog_tier", "ระดับคลินิก")}</p>
                <div className="flex flex-wrap gap-2">
                  {TIER_OPTIONS.map((x) => {
                    const active = draft.tier === x.value;
                    return (
                      <button
                        key={x.value || "all"}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setDraft((prev) => ({ ...prev, tier: x.value }))}
                        className={cx(
                          "inline-flex h-9 items-center rounded-full px-3.5 text-sm transition",
                          active
                            ? "bg-brand-500 font-medium text-white shadow-xs"
                            : "bg-brand-50 text-brand-800 hover:bg-brand-100"
                        )}
                      >
                        {t(x.key, x.fallback)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-3 flex shrink-0 gap-2 border-t border-slate-100 pt-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  resetFilters();
                  setFilterOpen(false);
                }}
              >
                {t("catalog_clearAll", "ล้างทั้งหมด")}
              </Button>
              <Button className="flex-1" onClick={applyDraft}>
                {t("catalog_showResults", "แสดงผล")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Container>
  );
};

export default PromotionComponent;
