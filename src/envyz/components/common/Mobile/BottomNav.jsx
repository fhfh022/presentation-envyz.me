// แถบเมนูล่างบนมือถือ — badge ตะกร้าจาก cartStore + badge ถูกใจจาก GET /favorites / guestStore (อัปเดตทันทีผ่าน envyz:favorites-optimistic)
// guest ไม่ยิง API · ล็อกอิน/ออก → โหลดใหม่
import React, { useEffect, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Home, LayoutGrid, ShoppingBag, Heart, User } from "lucide-react";
import "@/i18n/config";
import api from "@/lib/api";
import { isLoggedIn } from "@/lib/auth";
import { getGuestFavorites } from "@/lib/guestStore";
import useCartStore from "@/store/cartStore";
import { hasValidToken } from "@/components/common/Header/useAuthState";

const ICONS = { home: Home, service: LayoutGrid, cart: ShoppingBag, favorites: Heart, profile: User };

export default function BottomNav({ navItems = [] }) {
  const { t } = useTranslation();
  const [mounted, setMounted] = useState(false);
  const [favCount, setFavCount] = useState(0);
  const totalItems = useCartStore((state) => state.count) || 0;
  const fetchCart = useCartStore((state) => state.fetchCart);

  const loadFavoritesCount = useCallback(async () => {
    if (!isLoggedIn()) {
      const fav = getGuestFavorites();
      setFavCount((fav.service?.length || 0) + (fav.shop?.length || 0));
      return;
    }
    try {
      const data = await api.listFavorites();
      setFavCount((data?.services?.length || 0) + (data?.shops?.length || 0));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    const load = () => {
      hasValidToken();
      fetchCart();
      loadFavoritesCount();
    };
    const onFavOptimistic = (e) => {
      const d = e?.detail;
      if (!d) return;
      if (typeof d.count === "number") {
        setFavCount(Math.max(0, d.count));
      } else if (typeof d.delta === "number") {
        setFavCount((prev) => Math.max(0, prev + d.delta));
      }
    };
    load();
    window.addEventListener("envyz:auth", load);
    window.addEventListener("envyz:favorites", loadFavoritesCount);
    window.addEventListener("envyz:favorites-optimistic", onFavOptimistic);
    return () => {
      window.removeEventListener("envyz:auth", load);
      window.removeEventListener("envyz:favorites", loadFavoritesCount);
      window.removeEventListener("envyz:favorites-optimistic", onFavOptimistic);
    };
  }, [fetchCart, loadFavoritesCount]);

  return (
    <ul className="mx-auto flex max-w-md items-stretch justify-between">
      {navItems.map((item) => {
        const Icon = ICONS[item.icon] || Home;
        const badgeCount =
          item.icon === "cart" ? totalItems : item.icon === "favorites" ? favCount : 0;
        return (
          <li key={item.icon} className="flex-1">
            <a
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                item.active ? "text-brand-600" : "text-ink-500 hover:text-ink-900"
              }`}
            >
              <span
                className={`relative flex h-8 w-12 items-center justify-center rounded-full transition-colors ${
                  item.active ? "bg-brand-50" : ""
                }`}
              >
                <Icon className="h-5.5 w-5.5" strokeWidth={item.active ? 2.3 : 1.9} aria-hidden="true" />
                {mounted && badgeCount > 0 && (
                  <span className="absolute -top-0.5 right-1 min-w-4.5 rounded-full bg-coral-500 px-1 text-center text-[10px] font-semibold leading-4.5 text-white ring-2 ring-white">
                    {badgeCount > 99 ? "99+" : badgeCount}
                  </span>
                )}
              </span>
              <span>{mounted ? t(item.labelKey, item.label) : item.label}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
