// imageResize.js — ย่อ/บีบอัดรูปในเบราว์เซอร์ก่อนส่งเป็น data URL (2026-10-13)
// ย้ายมาจากฟอร์ม KYC ของนักแนะนำบริการ — ใช้ร่วมกับฟอร์มแจ้งปัญหา/ร้องเรียน
// ด้านยาวสุด 1600px · JPEG 0.8 · ยังเกิน 3MB → ลดคุณภาพ/ขนาดต่อจนผ่าน (server ตรวจซ้ำ)
// error: Error("image_invalid") | Error("image_too_large")

export const IMG_MAX_SIDE = 1600;
export const IMG_QUALITY = 0.8;
export const IMG_MAX_BYTES = 3 * 1024 * 1024; // ≤3MB หลัง decode

/** ขนาดไฟล์จริงของ data URL (base64 → bytes) */
export function dataUrlBytes(dataUrl) {
  const b64 = String(dataUrl).split(",")[1] || "";
  const pad = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - pad;
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image_invalid"));
    };
    img.src = url;
  });
}

/** ย่อรูปเป็น JPEG data URL ≤3MB */
export async function compressImage(file) {
  if (!file || !/^image\//.test(file.type || "image/")) throw new Error("image_invalid");
  const img = await loadImage(file);
  const w0 = img.naturalWidth || img.width;
  const h0 = img.naturalHeight || img.height;
  if (!w0 || !h0) throw new Error("image_invalid");
  let side = IMG_MAX_SIDE;
  let quality = IMG_QUALITY;
  for (let attempt = 0; attempt < 8; attempt++) {
    const scale = Math.min(1, side / Math.max(w0, h0));
    const w = Math.max(1, Math.round(w0 * scale));
    const h = Math.max(1, Math.round(h0 * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // PNG โปร่งใส → พื้นขาว (JPEG ไม่มี alpha)
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    if (dataUrlBytes(dataUrl) <= IMG_MAX_BYTES) return dataUrl;
    if (quality > 0.5) quality -= 0.1;
    else side = Math.round(side * 0.8);
  }
  throw new Error("image_too_large");
}
