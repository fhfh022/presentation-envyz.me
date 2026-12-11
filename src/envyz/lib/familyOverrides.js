// familyOverrides.js — จัดเก็บ override ข้อมูลสมาชิกครอบครัวใน localStorage (fallback/cache ฝั่ง client)

export const FAMILY_OVERRIDES_KEY = "envyz_family_overrides";

export function readFamilyOverrides() {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(FAMILY_OVERRIDES_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

export function writeFamilyOverride(id, patch) {
  if (typeof window === "undefined" || !id) return;
  try {
    const map = readFamilyOverrides();
    map[String(id)] = { ...(map[String(id)] || {}), ...patch };
    localStorage.setItem(FAMILY_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

export function removeFamilyOverride(id) {
  if (typeof window === "undefined" || !id) return;
  try {
    const map = readFamilyOverrides();
    delete map[String(id)];
    localStorage.setItem(FAMILY_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}
