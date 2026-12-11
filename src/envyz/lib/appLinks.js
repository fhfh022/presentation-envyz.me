// ลิงก์ดาวน์โหลดแอป envyz (2026-10-14) — ใช้ร่วมกันทั้งหน้าแรกและ footer
// iOS ยังไม่ขึ้น App Store → APP_STORE_URL ว่าง = ปุ่มขึ้น "เร็ว ๆ นี้" กดไม่ได้ (ใส่ลิงก์เมื่อเผยแพร่แล้ว)
export const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=me.envyz.app";
export const APP_STORE_URL = "";
export const LINE_OA_ID = "@apsth";
export const LINE_OA_URL = "https://line.me/R/ti/p/@apsth";

export function buildLineConsultUrl(contextText = "") {
  if (!contextText) return LINE_OA_URL;
  return `${LINE_OA_URL}?text=${encodeURIComponent(contextText)}`;
}
