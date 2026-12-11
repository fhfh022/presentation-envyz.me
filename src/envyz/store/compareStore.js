// compareStore.js — จัดเก็บรายการเปรียบเทียบแพ็กเกจ (สูงสุด 4 รายการ · แชร์ข้ามหน้าผ่าน localStorage)
import { create } from "zustand";

const STORAGE_KEY = "envyz_compare_v1";
const MAX_ITEMS = 4;

function readSaved() {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ITEMS) : [];
  } catch {
    return [];
  }
}

function writeSaved(items) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    /* ignore */
  }
}

export function toCompareSnapshot(service) {
  if (!service) return null;
  return {
    id: service.id,
    productOnlineId: service.productOnlineId,
    name: service.name,
    price: Number(service.price || 0),
    originalPrice: service.originalPrice ? Number(service.originalPrice) : undefined,
    discountPercent: service.discountPercent ? Number(service.discountPercent) : undefined,
    unit: service.unit || "",
    photoUrl: service.photoUrl || "",
    clinicName: service.clinicName || "",
    clinicLogoUrl: service.clinicLogoUrl || "",
    clinicTier: service.clinicTier || "",
    clinicDistrict: service.clinicDistrict || "",
    clinicProvince: service.clinicProvince || "",
    avgRating: Number(service.avgRating || 0),
    reviewCount: Number(service.reviewCount || 0),
    typeId: service.typeId,
    typeLabelKey: service.typeLabelKey || "",
    categoryName: service.categoryName || "",
    groupName: service.groupName || "",
    highlights: Array.isArray(service.highlights) ? service.highlights : undefined,
  };
}

const useCompareStore = create((set, get) => ({
  items: [],
  hydrated: false,

  hydrate: () => {
    if (get().hydrated) return;
    set({ items: readSaved(), hydrated: true });
  },

  hasItem: (id) => get().items.some((it) => Number(it.id) === Number(id)),

  toggleItem: (service) => {
    const snap = toCompareSnapshot(service);
    if (!snap) return { ok: false, action: "invalid" };
    const current = get().hydrated ? get().items : readSaved();
    const exists = current.some((it) => Number(it.id) === Number(snap.id));
    if (exists) {
      const next = current.filter((it) => Number(it.id) !== Number(snap.id));
      writeSaved(next);
      set({ items: next, hydrated: true });
      return { ok: true, action: "removed", count: next.length };
    }
    if (current.length >= MAX_ITEMS) {
      return { ok: false, action: "full", max: MAX_ITEMS };
    }
    const next = [...current, snap];
    writeSaved(next);
    set({ items: next, hydrated: true });
    return { ok: true, action: "added", count: next.length };
  },

  removeItem: (id) => {
    const current = get().hydrated ? get().items : readSaved();
    const next = current.filter((it) => Number(it.id) !== Number(id));
    writeSaved(next);
    set({ items: next, hydrated: true });
  },

  clear: () => {
    writeSaved([]);
    set({ items: [], hydrated: true });
  },
}));

export const COMPARE_MAX = MAX_ITEMS;
export default useCompareStore;
