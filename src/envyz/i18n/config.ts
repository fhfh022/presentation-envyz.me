import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

// Import translations — ไทย (ค่าเริ่มต้น) ฝังใน bundle · อังกฤษโหลดเมื่อผู้ใช้เลือกเท่านั้น (2026-10-12)
// เดิมฝังทั้งสองภาษา (~200 KB) ในทุก island ทั้งที่ผู้ใช้ส่วนใหญ่ใช้ภาษาไทย
import thTranslation from "./locales/th.json";
// import frTranslation from './locales/fr.json';
// import laTranslation from './locales/la.json';

const resources = {
  th: {
    translation: thTranslation,
  },
  // fr: {
  //   translation: frTranslation
  // },
  // la: {
  //   translation: laTranslation
  // }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "th",
    supportedLngs: ["th", "en"],
    interpolation: { escapeValue: false },

    detection: {
      //order: ['localStorage', 'navigator'], navigator เช็คจาก browser
      // order: ["localStorage"],
      // 2026-10-12: เลิกเดาจากภาษาเบราว์เซอร์ (คนไทยจำนวนมากตั้งเบราว์เซอร์เป็นอังกฤษ → เว็บขึ้นอังกฤษปนไทย)
      // ค่าเริ่มต้น = ไทย (fallbackLng) · เป็นอังกฤษเฉพาะเมื่อผู้ใช้กดเลือกในตัวสลับภาษา (เก็บใน localStorage)
      order: ["localStorage"],
      caches: ["localStorage"],
    },
  });

// โหลดภาษาอังกฤษเมื่อจำเป็น แล้วสั่ง changeLanguage ซ้ำให้ทุก island/ข้อความ .astro วาดใหม่
let enLoading: Promise<void> | null = null;
function ensureEnglish(): Promise<void> {
  if (i18n.hasResourceBundle("en", "translation")) return Promise.resolve();
  if (!enLoading) {
    enLoading = import("./locales/en.json")
      .then((m) => {
        i18n.addResourceBundle("en", "translation", m.default, true, true);
      })
      .catch((err) => {
        enLoading = null;
        throw err;
      });
  }
  return enLoading;
}

i18n.on("languageChanged", (lng) => {
  if (lng?.startsWith("en") && !i18n.hasResourceBundle("en", "translation")) {
    ensureEnglish()
      .then(() => i18n.changeLanguage(lng))
      .catch(() => {
        /* โหลดไม่ได้ → แสดงไทย (fallbackLng) ต่อไป */
      });
  }
});
if (i18n.language?.startsWith("en")) {
  ensureEnglish()
    .then(() => i18n.changeLanguage(i18n.language))
    .catch(() => {});
}

export default i18n;
