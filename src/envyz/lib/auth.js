// auth.js — เก็บ access token ของ envyz/api ฝั่งเบราว์เซอร์ (2026-10-12)
//
// ใช้ key "token" ใน localStorage ต่อจากของเดิม (ผู้ใช้ที่ล็อกอินค้างอยู่ไม่ต้องล็อกอินใหม่ — แต่ token เก่า
// ที่ออกโดย linecrmapi จะใช้กับ envyz/api ไม่ได้ (คนละ secret) client จะเคลียร์ให้เองตอนเจอ "token" error)
// ทุกฟังก์ชันเช็ค typeof window ก่อน เพราะ Astro render component บน server ตอน build ด้วย

const TOKEN_KEY = "token";
// key ที่ระบบ login เดิม (linecrmapi) เคยเก็บไว้ — ล้างทิ้งตอน logout ไม่ให้ค้างข้อมูลส่วนตัวในเครื่อง
const LEGACY_KEYS = [
  "type_login",
  "LineProfile",
  "LineProfileImg",
  "lineId",
  "idToken",
  "phone",
  "email",
  "syncFromProfile",
  "is_online_data_sync",
  "is_line_sync",
  "shop_list",
  "shop",
  "selectedCardId",
  "Test",
];

const isBrowser = () => typeof window !== "undefined";

export function getToken() {
  if (!isBrowser()) return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* private mode — ล็อกอินได้แค่ในแท็บนี้ */
  }
  window.dispatchEvent(new Event("envyz:auth"));
}

export function clearToken() {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem("selectedClinic");
    LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event("envyz:auth"));
}

export const isLoggedIn = () => !!getToken();

// อ่าน payload ของ JWT (ไม่ verify — แค่ใช้แสดงผล/เช็คหมดอายุฝั่ง client) คืน null ถ้าอ่านไม่ได้
export function getTokenClaims() {
  const token = getToken();
  if (!token) return null;
  try {
    const part = token.split(".")[1];
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(decodeURIComponent(escape(json)));
  } catch {
    return null;
  }
}

// พาไปหน้าเข้าสู่ระบบ พร้อมจำหน้าปัจจุบันไว้กลับมาหลังล็อกอิน
// loginUrl — ลิงก์หน้าล็อกอินที่พากลับมาหน้าเดิม (ตัวกลาง 2026-10-12 · back ไม่ส่ง = หน้าปัจจุบัน)
export function loginUrl(back) {
  if (typeof back !== "string") {
    if (!isBrowser()) return "/login";
    back = window.location.pathname + window.location.search;
  }
  return `/login?redirect=${encodeURIComponent(back)}`;
}

export function redirectToLogin(back) {
  if (!isBrowser()) return;
  if (window.location.pathname.startsWith("/login")) return;
  window.location.href = loginUrl(typeof back === "string" ? back : undefined);
}

// safeInternalPath — รับเฉพาะ path ในเว็บเดียวกัน กัน open redirect (2026-10-12)
// เดิมเช็คแค่ขึ้นต้น "/" และไม่ใช่ "//" → "/\example.com" หรือ "/<tab>/example.com" หลุดไปเว็บอื่นได้
// (เบราว์เซอร์ถือ "\" เป็น "/" และตัด tab/ขึ้นบรรทัดทิ้ง) → ให้ URL parser ของเบราว์เซอร์ตัดสิน origin เอง
export function safeInternalPath(target, fallback = "/") {
  if (!isBrowser() || typeof target !== "string" || !target) return fallback;
  if (/[\u0000-\u001f\\]/.test(target)) return fallback; // control char / backslash = ปฏิเสธเลย
  try {
    const u = new URL(target, window.location.origin);
    if (u.origin !== window.location.origin) return fallback;
    return u.pathname + u.search + u.hash;
  } catch {
    return fallback;
  }
}

// หลังล็อกอินสำเร็จ — กลับไปหน้าที่ตั้งใจไว้
export function redirectAfterLogin(fallback = "/") {
  if (!isBrowser()) return;
  const target = new URLSearchParams(window.location.search).get("redirect");
  window.location.href = safeInternalPath(target, safeInternalPath(fallback, "/"));
}
