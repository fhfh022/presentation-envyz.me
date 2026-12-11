// เมนูหลักของเว็บ envyz.me (header desktop + sidebar มือถือ) — 2026-10-12
// text = key ใน i18n (มีค่าอยู่แล้วใน th/en.json หรือ _pending/shell.*.json) · label = ข้อความไทยตั้งต้น
// icon = ชื่อไอคอน tabler (astro-icon ใน sidebar) · href ไม่มี / นำหน้า ("" = หน้าแรก)
export const NavigationList = {
  links: [
    { text: "nav_home", label: "หน้าแรก", href: "", icon: "tabler:home" },
    { text: "Service", label: "บริการ", href: "service", icon: "tabler:layout-grid" },
    { text: "Health", label: "สุขภาพ", href: "health", icon: "tabler:heart-plus" },
    { text: "nav_beauty", label: "ความงาม", href: "wellness", icon: "tabler:sparkles" },
    { text: "Promotion", label: "โปรโมชัน", href: "promotion", icon: "tabler:discount" },
    { text: "Review", label: "รีวิว", href: "review", icon: "tabler:star" },
    { text: "Article", label: "บทความ", href: "article", icon: "tabler:article" },
  ],
};

// ลิงก์รองใน sidebar มือถือ (หน้าเนื้อหา)
export const SecondaryLinks = [
  { text: "footer_about", label: "เกี่ยวกับเรา", href: "/about", icon: "tabler:info-circle" },
  { text: "footer_contact", label: "ติดต่อเรา", href: "/contact", icon: "tabler:message-circle" },
  { text: "footer_faq", label: "คำถามที่พบบ่อย", href: "/faq", icon: "tabler:help-circle" },
];

/** path ปัจจุบันตรงกับเมนูนี้ไหม — หน้าแรกต้องตรงเป๊ะ ที่เหลือรวมหน้าย่อย */
export function isNavActive(pathname, href) {
  const path = (pathname || "/").replace(/\/+$/, "") || "/";
  if (!href) return path === "/";
  return path === `/${href}` || path.startsWith(`/${href}/`);
}
