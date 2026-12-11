type Translations = Record<string, string>;

const translations: Record<string, Translations> = {
  en: await import("@/i18n/locales/en.json").then((mod) => mod.default),
  //fr: await import("@/i18n/locales/fr.json").then((mod) => mod.default),
  th: await import("@/i18n/locales/th.json").then((mod) => mod.default),
  //la: await import("@/i18n/locales/la.json").then((mod) => mod.default),
};

// Get translations for a specific locale
export const getTranslations = (locale: string): Translations => {
  return translations[locale] || translations["th"];
};

// export const getTranslations = async (locale): Translations => {
//   return translations[locale] || translations["th"];
// };

// Translate a specific key
export const t = (locale: string, key: string): string => {
  const localeTranslations = getTranslations(locale);
  return localeTranslations[key] || key; // Fallback to the key itself
};
