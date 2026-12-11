// socialOverrides.js — จัดเก็บสถานะเชื่อม/ยกเลิกการเชื่อมบัญชีโซเชียลรายผู้ใช้ใน localStorage (fallback/cache ฝั่ง client)
import { getToken } from "./auth";

export const SOCIAL_OVERRIDES_KEY = "envyz_social_overrides";

function currentUserKey() {
  try {
    const token = getToken();
    if (!token) return "anon";
    const parts = token.split(".");
    if (parts.length >= 2) {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
      return String(payload.sub || payload.user_id || payload.id || payload.co_id || token.slice(-16));
    }
    return token.slice(-16);
  } catch {
    return "default";
  }
}

function readAll() {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(SOCIAL_OVERRIDES_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

function writeAll(all) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SOCIAL_OVERRIDES_KEY, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}

export function writeSocialOverride(provider, isLinked) {
  if (typeof window === "undefined" || !provider) return;
  const key = String(provider).endsWith("_linked") ? String(provider) : `${provider}_linked`;
  const all = readAll();
  const uKey = currentUserKey();
  all[uKey] = { ...(all[uKey] || {}), [key]: Boolean(isLinked) };
  writeAll(all);
}

export function applySocialOverridesToProfile(profile) {
  if (!profile || typeof profile !== "object") return profile;
  if (typeof window === "undefined") return profile;
  const all = readAll();
  const uKey = currentUserKey();
  const userOverrides = all[uKey];
  if (!userOverrides || typeof userOverrides !== "object") return profile;
  return { ...profile, ...userOverrides };
}
