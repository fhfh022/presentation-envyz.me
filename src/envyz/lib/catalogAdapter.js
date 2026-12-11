// คัดจาก envyz/app/src/data/catalogAdapter.js (2026-10-12) — ถ้าแก้ field mapping ให้แก้ทั้ง 2 ที่
// ฝั่ง web ไม่ใช้ Ionicons จึงไม่สนใจค่า ic (เก็บไว้ให้ตรงกับแอป)
// แปลง envyz_catalog_cache row (จาก /envyz/services จริง) ให้เป็นรูปทรงที่ ServiceCard/service
// detail/booking screen ใช้อยู่แล้ว (เดิมออกแบบมาคู่กับ src/data/mock.js) — ข้อมูลจริงยังไม่มี
// rating/reviews/ราคาก่อนลด เลย (ไม่มีระบบรีวิว ไม่มีระบบส่วนลด — รอระบบจอง/ชำระเงินจริงก่อน
// ค่อยเปิดรีวิว กันรีวิวปลอม ตามที่ตัดสินใจไว้ 2026-07-11) จึงปล่อยเป็น undefined ตรงๆ ไม่ปั้นค่าปลอม
// ขึ้นมา — รายชื่อแพทย์ผู้ให้บริการ (doctors) ต่อจริงแล้ว รองรับหลายคนต่อบริการ (migration #119
// clinic/api เพิ่ม product_online_doctors many-to-many แทนที่ pdo_user_id เดิมที่ผูกได้แค่คนเดียว +
// migration #011 envyz/api เปลี่ยน envyz_catalog_cache.doctor_name → doctor_names JSON array)
// tier (ยศคลินิก, envyz_shop_tiers migration #014) ต่อจริงแล้ว (2026-07-12) — ดู
// src/components/ShopTierBadge.js
// ดู envyz/app/README.md หัวข้อ "ต่อ API จริง"

// pdo_type_id ตรงกับ product_onlines.pdo_type_id จริงฝั่ง clinic_main (1=ตรวจ/checking, 2=คอร์ส/course,
// 3=สินค้า/product) — เดิม map ผิดสลับ 1↔2 มาตลอด (comment เขียนว่า 1=course/2=checking แต่จริงกลับกัน)
// แก้ตอนผู้ใช้ seed ข้อมูลจริงแล้วเจอไอคอนผิดประเภท (2026-07-11)
const ICON_BY_TYPE = {
  1: "flask-outline", // ตรวจ (checking/lab/x-ray)
  2: "medkit-outline", // คอร์ส (course/treatment)
  3: "bandage-outline", // สินค้า (product — ยา/อุปกรณ์)
};

// TYPE_LABEL_KEY — ผู้ใช้ขอให้แยก "ตรวจ/คอร์ส/สินค้า" ให้ลูกค้าเห็นชัดในแอป ไม่ใช่แค่ไอคอนเดา (2026-07-11)
// ใช้คู่กับ i18n key service.type.checking/course/product ใน ServiceCard/service detail — pdo_type_id=1
// (ตรวจ) เดิมรวมเป็นก้อนเดียว ผู้ใช้ขอแยก "ตรวจแล็บ"/"เอกซเรย์" ออกจาก "ตรวจทั่วไป" อีกชั้น แต่ schema
// จริงไม่มี type_id แยกให้ (แค่ 1/2/3) จึงต้องดูจาก category_name แทน — ไม่ hardcode id ของ category
// (id เปลี่ยนได้ตามร้าน) เทียบชื่อ category ตรงๆ แทน
const TYPE_LABEL_KEY = { 1: "checking", 2: "course", 3: "product" };

function resolveTypeLabelKey(pdoTypeId, categoryName) {
  if (pdoTypeId === 1) {
    if (categoryName === "ตรวจแล็บ") return "lab";
    if (categoryName === "เอกซเรย์") return "x-ray";
  }
  return TYPE_LABEL_KEY[pdoTypeId];
}

import { imageUrl } from "@/lib/imageUrl";
import { applyMockPromotionFields } from "@/lib/qaMock";
export function catalogToService(rawRow) {
  const row = applyMockPromotionFields(rawRow);
  const priceNum = Number(row.price ?? 0);
  const rawOriginal = Number(row.original_price ?? row.regular_price ?? row.compare_at_price ?? 0);
  const originalPrice = rawOriginal > priceNum && priceNum > 0 ? rawOriginal : undefined;
  const discountAmount = originalPrice ? Math.max(0, originalPrice - priceNum) : undefined;
  const rawPct = Number(row.discount_percent ?? 0);
  const discountPercent =
    rawPct > 0
      ? Math.round(rawPct)
      : originalPrice
        ? Math.round(((originalPrice - priceNum) / originalPrice) * 100)
        : undefined;

  return {
    id: row.id,
    // product_online_id (id ฝั่ง clinic_main จริง) ต่างจาก id ด้านบน (envyz_catalog_cache row id
    // ใช้ query /envyz/services/:id) — cart ต้องใช้ตัวนี้เท่านั้น (POST /cart/items รับ
    // product_online_id แล้ว resolve ราคา/ชื่อเองจาก catalog cache กัน client ปลอมราคา)
    productOnlineId: row.product_online_id,
    clinicId: row.clinic_shop_id,
    clinicShopId: row.clinic_shop_id,
    clinicName: row.shop_name,
    clinicDistrict: row.shop_district,
    clinicProvince: row.shop_province,
    clinicLogoUrl: imageUrl(row.shop_image, 160),
    clinicCoverUrl: imageUrl(row.cover_image, 1200),
    clinicDetail: row.shop_detail || undefined,
    clinicTier: row.tier || undefined,
    name: row.name,
    detail: row.detail,
    price: row.price,
    originalPrice,
    discountAmount,
    discountPercent,
    promoLabel: row.promo_label || undefined,
    promoEndAt: row.promo_end_at || undefined,
    unit: row.unit,
    ic: ICON_BY_TYPE[row.pdo_type_id] || "medkit-outline",
    typeId: row.pdo_type_id,
    typeLabelKey: resolveTypeLabelKey(row.pdo_type_id, row.category_name),
    // photoUrl (2026-07-11) — pdo_image มีจริงจาก backend มาตลอดแต่ไม่เคยมีจุดไหนเรนเดอร์เลย (ก่อนหน้านี้
    // ServiceCard/service detail ใช้แค่ icon placeholder เสมอ) พบตอนผู้ใช้ seed คอร์สจริง "พร้อมรูป" —
    // ดู src/components/PhotoBlock.js prop ใหม่ photoUrl
    photoUrl: imageUrl(row.image, 640),
    // photoUrls (2026-07-11) — รูปแกลเลอรี่ทั้งหมด (pdo_image + pdo_image_1..4) ผู้ใช้เจอว่าอัปโหลดรูป
    // แกลเลอรี่จาก clinic/ui_new แล้วไม่โผล่ในแอปลูกค้าเลย เพราะ service/[id].js เดิมโชว์ได้แค่รูปเดียว —
    // ดู src/components/PhotoGallery.js
    photoUrls: [row.image, row.image_1, row.image_2, row.image_3, row.image_4].filter(Boolean).map((u) => imageUrl(u, 1200)),
    groupName: row.group_name,
    categoryName: row.category_name,
    // ชื่อภาษาอังกฤษ (2026-10-12) — ใช้ตอนผู้ใช้เลือก EN · ว่าง = ใช้ชื่อไทย
    groupNameEn: row.group_name_en || "",
    categoryNameEn: row.category_name_en || "",
    doctors: Array.isArray(row.doctor_names) && row.doctor_names.length > 0 ? row.doctor_names : undefined,
    // distanceKm (2026-07-11) — มีค่าเฉพาะตอนเรียก API พร้อม lat/lng จริง (ดู (tabs)/index.js) ไม่งั้น
    // เป็น undefined เสมอ (ไม่ปั้นตัวเลขปลอมตอนไม่มีตำแหน่งผู้ใช้)
    distanceKm: typeof row.distance_km === "number" ? row.distance_km : undefined,
    // avgRating/reviewCount (2026-07-11) — จาก envyz_reviews (migration #023) — 0 = ยังไม่มีรีวิวเลย
    avgRating: row.avg_rating || 0,
    reviewCount: row.review_count || 0,
    // Optional enrichment fields (Phase 2-3 ready)
    highlights: Array.isArray(row.highlights) ? row.highlights : undefined,
    includedItems: Array.isArray(row.included_items) ? row.included_items : undefined,
    preparationItems: Array.isArray(row.preparation_items) ? row.preparation_items : undefined,
    aftercareItems: Array.isArray(row.aftercare_items) ? row.aftercare_items : undefined,
  };
}

// catalogToClinic — แปลง CatalogShop row (จาก /envyz/shops จริง — เพิ่มตอน Phase 4 ต่อ) ให้เป็นรูปทรง
// ที่ ClinicRow/clinic profile ใช้ — avgRating/reviewCount ต่อจริงแล้ว (migration #023, 2026-07-11)
// "เปิดอยู่ไหม" ยังต้องคำนวณจาก availability engine ต่อวัน/เวลาเฉพาะเจาะจง ไม่ใช่ flag คงที่ระดับร้าน —
// ดู src/components/ClinicRow.js ที่ปรับให้ซ่อนส่วนที่ไม่มีข้อมูลจริงแล้ว
// logoUrl/coverUrl/detail ต่อจริงแล้ว (migration #120 clinic/api envyz_shop_settings.cover_image +
// migration #012 envyz/api sync shops.shop_image/shop_detail เข้า envyz_catalog_cache, 2026-07-12)
function parseLatLng(raw) {
  if (!raw || typeof raw !== "string") return { lat: undefined, lng: undefined };
  const parts = raw.split(",").map((p) => Number(p.trim()));
  if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return { lat: parts[0], lng: parts[1] };
  }
  return { lat: undefined, lng: undefined };
}

export function catalogToClinic(row) {
  const coords = parseLatLng(row.shop_latlong);
  return {
    id: row.clinic_shop_id,
    name: row.shop_name,
    area: [row.shop_district, row.shop_province].filter(Boolean).join(", "),
    province: row.shop_province || undefined,
    district: row.shop_district || undefined,
    ic: "medkit-outline",
    serviceCount: row.service_count,
    logoUrl: imageUrl(row.shop_image, 160),
    coverUrl: imageUrl(row.cover_image, 1200),
    detail: row.shop_detail || undefined,
    tier: row.tier || undefined,
    distanceKm: typeof row.distance_km === "number" ? row.distance_km : undefined,
    avgRating: row.avg_rating || 0,
    reviewCount: row.review_count || 0,
    lat: typeof row.lat === "number" ? row.lat : coords.lat,
    lng: typeof row.lng === "number" ? row.lng : coords.lng,
    licenseNo: row.license_no || undefined,
    openHours: row.open_hours || undefined,
    isOpenNow: typeof row.is_open_now === "boolean" ? row.is_open_now : undefined,
    doctorsList: Array.isArray(row.doctors) ? row.doctors : undefined,
  };
}
