// ข้อมูล footer ของ envyz.me (2026-10-12) — แทนข้อมูลตัวอย่างของเทมเพลตเดิม
// ลิงก์บริการชี้ไปหน้าค้นหาจริง (/service?group=<product_online_groups.id> หรือ ?q=) ตาม src/types/group.js

export const COMPANY = {
  nameTh: "บริษัท เอพีเอส ทีเอช จำกัด",
  nameEn: "APSTH Co., Ltd.",
  address: "เลขที่ 888/8 หมู่บ้านไอคอนเน็ค หมู่ 13 ถ.เหล่านาดี ต.บ้านเป็ด อ.เมืองขอนแก่น จ.ขอนแก่น 40000",
  phone: "043-002488",
  phoneHref: "tel:043002488",
  line: "@apsth",
  lineHref: "https://line.me/R/ti/p/@apsth",
  mapHref: "https://maps.app.goo.gl/2pZR63BzPQpL6zFb7",
  website: "https://www.apsth.com",
};

export const footerColumns = [
  {
    title: "บริการ",
    key: "footer_col_services",
    links: [
      { text: "คลินิกความงาม", key: "footer_svc_beauty", href: "/wellness" },
      { text: "คลินิกเวชกรรม", key: "footer_svc_medical", href: "/health" },
      { text: "กายภาพบำบัด", key: "footer_svc_physio", href: "/service?group=14" },
      { text: "แพทย์แผนไทย/แผนจีน", key: "footer_svc_thai_chinese", href: "/service?q=แพทย์แผนไทย" },
      { text: "ตรวจสุขภาพและแล็บ", key: "footer_svc_checkup", href: "/service?group=4" },
      { text: "ดูแลผู้สูงอายุ", key: "footer_svc_elderly", href: "/service?group=15" },
      { text: "ปรึกษาออนไลน์", key: "footer_svc_online", href: "/service?group=18" },
    ],
  },
  {
    title: "เกี่ยวกับ envyz",
    key: "footer_col_about",
    links: [
      { text: "เกี่ยวกับเรา", key: "footer_about_us", href: "/about" },
      { text: "โปรโมชันและดีลพิเศษ", key: "promo_page_title", href: "/promotion" },
      { text: "รีวิวจากผู้ใช้บริการ", key: "footer_reviews", href: "/review" },
      { text: "บทความสุขภาพและความงาม", key: "footer_articles", href: "/article" },
      { text: "คำถามที่พบบ่อย", key: "footer_faq", href: "/faq" },
      { text: "ติดต่อเรา", key: "footer_contact", href: "/contact" },
      { text: "สำหรับคลินิก (APSX)", key: "footer_for_clinics", href: COMPANY.website, external: true },
    ],
  },
];

// ช่องทางโซเชียลจริงของ APSTH (ตรวจจาก frontend/apsth_com 2026-10-12)
export const socialLinks = [
  { label: "LINE @apsth", icon: "tabler:brand-line", href: "https://line.me/R/ti/p/@apsth" },
  { label: "Facebook APS Thailand", icon: "tabler:brand-facebook", href: "https://www.facebook.com/apsth" },
  { label: "Instagram apsthcom", icon: "tabler:brand-instagram", href: "https://www.instagram.com/apsthcom" },
  { label: "YouTube @apsthcom", icon: "tabler:brand-youtube", href: "https://www.youtube.com/@apsthcom" },
];
