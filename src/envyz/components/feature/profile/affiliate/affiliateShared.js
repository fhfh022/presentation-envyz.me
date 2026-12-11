// affiliateShared — ของใช้ร่วมของระบบนักแนะนำบริการ (affiliate) · 2026-10-13
// loadMyAffiliate: GET /affiliate/me ครั้งเดียวต่อหน้า (หน้า /profile/affiliate + ปุ่มแชร์หน้ารายละเอียดบริการ)
import api from "@/lib/api";
import { hasValidToken } from "@/components/common/Header/useAuthState";

export const SITE_ORIGIN = "https://www.envyz.me";

// ค่าเริ่มต้นตามกติกาที่อนุมัติ (2026-10-13) — ใช้เมื่อ API ยังไม่ส่ง tiers/cap มา
export const DEFAULT_TIERS = [
  { key: "starter", min: 0, rate: 3 },
  { key: "silver", min: 10000, rate: 4 },
  { key: "gold", min: 50000, rate: 5 },
  { key: "platinum", min: 200000, rate: 6 },
];
export const DEFAULT_CAP = 2000;
export const DEFAULT_CONFIRM_DAYS = 7;

// rate จาก API อาจเป็น 0.03 หรือ 3 — แปลงเป็นเปอร์เซ็นต์เสมอ
export const ratePercent = (r) => {
  const n = Number(r) || 0;
  return n > 0 && n < 1 ? Math.round(n * 10000) / 100 : n;
};

export function tierLabel(t, key) {
  switch (key) {
    case "starter":
      return t("aff_tier_starter", "Starter");
    case "silver":
      return t("aff_tier_silver", "Silver");
    case "gold":
      return t("aff_tier_gold", "Gold");
    case "platinum":
      return t("aff_tier_platinum", "Platinum");
    default:
      return key || "-";
  }
}

export const shareLink = (code, path = "/") => {
  const url = new URL(path || "/", SITE_ORIGIN);
  if (code) url.searchParams.set("ref", code);
  return url.toString();
};

let mePromise = null;
/** โหลดข้อมูล affiliate ของฉันครั้งเดียวต่อหน้า · force = โหลดใหม่ · ยังไม่ล็อกอิน = null */
export function loadMyAffiliate(force = false) {
  if (!hasValidToken()) return Promise.resolve(null);
  if (!mePromise || force) {
    mePromise = api.getMyAffiliate().catch((err) => {
      mePromise = null;
      throw err;
    });
  }
  return mePromise;
}
