// clinicStore — คลินิกที่ลูกค้าเป็นสมาชิก (GET /profile/clinics ของ envyz/api) + คลินิกที่เลือกอยู่
// (2026-10-12 ย้ายจาก linecrmapi customer/co_profile + shop/getshop) — ข้อมูลลูกค้าในคลินิกเป็น per-shop
// หน้าคอร์สคงเหลือ/ผลแล็บ/X-Ray/ใบรับรองแพทย์/บิล ต้องรู้ shop_id ที่เลือกก่อนเสมอ
//
// รูปทรง clinic: { shop_id, shop_name, point, coin } · บัญชีที่ยังไม่ผูกบัตรประชาชน = [] (ต้องไปหน้า KYC)
import { create } from "zustand";
import api from "@/lib/api";
import { isLoggedIn, getToken } from "@/lib/auth";
import { pickLang } from "@/lib/format";

const STORAGE_KEY = "selectedClinic";
let clinicToken = null;

// ข้อความ fallback ตามภาษาที่ผู้ใช้เลือก (i18next เก็บใน localStorage "i18nextLng")
function loadFailedText() {
  return pickLang("โหลดรายชื่อคลินิกไม่สำเร็จ", "Couldn't load your clinics");
}

function readStored() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw || raw === "undefined") return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.shop_id ? parsed : null;
  } catch {
    return null;
  }
}

function writeStored(clinic) {
  if (typeof window === "undefined") return;
  try {
    if (clinic) localStorage.setItem(STORAGE_KEY, JSON.stringify(clinic));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export const useClinicStore = create((set, get) => ({
  clinicItems: [],
  isLoading: false,
  loaded: false,
  error: null,
  selectClinic: null,

  setSelectClinic: (clinic) => {
    writeStored(clinic);
    set({ selectClinic: clinic });
  },

  fetchClinics: async (force = false) => {
    if (!isLoggedIn()) {
      clinicToken = null;
      set({ clinicItems: [], selectClinic: null, loaded: false, isLoading: false, error: null });
      return [];
    }
    const token = getToken();
    const tokenChanged = clinicToken !== token;
    if (get().loaded && !force && !tokenChanged) return get().clinicItems;
    clinicToken = token;
    set({ isLoading: true, error: null });
    try {
      const list = (await api.getMyClinics()) || [];
      const stored = readStored();
      const selected = list.find((c) => c.shop_id === stored?.shop_id) || list[0] || null;
      writeStored(selected);
      set({ clinicItems: list, selectClinic: selected, isLoading: false, loaded: true });
      return list;
    } catch (err) {
      set({ error: err?.message || loadFailedText(), isLoading: false, loaded: true });
      return [];
    }
  },

  resetClinics: () => {
    clinicToken = null;
    writeStored(null);
    set({ clinicItems: [], selectClinic: null, loaded: false, isLoading: false, error: null });
  },

  setClinicItems: (items) => set({ clinicItems: items }),
}));

if (typeof window !== "undefined") {
  window.addEventListener("envyz:auth", () => {
    const token = getToken();
    if (!token) {
      useClinicStore.getState().resetClinics();
    } else if (clinicToken && clinicToken !== token) {
      useClinicStore.getState().fetchClinics(true);
    }
  });
  window.addEventListener("envyz:points-updated", () => {
    if (isLoggedIn()) {
      useClinicStore.getState().fetchClinics(true);
    }
  });
}

export default useClinicStore;
