// notificationLinks.js — แปลง `link` ของแจ้งเตือน (envyz/api NotifCatalog) เป็น route ของเว็บ (2026-10-13)
//
// envyz/api ส่ง link กลาง (ใช้ร่วมกับแอป) — แต่ละ front-end แปลงเป็นหน้าของตัวเอง:
//   /orders/{refno}            → /profile/orders/{refno}            (หน้ารายละเอียดคำสั่งซื้อ · 2026-10-13)
//   /orders/{refno}?review=1   → /profile/orders/{refno}?review=1   (เลื่อนไปกล่องรีวิวของคำสั่งซื้อนั้น)
//   /wallet                    → /profile/envyzpay/topup/history
//   /profile/affiliate         → /profile/affiliate
//   /profile/security          → /profile/account/security
//   /profile/service-usage     → /profile/remaining
//   /profile/labs              → /profile/labresult
//   /profile/xrays             → /profile/xrayresult
//   /profile/medical-certs     → /profile/medicalcertificate
//   /service/{id}              → /productdetail/{id}
//   /complaints/{id}           → /profile/complaints/{id}          (เรื่องแจ้งปัญหา/ร้องเรียน · 2026-10-13)
// link ที่ไม่รู้จัก/ว่าง → null (กดแล้วแค่ทำเครื่องหมายว่าอ่านแล้ว)

const STATIC_ROUTES = {
  "/wallet": "/profile/envyzpay/topup/history",
  "/profile/affiliate": "/profile/affiliate",
  "/profile/security": "/profile/account/security",
  "/profile/service-usage": "/profile/remaining",
  "/profile/labs": "/profile/labresult",
  "/profile/xrays": "/profile/xrayresult",
  "/profile/medical-certs": "/profile/medicalcertificate",
};

export function notificationHref(link) {
  if (!link || typeof link !== "string" || !link.startsWith("/")) return null;
  const [rawPath, query = ""] = link.split("?");
  const path = rawPath.replace(/\/+$/, "") || "/";
  const params = new URLSearchParams(query);

  if (STATIC_ROUTES[path]) return STATIC_ROUTES[path];

  let m = path.match(/^\/orders\/([^/]+)$/);
  if (m) {
    let refno = m[1];
    try {
      refno = decodeURIComponent(refno);
    } catch {
      /* ใช้ค่าดิบ */
    }
    const href = `/profile/orders/${encodeURIComponent(refno)}`;
    return params.get("review") === "1" ? `${href}?review=1` : href;
  }

  m = path.match(/^\/complaints\/(\d+)$/);
  if (m && Number(m[1]) > 0) return `/profile/complaints/${m[1]}`;

  m = path.match(/^\/service\/(\d+)$/);
  if (m && Number(m[1]) > 0) return `/productdetail/${m[1]}`;

  return null;
}

// หมวดของแจ้งเตือน → ป้ายกำกับ (key i18n + ค่าเริ่มต้น) และโทนสีของไอคอน
export const NOTIFICATION_CATEGORIES = {
  order: { label: ["noticat_order", "คำสั่งซื้อ"], tone: "bg-brand-100 text-brand-700" },
  appointment: { label: ["noticat_appointment", "นัดหมาย"], tone: "bg-sky-100 text-sky-700" },
  wallet: { label: ["noticat_wallet", "กระเป๋าเงิน"], tone: "bg-emerald-100 text-emerald-700" },
  affiliate: { label: ["noticat_affiliate", "นายหน้า"], tone: "bg-violet-100 text-violet-700" },
  security: { label: ["noticat_security", "ความปลอดภัย"], tone: "bg-amber-100 text-amber-700" },
  marketing: { label: ["noticat_marketing", "โปรโมชัน"], tone: "bg-rose-100 text-rose-700" },
};

export function notificationCategory(category) {
  return NOTIFICATION_CATEGORIES[category] || null;
}

/** เลือกคีย์ไอคอนให้สอดคล้องกับ action ของแจ้งเตือน (ใช้ร่วมกันทั้งหน้า /profile/notifications และ Header dropdown) */
export function notificationIconKey({ category, type, link, title, body } = {}) {
  const path = typeof link === "string" ? link : "";
  const text = `${type || ""} ${title || ""} ${body || ""}`.toLowerCase();

  if (path.includes("review=1") || /รีวิว|\breview\b/.test(text)) return "review";
  if (path.startsWith("/profile/labs")) return "lab";
  if (path.startsWith("/profile/xrays")) return "xray";
  if (path.startsWith("/profile/medical-certs")) return "cert";
  if (path.startsWith("/complaints")) return "complaint";
  if (path.startsWith("/profile/service-usage")) return "course";

  if (category === "security" || path === "/profile/security") {
    if (/รหัสผ่าน|password|passkey/.test(text)) return "key";
    if (/ยืนยันตัวตนสำเร็จ|verified/.test(text)) return "shield_ok";
    return "security";
  }

  if (/ใกล้หมดเวลา|expir(ing|e soon)|เตือนนัด|reminder/.test(text)) return "timer";
  if (/หมดเวลา|ยกเลิก|ไม่สำเร็จ|expired|cancel|failed/.test(text)) {
    return category === "appointment" ? "appt_cancel" : "cancel";
  }
  if (/ชำระเงินสำเร็จ|จ่ายสำเร็จ|ยืนยันแล้ว|เสร็จสิ้น|paid|confirmed|completed/.test(text)) {
    if (category === "appointment") return "appointment";
    if (category === "wallet") return "wallet";
    return "success";
  }

  if (category === "marketing") {
    return /ส่วนลด|โค้ด|คูปอง|โปรโมชัน|discount|coupon|promo/.test(text) ? "promo" : "marketing";
  }
  if (category && NOTIFICATION_CATEGORIES[category]) return category;
  return "default";
}
