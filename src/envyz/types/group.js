// group.js — หมวดหมู่บริการ (ไทล์ไอคอน) ของ envyz — id ตรงกับ product_online_groups.id ของ clinic_main
// รายการนี้คือ "ความจริงหลัก" ของไทล์ — แสดงเสมอแม้ GET /envyz/groups จะว่าง (production ยังไม่มีบริการ)
// API ใช้แค่เสริมข้อมูล (จำนวนบริการ / ชื่อจริงภาษาไทย) ห้ามใช้ซ่อนไทล์ — ดู useServiceGroups()
// ชื่อเดิมใน commit แรกเพี้ยน (id 1 = "Beauty Program" ทั้งที่เป็นตรวจสุขภาพ) แก้ให้ตรงความหมายแล้ว 2026-10-12
// แบ่งเป็น 2 ชุด: สุขภาพ (หน้า /health) และ ความงาม (หน้า /wellness)

export const HealthServices = [
  { id: 1, pdog_name: "ตรวจสุขภาพ / วัคซีน", pdog_name_en: "Health checkup & vaccines", image: "/images/home/vaccine_8270840.svg" },
  { id: 2, pdog_name: "ตรวจคัดกรองโรค", pdog_name_en: "Medical screening", image: "/images/ICON-04.svg" },
  { id: 3, pdog_name: "ตรวจโรคทั่วไปและโรคติดเชื้อ", pdog_name_en: "General & infectious disease", image: "/images/home/opd_10968793.svg" },
  { id: 4, pdog_name: "ตรวจแล็บ", pdog_name_en: "Laboratory tests", image: "/images/home/ultrasound_10968610.svg" },
  { id: 14, pdog_name: "กายภาพบำบัด", pdog_name_en: "Physical therapy", image: "/images/home/massage_10970940.svg" },
  { id: 15, pdog_name: "ดูแลผู้สูงอายุ", pdog_name_en: "Elderly care", image: "/images/home/helping_11202476.svg" },
  { id: 18, pdog_name: "ปรึกษาแพทย์ออนไลน์", pdog_name_en: "Online consultation", image: "/images/home/health_17882575.svg" },
];

export const BeautyServices = [
  { id: 5, pdog_name: "ฟิลเลอร์", pdog_name_en: "Filler", image: "/images/home/genioplasty_10606533.svg" },
  { id: 6, pdog_name: "โบท็อกซ์", pdog_name_en: "Botox", image: "/images/home/botox-injection_17405946.svg" },
  { id: 7, pdog_name: "ยกกระชับใบหน้า", pdog_name_en: "Face lifting", image: "/images/home/lifting_10606522.svg" },
  { id: 8, pdog_name: "ดูแลผิวพรรณ", pdog_name_en: "Skin care & treatments", image: "/images/home/face-massage_10970946.svg" },
  { id: 9, pdog_name: "ศัลยกรรมใบหน้า", pdog_name_en: "Facial surgery", image: "/images/home/jaw-contouring_10606542.svg" },
  { id: 10, pdog_name: "ศัลยกรรมกระชับสัดส่วน", pdog_name_en: "Body contouring", image: "/images/home/fat-removal_10606540.svg" },
  { id: 11, pdog_name: "ศัลยกรรมจุดซ่อนเร้น", pdog_name_en: "Intimate surgery", image: "/images/home/breast-implant_10606529.svg" },
  { id: 12, pdog_name: "ปลูกผม / แก้ไขไรผม", pdog_name_en: "Hair & hairline", image: "/images/home/hair-transplant_10606536.svg" },
  { id: 13, pdog_name: "แก้ไขศัลยกรรม", pdog_name_en: "Revision surgery", image: "/images/home/rhinoplasty_17405977.svg" },
  { id: 16, pdog_name: "เวลเนส", pdog_name_en: "Wellness", image: "/images/home/massage_10970938.svg" },
  { id: 17, pdog_name: "ทันตกรรม", pdog_name_en: "Dental", image: "/images/home/tooth_15968719.svg" },
];

export const ALL_SERVICE_GROUPS = [...HealthServices, ...BeautyServices];

const DECOR_BY_ID = new Map(ALL_SERVICE_GROUPS.map((g) => [g.id, g]));
const DEFAULT_IMAGE = "/images/home/medical-checkup.svg";

// groupDecor(group_id) → {image} สำหรับไทล์กลุ่ม (กลุ่มที่ไม่รู้จักได้ไอคอนกลาง)
export function groupDecor(groupId) {
  const d = DECOR_BY_ID.get(Number(groupId));
  return { image: d ? d.image : DEFAULT_IMAGE };
}

export function staticGroup(groupId) {
  return DECOR_BY_ID.get(Number(groupId)) || null;
}

export const HEALTH_GROUP_IDS = HealthServices.map((g) => g.id);
export const BEAUTY_GROUP_IDS = BeautyServices.map((g) => g.id);
