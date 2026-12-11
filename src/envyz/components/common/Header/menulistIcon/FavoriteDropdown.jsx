// รายการที่ถูกใจใน header — ดึงจาก GET /favorites (ล็อกอิน) หรือ guestStore + /envyz/guest/lookup (ยังไม่ล็อกอิน)
import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Heart, Trash2, ImageOff, Store, MapPin, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import api from "@/lib/api";
import { isLoggedIn } from "@/lib/auth";
import { getGuestFavorites, toggleGuestFavorite } from "@/lib/guestStore";
import { syncRemoveFavorite } from "@/components/feature/service/catalogShared";
import ModernAlertDialog from "@/components/common/Ui/modernAlertDialog";
import { DROPDOWN_PANEL, ICON_BUTTON } from "@/components/common/Header/menulistIcon/NotificationDropdown";

// ใช้คำขอเดียวร่วมกันเมื่อ mount ทั้ง desktop + mobile header
let favDropdownInflight = null;
let favFetchVersion = 0;
let lastFavEventStamp = -1;
function fetchFavoritesList(force = false) {
  if (force || !favDropdownInflight) {
    const version = ++favFetchVersion;
    const req = (async () => {
      if (isLoggedIn()) {
        return await api.listFavorites();
      }
      const fav = getGuestFavorites();
      if (!fav.service.length && !fav.shop.length) {
        return { services: [], shops: [] };
      }
      return await api.guestLookup(fav.service, fav.shop);
    })().finally(() => {
      if (favDropdownInflight === req) favDropdownInflight = null;
    });
    favDropdownInflight = req;
    return req.then((data) => ({ data, version }));
  }
  const version = favFetchVersion;
  return favDropdownInflight.then((data) => ({ data, version }));
}

const FavoriteDropdown = ({ showToast = false }) => {
  const { t } = useTranslation();
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [favorites, setFavorites] = useState({ services: [], shops: [] });
  const [optimisticCount, setOptimisticCount] = useState(null);
  const [alert, setAlert] = useState({ isOpen: false, targetType: null, targetId: null, title: "", message: "" });
  const [toast, setToast] = useState(null);
  const dropdownRef = useRef(null);
  const toastTimerRef = useRef(null);
  const appliedVersionRef = useRef(0);
  const totalRef = useRef(0);

  const load = useCallback((force = false) => {
    fetchFavoritesList(force)
      .then(({ data, version }) => {
        if (version < appliedVersionRef.current) return;
        appliedVersionRef.current = version;
        setFavorites({
          services: data?.services || [],
          shops: data?.shops || [],
        });
        setOptimisticCount(null);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setMounted(true);
    load();
    const onFavChange = (e) => {
      const stamp = e?.timeStamp ?? -1;
      const shouldForce = stamp !== lastFavEventStamp;
      lastFavEventStamp = stamp;
      load(shouldForce);
    };
    const onFavOptimistic = (e) => {
      const d = e?.detail;
      if (!d) return;
      appliedVersionRef.current = Math.max(appliedVersionRef.current, favFetchVersion + 1);
      if (typeof d.count === "number") {
        setOptimisticCount(Math.max(0, d.count));
      } else if (typeof d.delta === "number") {
        setOptimisticCount((prev) => Math.max(0, (prev ?? totalRef.current) + d.delta));
      }
      if (!d.added && d.type && d.id) {
        const key = Number(d.id);
        setFavorites((prev) =>
          d.type === "service"
            ? { ...prev, services: prev.services.filter((s) => Number(s.product_online_id) !== key) }
            : { ...prev, shops: prev.shops.filter((s) => Number(s.shop_id) !== key) }
        );
      }
    };
    window.addEventListener("envyz:auth", onFavChange);
    window.addEventListener("envyz:favorites", onFavChange);
    window.addEventListener("envyz:favorites-optimistic", onFavOptimistic);
    return () => {
      window.removeEventListener("envyz:auth", onFavChange);
      window.removeEventListener("envyz:favorites", onFavChange);
      window.removeEventListener("envyz:favorites-optimistic", onFavOptimistic);
    };
  }, [load]);

  useEffect(() => {
    if (!showToast) return;
    const onFavToast = (e) => {
      const added = !!e?.detail?.added;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({
        added,
        message: added
          ? t("fav_toast_added", "เพิ่มในรายการที่ถูกใจแล้ว")
          : t("fav_toast_removed", "นำออกจากรายการที่ถูกใจแล้ว"),
      });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 2600);
    };
    window.addEventListener("envyz:fav-toast", onFavToast);
    return () => {
      window.removeEventListener("envyz:fav-toast", onFavToast);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [showToast, t]);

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

  const toggleDropdown = useCallback(() => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) load(true);
      return next;
    });
  }, [load]);

  const askRemove = useCallback(
    (targetType, targetId) => {
      setAlert({
        isOpen: true,
        targetType,
        targetId,
        title: t("Remove Item", "นำออกจากรายการที่ถูกใจ"),
        message: t("Do you want to remove this item?", "คุณต้องการนำรายการนี้ออกจากรายการที่ถูกใจใช่หรือไม่?"),
      });
    },
    [t]
  );

  const onConfirmRemove = useCallback(async () => {
    const { targetType, targetId } = alert;
    setAlert((prev) => ({ ...prev, isOpen: false }));
    if (!targetType || !targetId) return;
    try {
      if (isLoggedIn()) await api.removeFavorite(targetType, targetId);
      else toggleGuestFavorite(targetType, targetId);
      syncRemoveFavorite(targetType, targetId);
      setFavorites((prev) =>
        targetType === "service"
          ? { ...prev, services: prev.services.filter((s) => s.product_online_id !== targetId) }
          : { ...prev, shops: prev.shops.filter((s) => s.shop_id !== targetId) }
      );
      window.dispatchEvent(new CustomEvent("envyz:fav-toast", { detail: { added: false, type: targetType, id: targetId } }));
    } catch {
      /* ignore error */
    }
  }, [alert]);

  const services = favorites.services || [];
  const shops = favorites.shops || [];
  const totalItems = services.length + shops.length;
  const badgeCount = optimisticCount !== null ? optimisticCount : totalItems;
  totalRef.current = totalItems;

  if (!mounted) {
    return (
      <span className={ICON_BUTTON} aria-hidden="true">
        <Heart className="h-5 w-5" />
      </span>
    );
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={toggleDropdown}
        className={ICON_BUTTON}
        aria-label={t("Favorites", "รายการที่ถูกใจ")}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <Heart className="h-5 w-5" aria-hidden="true" />
        {badgeCount > 0 && (
          <span className="absolute right-1 top-1 min-w-4.5 rounded-full bg-coral-500 px-1 text-center text-[10px] font-semibold leading-4.5 text-white ring-2 ring-white">
            {badgeCount > 99 ? "99+" : badgeCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className={`${DROPDOWN_PANEL} sm:w-100`}>
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-ink-900">
              {t("Favorites", "รายการที่ถูกใจ")} <span className="font-normal text-ink-500">({totalItems})</span>
            </h2>
          </div>

          <div className="max-h-96 overflow-y-auto px-3 py-2">
            {totalItems > 0 ? (
              <div className="space-y-1">
                {services.map((s) => (
                  <div
                    key={`s-${s.product_online_id}`}
                    className="group flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-slate-50"
                  >
                    <a
                      href={s.id ? `/productdetail/${s.id}` : "/profile/favorites"}
                      className="flex min-w-0 flex-1 items-center gap-3"
                    >
                      {s.image ? (
                        <img
                          src={s.image}
                          alt={s.name || ""}
                          className="h-14 w-14 shrink-0 rounded-xl object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-ink-300">
                          <ImageOff className="h-6 w-6" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm font-medium text-ink-900 group-hover:text-brand-700">{s.name}</p>
                        {s.shop_name && (
                          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-500">
                            <Store className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{s.shop_name}</span>
                          </p>
                        )}
                        {s.price != null && (
                          <p className="mt-0.5 text-sm font-semibold text-brand-700">
                            ฿{Number(s.price || 0).toLocaleString("th-TH")}
                          </p>
                        )}
                      </div>
                    </a>
                    <button
                      type="button"
                      className="rounded-full p-2 text-ink-300 transition-colors hover:bg-red-50 hover:text-red-600"
                      onClick={() => askRemove("service", s.product_online_id)}
                      aria-label={t("Remove Item", "นำออกจากรายการที่ถูกใจ")}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}

                {shops.map((sh) => (
                  <div
                    key={`c-${sh.shop_id}`}
                    className="group flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-slate-50"
                  >
                    <a
                      href={`/clinicdetail/${sh.shop_id}`}
                      className="flex min-w-0 flex-1 items-center gap-3"
                    >
                      {sh.shop_image ? (
                        <img
                          src={sh.shop_image}
                          alt={sh.shop_name || ""}
                          className="h-14 w-14 shrink-0 rounded-xl object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-ink-300">
                          <Store className="h-6 w-6" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm font-medium text-ink-900 group-hover:text-brand-700">{sh.shop_name}</p>
                        {(sh.shop_district || sh.shop_province) && (
                          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-500">
                            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">
                              {[sh.shop_district, sh.shop_province].filter(Boolean).join(", ")}
                            </span>
                          </p>
                        )}
                      </div>
                    </a>
                    <button
                      type="button"
                      className="rounded-full p-2 text-ink-300 transition-colors hover:bg-red-50 hover:text-red-600"
                      onClick={() => askRemove("shop", sh.shop_id)}
                      aria-label={t("Remove Item", "นำออกจากรายการที่ถูกใจ")}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center px-4 py-8 text-center">
                <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                  <Heart className="h-6 w-6" aria-hidden="true" />
                </span>
                <p className="text-sm font-medium text-ink-900">
                  {t("fav_empty_services", "ยังไม่มีรายการที่ถูกใจ")}
                </p>
                <p className="mt-1 text-xs text-ink-500">
                  {t("fav_empty_desc", "กดรูปหัวใจที่บริการหรือคลินิกเพื่อบันทึกไว้ดูภายหลัง")}
                </p>
                <a href="/service" className="mt-4 text-sm font-medium text-brand-700 hover:underline">
                  {t("header_browse_services", "ดูบริการทั้งหมด")}
                </a>
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 p-4">
            <a
              href="/profile/favorites"
              className="flex h-11 w-full items-center justify-center rounded-full bg-brand-500 text-sm font-medium text-white shadow-sm shadow-brand-500/30 hover:bg-brand-600"
            >
              {t("header_view_favorites", "ดูรายการที่ถูกใจทั้งหมด")}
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
        onConfirm={onConfirmRemove}
      />

      {/* Toast ของรายการโปรดถูกย้ายไปรวมที่ Global ToastHost (Layout.astro) แล้วเพื่อไม่ให้แสดงซ้ำซ้อน */}
    </div>
  );
};

export default FavoriteDropdown;
