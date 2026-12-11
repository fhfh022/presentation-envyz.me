// qaMock.js — เครื่องมือจำลองข้อมูลแบบ Dynamic สำหรับ QA Testing (เฉพาะ branch feat/qa-mock-data-v1)
// ปิดเป็นค่าเริ่มต้นเสมอ เปิดใช้เฉพาะเมื่อระบุ ?qa_mock=1 หรือเปิดผ่าน localStorage
import {
  QA_MOCK_SECOND_SHOP_ID,
  QA_MOCK_SECOND_SHOP_NAME,
  QA_MOCK_CLINICS,
  QA_MOCK_SERVICES,
  QA_MOCK_PUBLIC_REVIEWS,
  QA_MOCK_ELIGIBLE_REVIEWS,
  QA_MOCK_LAB_ITEMS,
  QA_MOCK_MED_CERTS,
  QA_MOCK_CLINIC_ENRICHMENT,
  QA_MOCK_COUPONS,
  QA_MOCK_REBOOK_REMINDERS,
  QA_MOCK_REVIEW_TAG_POOL,
  QA_MOCK_REVIEW_PHOTOS_POOL,
} from "./qaMockData.js";

const QA_MOCK_KEY = "envyz_qa_mock";
const QA_TIER_KEY = "envyz_qa_mock_tier";
const QA_CONFIG_KEY = "envyz_qa_mock_config_v2";
const QA_REVIEWS_KEY = "envyz_qa_mock_reviews_v1";
const QA_CART_KEY = "envyz_qa_mock_cart_v1";
const QA_COUPONS_KEY = "envyz_qa_mock_coupons_v1";

const PROMO_DISCOUNT_STEPS = [15, 20, 25, 30];
const VALID_TIERS = ["silver", "gold", "platinum", "diamond"];
const VALID_DENSITIES = ["off", "empty", "normal", "dense"];
const VALID_PROMOS = ["mixed", "all", "none"];

export const QA_MOCK_CART_ABANDON_DELAY_MS = 5 * 1000;
export { QA_MOCK_SECOND_SHOP_ID, QA_MOCK_SECOND_SHOP_NAME };
export const QA_MOCK_CART_ID = "qa_mock_cart_2";
export const QA_MOCK_ITEM_ID = "qa_mock_item_2";

export const QA_MOCK_SECOND_CLINIC = {
  shop_id: QA_MOCK_SECOND_SHOP_ID,
  shop_name: QA_MOCK_SECOND_SHOP_NAME,
  point: 1250,
  coin: 2500,
};

export const DEFAULT_QA_CONFIG = {
  tier: "gold", // silver | gold | platinum | diamond
  density: "normal", // off | empty | normal | dense
  promoMode: "mixed", // mixed | all | none
  longText: false, // เติมข้อความยาวเพื่อตรวจ overflow / line-clamp
  extraCatalog: true, // เติมบริการ คลินิก แนะนำบริการ และจำนวนในหมวดหมู่
  extraReviews: true, // เติมรีวิว 1-5 ดาวและรอรีวิว
  extraCart: true, // แสดงคลินิกที่ 2 ในตะกร้า
  profileClinics: 3, // 1 | 3 | 6 จำนวนคลินิกในหน้าสมาชิก/ประวัติ
};

export const QA_MOCK_PRESETS = [
  {
    id: "uiV2Pitch",
    label: "UI v2 Pitch Demo",
    desc: "เดโม UI/Feature ครบชุด (Phase 1–3)",
    featured: true,
    config: {
      tier: "gold",
      density: "dense",
      promoMode: "mixed",
      longText: false,
      extraCatalog: true,
      extraReviews: true,
      extraCart: true,
      profileClinics: 3,
    },
  },
  {
    id: "default",
    label: "มาตรฐาน (QA)",
    desc: "ข้อมูลพอดีทดสอบครบทุก flow",
    config: { ...DEFAULT_QA_CONFIG },
  },
  {
    id: "fullLayout",
    label: "Layout จัดเต็ม",
    desc: "บริการ 24+, คลินิก 10+, รีวิว 18+",
    config: {
      tier: "diamond",
      density: "dense",
      promoMode: "mixed",
      longText: false,
      extraCatalog: true,
      extraReviews: true,
      extraCart: true,
      profileClinics: 6,
    },
  },
  {
    id: "stressLong",
    label: "ทดสอบข้อความยาว",
    desc: "ชื่อบริการ/รีวิวยาว + Diamond",
    config: {
      tier: "platinum",
      density: "dense",
      promoMode: "mixed",
      longText: true,
      extraCatalog: true,
      extraReviews: true,
      extraCart: true,
      profileClinics: 6,
    },
  },
  {
    id: "promoBlitz",
    label: "โปรฯ ลดทั้งเว็บ",
    desc: "ทุกบริการมีป้ายลดราคา",
    config: {
      tier: "gold",
      density: "dense",
      promoMode: "all",
      longText: false,
      extraCatalog: true,
      extraReviews: true,
      extraCart: true,
      profileClinics: 3,
    },
  },
  {
    id: "emptyState",
    label: "หน้าว่าง (Empty)",
    desc: "จำลองผลลัพธ์ 0 รายการทุกหน้า",
    config: {
      tier: "silver",
      density: "empty",
      promoMode: "none",
      longText: false,
      extraCatalog: true,
      extraReviews: true,
      extraCart: false,
      profileClinics: 1,
    },
  },
];

const TIER_PRESETS = {
  silver: { level: "silver", paid_total: 6000, paid_count: 4, next_level: "gold", next_level_at: 10000, to_next_level: 4000, total_points: 1250, total_coins: 1500 },
  gold: { level: "gold", paid_total: 20000, paid_count: 9, next_level: "platinum", next_level_at: 30000, to_next_level: 10000, total_points: 2450, total_coins: 3500 },
  platinum: { level: "platinum", paid_total: 55000, paid_count: 18, next_level: "diamond", next_level_at: 80000, to_next_level: 25000, total_points: 4800, total_coins: 6200 },
  diamond: { level: "diamond", paid_total: 95000, paid_count: 32, next_level: "", next_level_at: 0, to_next_level: 0, total_points: 8950, total_coins: 12500 },
};

const DEFAULT_LEVELS = [
  { level: "silver", min_paid: 0 },
  { level: "gold", min_paid: 10000 },
  { level: "platinum", min_paid: 30000 },
  { level: "diamond", min_paid: 80000 },
];

const isBrowser = () => typeof window !== "undefined";

function readJson(key, fallback) {
  if (!isBrowser()) return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, val) {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    /* ignore */
  }
}

function emitMockChanged(includeCart = false) {
  if (!isBrowser()) return;
  try {
    window.dispatchEvent(new Event("envyz:points-updated"));
    window.dispatchEvent(new Event("envyz:qa-mock-changed"));
    if (includeCart) window.dispatchEvent(new Event("envyz:cart-updated"));
  } catch {
    /* ignore */
  }
}

function normalizeConfig(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const tier = VALID_TIERS.includes(String(src.tier || "").toLowerCase()) ? String(src.tier).toLowerCase() : DEFAULT_QA_CONFIG.tier;
  const density = VALID_DENSITIES.includes(src.density) ? src.density : DEFAULT_QA_CONFIG.density;
  const promoMode = VALID_PROMOS.includes(src.promoMode) ? src.promoMode : DEFAULT_QA_CONFIG.promoMode;
  const profileClinics = [1, 3, 6].includes(Number(src.profileClinics)) ? Number(src.profileClinics) : DEFAULT_QA_CONFIG.profileClinics;
  return {
    tier,
    density,
    promoMode,
    longText: Boolean(src.longText),
    extraCatalog: src.extraCatalog !== undefined ? Boolean(src.extraCatalog) : DEFAULT_QA_CONFIG.extraCatalog,
    extraReviews: src.extraReviews !== undefined ? Boolean(src.extraReviews) : DEFAULT_QA_CONFIG.extraReviews,
    extraCart: src.extraCart !== undefined ? Boolean(src.extraCart) : DEFAULT_QA_CONFIG.extraCart,
    profileClinics,
  };
}

export function getQaMockConfig() {
  if (!isBrowser()) return { ...DEFAULT_QA_CONFIG };
  const stored = readJson(QA_CONFIG_KEY, null);
  const legacyTier = localStorage.getItem(QA_TIER_KEY);
  const base = normalizeConfig(stored || (legacyTier ? { tier: legacyTier } : {}));
  try {
    const params = new URLSearchParams(window.location.search);
    const pt = params.get("qa_tier")?.toLowerCase();
    const pd = params.get("qa_density")?.toLowerCase();
    const pp = params.get("qa_promo")?.toLowerCase();
    const pl = params.get("qa_long");
    if (pt && VALID_TIERS.includes(pt)) base.tier = pt;
    if (pd && VALID_DENSITIES.includes(pd)) base.density = pd;
    if (pp && VALID_PROMOS.includes(pp)) base.promoMode = pp;
    if (pl === "1" || pl === "true") base.longText = true;
  } catch {
    /* ignore */
  }
  return base;
}

export function updateQaMockConfig(patch = {}) {
  if (!isBrowser()) return { ...DEFAULT_QA_CONFIG };
  const next = normalizeConfig({ ...getQaMockConfig(), ...patch });
  writeJson(QA_CONFIG_KEY, next);
  try {
    localStorage.setItem(QA_TIER_KEY, next.tier);
  } catch {
    /* ignore */
  }
  emitMockChanged("extraCart" in patch || "density" in patch);
  return next;
}

export function applyQaMockPreset(presetId) {
  const found = QA_MOCK_PRESETS.find((p) => p.id === presetId);
  if (!found) return getQaMockConfig();
  return updateQaMockConfig(found.config);
}

export function isQaMockEnabled() {
  if (!isBrowser()) return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("qa_mock");
    const t = params.get("qa_tier");
    if (t && VALID_TIERS.includes(t.toLowerCase())) {
      const norm = t.toLowerCase();
      localStorage.setItem(QA_TIER_KEY, norm);
      const cur = readJson(QA_CONFIG_KEY, null);
      writeJson(QA_CONFIG_KEY, normalizeConfig({ ...(cur || {}), tier: norm }));
    }
    if (q === "1" || q === "true") {
      localStorage.setItem(QA_MOCK_KEY, "1");
      return true;
    }
    if (q === "0" || q === "false") {
      localStorage.removeItem(QA_MOCK_KEY);
      return false;
    }
    return localStorage.getItem(QA_MOCK_KEY) === "1";
  } catch {
    return false;
  }
}

export function disableQaMock() {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(QA_MOCK_KEY);
  } catch {
    /* ignore */
  }
}

export function getQaMockTier() {
  return getQaMockConfig().tier;
}

export function setQaMockTier(tier) {
  const norm = String(tier || "").toLowerCase();
  if (!VALID_TIERS.includes(norm)) return;
  updateQaMockConfig({ tier: norm });
}

export function resetQaMockAll() {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(QA_REVIEWS_KEY);
    localStorage.removeItem(QA_CART_KEY);
    localStorage.removeItem(QA_CONFIG_KEY);
    localStorage.setItem(QA_TIER_KEY, "gold");
    emitMockChanged(true);
  } catch {
    /* ignore */
  }
}

// ---------- 1. ส่วนลดโปรโมชัน & Stress Long Text ----------

function computeMockDiscount(keyNum, priceNum, forceAll = false) {
  if (!Number.isFinite(keyNum) || keyNum <= 0 || !Number.isFinite(priceNum) || priceNum <= 0) return null;
  if (!forceAll && keyNum % 3 === 0) return null;
  const pct = PROMO_DISCOUNT_STEPS[Math.abs(keyNum) % PROMO_DISCOUNT_STEPS.length] || 20;
  const originalPrice = Math.round(priceNum / (1 - pct / 100));
  if (originalPrice <= priceNum) return null;
  return { originalPrice, discountPercent: pct };
}

function decorateMockServiceRow(row, cfg) {
  if (!row) return row;
  let next = { ...row };
  if (cfg.longText) {
    next.name = row.long_name || `${row.name} — แพ็กเกจพรีเมียมสำหรับทดสอบการตัดคำและการแสดงผล 2 บรรทัดบนการ์ดมือถือและเดสก์ท็อป`;
    next.name_en = `${row.name_en || row.name} — Extended QA Stress Title for Two-Line Truncation & Layout Check`;
    next.detail = `${row.detail || ""} พร้อมนัดหมายล่วงหน้า ติดตามอาการหลังเข้ารับบริการ และดูผลตรวจย้อนหลังผ่านระบบออนไลน์ของ envyz.me ได้ตลอด 24 ชั่วโมง`;
  }
  if (cfg.promoMode === "none") {
    delete next.original_price;
    delete next.discount_percent;
    delete next.promo_label;
    return next;
  }
  if (cfg.promoMode === "all" && !(Number(next.discount_percent || 0) > 0)) {
    const keyNum = Number(next.product_online_id ?? next.id ?? 1);
    const mock = computeMockDiscount(keyNum, Number(next.price || 0), true);
    if (mock) {
      next.original_price = mock.originalPrice;
      next.discount_percent = mock.discountPercent;
    }
  }
  return next;
}

export function applyMockPromotionFields(row) {
  if (!row || !isQaMockEnabled()) return row;
  const cfg = getQaMockConfig();
  if (cfg.promoMode === "none") {
    if (row.qa_mock) {
      const cleaned = { ...row };
      delete cleaned.original_price;
      delete cleaned.discount_percent;
      delete cleaned.promo_label;
      return cleaned;
    }
    return row;
  }
  const priceNum = Number(row.price ?? 0);
  const hasRealOriginal = Number(row.original_price ?? row.regular_price ?? row.compare_at_price ?? 0) > priceNum;
  if (priceNum <= 0 || hasRealOriginal || Number(row.discount_percent ?? 0) > 0) return row;

  const keyNum = Number(row.product_online_id ?? row.id ?? 0);
  const mock = computeMockDiscount(keyNum, priceNum, cfg.promoMode === "all");
  if (!mock) return row;
  return {
    ...row,
    original_price: mock.originalPrice,
    discount_percent: mock.discountPercent,
    promo_label: row.promo_label || undefined,
  };
}

export function applyMockCartItemFields(item) {
  if (!item || !isQaMockEnabled()) return item;
  const cfg = getQaMockConfig();
  if (cfg.promoMode === "none") return item;
  const priceNum = Number(item.price_snapshot ?? item.price ?? 0);
  const hasRealOriginal =
    Number(item.original_price_snapshot ?? item.original_price ?? item.regular_price ?? item.compare_at_price ?? 0) > priceNum;
  if (priceNum <= 0 || hasRealOriginal || Number(item.discount_percent ?? 0) > 0) return item;

  const keyNum = Number(item.product_online_id ?? item.catalog_id ?? 0);
  const mock = computeMockDiscount(keyNum, priceNum, cfg.promoMode === "all");
  if (!mock) return item;
  return {
    ...item,
    original_price_snapshot: mock.originalPrice,
    discount_percent: mock.discountPercent,
    promo_label: item.promo_label || undefined,
  };
}

// ---------- 2. Catalog Services, Shops, Groups, Recommendations & Details ----------

function activeMockServicePool(cfg) {
  if (cfg.density === "empty" || cfg.density === "off" || !cfg.extraCatalog) return [];
  const limit = cfg.density === "dense" ? QA_MOCK_SERVICES.length : 12;
  return QA_MOCK_SERVICES.slice(0, limit).map((s) => decorateMockServiceRow(s, cfg));
}

function activeMockClinicPool(cfg) {
  if (cfg.density === "empty" || cfg.density === "off" || !cfg.extraCatalog) return [];
  const limit = cfg.density === "dense" ? QA_MOCK_CLINICS.length : 5;
  return QA_MOCK_CLINICS.slice(0, limit).map((c) =>
    cfg.longText
      ? { ...c, shop_name: `${c.shop_name} — สาขาทดสอบชื่อคลินิกยาวพิเศษเพื่อตรวจการตัดบรรทัด` }
      : c
  );
}

function filterMockServices(pool, params = {}) {
  const q = String(params.search || "").trim().toLowerCase();
  const groupId = Number(params.group_id || 0);
  const groupIds = params.group_ids
    ? String(params.group_ids)
        .split(",")
        .map((x) => Number(x.trim()))
        .filter((n) => n > 0)
    : [];
  const shopId = Number(params.shop_id || 0);
  const pdoTypeId = Number(params.pdo_type_id || 0);
  const province = String(params.province || "").trim();
  const tier = String(params.tier || "").trim().toLowerCase();
  const priceMin = Number(params.price_min || 0);
  const priceMax = Number(params.price_max || 0);
  const minRating = Number(params.min_rating || 0);
  const onlyDiscounted = params.only_discounted === 1 || params.only_discounted === "1" || params.only_discounted === true;

  return pool.filter((s) => {
    if (groupId > 0 && Number(s.group_id) !== groupId) return false;
    if (groupIds.length > 0 && !groupIds.includes(Number(s.group_id))) return false;
    if (shopId > 0 && Number(s.clinic_shop_id) !== shopId) return false;
    if (pdoTypeId > 0 && Number(s.pdo_type_id) !== pdoTypeId) return false;
    if (province && s.shop_province !== province) return false;
    if (tier && String(s.tier || "").toLowerCase() !== tier) return false;
    if (priceMin > 0 && Number(s.price || 0) < priceMin) return false;
    if (priceMax > 0 && Number(s.price || 0) > priceMax) return false;
    if (minRating > 0 && Number(s.avg_rating || 0) < minRating) return false;
    if (onlyDiscounted && !(Number(s.discount_percent || 0) > 0 || Number(s.original_price || 0) > Number(s.price || 0))) {
      return false;
    }
    if (q) {
      const hay = `${s.name} ${s.name_en} ${s.shop_name} ${s.group_name} ${s.group_name_en} ${s.detail}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function sortRows(rows, sort) {
  const arr = [...rows];
  if (sort === "price_asc") return arr.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
  if (sort === "price_desc") return arr.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
  if (sort === "rating") return arr.sort((a, b) => Number(b.avg_rating || 0) - Number(a.avg_rating || 0));
  if (sort === "discount_desc") return arr.sort((a, b) => Number(b.discount_percent || 0) - Number(a.discount_percent || 0));
  return arr;
}

export function isQaMockServiceId(id) {
  const n = Number(id);
  return Number.isFinite(n) && QA_MOCK_SERVICES.some((s) => s.id === n || s.product_online_id === n);
}

export function isQaMockShopId(shopId) {
  const n = Number(shopId);
  return Number.isFinite(n) && QA_MOCK_CLINICS.some((c) => c.clinic_shop_id === n);
}

export function getQaMockServiceDetail(id) {
  if (!isQaMockEnabled()) return null;
  const n = Number(id);
  const found = QA_MOCK_SERVICES.find((s) => s.id === n || s.product_online_id === n);
  return found ? decorateMockServiceRow(found, getQaMockConfig()) : null;
}

export function getQaMockShopDetail(shopId) {
  if (!isQaMockEnabled()) return null;
  const n = Number(shopId);
  const found = QA_MOCK_CLINICS.find((c) => c.clinic_shop_id === n);
  if (!found) return null;
  const cfg = getQaMockConfig();
  return cfg.longText ? { ...found, shop_name: `${found.shop_name} — สาขาทดสอบชื่อคลินิกยาวพิเศษ` } : { ...found };
}

export function mergeQaMockServices(serverResp, params = {}) {
  const base = serverResp || { result_data: [], count_of_page: 0, count_all: 0 };
  if (!isQaMockEnabled()) return base;
  const cfg = getQaMockConfig();
  if (cfg.density === "empty") {
    return { result_data: [], count_of_page: 0, count_all: 0 };
  }
  if (cfg.density === "off" || !cfg.extraCatalog) return base;

  const mockMatches = filterMockServices(activeMockServicePool(cfg), params);
  if (!mockMatches.length) return base;

  const page = Math.max(0, Number(params.active_page || 0));
  const perPage = Math.max(1, Number(params.per_page || 24));
  const serverRows = Array.isArray(base.result_data) ? base.result_data : [];
  const serverIds = new Set(serverRows.map((r) => Number(r.id)));
  const uniqueMock = mockMatches.filter((m) => !serverIds.has(Number(m.id)));
  const serverTotal = Number(base.count_all ?? serverRows.length);

  let combined;
  if (page === 0) {
    combined = sortRows([...serverRows, ...uniqueMock], params.sort).slice(0, perPage);
  } else {
    const mockOffset = Math.max(0, page * perPage - serverTotal);
    const sortedMock = sortRows(uniqueMock, params.sort);
    combined = serverRows.length ? [...serverRows, ...sortedMock.slice(0, Math.max(0, perPage - serverRows.length))] : sortedMock.slice(mockOffset, mockOffset + perPage);
  }

  return {
    ...base,
    result_data: combined,
    count_of_page: combined.length,
    count_all: serverTotal + uniqueMock.length,
  };
}

export function mergeQaMockShops(serverResp, params = {}) {
  const base = serverResp || { result_data: [], count_of_page: 0, count_all: 0 };
  if (!isQaMockEnabled()) return base;
  const cfg = getQaMockConfig();
  if (cfg.density === "empty") {
    return { result_data: [], count_of_page: 0, count_all: 0 };
  }
  if (cfg.density === "off" || !cfg.extraCatalog) return base;

  const province = String(params.province || "").trim();
  const tier = String(params.tier || "").trim().toLowerCase();
  const mockMatches = activeMockClinicPool(cfg).filter((c) => {
    if (province && c.shop_province !== province) return false;
    if (tier && String(c.tier || "").toLowerCase() !== tier) return false;
    return true;
  });
  if (!mockMatches.length) return base;

  const page = Math.max(0, Number(params.active_page || 0));
  const perPage = Math.max(1, Number(params.per_page || 24));
  const serverRows = Array.isArray(base.result_data) ? base.result_data : [];
  const serverIds = new Set(serverRows.map((c) => Number(c.clinic_shop_id)));
  const uniqueMock = mockMatches.filter((c) => !serverIds.has(Number(c.clinic_shop_id)));
  const serverTotal = Number(base.count_all ?? serverRows.length);

  const combined =
    page === 0
      ? [...serverRows, ...uniqueMock].slice(0, perPage)
      : serverRows.length
        ? [...serverRows, ...uniqueMock.slice(0, Math.max(0, perPage - serverRows.length))]
        : uniqueMock.slice(Math.max(0, page * perPage - serverTotal), Math.max(0, page * perPage - serverTotal) + perPage);

  return {
    ...base,
    result_data: combined,
    count_of_page: combined.length,
    count_all: serverTotal + uniqueMock.length,
  };
}

export function mergeQaMockGroups(serverGroups) {
  const base = Array.isArray(serverGroups) ? serverGroups : [];
  if (!isQaMockEnabled()) return base;
  const cfg = getQaMockConfig();
  if (cfg.density === "empty") {
    return base.map((g) => ({ ...g, service_count: 0 }));
  }
  if (cfg.density === "off" || !cfg.extraCatalog) return base;

  const counts = new Map();
  const meta = new Map();
  for (const s of activeMockServicePool(cfg)) {
    const gid = Number(s.group_id);
    counts.set(gid, (counts.get(gid) || 0) + 1);
    if (!meta.has(gid)) meta.set(gid, { group_name: s.group_name, group_name_en: s.group_name_en });
  }

  const seen = new Set();
  const merged = base.map((g) => {
    const gid = Number(g.group_id);
    seen.add(gid);
    return {
      ...g,
      service_count: Number(g.service_count || 0) + (counts.get(gid) || 0),
    };
  });
  for (const [gid, count] of counts.entries()) {
    if (!seen.has(gid)) {
      const m = meta.get(gid);
      merged.push({
        group_id: gid,
        group_name: m?.group_name || "",
        group_name_en: m?.group_name_en || "",
        service_count: count,
      });
    }
  }
  return merged;
}

const REASON_TAGS = [
  { type: "interest", th: "ตรงความสนใจของคุณ", en: "Matches your interests" },
  { type: "nearby", th: "ใกล้ตำแหน่งของคุณ", en: "Near your location" },
  { type: "popular", th: "ยอดนิยมในหมวดนี้", en: "Popular in this category" },
  { type: "similar", th: "บริการใกล้เคียงกัน", en: "Similar to what you viewed" },
];

export function mergeQaMockRecommendations(serverResp, params = {}) {
  const base = serverResp || { items: [], personalized: false, location_source: "none", province: "" };
  if (!isQaMockEnabled()) return base;
  const cfg = getQaMockConfig();
  if (cfg.density === "empty") {
    return { ...base, items: [] };
  }
  if (cfg.density === "off" || !cfg.extraCatalog) return base;

  const limit = Math.max(1, Number(params.limit || 12));
  const contextId = Number(params.context || 0);
  const existing = Array.isArray(base.items) ? base.items : [];
  const seenIds = new Set(existing.map((x) => Number(x.product_online_id || x.id)));
  const additions = activeMockServicePool(cfg)
    .filter((s) => s.id !== contextId && s.product_online_id !== contextId && !seenIds.has(s.id))
    .map((s, idx) => {
      const r = REASON_TAGS[idx % REASON_TAGS.length];
      return {
        ...s,
        score: Number((0.96 - idx * 0.03).toFixed(2)),
        reason_type: r.type,
        reason_label: r.th,
        reason_label_en: r.en,
      };
    });

  return {
    ...base,
    items: [...existing, ...additions].slice(0, limit),
  };
}

// ---------- 3. รีวิว (Reviews Mock — R90–91, R482–489) ----------

function getReviewState() {
  const saved = readJson(QA_REVIEWS_KEY, null);
  if (saved && Array.isArray(saved.eligible) && Array.isArray(saved.mine)) return saved;
  return { eligible: [...QA_MOCK_ELIGIBLE_REVIEWS], mine: [] };
}

function saveReviewState(state) {
  writeJson(QA_REVIEWS_KEY, state);
}

export function isQaMockEligibleOrder(orderId) {
  return Number(orderId) >= 990000;
}

export function isQaMockReviewId(id) {
  return String(id || "").startsWith("qa_rev_");
}

export function mergeQaMockEligibleReviews(serverRows) {
  const base = Array.isArray(serverRows) ? serverRows : [];
  if (!isQaMockEnabled()) return base;
  const cfg = getQaMockConfig();
  if (cfg.density === "empty") return [];
  if (cfg.density === "off" || !cfg.extraReviews) return base;
  const st = getReviewState();
  return [...st.eligible, ...base];
}

export function mergeQaMockMyReviews(serverRows) {
  const base = Array.isArray(serverRows) ? serverRows : [];
  if (!isQaMockEnabled()) return base;
  const cfg = getQaMockConfig();
  if (cfg.density === "empty") return [];
  if (cfg.density === "off" || !cfg.extraReviews) return base;
  const st = getReviewState();
  return [...st.mine, ...base];
}

export function createQaMockReview(payload) {
  const rating = Number(payload?.rating || 0);
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    throw new Error("กรุณาให้คะแนนดาวตั้งแต่ 1 ถึง 5 ดาว");
  }
  const st = getReviewState();
  const match = st.eligible.find(
    (x) => Number(x.order_id) === Number(payload.order_id) && Number(x.product_online_id) === Number(payload.product_online_id)
  );
  const nowIso = new Date().toISOString();
  const newReview = {
    id: `qa_rev_${Date.now()}`,
    order_id: Number(payload.order_id),
    product_online_id: Number(payload.product_online_id),
    service_id: match?.service_id || Number(payload.product_online_id),
    service_name: match?.service_name || "บริการทดสอบ (QA Mock)",
    service_image: "/images/home-banner-01.webp",
    shop_name: match?.shop_name || QA_MOCK_SECOND_SHOP_NAME,
    clinic_shop_id: match?.clinic_shop_id || QA_MOCK_SECOND_SHOP_ID,
    customer_name: "ผู้ใช้ทดสอบ (QA)",
    rating,
    comment: String(payload?.comment || "").trim(),
    is_hidden: false,
    created_at: nowIso,
    updated_at: nowIso,
  };
  const nextEligible = st.eligible.filter(
    (x) => !(Number(x.order_id) === Number(payload.order_id) && Number(x.product_online_id) === Number(payload.product_online_id))
  );
  saveReviewState({ eligible: nextEligible, mine: [newReview, ...st.mine] });
  return newReview;
}

export function updateQaMockReview(id, payload) {
  const rating = Number(payload?.rating || 0);
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    throw new Error("กรุณาให้คะแนนดาวตั้งแต่ 1 ถึง 5 ดาว");
  }
  const st = getReviewState();
  const nowIso = new Date().toISOString();
  let updated = null;
  const nextMine = st.mine.map((r) => {
    if (String(r.id) !== String(id)) return r;
    updated = { ...r, rating, comment: String(payload?.comment || "").trim(), updated_at: nowIso };
    return updated;
  });
  saveReviewState({ ...st, mine: nextMine });
  return updated;
}

export function deleteQaMockReview(id) {
  const st = getReviewState();
  const nextMine = st.mine.filter((r) => String(r.id) !== String(id));
  saveReviewState({ ...st, mine: nextMine });
  return { deleted: true, id };
}

function decorateReview(r, cfg) {
  if (!cfg.longText) return r;
  return {
    ...r,
    comment: `${r.comment} (ข้อความเพิ่มเติมสำหรับทดสอบ layout รีวิวยาว: เจ้าหน้าที่ให้คำปรึกษาละเอียด ไม่เร่งขายคอร์ส ห้องทำหัตถการสะอาด ได้มาตรฐาน จองคิวและจ่ายผ่าน envyz สะดวกมาก)`,
  };
}

function filterReviews(list, params = {}) {
  const minRating = Number(params?.min_rating || 0);
  const exactRating = Number(params?.rating || 0);
  return list.filter((r) => {
    const rating = Number(r.rating || 0);
    if (exactRating > 0 && rating !== exactRating) return false;
    if (minRating > 0 && rating < minRating) return false;
    return true;
  });
}

export function mergeQaMockLatestReviews(serverResp, params = {}) {
  const base = serverResp || { reviews: [], total: 0 };
  if (!isQaMockEnabled()) return base;
  const cfg = getQaMockConfig();
  if (cfg.density === "empty") return { reviews: [], total: 0 };
  if (cfg.density === "off" || !cfg.extraReviews) return base;

  const st = getReviewState();
  const publicPool = QA_MOCK_PUBLIC_REVIEWS.slice(0, cfg.density === "dense" ? QA_MOCK_PUBLIC_REVIEWS.length : 8);
  const combinedMock = filterReviews([...st.mine, ...publicPool].map((r) => decorateReview(r, cfg)), params);
  if (!combinedMock.length) return base;

  const page = Math.max(1, Number(params?.page || 1));
  const perPage = Math.max(1, Number(params?.per_page || 12));
  const existing = Array.isArray(base.reviews) ? base.reviews : [];
  const serverTotal = Number(base.total ?? existing.length);

  let reviews;
  if (page === 1) {
    reviews = [...combinedMock, ...existing].slice(0, perPage);
  } else {
    const offset = Math.max(0, (page - 1) * perPage - existing.length);
    reviews = existing.length ? [...existing, ...combinedMock.slice(0, Math.max(0, perPage - existing.length))] : combinedMock.slice(offset, offset + perPage);
  }

  return {
    ...base,
    reviews,
    total: serverTotal + combinedMock.length,
  };
}

export function mergeQaMockServiceReviews(productOnlineId, serverResp, params = {}) {
  const base = serverResp || { reviews: [], total: 0, avg_rating: 0, review_count: 0 };
  if (!isQaMockEnabled()) return base;
  const cfg = getQaMockConfig();
  if (cfg.density === "empty") return { reviews: [], total: 0, avg_rating: 0, review_count: 0 };
  if (cfg.density === "off" || !cfg.extraReviews) return base;

  const st = getReviewState();
  const pid = Number(productOnlineId);
  const matchMine = st.mine.filter((r) => Number(r.product_online_id) === pid || Number(r.service_id) === pid);
  const matchPublic = QA_MOCK_PUBLIC_REVIEWS.filter((r) => Number(r.product_online_id) === pid || Number(r.service_id) === pid);

  // ถ้ากดเข้าบริการ mock หรือในโหมด dense เติมรีวิวตัวอย่างให้พอทดสอบ Pagination / ตัวกรองดาว
  let extraPool = [...matchMine, ...matchPublic];
  if (isQaMockServiceId(pid) || cfg.density === "dense") {
    const seenIds = new Set(extraPool.map((r) => r.id));
    const supplement = QA_MOCK_PUBLIC_REVIEWS.filter((r) => !seenIds.has(r.id)).slice(0, cfg.density === "dense" ? 10 : 4);
    extraPool = [...extraPool, ...supplement.map((r) => ({ ...r, id: `${r.id}_svc_${pid}`, product_online_id: pid, service_id: pid }))];
  }

  const allMock = extraPool.map((r) => decorateReview(r, cfg));
  const filteredMock = filterReviews(allMock, params);
  const existing = Array.isArray(base.reviews) ? base.reviews : [];
  const page = Math.max(1, Number(params?.page || 1));
  const perPage = Math.max(1, Number(params?.per_page || 10));
  const offset = (page - 1) * perPage;

  const fullList = page === 1 ? [...filteredMock, ...existing] : filteredMock.slice(offset, offset + perPage);
  const combined = page === 1 ? fullList.slice(0, perPage) : existing.length ? existing : fullList;

  const totalCount = Number(base.review_count || base.total || existing.length) + allMock.length;
  const sumExisting = Number(base.avg_rating || 0) * Number(base.review_count || existing.length);
  const sumMock = allMock.reduce((acc, r) => acc + Number(r.rating || 0), 0);
  const avg = totalCount > 0 ? Number(((sumExisting + sumMock) / totalCount).toFixed(1)) : 0;

  return {
    ...base,
    reviews: combined,
    total: Number(base.total || existing.length) + filteredMock.length,
    review_count: totalCount,
    avg_rating: avg,
  };
}

// ---------- 4. ระดับสมาชิก & คลินิกในโปรไฟล์ ----------

export function applyQaMockMembership(serverMembership) {
  if (!serverMembership || !isQaMockEnabled()) return serverMembership;
  const cfg = getQaMockConfig();
  const preset = TIER_PRESETS[cfg.tier] || TIER_PRESETS.gold;
  const existingClinics = Array.isArray(serverMembership.clinics) ? serverMembership.clinics : [];
  const clinics = mergeQaMockClinics(existingClinics);

  return {
    ...serverMembership,
    levels: Array.isArray(serverMembership.levels) && serverMembership.levels.length > 0 ? serverMembership.levels : DEFAULT_LEVELS,
    level: preset.level,
    paid_total: preset.paid_total,
    paid_count: preset.paid_count,
    next_level: preset.next_level,
    next_level_at: preset.next_level_at,
    to_next_level: preset.to_next_level,
    total_points: preset.total_points,
    total_coins: preset.total_coins,
    clinics,
  };
}

export function mergeQaMockClinics(serverList) {
  const base = Array.isArray(serverList) ? serverList : [];
  if (!isQaMockEnabled()) return base;
  const cfg = getQaMockConfig();
  if (cfg.density === "empty") return [];
  if (cfg.density === "off") return base;

  const count = Math.max(1, Math.min(QA_MOCK_CLINICS.length, Number(cfg.profileClinics || 3)));
  const seen = new Set(base.map((c) => Number(c.shop_id)));
  const additions = QA_MOCK_CLINICS.slice(0, count)
    .filter((c) => !seen.has(Number(c.shop_id)))
    .map((c) => ({
      shop_id: c.shop_id,
      shop_name: c.shop_name,
      point: c.point,
      coin: c.coin,
    }));
  return [...base, ...additions];
}

// ---------- 5. ผลแล็บ & ใบรับรองแพทย์ (คลินิก QA Mock) ----------

export function getQaMockLabResults(shopId) {
  if (!isQaMockEnabled() || Number(shopId) !== QA_MOCK_SECOND_SHOP_ID) return null;
  const cfg = getQaMockConfig();
  if (cfg.density === "empty") return { items: [], total: 0, page: 1, per_page: 50 };
  const items = cfg.density === "dense" ? QA_MOCK_LAB_ITEMS : QA_MOCK_LAB_ITEMS.slice(0, 3);
  return { items, total: items.length, page: 1, per_page: 50 };
}

export function getQaMockMedicalCerts(shopId) {
  if (!isQaMockEnabled() || Number(shopId) !== QA_MOCK_SECOND_SHOP_ID) return null;
  const cfg = getQaMockConfig();
  if (cfg.density === "empty") return { items: [], total: 0, page: 1, per_page: 8 };
  const items = cfg.density === "dense" ? QA_MOCK_MED_CERTS : QA_MOCK_MED_CERTS.slice(0, 2);
  return { items, total: items.length, page: 1, per_page: 8 };
}

// ---------- 6. ตะกร้าคลินิกที่ 2 (Multi-Clinic Cart — R525) ----------

function getMockCartState() {
  const saved = readJson(QA_CART_KEY, null);
  if (saved && typeof saved.qty === "number") return saved;
  return { qty: 1, removed: false };
}

export function getQaMockSecondClinicCart() {
  if (!isQaMockEnabled()) return null;
  const cfg = getQaMockConfig();
  if (!cfg.extraCart || cfg.density === "empty" || cfg.density === "off") return null;
  const st = getMockCartState();
  if (st.removed || st.qty <= 0) return null;
  return {
    id: QA_MOCK_CART_ID,
    clinic_shop_id: QA_MOCK_SECOND_SHOP_ID,
    qa_mock: true,
    items: [
      {
        id: QA_MOCK_ITEM_ID,
        product_online_id: 999101,
        name_snapshot: cfg.longText
          ? "IV Drip Vitamin Aura Booster — คอร์สดริปวิตามินผิวใสสูตรเข้มข้นพิเศษสำหรับทดสอบความกว้างการ์ดตะกร้า (QA Mock)"
          : "IV Drip Vitamin Aura (QA Mock)",
        price_snapshot: 1800,
        ...(cfg.promoMode !== "none"
          ? { original_price_snapshot: 2400, discount_percent: 25 }
          : {}),
        unit_snapshot: "ครั้ง",
        image_snapshot: "/images/home-banner-01.webp",
        qty: st.qty,
        pdo_type_id: 2,
      },
    ],
  };
}

export function isQaMockCartItemId(itemId) {
  return String(itemId || "") === QA_MOCK_ITEM_ID;
}

export function isQaMockCartId(cartId) {
  return String(cartId || "") === QA_MOCK_CART_ID;
}

export function updateQaMockCartQty(qty) {
  const nextQty = Number(qty) || 0;
  writeJson(QA_CART_KEY, nextQty <= 0 ? { qty: 0, removed: true } : { qty: nextQty, removed: false });
}

export function removeQaMockCart() {
  writeJson(QA_CART_KEY, { qty: 0, removed: true });
}

// ---------- 7. Prototype Phase 2–3 Enrichment Helpers (ทำงานเฉพาะเมื่อเปิด QA Mock) ----------

function hashIndex(val, mod) {
  const s = String(val || "0");
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return mod > 0 ? h % mod : 0;
}

export function getMockClinicEnrichment(shopId) {
  if (!isQaMockEnabled()) return null;
  const numId = Number(shopId) || 0;
  const base =
    QA_MOCK_CLINIC_ENRICHMENT[numId] || {
      license_no: `ขสพ.สบส. 10102${String(100000 + (numId % 899999)).slice(0, 6)}`,
      open_hours: "10:00 - 20:00",
      is_open_now: true,
      doctors: [
        {
          id: 9000 + (numId % 100),
          name: "นพ.วรพจน์ พัฒนกุล",
          title: "แพทย์เฉพาะทางประจำคลินิก",
          specialty: "Clinical Care & Aesthetic",
          license_no: `ว.${41000 + (numId % 8000)}`,
          experience_years: 10,
          rating: 4.9,
          image: "",
        },
      ],
    };
  const previewServices = QA_MOCK_SERVICES.filter((s) => Number(s.clinic_shop_id) === numId)
    .slice(0, 2)
    .map((s) => ({ id: s.id, name: s.name, price: s.price, unit: s.unit }));
  return { ...base, previewServices };
}

export function getMockServiceEnrichment(service) {
  if (!service || !isQaMockEnabled()) return null;
  const idNum = Number(service.productOnlineId ?? service.id ?? 1);
  const isCheckup = Number(service.typeId) === 1;
  const isProduct = Number(service.typeId) === 3;
  const highlights = isCheckup
    ? [
        "รวมค่าแพทย์ ค่าเจาะเลือด และค่าบริการคลินิกเรียบร้อยแล้ว ไม่มีค่าใช้จ่ายแอบแฝง",
        "ดูผลแล็บและใบรับรองแพทย์ออนไลน์ย้อนหลังได้ในบัญชี envyz.me ของคุณ",
        "เลือกวัน-เวลาและจองคิวเข้าตรวจได้ทันที ไม่ต้องทักแชทจองซ้ำ",
      ]
    : isProduct
      ? [
          "ผลิตภัณฑ์สูตรคลินิกคัดสรรและรับรองโดยทีมแพทย์ผู้เชี่ยวชาญ",
          "ชำระเงินออนไลน์ปลอดภัย พร้อมจัดส่งถึงบ้านตามที่อยู่ที่เลือก",
          "รับคะแนนสะสมคลินิกและตรวจสอบคำสั่งซื้อได้ตลอด 24 ชม.",
        ]
      : [
          "ทำหัตถการโดยแพทย์เฉพาะทาง พร้อมตรวจสอบตัวยา/เครื่องมือแท้ก่อนทำทุกเคส",
          "จองคิว Real-time ตรงเข้าตารางคลินิกและเลือกแพทย์ที่ต้องการได้ทันที",
          "ติดตามจำนวนครั้งคงเหลือในคอร์สและนัดทำครั้งถัดไปได้ในคลิกเดียว",
        ];

  const today = new Date();
  const fmtIso = (offset) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };
  const nextSlots = [
    { offset: 0, iso: fmtIso(0), labelTh: "วันนี้", labelEn: "Today", slots: ["13:00", "15:30", "18:00"] },
    { offset: 1, iso: fmtIso(1), labelTh: "พรุ่งนี้", labelEn: "Tomorrow", slots: ["10:30", "14:00", "16:30"] },
    { offset: 2, iso: fmtIso(2), labelTh: "มะรืน", labelEn: "In 2 days", slots: ["11:00", "13:30", "17:00"] },
  ];

  const futureMs = Date.now() + ((idNum % 36) + 6) * 3600 * 1000;
  return {
    highlights,
    includedItems: [
      "ค่าบริการและหัตถการตามโปรแกรมที่ระบุ",
      "ค่าปรึกษาแพทย์ก่อนเข้ารับบริการ",
      "ระบบแจ้งเตือนนัดหมายและบันทึกประวัติผ่าน envyz.me",
    ],
    preparationItems: isCheckup
      ? [
          "งดอาหารและเครื่องดื่มที่มีน้ำตาลอย่างน้อย 8–10 ชั่วโมงก่อนเจาะเลือด (ดื่มน้ำเปล่าได้)",
          "พักผ่อนให้เพียงพออย่างน้อย 6–8 ชั่วโมง และงดแอลกอฮอล์ 24 ชั่วโมง",
        ]
      : [
          "แจ้งประวัติการแพ้ยา โรคประจำตัว หรือการทำหัตถการก่อนหน้าให้แพทย์ทราบ",
          "มาถึงคลินิกก่อนเวลานัดประมาณ 10–15 นาทีเพื่อลงทะเบียน",
        ],
    aftercareItems: isCheckup
      ? ["รับประทานอาหารอ่อนๆ หลังเจาะเลือด และรอรับรายงานผลตรวจผ่านเมนูผลแล็บในโปรไฟล์"]
      : ["ปฏิบัติตามคำแนะนำของแพทย์และหลีกเลี่ยงแสงแดดจัดหรือความร้อน 48 ชั่วโมงแรก"],
    nextSlots,
    promoEndAt: service.promoEndAt || new Date(futureMs).toISOString(),
  };
}

export function getMockReviewEnrichment(review) {
  if (!review || !isQaMockEnabled()) return null;
  const idx = hashIndex(review.id || review.customer_name || review.comment, 100);
  const tags = QA_MOCK_REVIEW_TAG_POOL[idx % QA_MOCK_REVIEW_TAG_POOL.length];
  const photos = idx % 2 === 0 ? QA_MOCK_REVIEW_PHOTOS_POOL[idx % QA_MOCK_REVIEW_PHOTOS_POOL.length] : [];
  const clinicReply =
    idx % 3 !== 2
      ? {
          message:
            Number(review.rating) >= 4
              ? "ขอบคุณที่ไว้วางใจเข้ารับบริการกับคลินิกครับ/ค่ะ ยินดีดูแลต่อเนื่องในครั้งถัดไปนะคะ"
              : "ขออภัยในความไม่สะดวกที่เกิดขึ้นครับ ทางคลินิกได้รับข้อเสนอแนะและนำไปปรับปรุงบริการแล้วครับ",
          replied_at: review.created_at || "2026-11-30T10:00:00+07:00",
        }
      : null;
  return { tags, photos, clinicReply };
}

export function getMockCoupons() {
  if (!isQaMockEnabled()) return [];
  return QA_MOCK_COUPONS;
}

export function getSavedMockCoupons() {
  if (!isQaMockEnabled()) return [];
  const saved = readJson(QA_COUPONS_KEY, []);
  return Array.isArray(saved) ? saved : [];
}

export function toggleSaveMockCoupon(code) {
  if (!isQaMockEnabled()) return [];
  const norm = String(code || "").trim().toUpperCase();
  if (!norm) return getSavedMockCoupons();
  const cur = getSavedMockCoupons();
  const next = cur.includes(norm) ? cur.filter((c) => c !== norm) : [...cur, norm];
  writeJson(QA_COUPONS_KEY, next);
  return next;
}

export function validateMockCoupon(code, subtotal = 0) {
  if (!isQaMockEnabled()) return { ok: false, message: "ปิดโหมดทดสอบคูปองอยู่" };
  const norm = String(code || "").trim().toUpperCase();
  if (!norm) return { ok: false, message: "กรุณากรอกรหัสคูปอง" };
  const found = QA_MOCK_COUPONS.find((c) => c.code === norm);
  if (!found) return { ok: false, message: "ไม่พบรหัสคูปองนี้ (ลองใช้ ENVYZ200 หรือ WELCOME10)" };
  if (Number(subtotal) < found.minSpend) {
    return { ok: false, message: `ยอดสั่งซื้อขั้นต่ำ ฿${found.minSpend.toLocaleString("th-TH")}` };
  }
  let discount = found.type === "percent" ? Math.round((Number(subtotal) * found.value) / 100) : found.value;
  if (found.maxDiscount) discount = Math.min(discount, found.maxDiscount);
  discount = Math.min(discount, Number(subtotal));
  return { ok: true, coupon: found, discount };
}

export function getMockRebookReminders() {
  if (!isQaMockEnabled()) return [];
  return QA_MOCK_REBOOK_REMINDERS;
}

