// ProductCard — การ์ดบริการ/สินค้าจาก catalog จริง (อัปเกรด Conversion Cues + Compare + Inline 3-Day Slot Preview)
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Heart,
  ShoppingCart,
  MapPin,
  CalendarCheck,
  Check,
  ImageOff,
  LoaderCircle,
  Scale,
  CreditCard,
  Clock,
  ChevronDown,
  Stethoscope,
} from "lucide-react";
import { Price, cx } from "@/components/ui";
import { showToast } from "@/lib/toast";
import { useFavorite, addServiceToCart, isBookable, loginHref } from "@/components/feature/service/catalogShared";
import { RatingInline, TierRibbon, useTypeLabel } from "@/components/feature/service/catalogUi";
import useCompareStore from "@/store/compareStore";
import { getMockServiceEnrichment } from "@/lib/qaMock";

const ProductCard = ({ service, showSavings = false, showInlineSlots = false }) => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith("en");
  const typeLabel = useTypeLabel();
  const [cartState, setCartState] = useState({ status: "idle", message: "" });
  const [slotsOpen, setSlotsOpen] = useState(false);
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [mockMeta, setMockMeta] = useState(null);
  const { isFavorite, toggle } = useFavorite("service", service?.productOnlineId);

  const hydrateCompare = useCompareStore((s) => s.hydrate);
  const inCompare = useCompareStore((s) => s.items.some((it) => Number(it.id) === Number(service?.id)));
  const toggleCompare = useCompareStore((s) => s.toggleItem);

  useEffect(() => {
    hydrateCompare();
    setMockMeta(getMockServiceEnrichment(service));
  }, [hydrateCompare, service?.id]);

  if (!service) return null;

  const bookable = isBookable(service.typeId);
  const location = [service.clinicDistrict, service.clinicProvince].filter(Boolean).join(", ");
  const detailHref = `/productdetail/${service.id}`;
  const label = typeLabel(service.typeLabelKey);
  const hasDiscount =
    (Number(service.originalPrice) > Number(service.price) && Number(service.price) > 0) ||
    Number(service.discountPercent) > 0;
  const discountPct =
    Number(service.discountPercent) > 0
      ? Math.round(Number(service.discountPercent))
      : hasDiscount && Number(service.originalPrice) > 0
        ? Math.round(((Number(service.originalPrice) - Number(service.price)) / Number(service.originalPrice)) * 100)
        : 0;
  const monthlyEstimate = Number(service.price) >= 3000 ? Math.ceil(Number(service.price) / 6) : 0;
  const inlineDays = showInlineSlots && bookable ? mockMeta?.nextSlots || [] : [];

  const handleToggleCompare = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    const res = toggleCompare(service);
    if (res.action === "added") {
      showToast({ message: t("compare_added", "เพิ่มในรายการเปรียบเทียบแล้ว"), tone: "success" });
    } else if (res.action === "full") {
      showToast({ message: t("compare_full", "เปรียบเทียบได้สูงสุด 4 รายการ"), tone: "info" });
    }
  };

  const handleAddToCart = async (e) => {
    e?.preventDefault?.();
    setCartState({ status: "loading", message: "" });
    const res = await addServiceToCart(service.productOnlineId, 1);
    if (res.ok) {
      setCartState({ status: "done", message: "" });
      showToast({
        message: t("catalog_addedToCart", "เพิ่มลงตะกร้าแล้ว"),
        tone: "success",
        action: { label: t("catalog_viewCartShort", "ดูตะกร้า"), href: "/cart" },
      });
      setTimeout(() => setCartState({ status: "idle", message: "" }), 1800);
    } else if (res.needLogin) {
      setCartState({ status: "login", message: "" });
      showToast({
        message: t("catalog_loginToAddCart", "กรุณาเข้าสู่ระบบก่อนเพิ่มลงตะกร้า"),
        tone: "info",
        action: { label: t("catalog_signIn", "เข้าสู่ระบบ"), href: loginHref() },
      });
    } else {
      const msg = res.message || t("catalog_addToCartFail", "เพิ่มลงตะกร้าไม่สำเร็จ");
      setCartState({ status: "error", message: msg });
      showToast({ message: msg, tone: "error" });
    }
  };

  const cartBusy = cartState.status === "loading";
  const cartDone = cartState.status === "done";
  const CartIcon = cartBusy ? LoaderCircle : cartDone ? Check : ShoppingCart;

  return (
    <article className="group card card-hover relative flex h-full flex-col overflow-hidden">
      <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleToggleCompare}
          aria-pressed={inCompare}
          aria-label={inCompare ? t("compare_remove", "นำออกจากเปรียบเทียบ") : t("compare_add", "เปรียบเทียบ")}
          className={cx(
            "inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold shadow-sm backdrop-blur transition",
            inCompare
              ? "bg-brand-600 text-white"
              : "bg-white/90 text-ink-700 hover:bg-brand-50 hover:text-brand-700"
          )}
        >
          {inCompare ? <Check className="h-3 w-3" /> : <Scale className="h-3 w-3" />}
          <span className="hidden sm:inline">{inCompare ? t("compare_addedShort", "เทียบแล้ว") : t("compare_addShort", "เทียบ")}</span>
        </button>
        <button
          type="button"
          onClick={toggle}
          aria-label={isFavorite ? t("catalog_favorited", "อยู่ในรายการโปรดแล้ว") : t("catalog_addFavorite", "เพิ่มในรายการโปรด")}
          aria-pressed={isFavorite}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-105"
        >
          <Heart className={cx("h-4 w-4", isFavorite ? "fill-coral-500 text-coral-500" : "text-ink-500")} />
        </button>
      </div>

      <a href={detailHref} className="flex flex-1 flex-col focus-visible:outline-none">
        <div className="relative aspect-4/3 overflow-hidden bg-brand-50">
          {service.photoUrl ? (
            <img
              src={service.photoUrl}
              alt={service.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-brand-300">
              <ImageOff className="h-10 w-10" aria-hidden="true" />
            </div>
          )}
          {(label || discountPct > 0 || service.promoLabel) && (
            <div className="absolute left-2 top-2 flex max-w-[calc(100%-6rem)] flex-wrap items-center gap-1 sm:left-3 sm:top-3 sm:gap-1.5">
              {discountPct > 0 && (
                <span className="rounded-full bg-coral-500 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white shadow-sm sm:px-2.5 sm:text-xs">
                  -{discountPct}%
                </span>
              )}
              {service.promoLabel && (
                <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm sm:px-2.5 sm:text-xs">
                  {service.promoLabel}
                </span>
              )}
              {label && (
                <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-medium text-ink-700 shadow-sm backdrop-blur sm:px-2.5 sm:text-xs">
                  {label}
                </span>
              )}
            </div>
          )}
          {showSavings && Number(service.discountAmount) > 0 && (
            <span className="absolute bottom-2 left-2 rounded-full bg-ink-900/75 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-white shadow-xs backdrop-blur-xs sm:bottom-3 sm:left-3">
              {t("promo_save_amount", "ประหยัด ฿{{amount}}", {
                amount: Number(service.discountAmount).toLocaleString("th-TH", { maximumFractionDigits: 0 }),
              })}
            </span>
          )}
          {service.clinicName && <TierRibbon tier={service.clinicTier} position="bottom-right" />}
        </div>

        <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
          {service.clinicName && (
            <div className="flex min-w-0 items-center gap-1.5">
              {service.clinicLogoUrl ? (
                <img src={service.clinicLogoUrl} alt="" className="h-4 w-4 shrink-0 rounded-full object-cover ring-1 ring-slate-200" loading="lazy" />
              ) : (
                <Stethoscope className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
              )}
              <span className="truncate text-xs font-medium text-brand-700">{service.clinicName}</span>
            </div>
          )}
          <h3
            title={service.name}
            className="line-clamp-2 min-h-[2.45rem] text-sm font-semibold leading-snug text-ink-900 group-hover:text-brand-700 sm:min-h-[2.75rem] sm:text-base"
          >
            {service.name}
          </h3>

          <div className="flex flex-wrap gap-1 pt-0.5">
            {monthlyEstimate > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-medium text-brand-700">
                <CreditCard className="h-2.5 w-2.5" aria-hidden="true" />
                ผ่อน 0% ฿{monthlyEstimate.toLocaleString("th-TH")}/ด.
              </span>
            )}
            {bookable && (
              <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-ink-700">
                {t("card_instantBook", "จองคิวทันที")}
              </span>
            )}
          </div>

          <div className="mt-auto space-y-1.5 border-t border-slate-100 pt-2">
            {(location || Number(service.reviewCount) > 0) && (
              <div className="flex min-w-0 items-center justify-between gap-2 text-xs text-ink-500">
                {location ? (
                  <p className="flex min-w-0 items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{location}</span>
                  </p>
                ) : (
                  <span />
                )}
                <RatingInline rating={service.avgRating} count={service.reviewCount} className="shrink-0 text-xs" />
              </div>
            )}
            <div className="flex min-w-0 flex-nowrap items-baseline gap-x-1 sm:gap-x-1.5">
              <Price value={service.price} className={cx("shrink-0 text-base sm:text-lg", hasDiscount ? "text-coral-500" : "text-ink-900")} />
              {Number(service.originalPrice) > Number(service.price) && (
                <span className="shrink-0 text-[11px] tabular-nums text-ink-500 line-through sm:text-xs">
                  ฿{Number(service.originalPrice).toLocaleString("th-TH", { maximumFractionDigits: 2 })}
                </span>
              )}
              {service.unit && <span className="min-w-0 truncate text-[11px] text-ink-500 sm:text-xs">/ {service.unit}</span>}
            </div>
          </div>
        </div>
      </a>

      <div className="space-y-2 px-3 pb-3 sm:px-4 sm:pb-4">
        <div className="flex items-center gap-2">
          {bookable ? (
            <>
              <a
                href={`/booking/${service.id}`}
                className="inline-flex h-9.5 flex-1 items-center justify-center gap-1.5 rounded-full border border-brand-200 bg-brand-50/70 px-3 text-xs font-semibold text-brand-700 transition-colors hover:border-brand-500 hover:bg-brand-500 hover:text-white sm:text-sm"
              >
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                {t("catalog_book", "จองคิว")}
              </a>
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={cartBusy || cartDone}
                aria-label={t("catalog_addToCart", "เพิ่มลงตะกร้า")}
                className={cx(
                  "flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-full border transition-colors",
                  cartDone
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : "border-slate-200 bg-white text-ink-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                )}
              >
                <CartIcon className={cx("h-4 w-4", cartBusy && "animate-spin")} />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={cartBusy || cartDone}
              className={cx(
                "inline-flex h-9.5 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors sm:text-sm",
                cartDone
                  ? "bg-emerald-500 text-white"
                  : "border border-brand-200 bg-brand-50/70 text-brand-700 hover:bg-brand-500 hover:text-white"
              )}
            >
              <CartIcon className={cx("h-4 w-4", cartBusy && "animate-spin")} aria-hidden="true" />
              {cartDone ? t("catalog_addedToCart", "เพิ่มลงตะกร้าแล้ว") : t("catalog_addToCart", "เพิ่มลงตะกร้า")}
            </button>
          )}
        </div>

        {inlineDays.length > 0 && (
          <div className="border-t border-slate-100 pt-2">
            <button
              type="button"
              onClick={() => setSlotsOpen((v) => !v)}
              aria-expanded={slotsOpen}
              className="flex w-full items-center justify-between text-[11px] font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {t("card_viewSlots3Day", "ดูคิวว่าง 3 วัน")}
              </span>
              <ChevronDown className={cx("h-3.5 w-3.5 transition-transform", slotsOpen && "rotate-180")} />
            </button>

            {slotsOpen && (
              <div className="mt-2 space-y-2 rounded-2xl bg-surface p-2">
                <div className="grid grid-cols-3 gap-1">
                  {inlineDays.map((day, idx) => (
                    <button
                      key={day.iso}
                      type="button"
                      onClick={() => setSelectedDayIdx(idx)}
                      className={cx(
                        "rounded-xl px-1.5 py-1 text-[10px] font-semibold transition",
                        selectedDayIdx === idx ? "bg-brand-600 text-white" : "bg-white text-ink-700 hover:bg-brand-50"
                      )}
                    >
                      {isEn ? day.labelEn : day.labelTh}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {(inlineDays[selectedDayIdx]?.slots || []).map((time) => (
                    <a
                      key={time}
                      href={`/booking/${service.id}?date=${inlineDays[selectedDayIdx].iso}&slot=${encodeURIComponent(time)}`}
                      className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
                    >
                      {time}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {cartState.status === "login" && (
        <p className="px-4 pb-3 text-center text-xs text-ink-500">
          {t("catalog_loginToAddCart", "กรุณาเข้าสู่ระบบก่อนเพิ่มลงตะกร้า")}{" "}
          <a href={loginHref()} className="font-medium text-brand-700 underline">
            {t("catalog_signIn", "เข้าสู่ระบบ")}
          </a>
        </p>
      )}
      {cartState.status === "error" && <p className="px-4 pb-3 text-center text-xs text-red-600">{cartState.message}</p>}
    </article>
  );
};

export default ProductCard;
