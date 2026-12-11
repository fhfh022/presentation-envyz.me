// cartRecovery.js — ติดตามความเคลื่อนไหวตะกร้าสินค้าเพื่อแจ้งเตือนตะกร้าค้างฝั่งหน้าเว็บ (In-App Abandoned Cart Recovery)
import { isQaMockEnabled, QA_MOCK_CART_ABANDON_DELAY_MS } from "@/lib/qaMock";

const LAST_ACTIVITY_KEY = "envyz_cart_last_activity";
const DISMISSED_AT_KEY = "envyz_cart_reminder_dismissed";
const PUSH_BANNER_DISMISSED_KEY = "envyz_cart_push_banner_dismissed";

// แจ้งเตือนเมื่อทิ้งตะกร้าไว้เกิน 30 นาที และซ่อน 12 ชม. หากผู้ใช้กดปิด
export const ABANDON_DELAY_MS = 30 * 60 * 1000;
export const DISMISS_SNOOZE_MS = 12 * 60 * 60 * 1000;

const EXCLUDED_PREFIXES = [
  "/cart",
  "/login",
  "/register",
  "/auth",
  "/booking",
  "/forgot-password",
  "/callback",
  "/profile/account",
];

const isBrowser = () => typeof window !== "undefined";

function readTs(key) {
  if (!isBrowser()) return 0;
  try {
    const val = Number(localStorage.getItem(key) || "0");
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

function writeTs(key, ts) {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(key, String(ts));
  } catch {
    /* โหมดส่วนตัว/บล็อก storage — ข้าม */
  }
}

function removeKey(key) {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** บันทึกเวลาล่าสุดที่ผู้ใช้เพิ่มหรือปรับรายการในตะกร้า และรีเซ็ตการซ่อนแจ้งเตือน */
export function touchCartActivity(now = Date.now()) {
  writeTs(LAST_ACTIVITY_KEY, now);
  removeKey(DISMISSED_AT_KEY);
}

/** ตั้งเวลาเริ่มต้นหากตะกร้ามีของอยู่แล้วแต่ยังไม่มีประวัติเวลาในเครื่อง */
export function ensureCartActivity(now = Date.now()) {
  if (!readTs(LAST_ACTIVITY_KEY)) {
    writeTs(LAST_ACTIVITY_KEY, now);
  }
}

/** ล้างประวัติเมื่อตะกร้าว่างหรือชำระเงินเรียบร้อย */
export function clearCartActivity() {
  removeKey(LAST_ACTIVITY_KEY);
  removeKey(DISMISSED_AT_KEY);
}

/** ผู้ใช้กดปิดการ์ดเตือนตะกร้าค้าง → ซ่อนชั่วคราวตาม DISMISS_SNOOZE_MS */
export function dismissCartReminder(now = Date.now()) {
  writeTs(DISMISSED_AT_KEY, now);
}

export function isExcludedRecoveryPath(pathname = "") {
  return EXCLUDED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function shouldShowCartReminder({ count = 0, pathname = "", now = Date.now() } = {}) {
  if (!isBrowser() || count <= 0 || isExcludedRecoveryPath(pathname)) return false;

  const lastActivityAt = readTs(LAST_ACTIVITY_KEY);
  const delayMs = isQaMockEnabled() ? QA_MOCK_CART_ABANDON_DELAY_MS : ABANDON_DELAY_MS;
  if (!lastActivityAt || now - lastActivityAt < delayMs) return false;

  const dismissedAt = readTs(DISMISSED_AT_KEY);
  if (dismissedAt && now - dismissedAt < DISMISS_SNOOZE_MS) return false;

  return true;
}

export function isCartPushBannerDismissed() {
  if (!isBrowser()) return false;
  try {
    return sessionStorage.getItem(PUSH_BANNER_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function dismissCartPushBanner() {
  if (!isBrowser()) return;
  try {
    sessionStorage.setItem(PUSH_BANNER_DISMISSED_KEY, "1");
  } catch {
    /* ignore */
  }
}
