// favoritesComponents.jsx — รายการโปรด (GET /favorites → {shops, services} · DELETE /favorites) — 2026-10-12
// ต้นแบบ envyz/app/app/favorites.js · บริการเปิด /productdetail/<catalog id> · คลินิกเปิด /clinicdetail/<shop_id>
import React, { useState, useEffect, useCallback } from "react";
import { Heart, Building2 } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { isLoggedIn } from "@/lib/auth";
import { toast } from "@/lib/toast";
import { getGuestFavorites, toggleGuestFavorite } from "@/lib/guestStore";
import { syncRemoveFavorite } from "@/components/feature/service/catalogShared";
import Sidetabs from "@/components/common/Ui/sideTab";
import FavoritesCard from "./FavoritesCard";
import { ProfilePage, useUrlTab } from "../profileShared";
import { Pager, paginateItems } from "../records/recordsShared";
import { Button, Card, EmptyState, Skeleton } from "@/components/ui";

const PER_PAGE = 9;
const TYPE_LABEL = { 1: ["fav_type_check", "ตรวจ"], 2: ["fav_type_course", "คอร์ส"], 3: ["fav_type_product", "สินค้า"] };

function FavoritesComponents() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useUrlTab("services", ["services", "shops"]);
  const [page, setPage] = useState(1);
  const [favorites, setFavorites] = useState({ services: [], shops: [] });

  useEffect(() => {
    setPage(1);
  }, [activeTab]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      // ยังไม่ล็อกอิน (2026-10-12) = รายการโปรดในเครื่อง ดึงข้อมูลแสดงผลจาก /envyz/guest/lookup
      let data;
      if (isLoggedIn()) data = await api.listFavorites();
      else {
        const fav = getGuestFavorites();
        data = fav.service.length || fav.shop.length ? await api.guestLookup(fav.service, fav.shop) : {};
      }
      setFavorites({ services: data?.services || [], shops: data?.shops || [] });
    } catch (err) {
      setError(err?.message || t("profile2_load_failed", "โหลดข้อมูลไม่สำเร็จ"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (targetType, targetId) => {
    try {
      if (isLoggedIn()) await api.removeFavorite(targetType, targetId);
      else toggleGuestFavorite(targetType, targetId);
      syncRemoveFavorite(targetType, targetId);
      setFavorites((prev) =>
        targetType === "service"
          ? { ...prev, services: prev.services.filter((s) => s.product_online_id !== targetId) }
          : { ...prev, shops: prev.shops.filter((s) => s.shop_id !== targetId) }
      );
      toast.info(t("fav_removed_toast", "นำออกจากรายการโปรดแล้ว"));
    } catch (err) {
      const msg = err?.message || t("fav_remove_failed", "นำออกจากรายการโปรดไม่สำเร็จ");
      setError(msg);
      toast.error(msg);
    }
  };

  const tabs = [
    { label: t("fav_tab_services", "บริการ"), value: "services", count: favorites.services.length },
    { label: t("fav_tab_clinics", "คลินิก"), value: "shops", count: favorites.shops.length },
  ];
  const dataToRender = favorites[activeTab] || [];
  const paged = paginateItems(dataToRender, page, PER_PAGE);

  return (
    <ProfilePage title={t("pnav_favorites", "รายการโปรด")} subtitle={t("fav_subtitle", "บริการและคลินิกที่คุณบันทึกไว้")}>
      <Sidetabs tabs={tabs} activeTab={activeTab} setActiveTab={setActiveTab} />

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={load}>
            {t("profile2_retry", "ลองใหม่")}
          </Button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
          {[0, 1, 2, 3].map((i) => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="aspect-4/3 w-full rounded-none" />
              <div className="space-y-2 p-3 sm:p-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </Card>
          ))}
        </div>
      ) : dataToRender.length === 0 ? (
        !error && (
          <EmptyState
            icon={activeTab === "services" ? Heart : Building2}
            title={activeTab === "services" ? t("fav_empty_services", "ยังไม่มีบริการในรายการโปรด") : t("fav_empty_clinics", "ยังไม่มีคลินิกในรายการโปรด")}
            description={t("fav_empty_desc", "กดรูปหัวใจที่บริการหรือคลินิกเพื่อบันทึกไว้ดูภายหลัง")}
            action={
              <Button href="/service">{t("fav_browse", "เลือกดูบริการและคลินิก")}</Button>
            }
          />
        )
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
            {activeTab === "services"
              ? paged.items.map((s) => (
                  <FavoritesCard
                    key={`s-${s.product_online_id}`}
                    imageUrl={s.image}
                    title={s.name}
                    subtitle={s.shop_name}
                    price={s.price}
                    typeLabel={TYPE_LABEL[s.pdo_type_id] ? t(...TYPE_LABEL[s.pdo_type_id]) : ""}
                    href={s.id ? `/productdetail/${s.id}` : undefined}
                    onRemove={() => remove("service", s.product_online_id)}
                  />
                ))
              : paged.items.map((s) => (
                  <FavoritesCard
                    key={`c-${s.shop_id}`}
                    imageUrl={s.shop_image}
                    title={s.shop_name}
                    location={[s.shop_district, s.shop_province].filter(Boolean).join(" ")}
                    href={`/clinicdetail/${s.shop_id}`}
                    showPrice={false}
                    onRemove={() => remove("shop", s.shop_id)}
                  />
                ))}
          </div>
          <Pager page={paged.page} total={paged.total} perPage={PER_PAGE} onChange={setPage} />
        </div>
      )}
    </ProfilePage>
  );
}

export default FavoritesComponents;
