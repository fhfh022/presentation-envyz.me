// ตะกร้าใน header desktop — cartStore (GET /cart ของ envyz/api) · guest ไม่ยิง API
import React, { useState, useRef, useEffect, useCallback } from "react";
import useCartStore from "@/store/cartStore";
import { ShoppingBag, Trash2, ImageOff, Store } from "lucide-react";
import { isLoggedIn } from "@/lib/auth";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import ModernAlertDialog from "@/components/common/Ui/modernAlertDialog";
import { DROPDOWN_PANEL, ICON_BUTTON } from "@/components/common/Header/menulistIcon/NotificationDropdown";

const CartDropdown = () => {
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [alert, setAlert] = useState({ isOpen: false, action: null, item: null, title: "", message: "" });
  const dropdownRef = useRef(null);

  const cart = useCartStore((state) => state.cart);
  const count = useCartStore((state) => state.count);
  const shopNames = useCartStore((state) => state.shopNames);
  const fetchCart = useCartStore((state) => state.fetchCart);
  const removeItem = useCartStore((state) => state.removeItem);
  const clear = useCartStore((state) => state.clear);

  const { t } = useTranslation();

  const toggleDropdown = useCallback(() => setIsOpen((prev) => !prev), []);

  const onConfirmAction = useCallback(() => {
    const { action, item } = alert;
    setAlert((prev) => ({ ...prev, isOpen: false }));
    if (action === "remove") removeItem(item.id).catch(() => {});
    if (action === "clear") clear().catch(() => {});
  }, [alert, removeItem, clear]);

  const handlerRemove = useCallback(
    (item) =>
      setAlert({
        item,
        action: "remove",
        isOpen: true,
        title: t("Remove Item"),
        message: t("Do you want to remove this item?"),
      }),
    [t]
  );

  const handlerRemoveAll = useCallback(
    () =>
      setAlert({
        item: null,
        action: "clear",
        isOpen: true,
        title: t("Remove all products"),
        message: t("Do you want to remove all item?"),
      }),
    [t]
  );

  // โหลดตะกร้าเฉพาะตอนล็อกอินอยู่ + รีเฟรชเมื่อ login/logout (event "envyz:auth" จาก lib/auth.js)
  useEffect(() => {
    setMounted(true);
    const refresh = () => {
      fetchCart();
    };
    refresh(); // ยังไม่ล็อกอิน = ตะกร้าในเครื่อง (2026-10-12)
    window.addEventListener("envyz:auth", refresh);
    return () => window.removeEventListener("envyz:auth", refresh);
  }, [fetchCart]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const onKey = (e) => e.key === "Escape" && setIsOpen(false);
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const totalItems = count;
  const carts = (cart || []).filter((c) => c.items?.length > 0);

  if (!mounted) {
    return (
      <span className={ICON_BUTTON} aria-hidden="true">
        <ShoppingBag className="h-5 w-5" />
      </span>
    );
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={toggleDropdown}
        className={ICON_BUTTON}
        aria-label={t("Your Cart")}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <ShoppingBag className="h-5 w-5" aria-hidden="true" />
        {totalItems > 0 && (
          <span className="absolute right-1 top-1 min-w-4.5 rounded-full bg-coral-500 px-1 text-center text-[10px] font-semibold leading-4.5 text-white ring-2 ring-white">
            {totalItems > 99 ? "99+" : totalItems}
          </span>
        )}
      </button>

      {isOpen && (
        <div className={`${DROPDOWN_PANEL} sm:w-100`}>
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-ink-900">
              {t("Your Cart")} <span className="font-normal text-ink-500">({totalItems})</span>
            </h2>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-ink-500 hover:bg-red-50 hover:text-red-600 disabled:pointer-events-none disabled:opacity-40"
              onClick={handlerRemoveAll}
              disabled={totalItems === 0}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t("Remove all products")}
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto px-3 py-2">
            {carts.length > 0 ? (
              carts.map((c) => (
                <div key={c.id} className="mb-2">
                  <a
                    href={`/clinicdetail/${c.clinic_shop_id}`}
                    className="flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-ink-500 hover:text-brand-700"
                  >
                    <Store className="h-3.5 w-3.5" aria-hidden="true" />
                    {shopNames[c.clinic_shop_id] || `#${c.clinic_shop_id}`}
                  </a>
                  {c.items.map((item) => {
                    const price = Number(item.price_snapshot || 0);
                    const original = Number(item.original_price_snapshot || 0);
                    const hasOriginal = original > price && price > 0;
                    const discountPct = Number(item.discount_percent || 0);
                    const hasDiscount = hasOriginal || discountPct > 0;
                    return (
                      <div key={item.id} className="group flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-slate-50">
                        {item.image_snapshot ? (
                          <img
                            src={item.image_snapshot}
                            alt={item.name_snapshot || ""}
                            className="h-14 w-14 shrink-0 rounded-xl object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-ink-300">
                            <ImageOff className="h-6 w-6" aria-hidden="true" />
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-1 text-sm text-ink-900">{item.name_snapshot}</p>
                          <p className="mt-0.5 flex flex-wrap items-baseline gap-1.5 text-sm">
                            <span className={`font-semibold tabular-nums ${hasDiscount ? "text-coral-500" : "text-brand-700"}`}>
                              ฿{price.toLocaleString("th-TH")}
                            </span>
                            {hasOriginal && (
                              <span className="text-xs tabular-nums text-ink-400 line-through">
                                ฿{original.toLocaleString("th-TH", { maximumFractionDigits: 2 })}
                              </span>
                            )}
                            {discountPct > 0 && (
                              <span className="rounded-full bg-coral-500 px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums text-white">
                                -{discountPct}%
                              </span>
                            )}
                            <span className="text-ink-500">× {item.qty}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          className="rounded-full p-2 text-ink-300 transition-colors hover:bg-red-50 hover:text-red-600"
                          onClick={() => handlerRemove(item)}
                          aria-label={t("Remove Item")}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center px-4 py-8 text-center">
                <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                  <ShoppingBag className="h-6 w-6" aria-hidden="true" />
                </span>
                <p className="text-sm font-medium text-ink-900">{t("no products yet")}</p>
                <p className="mt-1 text-xs text-ink-500">{t("header_cart_empty_hint", "เลือกบริการที่สนใจแล้วกดเพิ่มลงตะกร้า")}</p>
                <a href="/service" className="mt-4 text-sm font-medium text-brand-700 hover:underline">
                  {t("header_browse_services", "ดูบริการทั้งหมด")}
                </a>
              </div>
            )}
          </div>
          <div className="border-t border-slate-100 p-4">
            <a
              href="/cart"
              className="flex h-11 w-full items-center justify-center rounded-full bg-brand-500 text-sm font-medium text-white shadow-sm shadow-brand-500/30 hover:bg-brand-600"
            >
              {t("View Shopping Cart")}
            </a>
          </div>
        </div>
      )}

      <ModernAlertDialog
        isOpen={alert.isOpen}
        type="delete"
        title={alert.title}
        message={alert.message}
        onClose={() => setAlert((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={onConfirmAction}
      />
    </div>
  );
};

export default CartDropdown;
