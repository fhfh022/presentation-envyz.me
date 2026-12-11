// orderSession.js — ส่งต่อผลสร้างคำสั่งซื้อ (QR PromptPay/ยอด) จากหน้าตะกร้า/จองไปหน้า /cart/payment
// GET /orders/:refno ตอบแค่ {refno,status,appointment_id,failure_reason} ไม่มี QR — จึงเก็บผลของ
// POST /orders หรือ /cart/:id/checkout ไว้ใน sessionStorage ของแท็บนี้ (เปิดแท็บใหม่ = ไม่มี QR ใช้หน้าชำระแบบ hosted แทน)
import { formatBaht } from "@/lib/format";
const key = (refno) => `envyz:order:${refno}`;

export function saveOrderSession(order, extra = {}) {
  if (typeof window === "undefined" || !order?.refno) return;
  try {
    sessionStorage.setItem(key(order.refno), JSON.stringify({ ...order, ...extra, saved_at: Date.now() }));
  } catch {
    /* private mode */
  }
}

export function loadOrderSession(refno) {
  if (typeof window === "undefined" || !refno) return null;
  try {
    return JSON.parse(sessionStorage.getItem(key(refno)) || "null");
  } catch {
    return null;
  }
}

export function clearOrderSession(refno) {
  if (typeof window === "undefined" || !refno) return;
  try {
    sessionStorage.removeItem(key(refno));
  } catch {
    /* ignore */
  }
}

export function goToPayment(order, extra) {
  saveOrderSession(order, extra);
  window.location.href = `/cart/payment?refno=${encodeURIComponent(order.refno)}`;
}

export const baht = (n) => formatBaht(n, { style: "symbol" });
