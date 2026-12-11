// Global Toast / Snackbar Event Bus — ใช้ได้จากทุก React island หรือ script ฝั่ง client
// ไม่ต้องพึ่ง Context ร่วมกัน และไม่ชนกับ react-toastify เดิม

export const TOAST_EVENT = "envyz:toast";
export const TOAST_DISMISS_EVENT = "envyz:toast-dismiss";

let seq = 0;

/**
 * แสดง Floating Toast / Snackbar ระดับทั้งเว็บ
 * @param {object} opts
 * @param {string} opts.message ข้อความหลัก
 * @param {"success"|"error"|"info"|"warning"} [opts.tone="success"] โทนสีและไอคอน
 * @param {{ label: string, href?: string, onClick?: () => void }} [opts.action] ปุ่มลัดด้านขวา
 * @param {number} [opts.duration=3800] เวลา auto-dismiss (ms), 0 = ไม่ปิดอัตโนมัติ
 * @param {"default"|"sticky"} [opts.offset="default"] ระยะลอยบนมือถือ ("sticky" สำหรับหน้าที่มี Sticky Bottom Bar)
 */
export function showToast(opts) {
  if (typeof window === "undefined") return null;
  const payload = typeof opts === "string" ? { message: opts } : { ...opts };
  if (!payload.message) return null;
  const id = payload.id || `toast-${Date.now()}-${++seq}`;
  window.dispatchEvent(
    new CustomEvent(TOAST_EVENT, {
      detail: {
        id,
        tone: "success",
        duration: 3800,
        offset: "default",
        ...payload,
      },
    })
  );
  return id;
}

export function dismissToast(id) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(TOAST_DISMISS_EVENT, { detail: { id } }));
}

export const toast = {
  success: (message, opts = {}) => showToast({ ...opts, message, tone: "success" }),
  error: (message, opts = {}) => showToast({ ...opts, message, tone: "error" }),
  info: (message, opts = {}) => showToast({ ...opts, message, tone: "info" }),
  warning: (message, opts = {}) => showToast({ ...opts, message, tone: "warning" }),
  dismiss: dismissToast,
};
