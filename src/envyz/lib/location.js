// location.js — ตำแหน่งของผู้ใช้สำหรับระบบแนะนำบริการ — 2026-10-12
//
// - GPS: ขอเฉพาะเมื่อเบราว์เซอร์อนุญาตไว้แล้ว (permissions = granted) หรือผู้ใช้กดปุ่ม "ใช้ตำแหน่งของฉัน"
//   เก็บพิกัดใน sessionStorage เท่านั้น (ปัดเหลือ 3 ตำแหน่ง ≈ 100 ม.) · ส่งไปที่เดียวคือ lat/lng ของ API แนะนำบริการ
// - จังหวัด: ผู้ใช้เลือกเอง เก็บใน localStorage "envyz_province"
import { getUserLocation } from "@/components/feature/service/catalogShared";

const COORDS_KEY = "envyz_reco_coords";
const PROVINCE_KEY = "envyz_province";
const isBrowser = () => typeof window !== "undefined";
const round3 = (n) => Math.round(Number(n) * 1000) / 1000;

export function getCachedCoords() {
  if (!isBrowser()) return null;
  try {
    const c = JSON.parse(sessionStorage.getItem(COORDS_KEY) || "null");
    if (c && Number.isFinite(c.lat) && Number.isFinite(c.lng)) return c;
  } catch {
    /* ข้าม */
  }
  return null;
}

function cacheCoords(c) {
  try {
    sessionStorage.setItem(COORDS_KEY, JSON.stringify(c));
  } catch {
    /* ข้าม */
  }
}

export function clearCachedCoords() {
  try {
    sessionStorage.removeItem(COORDS_KEY);
  } catch {
    /* ข้าม */
  }
}

async function requestCoords() {
  const c = await getUserLocation();
  if (!c) return null;
  const rounded = { lat: round3(c.lat), lng: round3(c.lng) };
  cacheCoords(rounded);
  return rounded;
}

// ไม่เด้งถามผู้ใช้ — คืนพิกัดที่เคยได้ในแท็บนี้ หรือขอใหม่เฉพาะเมื่ออนุญาตไว้แล้ว
export async function getGrantedCoords() {
  if (!isBrowser()) return null;
  const cached = getCachedCoords();
  if (cached) return cached;
  try {
    const p = await navigator.permissions?.query({ name: "geolocation" });
    if (p?.state === "granted") return await requestCoords();
  } catch {
    /* เบราว์เซอร์ไม่รองรับ permissions API */
  }
  return null;
}

// ผู้ใช้กดปุ่มเอง — เบราว์เซอร์อาจถามสิทธิ์
export function askCoords() {
  if (!isBrowser()) return Promise.resolve(null);
  return requestCoords();
}

export function getSavedProvince() {
  if (!isBrowser()) return "";
  try {
    return localStorage.getItem(PROVINCE_KEY) || "";
  } catch {
    return "";
  }
}

export function setSavedProvince(province) {
  if (!isBrowser()) return;
  try {
    if (province) localStorage.setItem(PROVINCE_KEY, province);
    else localStorage.removeItem(PROVINCE_KEY);
  } catch {
    /* ข้าม */
  }
}
