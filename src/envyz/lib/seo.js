// seo.js — ตัวช่วย SEO ฝั่ง server ของ envyz/web (2026-10-12)
// ใช้ใน src/layouts/Layout.astro + หน้าใน src/pages + src/pages/sitemap.xml.ts
// กติกา: URL ทุกตัวที่ออกไปใน meta/JSON-LD/sitemap ต้องเป็น absolute บนโดเมน SITE_URL เท่านั้น
import { formatBaht as formatBahtCore } from "./format.js";

export const SITE_URL = "https://www.envyz.me";
export const SITE_NAME = "envyz.me";
export const SITE_BRAND = "envyz.me by APSTH";
export const DEFAULT_TITLE = "envyz.me — รวมคลินิกความงามและสุขภาพ จองและชำระเงินออนไลน์";
export const DEFAULT_DESCRIPTION =
  "ค้นหาและเปรียบเทียบบริการจากคลินิกความงามและสุขภาพ ดูราคา รีวิว จองวันเวลาและชำระเงินออนไลน์ แล้วไปรับบริการที่คลินิกได้เลย";
export const DEFAULT_OG_IMAGE = {
  url: `${SITE_URL}/images/og-default.jpg`,
  width: 1200,
  height: 630,
  alt: "envyz.me รวมคลินิกความงามและสุขภาพ จองและชำระเงินออนไลน์",
};
export const THEME_COLOR = "#00ad98";

export const COMPANY = {
  legalName: "บริษัท เอพีเอส ทีเอช จำกัด",
  legalNameEn: "APSTH Co., Ltd.",
  telephone: "+66-43-002488",
  url: "https://www.apsth.com",
  line: "https://line.me/R/ti/p/@apsth",
  address: {
    streetAddress: "เลขที่ 888/8 หมู่บ้านไอคอนเน็ค หมู่ 13 ถ.เหล่านาดี ต.บ้านเป็ด",
    addressLocality: "อ.เมืองขอนแก่น",
    addressRegion: "ขอนแก่น",
    postalCode: "40000",
    addressCountry: "TH",
  },
};

/** ตัด HTML/ช่องว่างซ้ำ แล้วตัดความยาว (ไม่ตัดกลางคำถ้าเลี่ยงได้) */
export function plainText(input, max = 160) {
  const s = String(input || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim() + "…";
}

/** "{page} | envyz.me" — ถ้าไม่ส่งชื่อหน้า ใช้ DEFAULT_TITLE */
export function buildTitle(page) {
  const p = String(page || "").trim();
  return p ? `${p} | ${SITE_NAME}` : DEFAULT_TITLE;
}

/** ทำให้เป็น absolute URL บน SITE_URL (รับ path, URL เต็ม หรือ protocol-relative) */
export function absUrl(pathOrUrl) {
  if (!pathOrUrl) return "";
  const s = String(pathOrUrl).trim();
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith("//")) return `https:${s}`;
  return `${SITE_URL}${s.startsWith("/") ? "" : "/"}${s}`;
}

/**
 * canonical — path ของหน้าบนโดเมนจริง ตัด query/hash ทิ้งเสมอ (หน้า listing ที่กรองด้วย query
 * จึง canonical ไปที่ path ฐานโดยอัตโนมัติ) · ตัด / ท้ายยกเว้นหน้าแรก
 */
export function canonicalFor(astroUrl) {
  let path = "/";
  try {
    path = new URL(String(astroUrl)).pathname || "/";
  } catch {
    path = String(astroUrl || "/").split(/[?#]/)[0] || "/";
  }
  if (path.length > 1) path = path.replace(/\/+$/, "");
  return `${SITE_URL}${path}`;
}

/** แปลง JSON-LD เป็นสตริงที่ปลอดภัยสำหรับฝังใน <script> (กัน </script> ในข้อมูลร้าน) */
export function jsonLdString(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_BRAND,
    alternateName: ["envyz", "ENVYZ.ME", COMPANY.legalNameEn, COMPANY.legalName],
    legalName: COMPANY.legalName,
    url: SITE_URL,
    logo: `${SITE_URL}/icon-512.png`,
    telephone: COMPANY.telephone,
    address: { "@type": "PostalAddress", ...COMPANY.address },
    sameAs: [COMPANY.url, COMPANY.line],
    contactPoint: {
      "@type": "ContactPoint",
      telephone: COMPANY.telephone,
      contactType: "customer support",
      areaServed: "TH",
      availableLanguage: ["th", "en"],
    },
  };
}

export function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    alternateName: SITE_BRAND,
    url: SITE_URL,
    inLanguage: "th-TH",
    publisher: { "@id": `${SITE_URL}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/service?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

/** items: [{name, url}] (url เป็น path หรือ absolute ก็ได้) */
export function breadcrumbLd(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absUrl(it.url),
    })),
  };
}

const clinicAddress = (district, province) => {
  if (!district && !province) return undefined;
  return {
    "@type": "PostalAddress",
    ...(district ? { addressLocality: district } : {}),
    ...(province ? { addressRegion: province } : {}),
    addressCountry: "TH",
  };
};

const rating = (avg, count) =>
  Number(count) > 0 && Number(avg) > 0
    ? {
        "@type": "AggregateRating",
        ratingValue: Number(Number(avg).toFixed(1)),
        reviewCount: Number(count),
        bestRating: 5,
        worstRating: 1,
      }
    : undefined;

const isoDate = (v) => (v && /^\d{4}-\d{2}-\d{2}/.test(v) && !v.startsWith("0000") ? v.slice(0, 10) : undefined);

// ค่าส่ง: checkout ไม่เคยเก็บค่าจัดส่ง (envyz/api cart_checkout · fulfillment pickup|delivery ยอด = ราคาสินค้า)
// ไม่ใส่ deliveryTime เพราะคลินิกเป็นคนส่งเอง ระบบไม่รู้ระยะเวลาจริง
const SHIPPING_DETAILS = {
  "@type": "OfferShippingDetails",
  shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "THB" },
  shippingDestination: { "@type": "DefinedRegion", addressCountry: "TH" },
};

// นโยบายคืน: มติผู้ใช้ 2026-10-21 = ไม่รับคืน + ลิงก์ข้อกำหนดข้อ 5 (ยกเลิก/คืนเงินตามนโยบายแต่ละคลินิก)
// Google ไม่มีค่า "แล้วแต่ร้าน" ให้เลือก
const RETURN_POLICY = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "TH",
  returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
  merchantReturnLink: `${SITE_URL}/terms`,
};

/** แถวจาก GET /envyz/services/:id (envyz_catalog_cache) → Product JSON-LD */
export function serviceLd(s, pageUrl) {
  const images = [s.image, s.image_1, s.image_2, s.image_3, s.image_4].filter(Boolean).map(absUrl);
  const clinicUrl = s.clinic_shop_id ? `${SITE_URL}/clinicdetail/${s.clinic_shop_id}` : undefined;
  const provider = {
    "@type": "MedicalBusiness",
    name: s.shop_name || undefined,
    ...(clinicUrl ? { url: clinicUrl, "@id": `${clinicUrl}#clinic` } : {}),
    ...(s.shop_image ? { image: absUrl(s.shop_image) } : {}),
    ...(clinicAddress(s.shop_district, s.shop_province) ? { address: clinicAddress(s.shop_district, s.shop_province) } : {}),
  };
  const price = Number(s.price);
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${pageUrl}#service`,
    name: s.name,
    description: plainText(s.detail, 500) || `${s.name} โดย ${s.shop_name || "คลินิก"}`,
    url: pageUrl,
    ...(images.length ? { image: images } : {}),
    ...(s.category_name ? { category: s.category_name } : {}),
    brand: { "@type": "Brand", name: s.shop_name || SITE_NAME },
    offers: {
      "@type": "Offer",
      url: pageUrl,
      priceCurrency: "THB",
      price: Number.isFinite(price) ? price.toFixed(2) : "0.00",
      availability: "https://schema.org/InStock",
      ...(isoDate(s.start_date) ? { validFrom: isoDate(s.start_date) } : {}),
      ...(isoDate(s.end_date) ? { priceValidUntil: isoDate(s.end_date) } : {}),
      shippingDetails: SHIPPING_DETAILS,
      hasMerchantReturnPolicy: RETURN_POLICY,
      seller: provider,
    },
  };
  const r = rating(s.avg_rating, s.review_count);
  if (r) ld.aggregateRating = r;
  return ld;
}

/** แถวจาก GET /envyz/shops/:id (CatalogShop) → MedicalClinic JSON-LD */
export function clinicLd(shop, pageUrl) {
  const ld = {
    "@context": "https://schema.org",
    "@type": ["MedicalClinic", "LocalBusiness"],
    "@id": `${pageUrl}#clinic`,
    name: shop.shop_name,
    ...(shop.shop_name_en && shop.shop_name_en !== shop.shop_name ? { alternateName: shop.shop_name_en } : {}),
    url: pageUrl,
    ...(shop.shop_detail ? { description: plainText(shop.shop_detail, 500) } : {}),
    ...(shop.cover_image || shop.shop_image ? { image: absUrl(shop.cover_image || shop.shop_image) } : {}),
    ...(shop.shop_image ? { logo: absUrl(shop.shop_image) } : {}),
    ...(clinicAddress(shop.shop_district, shop.shop_province)
      ? { address: clinicAddress(shop.shop_district, shop.shop_province) }
      : {}),
  };
  const geo = parseLatLong(shop.shop_latlong);
  if (geo) ld.geo = { "@type": "GeoCoordinates", latitude: geo.lat, longitude: geo.lng };
  const r = rating(shop.avg_rating, shop.review_count);
  if (r) ld.aggregateRating = r;
  return ld;
}

function parseLatLong(s) {
  const m = String(s || "").match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  if (lat === 0 && lng === 0) return null;
  return { lat, lng };
}

/** envyz/api ตอบ status:false + message "not found"/"invalid id" เมื่อไม่มีข้อมูลจริง (ไม่ใช่ DB ล่ม) */
export function isNotFoundError(err) {
  return /not found|invalid id/i.test(String(err?.message || ""));
}

/** PUBLIC_ENVYZ_API_URL → origin สำหรับ <link rel="preconnect"> ("" ถ้าไม่ได้ตั้ง) */
export function originOf(url) {
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
}

/**
 * โหลดข้อมูลฝั่ง server สำหรับ meta (ไม่ throw) — notFound=true เฉพาะเมื่อ API ยืนยันว่าไม่มีจริง
 * API ล่ม/เน็ตหลุด → data=null, notFound=false (หน้ายัง 200 ใช้ meta สำรอง แล้วให้ client โหลดเอง)
 */
export async function loadForSeo(fetcher) {
  try {
    const data = await fetcher();
    return { data: data || null, notFound: !data };
  } catch (err) {
    return { data: null, notFound: isNotFoundError(err) };
  }
}

/** "123" / "123-ชื่อบริการ" → 123 · ไม่ใช่เลขบวก → 0 */
export function idFromSlug(slug) {
  const n = Number(String(slug || "").split("-")[0]);
  return Number.isInteger(n) && n > 0 ? n : 0;
}

/** ข้อความสถานที่ "อำเภอ จังหวัด" ของคลินิก */
export function placeText(district, province) {
  return [district, province].filter(Boolean).join(" ");
}

export function formatBaht(n) {
  return formatBahtCore(n, { style: "suffix", emptyIfInvalid: true });
}

/**
 * props ของ Layout สำหรับหน้า /clinicdetail/* (shop = GET /envyz/shops/:id)
 * tab: "" (หน้าหลัก = บริการทั้งหมด) | "newProducts" | "branch"
 * หน้า /clinicdetail/allProducts/<id> เนื้อหาเดียวกับหน้าหลัก → canonical ไปหน้าหลัก
 */
export function clinicPageMeta({ shop, notFound, shopId, tab = "", canonicalTab = tab }) {
  const base = `${SITE_URL}/clinicdetail`;
  const mainUrl = shopId > 0 ? `${base}/${shopId}` : undefined;
  const canonical = shopId > 0 ? (canonicalTab ? `${base}/${canonicalTab}/${shopId}` : mainUrl) : undefined;
  const tabLabel = { newProducts: "บริการมาใหม่", branch: "ที่ตั้งคลินิก" }[tab] || "";

  if (!shop) {
    return {
      pageTitle: notFound ? "ไม่พบคลินิกนี้" : `คลินิก${tabLabel ? ` - ${tabLabel}` : ""}`,
      pageDescription: notFound
        ? "ไม่พบคลินิกที่คุณค้นหา คลินิกนี้อาจยังไม่เปิดบริการบน envyz.me ลองค้นหาคลินิกและบริการอื่น"
        : "ดูข้อมูลคลินิก บริการ ราคา และรีวิว แล้วจองพร้อมชำระเงินออนไลน์บน envyz.me",
      canonical,
      noindex: notFound,
    };
  }

  const place = placeText(shop.shop_district, shop.shop_province);
  const count = Number(shop.service_count) > 0 ? `${shop.service_count} บริการ` : "บริการ";
  const pageTitle = `${shop.shop_name}${tab ? ` - ${tabLabel}` : place ? ` ${shop.shop_province || place}` : ""}`;
  const pageDescription =
    (!tab && plainText(shop.shop_detail, 160)) ||
    plainText(
      `${shop.shop_name}${place ? ` ${place}` : ""} ${
        tab === "branch" ? "ดูที่ตั้งและการเดินทาง" : tab === "newProducts" ? "บริการมาใหม่ล่าสุด" : `รวม ${count}`
      } ดูราคา รีวิว แล้วจองพร้อมชำระเงินออนไลน์ได้ที่ envyz.me`,
      160,
    );

  const crumbs = [
    { name: "หน้าแรก", url: "/" },
    { name: "บริการทั้งหมด", url: "/service" },
    { name: shop.shop_name, url: mainUrl },
    ...(tab ? [{ name: tabLabel, url: canonical }] : []),
  ];

  return {
    pageTitle,
    pageDescription,
    pageImage: shop.cover_image || shop.shop_image || undefined,
    imageAlt: shop.shop_name,
    canonical,
    noindex: false,
    jsonLd: [...(tab ? [] : [clinicLd(shop, mainUrl)]), breadcrumbLd(crumbs)],
  };
}
