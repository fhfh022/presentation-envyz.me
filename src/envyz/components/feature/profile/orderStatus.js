// orderStatus.js — ตัวกลางสถานะคำสั่งซื้อ/นัดหมายของ envyz (2026-10-12)
// เดิมตรรกะเดียวกันซ้ำ 3 ที่ (appointment.jsx mapBookingStatus + orderStatusLabel · transactionCrad.jsx) และหลุด 2 เคส:
//   - order_status "refunded" (จองไม่สำเร็จ คืนเข้ากระเป๋า) ขึ้นคำดิบ / ขึ้นว่า "ชำระไม่สำเร็จ"
//   - จ่ายแล้วแต่ไม่มี appointment_id (จองไม่สำเร็จ) ขึ้นว่า "รอคลินิกยืนยันนัด"
// order_status: pending_payment | paid | failed | expired | refunded
// ap_status_id: 1 นัดแล้ว · 2 รอยืนยัน · 3 มาแล้ว · 4 ยกเลิก · 0 ไม่ทราบ

export const ORDER_STATUS_TONE = { paid: "green", pending_payment: "amber", failed: "red", expired: "gray", refunded: "blue" };

export function orderStatusLabel(t, status) {
  const map = {
    paid: t("profile2_tx_paid", "ชำระแล้ว"),
    pending_payment: t("profile2_tx_pending", "รอชำระเงิน"),
    failed: t("profile2_tx_failed", "ชำระไม่สำเร็จ"),
    expired: t("profile2_tx_expired", "หมดเวลาชำระ"),
    refunded: t("profile2_tx_refunded", "คืนเงินแล้ว"),
  };
  return map[status] || status || "-";
}

/** สถานะนัดของออเดอร์ที่จ่ายแล้ว: null (ไม่ใช่การจอง/ยังไม่จ่าย) | failed | done | cancel | confirm | wait */
export function appointmentStage(o) {
  if (!o || o.order_type === "cart" || o.order_status !== "paid") return null;
  if (!o.appointment_id) return "failed";
  if (o.ap_status_id === 3) return "done";
  if (o.ap_status_id === 4) return "cancel";
  if (o.ap_status_id === 1 && o.ap_confirm === 1) return "confirm";
  return "wait";
}

export function appointmentLabel(t, o) {
  const map = {
    failed: t("profile2_ap_failed", "จองนัดไม่สำเร็จ คลินิกจะติดต่อกลับ"),
    done: t("profile2_ap_done", "ใช้บริการแล้ว"),
    cancel: t("profile2_ap_cancel", "ยกเลิกนัด"),
    confirm: t("profile2_ap_confirmed", "ยืนยันนัดแล้ว"),
    wait: t("profile2_ap_waiting", "รอคลินิกยืนยันนัด"),
  };
  const stage = appointmentStage(o);
  return stage ? map[stage] : "";
}

/** สถานะในหน้านัดหมาย (เหมือนแอป): wait | confirm | done | cancel */
export function mapBookingStatus(b) {
  if (b.order_status === "pending_payment") return "wait";
  if (b.order_status !== "paid") return "cancel"; // failed / expired / refunded
  if (b.order_type === "cart") return "done";
  const stage = appointmentStage(b);
  return stage === "failed" ? "cancel" : stage;
}
