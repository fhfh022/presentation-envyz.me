// format.js — ตัวกลางจัดรูปแบบตัวเลข/เงิน/วันที่/ภาษา ของ envyz/web (2026-10-12)
// เดิมมีตัวจัดรูปแบบเงินซ้ำ 6 ชุด (formatBaht ×2 · baht · bahtFull · money · fmt) และเช็คภาษาซ้ำหลายไฟล์
// ฟังก์ชันชื่อเดิมยังอยู่ในไฟล์เดิม แต่เรียกผ่านที่นี่ทั้งหมด (ผลลัพธ์เท่าเดิมทุกตัว) — โค้ดใหม่ให้ import จากที่นี่
// ใช้ locale "th-TH" คงที่ให้ผล SSR กับฝั่งเบราว์เซอร์ตรงกัน (กัน hydration mismatch)

const NUM_LOCALE = "th-TH";

/**
 * formatNumber — ตัวเลขมีจุลภาค
 * decimals: "auto" = 0–2 ตำแหน่งตามค่าจริง (ค่าเริ่มต้น) · ตัวเลข = ตายตัวเท่านั้น
 */
export function formatNumber(n, decimals = "auto") {
  const v = Number(n) || 0;
  const opts =
    decimals === "auto"
      ? { minimumFractionDigits: 0, maximumFractionDigits: 2 }
      : { minimumFractionDigits: decimals, maximumFractionDigits: decimals };
  return v.toLocaleString(NUM_LOCALE, opts);
}

/**
 * formatBaht — เงินบาท
 * style: "plain" = 1,234 (ค่าเริ่มต้น) · "symbol" = ฿1,234 · "suffix" = 1,234 บาท
 * decimals: เหมือน formatNumber · emptyIfInvalid: ค่าไม่ใช่ตัวเลข = "" (ใช้กับ SEO)
 */
export function formatBaht(n, { style = "plain", decimals = "auto", emptyIfInvalid = false } = {}) {
  if (emptyIfInvalid && !Number.isFinite(Number(n))) return "";
  const s = formatNumber(n, decimals);
  if (style === "symbol") return `฿${s}`;
  if (style === "suffix") return `${s} บาท`;
  return s;
}

// ---------- วันที่ ----------
/** API ส่งวันที่เป็น "YYYY-MM-DD HH:mm:ss" (เวลาไทย) หรือ "YYYY-MM-DD" · ค่าไม่ถูกต้อง = null */
export function parseApiDate(s) {
  if (!s) return null;
  const d = new Date(String(s).replace(" ", "T"));
  return isNaN(d.getTime()) ? null : d;
}

/** formatDate — "12 ตุลาคม 2569" / "12 October 2026" (+เวลา) · ค่าไม่ถูกต้อง = "-" */
export function formatDate(s, lang = "th", withTime = false) {
  const d = parseApiDate(s);
  if (!d) return "-";
  const opts = { year: "numeric", month: "long", day: "numeric" };
  if (withTime) {
    opts.hour = "2-digit";
    opts.minute = "2-digit";
  }
  return d.toLocaleString(lang === "en" ? "en-GB" : "th-TH", opts);
}

// ---------- ภาษา ----------
/** currentLang — ภาษาที่ผู้ใช้เลือก (i18next เก็บใน localStorage "i18nextLng") ใช้ได้นอก React / ฝั่ง server = "th" */
export function currentLang() {
  try {
    if (typeof localStorage !== "undefined" && (localStorage.getItem("i18nextLng") || "").startsWith("en")) return "en";
  } catch {
    /* localStorage ใช้ไม่ได้ (private mode) → ไทย */
  }
  return "th";
}

/** pickLang — เลือกข้อความตามภาษาปัจจุบัน */
export const pickLang = (th, en) => (currentLang() === "en" ? en : th);

/**
 * formatDateShort — "12 ต.ค. 2569" (+ "14:30" แบบ 24 ชม.) · locale = "th-TH" / "en-GB" ฯลฯ
 * fallback: ค่าที่คืนเมื่อแปลงไม่ได้ (ส่ง null = คืนข้อความเดิม)
 */
export function formatDateShort(s, locale = "th-TH", withTime = false, fallback = "-") {
  const d = parseApiDate(s);
  if (!d) return fallback === null ? s || "" : fallback;
  const date = d.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
  return withTime ? `${date} ${d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12: false })}` : date;
}
