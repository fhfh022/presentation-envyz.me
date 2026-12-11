// guestStore.js — รายการโปรด/ตะกร้าของผู้ที่ยังไม่ล็อกอิน เก็บในเครื่อง (localStorage) — 2026-10-12
// เก็บแค่ id + จำนวน (ราคา/ชื่อ/รูปดึงสดจาก POST /envyz/guest/lookup ทุกครั้ง ไม่เชื่อค่าที่เก็บในเครื่อง)
// พอล็อกอิน cartStore / catalogShared จะรวมเข้าบัญชี (POST /cart/items, POST /favorites) แล้วล้างของในเครื่อง
// localStorage อาจใช้ไม่ได้ (private mode/ปิด storage) → ทุก read/write ครอบ try/catch แล้วถือว่าว่าง

const CART_KEY = "envyz_guest_cart"; // [{product_online_id, qty}]
const FAV_KEY = "envyz_guest_fav"; // {service:[product_online_id], shop:[clinic_shop_id]}
const MAX_ITEMS = 100;

const isBrowser = () => typeof window !== "undefined";

function read(key, fallback) {
  if (!isBrowser()) return fallback;
  try {
    const v = JSON.parse(localStorage.getItem(key) || "null");
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage ใช้ไม่ได้ — ข้าม */
  }
}

function remove(key) {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

// ---------- ตะกร้า ----------
export function getGuestCart() {
  const rows = read(CART_KEY, []);
  return Array.isArray(rows)
    ? rows
        .map((r) => ({ product_online_id: Number(r?.product_online_id) || 0, qty: Math.max(1, Math.min(99, Number(r?.qty) || 1)) }))
        .filter((r) => r.product_online_id > 0)
    : [];
}

export function addGuestCartItem(productOnlineId, qty = 1) {
  const pid = Number(productOnlineId) || 0;
  if (!pid) return getGuestCart();
  const rows = getGuestCart();
  const hit = rows.find((r) => r.product_online_id === pid);
  if (hit) hit.qty = Math.min(99, hit.qty + (Number(qty) || 1));
  else if (rows.length < MAX_ITEMS) rows.push({ product_online_id: pid, qty: Math.max(1, Number(qty) || 1) });
  write(CART_KEY, rows);
  return rows;
}

export function setGuestCartQty(productOnlineId, qty) {
  const pid = Number(productOnlineId) || 0;
  const rows = getGuestCart()
    .map((r) => (r.product_online_id === pid ? { ...r, qty: Math.min(99, Number(qty) || 0) } : r))
    .filter((r) => r.qty > 0);
  write(CART_KEY, rows);
  return rows;
}

export function removeGuestCartItems(productOnlineIds) {
  const drop = new Set((productOnlineIds || []).map(Number));
  const rows = getGuestCart().filter((r) => !drop.has(r.product_online_id));
  write(CART_KEY, rows);
  return rows;
}

export const clearGuestCart = () => remove(CART_KEY);

// ---------- รายการโปรด ----------
export function getGuestFavorites() {
  const v = read(FAV_KEY, {});
  const clean = (a) => (Array.isArray(a) ? [...new Set(a.map(Number).filter((n) => n > 0))].slice(0, MAX_ITEMS) : []);
  return { service: clean(v?.service), shop: clean(v?.shop) };
}

export function toggleGuestFavorite(type, id) {
  const key = Number(id) || 0;
  const fav = getGuestFavorites();
  if (!key || !fav[type]) return fav;
  const has = fav[type].includes(key);
  fav[type] = has ? fav[type].filter((x) => x !== key) : [key, ...fav[type]].slice(0, MAX_ITEMS);
  write(FAV_KEY, fav);
  return fav;
}

export const clearGuestFavorites = () => remove(FAV_KEY);
