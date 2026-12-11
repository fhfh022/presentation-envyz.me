// "จดจำการเข้าสู่ระบบ" — จำอีเมล/เบอร์โทรไว้เติมให้ครั้งหน้า (2026-10-18)
// แนวเดียวกับ clinic/ui_new/utils/rememberEmail.js · เก็บใน cookie (ไม่หายตอนล้าง localStorage ตอนออกจากระบบ)
// เก็บ "อีเมล/เบอร์เท่านั้น" — ห้ามเก็บรหัสผ่าน · อายุ 1 ปี · ไม่ติ๊ก = ลบทิ้ง

const COOKIE = "envyz_remember_login";

export function getRememberedLogin() {
  if (typeof document === "undefined") return "";
  const m = document.cookie.match(new RegExp("(?:^|; )" + COOKIE + "=([^;]*)"));
  try {
    return m ? decodeURIComponent(m[1]) : "";
  } catch {
    return "";
  }
}

export function setRememberedLogin(value) {
  if (typeof document === "undefined") return;
  const secure = typeof location !== "undefined" && location.protocol === "https:" ? "; Secure" : "";
  const v = (value || "").trim();
  if (v) {
    document.cookie = `${COOKIE}=${encodeURIComponent(v)}; Max-Age=${60 * 60 * 24 * 365}; Path=/; SameSite=Lax${secure}`;
  } else {
    document.cookie = `${COOKIE}=; Max-Age=0; Path=/; SameSite=Lax${secure}`;
  }
}
