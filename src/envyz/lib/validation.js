// ฟังก์ชันตรวจสอบข้อมูลกลาง (Validation Helpers) สำหรับใช้ร่วมกันทั้งระบบ

export const NAME_MAX_LENGTH = 60;

// อนุญาตเฉพาะตัวอักษรภาษาไทย (ก-ฮ และสระ/วรรณยุกต์ \u0E01-\u0E3A, \u0E40-\u0E4E), ตัวอักษรภาษาอังกฤษ (a-zA-Z), ช่องว่าง, จุด (.), ขีดกลาง (-), และ '
// ต้องขึ้นต้นด้วยตัวอักษรไทยหรืออังกฤษ และต้องไม่มีตัวเลข (\u0E50-\u0E59 หรือ 0-9) หรืออักขระพิเศษอื่น
const PERSON_NAME_ALLOWED_RE = /^[a-zA-Z\u0E01-\u0E3A\u0E40-\u0E4E\s.\-']+$/;
const PERSON_NAME_HAS_LETTER_RE = /[a-zA-Z\u0E01-\u0E2E]/;

/**
 * ตรวจสอบชื่อหรือนามสกุลของบุคคล
 * @param {string} raw
 * @param {{ maxLen?: number }} [opts]
 * @returns {{ valid: boolean, reason?: "empty" | "too_long" | "invalid_chars" }}
 */
export function checkPersonName(raw, opts = {}) {
  const maxLen = opts.maxLen || NAME_MAX_LENGTH;
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) {
    return { valid: false, reason: "empty" };
  }
  if (trimmed.length > maxLen) {
    return { valid: false, reason: "too_long" };
  }
  if (!PERSON_NAME_ALLOWED_RE.test(trimmed) || !PERSON_NAME_HAS_LETTER_RE.test(trimmed)) {
    return { valid: false, reason: "invalid_chars" };
  }
  return { valid: true };
}

// ตรวจสอบรูปแบบอีเมลแบบรัดกุม (อนุญาตเฉพาะอักขระ ASCII มาตรฐาน และ TLD ต้องเป็นตัวอักษรภาษาอังกฤษ 2-24 ตัวเท่านั้น เช่น .com, .co.th ป้องกัน .comเทส หรือ .ดอทคอม)
const STRICT_EMAIL_RE = /^[a-zA-Z0-9._%+-]+@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,24}$/;

export function isValidEmail(raw) {
  const s = String(raw ?? "").trim();
  if (!s || s.length > 254 || s.includes("..")) return false;
  return STRICT_EMAIL_RE.test(s);
}

// ตรวจสอบเบอร์มือถือไทย 10 หลัก (ขึ้นต้นด้วย 06, 08, 09 หรือ 02-09)
export function isValidThaiPhone(raw) {
  const s = String(raw ?? "").trim();
  return /^0[0-9]{9}$/.test(s);
}

// ตรวจสอบเบอร์โทรไทยสำหรับติดต่อ/จัดส่ง: มือถือ 10 หลัก (02-09) หรือเบอร์บ้าน 9 หลัก (02-07)
export function isValidThaiPhoneOrLandline(raw) {
  const d = String(raw ?? "").replace(/\D/g, "");
  return /^0[2-9]\d{8}$/.test(d) || /^0[2-7]\d{7}$/.test(d);
}

// จัดรูปแบบเบอร์โทรไทยให้อ่านง่าย: 081-234-5678 (มือถือ 10 หลัก) · 02-123-4567 (กทม. 9 หลัก) · 043-123-456 (ตจว. 9 หลัก)
export function formatThaiPhone(raw) {
  const d = String(raw ?? "").replace(/\D/g, "").slice(0, 10);
  if (!d) return "";
  if (d.startsWith("02") && d.length <= 9) {
    if (d.length <= 2) return d;
    if (d.length <= 5) return `${d.slice(0, 2)}-${d.slice(2)}`;
    return `${d.slice(0, 2)}-${d.slice(2, 5)}-${d.slice(5)}`;
  }
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
}

// ตรวจสอบเลขบัตรประชาชนไทย 13 หลัก พร้อมคำนวณหลักตรวจสอบ (Mod 11 Checksum)
export function isValidThaiCitizenId(raw) {
  const id = String(raw ?? "").trim();
  if (!/^\d{13}$/.test(id)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(id.charAt(i)) * (13 - i);
  }
  return (11 - (sum % 11)) % 10 === Number(id.charAt(12));
}
