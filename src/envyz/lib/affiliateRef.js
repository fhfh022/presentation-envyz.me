// affiliateRef — จำโค้ดแนะนำ (?ref=CODE) จากลิงก์แชร์ของนักแนะนำ (affiliate) · 2026-10-13
// กติกา: เก็บใน localStorage "envyz_aff_ref" = {code, at} อายุ 7 วัน · คลิกล่าสุดชนะ
// ส่งไปเป็น `ref` ตอนสร้างออเดอร์ (POST /orders) และชำระตะกร้า (POST /cart/:id/checkout) — server ตรวจซ้ำเสมอ
const KEY = "envyz_aff_ref";
const TTL_MS = 7 * 24 * 60 * 60 * 1000;
const CODE_RE = /^[A-Z0-9]{4,16}$/;

export function normalizeRefCode(raw) {
  const code = String(raw || "").trim().toUpperCase();
  return CODE_RE.test(code) ? code : "";
}

/** อ่าน ?ref= จาก URL ปัจจุบันแล้วเก็บไว้ (เรียกทุกหน้าจาก Layout) */
export function captureAffiliateRef() {
  if (typeof window === "undefined") return;
  try {
    const code = normalizeRefCode(new URLSearchParams(window.location.search).get("ref"));
    if (code) localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() }));
  } catch {
    /* localStorage ใช้ไม่ได้ (private mode) — ไม่เป็นไร */
  }
}

/** โค้ดที่ยังไม่หมดอายุ หรือ "" */
export function getAffiliateRef() {
  if (typeof window === "undefined") return "";
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!saved || Date.now() - Number(saved.at || 0) > TTL_MS) {
      if (saved) localStorage.removeItem(KEY);
      return "";
    }
    return normalizeRefCode(saved.code);
  } catch {
    return "";
  }
}

/** ใส่ `ref` ลง payload เมื่อมีโค้ด (ไม่มี = payload เดิม) */
export function withAffiliateRef(payload = {}) {
  const ref = getAffiliateRef();
  return ref ? { ...payload, ref } : payload;
}
