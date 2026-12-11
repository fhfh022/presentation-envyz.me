// interests.js — ความสนใจของผู้ใช้สำหรับระบบแนะนำบริการ (เก็บในเครื่อง) — 2026-10-12
//
// เก็บใน localStorage "envyz_interests" แยก 4 มิติ: product / group / category / shop
// แต่ละรายการ = {s: คะแนน, t: เวลาที่อัปเดตล่าสุด (ms)} · คะแนนลดลงครึ่งหนึ่งทุก 30 วัน (คิดทั้งตอนเขียนและตอนอ่าน)
// ส่งให้ API แค่ id:คะแนน (ไม่มีชื่อบริการ/ข้อมูลส่วนตัว) ผ่าน interestQuery()
// ปิดการแนะนำ ("envyz_reco_off" = "1") → ไม่บันทึก ไม่ส่งความสนใจ และไม่ส่งให้ server
// ทุกฟังก์ชันปลอดภัยฝั่ง server (Astro render ตอน build) และไม่ throw แม้ localStorage ใช้ไม่ได้
import api from "@/lib/api";
import { isLoggedIn } from "@/lib/auth";

const KEY = "envyz_interests";
const OFF_KEY = "envyz_reco_off";
const VIEW_DEDUPE_KEY = "envyz_reco_viewed";
const HALF_LIFE_MS = 30 * 24 * 60 * 60 * 1000;
const VIEW_DEDUPE_MS = 30 * 60 * 1000;
const MAX_PER_DIM = 30;
const MIN_SCORE = 0.01;

export const EVENT_WEIGHTS = { view: 1, favorite: 3, cart: 5, book: 5, purchase: 8 };
const DIMS = { product: 1, group: 1, category: 0.8, shop: 0.5 };
const QUERY_KEYS = { group: "g", category: "c", shop: "s", product: "p" };

const isBrowser = () => typeof window !== "undefined";

function readJSON(storage, key, fallback) {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) ?? fallback : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    /* เต็ม / ถูกบล็อก — ข้าม */
  }
}

const decayed = (entry, now) => {
  const s = Number(entry?.s) || 0;
  const t = Number(entry?.t) || now;
  return s * Math.pow(0.5, Math.max(0, now - t) / HALF_LIFE_MS);
};

// อ่านแล้วคิดคะแนนที่ลดลงตามเวลา + ตัดรายการที่เหลือน้อยมากทิ้ง · คืน {dim: [[id, score], ...] เรียงมาก→น้อย}
function loadDecayed(now = Date.now()) {
  const out = {};
  if (!isBrowser()) return out;
  let raw = {};
  try {
    raw = readJSON(localStorage, KEY, {});
  } catch {
    raw = {};
  }
  for (const dim of Object.keys(DIMS)) {
    const m = raw && typeof raw[dim] === "object" ? raw[dim] : {};
    out[dim] = Object.entries(m)
      .map(([id, e]) => [id, decayed(e, now)])
      .filter(([id, s]) => Number(id) > 0 && s >= MIN_SCORE)
      .sort((a, b) => b[1] - a[1])
      .slice(0, MAX_PER_DIM);
  }
  return out;
}

function save(lists, now) {
  const data = {};
  for (const dim of Object.keys(DIMS)) {
    data[dim] = {};
    for (const [id, s] of lists[dim] || []) data[dim][id] = { s: Math.round(s * 1000) / 1000, t: now };
  }
  try {
    writeJSON(localStorage, KEY, data);
  } catch {
    /* ข้าม */
  }
}

// ---------- เปิด/ปิดการแนะนำ ----------
export function isRecoEnabled() {
  if (!isBrowser()) return true;
  try {
    return localStorage.getItem(OFF_KEY) !== "1";
  } catch {
    return true;
  }
}

// เปิด/ปิดในเครื่อง + (ล็อกอินอยู่) ส่งไป server เป็น interest_reco ของการตั้งค่าแจ้งเตือน (2026-10-13)
// สวิตช์เดียวกันคุมทั้งการบันทึกความสนใจ และแจ้งเตือนแนะนำบริการตามความสนใจ (marketing_recommendation)
// sync=false = ปรับเฉพาะในเครื่อง (ใช้ตอนรับค่าจาก server) · คืน Promise ของคำขอ (หรือ null ถ้าไม่ได้ส่ง)
export function setRecoEnabled(enabled, { sync = true } = {}) {
  if (!isBrowser()) return null;
  try {
    if (enabled) localStorage.removeItem(OFF_KEY);
    else localStorage.setItem(OFF_KEY, "1");
  } catch {
    /* ข้าม */
  }
  try {
    window.dispatchEvent(new CustomEvent("envyz:reco", { detail: { enabled: !!enabled } }));
  } catch {
    /* ข้าม */
  }
  if (!sync || !isLoggedIn()) return null;
  try {
    return api.updateNotificationPrefs({ interest_reco: !!enabled });
  } catch (err) {
    return Promise.reject(err);
  }
}

// ล็อกอินอยู่ → ค่าบน server เป็นตัวจริง: ปรับในเครื่องให้ตรง · คืนค่าที่ใช้ (true/false)
export function applyServerReco(serverValue) {
  if (typeof serverValue !== "boolean") return isRecoEnabled();
  if (serverValue !== isRecoEnabled()) setRecoEnabled(serverValue, { sync: false });
  return serverValue;
}

// ---------- ข้อมูลประกอบของบริการ (กลุ่ม/หมวด/ร้าน) ตาม product_online_id ----------
// เติมจากแถว catalog ที่หน้าเว็บโหลดมา (catalogShared.catalogToService) — ใช้ตอนกดรายการโปรด/ตะกร้า
// ที่รู้แค่ product_online_id · อยู่ในหน่วยความจำเท่านั้น
const rowMeta = new Map();

function normalizeRow(row) {
  if (!row) return null;
  const pid = Number(row.product_online_id ?? row.productOnlineId) || 0;
  const known = pid ? rowMeta.get(pid) : null;
  return {
    product: pid,
    group: Number(row.group_id ?? row.groupId) || known?.group || 0,
    category: Number(row.category_id ?? row.categoryId) || known?.category || 0,
    shop: Number(row.clinic_shop_id ?? row.clinicShopId) || known?.shop || 0,
  };
}

export function rememberCatalogRow(row) {
  const n = normalizeRow(row);
  if (!n?.product) return;
  rowMeta.set(n.product, { group: n.group, category: n.category, shop: n.shop });
}

export function catalogMeta(productOnlineId) {
  const pid = Number(productOnlineId) || 0;
  return pid ? { product_online_id: pid, ...(rowMeta.get(pid) ? toRow(rowMeta.get(pid)) : {}) } : null;
}

const toRow = (m) => ({ group_id: m.group, category_id: m.category, clinic_shop_id: m.shop });

// ---------- บันทึกความสนใจ ----------
// row: {product_online_id, group_id, category_id, clinic_shop_id} (หรือรูปทรง catalogToService ก็ได้)
export function recordInterest(event, row) {
  if (!isBrowser() || !isRecoEnabled()) return;
  const weight = EVENT_WEIGHTS[event];
  const n = normalizeRow(row);
  if (!weight || !n) return;
  const now = Date.now();
  const lists = loadDecayed(now);
  for (const [dim, factor] of Object.entries(DIMS)) {
    const id = n[dim];
    if (!id) continue;
    const list = lists[dim] || [];
    const key = String(id);
    const found = list.find((e) => e[0] === key);
    if (found) found[1] += weight * factor;
    else list.push([key, weight * factor]);
    lists[dim] = list.sort((a, b) => b[1] - a[1]).slice(0, MAX_PER_DIM);
  }
  save(lists, now);
}

// → {g, c, s, p} "id:score,..." (เฉพาะมิติที่มีข้อมูล) · ปิดการแนะนำ = {}
export function interestQuery() {
  if (!isBrowser() || !isRecoEnabled()) return {};
  const lists = loadDecayed();
  const q = {};
  for (const [dim, key] of Object.entries(QUERY_KEYS)) {
    const items = (lists[dim] || []).map(([id, s]) => `${id}:${Math.round(s * 100) / 100}`);
    if (items.length) q[key] = items.join(",");
  }
  return q;
}

export function hasLocalInterests() {
  return Object.keys(interestQuery()).length > 0;
}

export function clearLocalInterests() {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ข้าม */
  }
  try {
    sessionStorage.removeItem(VIEW_DEDUPE_KEY);
  } catch {
    /* ข้าม */
  }
}

// ---------- ส่งให้ server (ผู้ใช้ที่ล็อกอิน) ----------
function sendServer(event, pid) {
  if (!pid || !isLoggedIn() || !isRecoEnabled()) return;
  try {
    api.trackInterest(event, pid).catch(() => {});
  } catch {
    /* ข้าม */
  }
}

// ดูหน้าบริการ — บันทึกในเครื่องทุกครั้ง · ส่ง server ไม่เกิน 1 ครั้ง/บริการ/30 นาที
export function trackView(row) {
  if (!isBrowser() || !isRecoEnabled()) return;
  rememberCatalogRow(row);
  recordInterest("view", row);
  const pid = normalizeRow(row)?.product;
  if (!pid) return;
  let seen = {};
  try {
    seen = readJSON(sessionStorage, VIEW_DEDUPE_KEY, {});
  } catch {
    seen = {};
  }
  const now = Date.now();
  if (seen[pid] && now - seen[pid] < VIEW_DEDUPE_MS) return;
  seen[pid] = now;
  try {
    writeJSON(sessionStorage, VIEW_DEDUPE_KEY, seen);
  } catch {
    /* ข้าม */
  }
  sendServer("view", pid);
}

// จองสำเร็จ
export function trackBook(row) {
  if (!isBrowser() || !isRecoEnabled()) return;
  recordInterest("book", row);
  sendServer("book", normalizeRow(row)?.product);
}
