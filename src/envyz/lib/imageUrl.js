// imageUrl — ย่อรูปจาก S3 ผ่าน endpoint /_image ของ Astro (sharp → webp) แล้วให้ Cloudflare cache 1 ปี (2026-10-14)
// รูปบริการ/โลโก้ที่คลินิกอัปเป็น PNG 200–600 KB โหลดตรงจาก S3 สิงคโปร์ทำให้หน้ารายละเอียดช้ามากบนมือถือ
// (วัดจริง: รูปบริการ 598 KB → 33 KB ที่กว้าง 800px) · ใช้เฉพาะโฮสต์ที่ประกาศใน astro.config image.domains
const S3_HOST = "https://apsth-x.s3.ap-southeast-1.amazonaws.com/";

export function imageUrl(src, width = 800, quality = 75) {
  if (!src || typeof src !== "string" || !src.startsWith(S3_HOST)) return src || undefined;
  return `/_image?href=${encodeURIComponent(src)}&w=${width}&f=webp&q=${quality}`;
}
