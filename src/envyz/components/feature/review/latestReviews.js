// latestReviews.js — รีวิวล่าสุดทั้งแพลตฟอร์ม (GET /reviews/latest) + ตัวช่วยจัดรูปแบบวันที่
import api from "@/lib/api";
import { imageUrl } from "@/lib/imageUrl";

// TODO: เปลี่ยนเป็น false เมื่อมีรีวิวจริงจาก API ครบแล้ว (แสดงเฉพาะตอน API คืน 0 รายการ ไม่ทับข้อมูลจริง)
export const ENABLE_MOCK_REVIEWS = true;

const MOCK_REVIEWS = [
  {
    id: "mock-rv-1",
    rating: 5,
    comment: "คุณหมอมือเบามากครับ อธิบายทุกขั้นตอนละเอียดก่อนทำ ไม่ยัดเยียดขายคอร์สเพิ่ม คลินิกสะอาด จองคิวผ่าน envyz มาถึงได้เข้าห้องตรวจเลยไม่ต้องรอนาน",
    customerName: "กิตติพ***",
    createdAt: "2026-11-22 14:30:00",
    serviceId: 0,
    serviceName: "Botox กราม 100 U",
    serviceImage: "/images/home-banner-02.webp",
    shopName: "APS Clinic X TH",
    isMock: true,
  },
  {
    id: "mock-rv-2",
    rating: 5,
    comment: "ทำ Pico Laser ครั้งแรก ประทับใจมากค่ะ รอยสิวกับฝ้าดูจางลงตั้งแต่สัปดาห์แรก พนักงานดูแลดีมาก แนะนำวิธีดูแลผิวหลังทำละเอียดเลย",
    customerName: "ณัฐนิ***",
    createdAt: "2026-11-21 17:15:00",
    serviceId: 0,
    serviceName: "Pico Laser ฝ้า กระ จุดด่างดำ",
    serviceImage: "/images/home-banner-03.webp",
    shopName: "APS Clinic X TH",
    isMock: true,
  },
  {
    id: "mock-rv-3",
    rating: 5,
    comment: "คุ้มค่ามากค่ะ มาสก์หน้าคอลลาเจนสบายผิวมาก ผิวชุ่มชื้นขึ้นทันทีหลังทำ ราคาตรงตามที่แจ้งในเว็บ ไม่มีบวกเพิ่มหน้าคลินิก",
    customerName: "พิมพ์ช***",
    createdAt: "2026-11-20 11:40:00",
    serviceId: 0,
    serviceName: "DML+MaskCollagen 1 ครั้ง",
    serviceImage: "/images/home-banner-01.webp",
    shopName: "APS Clinic X TH",
    isMock: true,
  },
  {
    id: "mock-rv-4",
    rating: 4,
    comment: "บริการดี สถานที่สะอาด เดินทางสะดวก มีที่จอดรถ ช่วงเย็นคนค่อนข้างเยอะเลยรอคิวประมาณ 10 นาที แต่คุณหมอให้คำปรึกษาดีมากครับ",
    customerName: "ธนกฤ***",
    createdAt: "2026-11-18 18:20:00",
    serviceId: 0,
    serviceName: "Ultraformer III ยกกระชับกรอบหน้า",
    serviceImage: "/images/home-banner-04.webp",
    shopName: "APS Clinic X TH",
    isMock: true,
  },
  {
    id: "mock-rv-5",
    rating: 5,
    comment: "ใช้แต้มสะสมคลินิกเป็นส่วนลดตอนจองออนไลน์ได้จริง สะดวกมากค่ะ ทำเสร็จเห็นผลชัด ผิวหน้าดูอิ่มฟูขึ้น เพื่อนทักเลย",
    customerName: "สุภัส***",
    createdAt: "2026-11-16 15:05:00",
    serviceId: 0,
    serviceName: "DML+MaskCollagen 1 ครั้ง",
    serviceImage: "/images/home-banner-01.webp",
    shopName: "APS Clinic X TH",
    isMock: true,
  },
  {
    id: "mock-rv-6",
    rating: 4,
    comment: "คุณหมอประเมินรูปหน้าละเอียดดีครับ แนะนำปริมาณยูนิตที่พอดีไม่เกินจำเป็น หลังทำ 2 สัปดาห์กรามเล็กลงชัดเจนเป็นธรรมชาติ",
    customerName: "วรวุ***",
    createdAt: "2026-11-14 13:50:00",
    serviceId: 0,
    serviceName: "Botox กราม 100 U",
    serviceImage: "/images/home-banner-02.webp",
    shopName: "APS Clinic X TH",
    isMock: true,
  },
  {
    id: "mock-rv-7",
    rating: 5,
    comment: "จองง่าย ชำระผ่าน PromptPay เสร็จได้ใบนัดทันที พนักงานต้อนรับยิ้มแย้ม ผลหลังทำเลเซอร์ผิวเนียนขึ้นมากครับ",
    customerName: "ปิยะพ***",
    createdAt: "2026-11-11 10:15:00",
    serviceId: 0,
    serviceName: "Pico Laser ฝ้า กระ จุดด่างดำ",
    serviceImage: "/images/home-banner-03.webp",
    shopName: "APS Clinic X TH",
    isMock: true,
  },
  {
    id: "mock-rv-8",
    rating: 3,
    comment: "การรักษาโดยรวมโอเคครับ คุณหมอใจดี แต่ตอนทำรู้สึกตึง ๆ นิดหน่อยหลังทำ 1 วันก็หายเป็นปกติครับ",
    customerName: "อภิชา***",
    createdAt: "2026-11-08 16:45:00",
    serviceId: 0,
    serviceName: "Ultraformer III ยกกระชับกรอบหน้า",
    serviceImage: "/images/home-banner-04.webp",
    shopName: "APS Clinic X TH",
    isMock: true,
  },
];

/** คำนวณคะแนนเฉลี่ยและจำนวนรีวิวแยกตามดาว (5 → 1) */
export function computeReviewSummary(items = []) {
  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  let valid = 0;
  for (const item of items) {
    const r = Math.max(1, Math.min(5, Math.round(Number(item?.rating) || 0)));
    if (Number(item?.rating) > 0) {
      counts[r] += 1;
      sum += Number(item.rating);
      valid += 1;
    }
  }
  return {
    total: valid,
    avg: valid > 0 ? sum / valid : 0,
    counts,
  };
}

/** รีวิวตัวอย่างสำหรับหน้า /productdetail/:id เมื่อ API ยังไม่มีรีวิวจริง */
export function getMockServiceReviews({ serviceName = "", shopName = "" } = {}) {
  if (!ENABLE_MOCK_REVIEWS) return { reviews: [], total: 0, avg: 0, count: 0, counts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
  const list = MOCK_REVIEWS.map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    customer_name: r.customerName,
    created_at: r.createdAt,
    service_name: serviceName || r.serviceName,
    shop_name: shopName || r.shopName,
    isMock: true,
  }));
  const summary = computeReviewSummary(list);
  return {
    reviews: list,
    total: summary.total,
    avg: summary.avg,
    count: summary.total,
    counts: summary.counts,
  };
}

// คืน {items, total, summary, isMock} — items แปลงเป็นรูปทรงที่ ReviewCard/หน้าแรกใช้
// serviceId = catalog id (0 = บริการถูกถอดออกแล้ว → ไม่ลิงก์)
export async function loadLatestReviews({ page = 1, perPage = 9, rating, minRating, sort = "newest" } = {}) {
  const exactRating = rating != null && Number(rating) >= 1 && Number(rating) <= 5 ? Math.round(Number(rating)) : undefined;
  let items = [];
  let total = 0;
  let isMock = false;

  try {
    const needFull = exactRating != null || sort === "rating_desc";
    const data = await api.listLatestReviews({
      page: needFull ? 1 : page,
      per_page: needFull ? Math.max(perPage, 200) : perPage,
      min_rating: minRating,
    });
    items = (data?.reviews || []).map((rv) => ({
      id: rv.id,
      rating: rv.rating,
      comment: rv.comment,
      customerName: rv.customer_name,
      createdAt: rv.created_at,
      serviceId: rv.service_id || 0,
      serviceName: rv.service_name,
      serviceImage: rv.service_image?.startsWith("/") ? rv.service_image : imageUrl(rv.service_image, 240),
      shopName: rv.shop_name,
    }));
    total = data?.total || items.length;
  } catch (err) {
    if (!ENABLE_MOCK_REVIEWS) throw err;
  }

  let summarySource = items;
  if (items.length === 0 && ENABLE_MOCK_REVIEWS) {
    isMock = true;
    summarySource = MOCK_REVIEWS;
    let filtered = exactRating != null
      ? MOCK_REVIEWS.filter((r) => Math.round(Number(r.rating)) === exactRating)
      : minRating
        ? MOCK_REVIEWS.filter((r) => Number(r.rating) >= Number(minRating))
        : [...MOCK_REVIEWS];
    if (sort === "rating_desc") {
      filtered.sort((a, b) => Number(b.rating) - Number(a.rating));
    }
    total = filtered.length;
    const start = (page - 1) * perPage;
    items = filtered.slice(start, start + perPage);
  } else {
    let filtered = exactRating != null
      ? items.filter((r) => Math.round(Number(r.rating)) === exactRating)
      : [...items];
    if (sort === "rating_desc") {
      filtered.sort((a, b) => Number(b.rating) - Number(a.rating));
    }
    if (exactRating != null || sort === "rating_desc") {
      total = filtered.length;
      const start = (page - 1) * perPage;
      items = filtered.slice(start, start + perPage);
    }
  }

  return { items, total, summary: computeReviewSummary(summarySource), isMock };
}

/** รวมบริการที่ถูกรีวิวมากที่สุดจากชุดรีวิว (เรียงจากจำนวนรีวิวมาก → คะแนนเฉลี่ยสูง) */
export function getTopReviewedServices(items = [], limit = 4) {
  const byKey = new Map();
  for (const item of items) {
    const name = String(item?.serviceName || "").trim();
    if (!name) continue;
    const key = item.serviceId ? `id:${item.serviceId}` : `name:${name.toLowerCase()}`;
    const existing = byKey.get(key) || {
      key,
      serviceId: item.serviceId || 0,
      serviceName: name,
      serviceImage: item.serviceImage || "",
      shopName: item.shopName || "",
      count: 0,
      ratingSum: 0,
    };
    existing.count += 1;
    existing.ratingSum += Number(item.rating || 0);
    if (!existing.serviceImage && item.serviceImage) existing.serviceImage = item.serviceImage;
    if (!existing.shopName && item.shopName) existing.shopName = item.shopName;
    byKey.set(key, existing);
  }
  return Array.from(byKey.values())
    .map((s) => ({
      ...s,
      avgRating: s.count > 0 ? s.ratingSum / s.count : 0,
    }))
    .sort((a, b) => b.count - a.count || b.avgRating - a.avgRating)
    .slice(0, limit);
}

export function formatReviewDate(value, lang) {
  if (!value) return "";
  const d = new Date(String(value).replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString(lang?.startsWith("en") ? "en-GB" : "th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
