// catalogShared.js — ตัวช่วยร่วมของหน้า catalog สาธารณะ (บริการ/สุขภาพ/ความงาม/รายละเอียด/คลินิก/หน้าแรก)
// เรียก envyz/api ผ่าน @/lib/api เท่านั้น (2026-10-12)
import { useEffect, useState } from "react";
import api from "@/lib/api";
import { isLoggedIn, redirectToLogin, loginUrl } from "@/lib/auth";
import useCartStore, { mergeGuestCart } from "@/store/cartStore";
import { catalogToService as baseCatalogToService, catalogToClinic } from "@/lib/catalogAdapter";
import { rememberCatalogRow, recordInterest, catalogMeta } from "@/lib/interests";
import { getGuestFavorites, toggleGuestFavorite, clearGuestFavorites } from "@/lib/guestStore";
import { formatBaht as formatBahtCore } from "@/lib/format";

export { catalogToClinic };

// catalogToService + groupId/categoryId (ใช้กับระบบแนะนำบริการ) · จำกลุ่ม/หมวด/ร้านของบริการไว้ในหน่วยความจำ
// ให้ตอนกดรายการโปรด/ตะกร้า (ที่รู้แค่ product_online_id) บันทึกความสนใจได้ครบมิติ
export function catalogToService(row) {
  if (row) rememberCatalogRow(row);
  return { ...baseCatalogToService(row), groupId: row?.group_id, categoryId: row?.category_id };
}

export const PER_PAGE = 24;

export function formatBaht(n) {
  return formatBahtCore(n);
}

// GET /envyz/services|shops ตอบ {result_data, count_of_page, count_all}
export function toPage(data, mapper = (x) => x) {
  return {
    rows: (data?.result_data || []).map(mapper),
    total: data?.count_all || 0,
  };
}

// ---------- ตัวกรองบน URL ----------
// ชื่อ param ใหม่: q, group, category, province, min, max, rating, tier, type, sort, page (เริ่ม 1)
// type = ประเภทรายการ (pdo_type_id): 1 ตรวจ · 2 คอร์ส · 3 สินค้า (2026-10-13)
// รับชื่อเก่าด้วย (id, pdo_name, minPrice, maxPrice, reviewScore) กันลิงก์เดิมพัง
export function readUrlFilters() {
  if (typeof window === "undefined") return {};
  const p = new URLSearchParams(window.location.search);
  const num = (...keys) => {
    for (const k of keys) {
      const v = Number(p.get(k));
      if (v > 0) return v;
    }
    return undefined;
  };
  const str = (...keys) => {
    for (const k of keys) {
      const v = (p.get(k) || "").trim();
      if (v) return v;
    }
    return undefined;
  };
  return {
    q: str("q", "pdo_name", "search"),
    group: num("group", "id"),
    category: num("category"),
    province: str("province"),
    min: num("min", "minPrice"),
    max: num("max", "maxPrice"),
    rating: num("rating", "reviewScore"),
    tier: str("tier"),
    type: CATALOG_TYPES.includes(num("type")) ? num("type") : undefined,
    sort: str("sort"),
    page: num("page") || 1,
  };
}

export function writeUrlFilters(filters, { replace = false } = {}) {
  if (typeof window === "undefined") return;
  const p = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v === undefined || v === null || v === "" || (k === "page" && Number(v) <= 1)) return;
    p.set(k, String(v));
  });
  const qs = p.toString();
  const url = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
  if (replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
}

// แปลงตัวกรองของหน้า → query ของ GET /envyz/services (active_page เริ่มที่ 0 ฝั่ง API)
// groupIds = ชุดกลุ่มของหน้า (สุขภาพ/ความงาม) ใช้เมื่อยังไม่ได้เลือกกลุ่มเดียว
export const SORTS = ["newest", "price_asc", "price_desc", "rating"];
export const CATALOG_TYPES = [1, 2, 3];
export function toApiParams(filters, perPage = PER_PAGE, groupIds) {
  return {
    search: filters.q,
    group_id: filters.group,
    group_ids: !filters.group && groupIds?.length ? groupIds.join(",") : undefined,
    sort: SORTS.includes(filters.sort) ? filters.sort : undefined,
    category_id: filters.category,
    province: filters.province,
    price_min: filters.min,
    price_max: filters.max,
    min_rating: filters.rating,
    tier: filters.tier,
    pdo_type_id: CATALOG_TYPES.includes(filters.type) ? filters.type : undefined,
    active_page: Math.max(0, (filters.page || 1) - 1),
    per_page: perPage,
  };
}

// ---------- รายการอ้างอิง (กลุ่ม/หมวดหมู่/จังหวัด) — โหลดครั้งเดียวต่อหน้า ----------
let refsPromise = null;
export function loadCatalogRefs() {
  if (!refsPromise) {
    refsPromise = Promise.allSettled([api.listGroups(), api.listCategories(), api.listProvinces()]).then(
      ([g, c, p]) => {
        const ok = (r) => (r.status === "fulfilled" && Array.isArray(r.value) ? r.value : []);
        const result = { groups: ok(g), categories: ok(c), provinces: ok(p) };
        if (g.status === "rejected" && c.status === "rejected" && p.status === "rejected") refsPromise = null;
        return result;
      }
    );
  }
  return refsPromise;
}

export function useCatalogRefs() {
  const [refs, setRefs] = useState({ groups: [], categories: [], provinces: [], loading: true });
  useEffect(() => {
    let alive = true;
    loadCatalogRefs().then((r) => alive && setRefs({ ...r, loading: false }));
    return () => {
      alive = false;
    };
  }, []);
  return refs;
}

export function localizedName(lang, th, en) {
  return lang?.startsWith("en") && en ? en : th;
}

// ---------- ข้อมูลคลินิก (ใช้ร่วมหลาย island ในหน้าเดียวกัน) ----------
const clinicCache = new Map();
// คืน CatalogShop row ของคลินิก (GET /envyz/shops/:id) — ไม่พบ ใช้แถวบริการแรกของร้านแทน
export function loadClinicInfo(shopId) {
  const id = Number(shopId);
  if (!id) return Promise.resolve(null);
  if (!clinicCache.has(id)) {
    const p = (async () => {
      const shop = await api.getShopDetail(id).catch(() => null);
      if (shop?.clinic_shop_id) return shop;
      const svc = await api.getShopServices(id, { per_page: 1 });
      const row = svc?.result_data?.[0];
      if (!row) return null;
      return {
        clinic_shop_id: row.clinic_shop_id,
        shop_name: row.shop_name,
        shop_name_en: row.shop_name_en,
        shop_district: row.shop_district,
        shop_province: row.shop_province,
        shop_latlong: row.shop_latlong,
        shop_image: row.shop_image,
        cover_image: row.cover_image,
        shop_detail: row.shop_detail,
        service_count: svc?.count_all || 0,
        tier: row.tier,
        avg_rating: 0,
        review_count: 0,
      };
    })();
    p.catch(() => clinicCache.delete(id));
    clinicCache.set(id, p);
  }
  return clinicCache.get(id);
}

// ---------- รายการโปรด ----------
const favState = { service: new Set(), shop: new Set(), loaded: false };
const favListeners = new Set();
let favPromise = null;
const notifyLocalFav = () => {
  favListeners.forEach((fn) => fn());
};
const dispatchFavoritesSynced = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("envyz:favorites"));
  }
};
const notifyFav = () => {
  notifyLocalFav();
  dispatchFavoritesSynced();
};

export function syncRemoveFavorite(type, id) {
  const key = Number(id);
  if (key && favState[type]) {
    favState[type].delete(key);
    notifyFav();
  }
}

// ผู้ที่ยังไม่ล็อกอิน (2026-10-12): รายการโปรดเก็บในเครื่อง (lib/guestStore) · ล็อกอินแล้วรวมเข้าบัญชีก่อนโหลด
export async function mergeGuestFavorites() {
  const fav = getGuestFavorites();
  if (!fav.service.length && !fav.shop.length) return;
  for (const [type, ids] of [["service", fav.service], ["shop", fav.shop]]) {
    for (const id of ids) {
      try {
        await api.addFavorite(type, id);
      } catch {
        /* มีอยู่แล้ว/หลุด catalog — ข้าม */
      }
    }
  }
  clearGuestFavorites();
}

function loadFavorites(force = false) {
  if (!isLoggedIn()) {
    const fav = getGuestFavorites();
    favState.service = new Set(fav.service);
    favState.shop = new Set(fav.shop);
    favState.loaded = true;
    favPromise = null;
    notifyFav();
    return Promise.resolve();
  }
  if (!favPromise || force) {
    favPromise = mergeGuestFavorites()
      .then(() => api.listFavorites())
      .then((data) => {
        favState.service = new Set((data?.services || []).map((s) => Number(s.product_online_id)));
        favState.shop = new Set((data?.shops || []).map((s) => Number(s.shop_id)));
        favState.loaded = true;
        notifyFav();
      })
      .catch(() => {
        favPromise = null;
      });
  }
  return favPromise;
}

if (typeof window !== "undefined") {
  window.addEventListener("envyz:auth", () => loadFavorites(true));
}

// type: "service" (id = product_online_id) | "shop" (id = clinic_shop_id) — ตาม envyz/api favorite.go
export function useFavorite(type, id) {
  const [, force] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    favListeners.add(fn);
    loadFavorites();
    return () => favListeners.delete(fn);
  }, []);
  const key = Number(id);
  const isFavorite = !!key && favState[type]?.has(key);

  const toggle = async (e) => {
    e?.stopPropagation?.();
    e?.preventDefault?.();
    if (!key || busy) return;
    if (!isLoggedIn()) {
      const wasFavGuest = favState[type].has(key);
      const fav = toggleGuestFavorite(type, key);
      favState[type] = new Set(fav[type]);
      notifyFav();
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("envyz:fav-toast", { detail: { added: !wasFavGuest, type, id: key } })
        );
      }
      if (!wasFavGuest && type === "service") recordInterest("favorite", catalogMeta(key));
      return;
    }
    const set = favState[type];
    const wasFav = set.has(key);
    const added = !wasFav;
    wasFav ? set.delete(key) : set.add(key);
    notifyLocalFav();
    if (typeof window !== "undefined") {
      const optimisticCount = favState.loaded ? favState.service.size + favState.shop.size : null;
      window.dispatchEvent(
        new CustomEvent("envyz:favorites-optimistic", {
          detail: { added, type, id: key, delta: added ? 1 : -1, count: optimisticCount },
        })
      );
      window.dispatchEvent(
        new CustomEvent("envyz:fav-toast", { detail: { added, type, id: key } })
      );
    }
    setBusy(true);
    try {
      if (wasFav) await api.removeFavorite(type, key);
      else {
        await api.addFavorite(type, key);
        // ความสนใจในเครื่อง (ผู้ใช้ที่ล็อกอิน server บันทึกเองแล้ว)
        if (type === "service") recordInterest("favorite", catalogMeta(key));
      }
      // ซิงก์รายการจาก server หลังบันทึกสำเร็จแล้วเท่านั้น (กัน race condition ที่ GET /favorites วิ่งก่อน POST/DELETE)
      dispatchFavoritesSynced();
    } catch (err) {
      wasFav ? set.add(key) : set.delete(key);
      notifyFav();
      if (err?.code === "no_token") redirectToLogin();
    } finally {
      setBusy(false);
    }
  };
  return { isFavorite, toggle, busy };
}

// ---------- ตะกร้า ----------
// คืน {ok} | {ok:false, needLogin} | {ok:false, message}
export async function addServiceToCart(productOnlineId, qty = 1) {
  try {
    // ยังไม่ล็อกอิน = เก็บลงตะกร้าในเครื่อง (cartStore จัดการให้) · ล็อกอินแล้วค่อยรวมเข้าบัญชี
    await useCartStore.getState().addItem(productOnlineId, qty);
    recordInterest("cart", catalogMeta(productOnlineId));
    return { ok: true };
  } catch (err) {
    if (err?.code === "no_token") return { ok: false, needLogin: true, message: err.message };
    return { ok: false, message: err?.message || "" };
  }
}

export function loginHref() {
  return loginUrl();
}

// บริการที่จองนัดได้ (ตรวจ/คอร์ส) — สินค้า (3) ซื้อผ่านตะกร้าอย่างเดียว
export const isBookable = (typeId) => typeId === 1 || typeId === 2;

// ตำแหน่งผู้ใช้ — ขอเฉพาะเมื่อเบราว์เซอร์อนุญาต (ไม่บังคับ) คืน null ถ้าไม่ได้
export function getUserLocation(timeout = 6000) {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { timeout, maximumAge: 10 * 60 * 1000 }
    );
  });
}

// syncGuestDataAfterLogin — รวมตะกร้า/รายการโปรดในเครื่องเข้าบัญชีให้เสร็จก่อนเปลี่ยนหน้าหลังล็อกอิน (2026-10-12)
// เดิม redirect ทันทีหลัง setToken → คำขอรวมถูกตัดกลางทาง · รอไม่เกิน 6 วิ แล้วไปต่อเสมอ (ไม่ให้ล็อกอินค้าง)
export function syncGuestDataAfterLogin(timeoutMs = 6000) {
  const work = Promise.allSettled([mergeGuestCart(), mergeGuestFavorites()]);
  return Promise.race([work, new Promise((r) => setTimeout(r, timeoutMs))]);
}
