// savedCardsOverrides.js — จัดเก็บบัตรเครดิต/เดบิตที่บันทึกไว้รายบัญชีผู้ใช้ (PCI-DSS safe: เก็บเฉพาะเลขปกปิด 4 ตัวท้าย, ประเภทบัตร, วันหมดอายุ, สถานะบัตรหลัก · ห้ามเก็บเลขบัตรเต็มหรือ CVV เด็ดขาด)
import { getToken } from "./auth";

export const SAVED_CARDS_KEY = "envyz_saved_cards_v1";
export const SAVED_CARDS_DELETED_KEY = "envyz_saved_cards_deleted_v1";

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

function readAllMap(storageKey) {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(storageKey) || "{}") || {};
  } catch {
    return {};
  }
}

function writeAllMap(storageKey, map) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

export function detectCardBrand(rawDigits) {
  const d = String(rawDigits || "").replace(/\D/g, "");
  if (/^4/.test(d)) return "VISA";
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(d)) return "MASTERCARD";
  if (/^35(2[89]|[3-8]\d)/.test(d)) return "JCB";
  if (/^3[47]/.test(d)) return "AMEX";
  if (/^(62|81)/.test(d)) return "UNIONPAY";
  return d ? "OTHER" : "VISA";
}

const CARD_COLORWAYS = {
  EXPIRED: {
    bg: "bg-linear-to-br from-slate-800 via-zinc-800 to-slate-900 opacity-80",
    accent: "bg-white/5",
    accentSecondary: "bg-white/5",
    border: "ring-1 ring-white/10",
    chip: "from-slate-300 via-slate-400 to-slate-500",
    pill: "bg-slate-100 text-slate-600 ring-slate-200",
    name: "Expired",
  },
  VISA: {
    bg: "bg-linear-to-br from-[#07132b] via-[#0f2452] to-[#1d4ed8]",
    accent: "bg-blue-400/25",
    accentSecondary: "bg-indigo-500/15",
    border: "ring-1 ring-blue-400/25 shadow-blue-950/40",
    chip: "from-amber-200 via-amber-300 to-amber-500",
    pill: "bg-blue-50 text-blue-700 ring-blue-200",
    name: "Visa",
  },
  MASTERCARD: {
    bg: "bg-linear-to-br from-[#18181b] via-[#27272a] to-[#451a03]",
    accent: "bg-amber-500/25",
    accentSecondary: "bg-red-600/20",
    border: "ring-1 ring-amber-500/25 shadow-amber-950/40",
    chip: "from-amber-200 via-amber-300 to-amber-500",
    pill: "bg-amber-50 text-amber-800 ring-amber-200",
    name: "Mastercard",
  },
  JCB: {
    bg: "bg-linear-to-br from-[#022c22] via-[#064e3b] to-[#0f172a]",
    accent: "bg-emerald-400/25",
    accentSecondary: "bg-teal-500/15",
    border: "ring-1 ring-emerald-400/25 shadow-emerald-950/40",
    chip: "from-amber-200 via-amber-300 to-amber-500",
    pill: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    name: "JCB",
  },
  AMEX: {
    bg: "bg-linear-to-br from-[#0f172a] via-[#1e293b] to-[#334155]",
    accent: "bg-sky-400/25",
    accentSecondary: "bg-cyan-500/15",
    border: "ring-1 ring-slate-400/25 shadow-slate-950/40",
    chip: "from-amber-200 via-amber-300 to-amber-500",
    pill: "bg-sky-50 text-sky-700 ring-sky-200",
    name: "Amex",
  },
  UNIONPAY: {
    bg: "bg-linear-to-br from-[#0c1e35] via-[#113a4b] to-[#7f1d1d]",
    accent: "bg-rose-400/25",
    accentSecondary: "bg-teal-400/20",
    border: "ring-1 ring-rose-400/25 shadow-rose-950/40",
    chip: "from-amber-200 via-amber-300 to-amber-500",
    pill: "bg-rose-50 text-rose-700 ring-rose-200",
    name: "UnionPay",
  },
  DEFAULT: {
    bg: "bg-linear-to-br from-ink-900 via-ink-800 to-brand-900",
    accent: "bg-brand-400/25",
    accentSecondary: "bg-brand-600/15",
    border: "ring-1 ring-brand-400/25 shadow-brand-950/40",
    chip: "from-amber-200 via-amber-300 to-amber-500",
    pill: "bg-brand-50 text-brand-700 ring-brand-200",
    name: "Card",
  },
};

/**
 * ดึงชุดสี (Colorway) ตามประเภทแบรนด์บัตรเครดิต/เดบิต
 */
export function getCardColorway(cardType = "", isExpired = false) {
  if (isExpired) return CARD_COLORWAYS.EXPIRED;
  const b = String(cardType || "").toUpperCase();
  if (b.includes("VISA")) return CARD_COLORWAYS.VISA;
  if (b.includes("MASTER")) return CARD_COLORWAYS.MASTERCARD;
  if (b.includes("JCB")) return CARD_COLORWAYS.JCB;
  if (b.includes("AMEX")) return CARD_COLORWAYS.AMEX;
  if (b.includes("UNION")) return CARD_COLORWAYS.UNIONPAY;
  return CARD_COLORWAYS.DEFAULT;
}

/**
 * ตรวจสอบความถูกต้องของเลขบัตรเครดิตด้วย Luhn Algorithm (Modulo 10)
 */
export function validateLuhn(cardNumber) {
  const digits = String(cardNumber || "").replace(/\D/g, "");
  if (!digits || digits.length < 13 || digits.length > 19) return false;

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits.charAt(i), 10);
    if (Number.isNaN(digit)) return false;

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

/**
 * ตรวจสอบความถูกต้องของหมายเลขบัตรเครดิต/เดบิตอย่างครอบคลุม
 * - ตรวจสอบความยาวตามแบรนด์บัตร (Visa/Mastercard/JCB: 16 หลัก, Amex: 15 หลัก, UnionPay: 16-19 หลัก)
 * - ตรวจสอบ Check Digit ด้วย Luhn Algorithm (Mod 10)
 */
export function validateCardNumber(cardNumber) {
  const digits = String(cardNumber || "").replace(/\D/g, "");

  if (!digits) {
    return {
      valid: false,
      reason: "EMPTY",
      message: "กรุณาระบุหมายเลขบัตรเครดิต/เดบิต",
    };
  }

  const brand = detectCardBrand(digits);
  let expectedLengthDesc = "15-16 หลัก";
  let lengthValid = false;

  if (brand === "AMEX") {
    expectedLengthDesc = "15 หลัก (สำหรับ American Express)";
    lengthValid = digits.length === 15;
  } else if (brand === "UNIONPAY") {
    expectedLengthDesc = "16-19 หลัก (สำหรับ UnionPay)";
    lengthValid = digits.length >= 16 && digits.length <= 19;
  } else if (brand === "VISA" || brand === "MASTERCARD" || brand === "JCB") {
    expectedLengthDesc = "16 หลัก";
    lengthValid = digits.length === 16;
  } else {
    lengthValid = digits.length >= 13 && digits.length <= 19;
  }

  if (!lengthValid) {
    return {
      valid: false,
      reason: "INVALID_LENGTH",
      message: `กรุณากรอกหมายเลขบัตรให้ครบถ้วน (${expectedLengthDesc})`,
    };
  }

  if (!validateLuhn(digits)) {
    return {
      valid: false,
      reason: "INVALID_LUHN",
      message: "หมายเลขบัตรไม่ถูกต้องตามหลักสากล (กรุณาตรวจสอบตัวเลขอีกครั้ง)",
    };
  }

  return { valid: true, brand };
}

export function getCardLast4(card) {
  const digits = String(card?.last4 || card?.card_no || "").replace(/\D/g, "");
  return digits.slice(-4) || "";
}

/**
 * จัดรูปแบบช่องกรอกเลขบัตรตามแบรนด์ (AMEX 4-6-5, UnionPay 16-19 หลัก, อื่นๆ 4-4-4-4)
 */
export function formatCardNumberInput(value) {
  const raw = String(value || "").replace(/\D/g, "");
  const brand = detectCardBrand(raw);
  if (brand === "AMEX") {
    const d = raw.slice(0, 15);
    return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(" ");
  }
  const maxDigits = brand === "UNIONPAY" || brand === "OTHER" ? 19 : 16;
  const d = raw.slice(0, maxDigits);
  const parts = d.match(/.{1,4}/g);
  return parts ? parts.join(" ") : d;
}

export function maskCardNumber(rawDigits) {
  const d = String(rawDigits || "").replace(/\D/g, "");
  const last4 = d.slice(-4) || "0000";
  if (detectCardBrand(d) === "AMEX") {
    return `•••• •••••• •${last4}`;
  }
  return `•••• •••• •••• ${last4}`;
}

export function parseCardExpiry(expiryStr, expMonth, expYear) {
  let mm = Number(expMonth) || 0;
  let yy = Number(expYear) || 0;
  if ((!mm || !yy) && expiryStr) {
    const m = String(expiryStr).trim().match(/^(\d{1,2})\s*\/\s*(\d{2,4})$/);
    if (m) {
      mm = Number(m[1]);
      yy = Number(m[2]);
    }
  }
  if (yy > 0 && yy < 100) yy += 2000;
  return { month: mm, year: yy };
}

export function isCardExpired(card) {
  if (!card) return false;
  const { month, year } = parseCardExpiry(card.expiry, card.exp_month, card.exp_year);
  if (!month || !year) return false;
  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth() + 1;
  return year < curYear || (year === curYear && month < curMonth);
}

export function getUserSavedCards() {
  if (typeof window === "undefined") return [];
  const uKey = currentUserKey();
  if (uKey === "anon") return [];
  const all = readAllMap(SAVED_CARDS_KEY);
  const list = Array.isArray(all[uKey]) ? all[uKey] : [];
  return list;
}

function setUserSavedCards(list) {
  if (typeof window === "undefined") return;
  const uKey = currentUserKey();
  if (uKey === "anon") return;
  const all = readAllMap(SAVED_CARDS_KEY);
  all[uKey] = list;
  writeAllMap(SAVED_CARDS_KEY, all);
}

function getDeletedServerCardIds() {
  if (typeof window === "undefined") return [];
  const uKey = currentUserKey();
  const all = readAllMap(SAVED_CARDS_DELETED_KEY);
  return Array.isArray(all[uKey]) ? all[uKey] : [];
}

function addDeletedServerCardId(cardId) {
  if (typeof window === "undefined" || !cardId) return;
  const uKey = currentUserKey();
  const all = readAllMap(SAVED_CARDS_DELETED_KEY);
  const prev = Array.isArray(all[uKey]) ? all[uKey] : [];
  if (!prev.includes(String(cardId))) {
    all[uKey] = [...prev, String(cardId)];
    writeAllMap(SAVED_CARDS_DELETED_KEY, all);
  }
}

/**
 * บันทึกบัตรใหม่ (เฉพาะข้อมูลที่ปกปิดแล้วเท่านั้น ห้ามส่งหรือเก็บ CVV และเลขบัตรเต็ม)
 */
export function saveUserCard({ cardNumber, holderName, expiry, isDefault = false }) {
  if (typeof window === "undefined") return null;
  const digits = String(cardNumber || "").replace(/\D/g, "");
  const cardCheck = validateCardNumber(digits);
  if (!cardCheck.valid) {
    throw new Error(cardCheck.message);
  }

  const brand = detectCardBrand(digits);
  const last4 = digits.slice(-4);
  const first2 = digits.slice(0, 2);
  const maskedNo = maskCardNumber(digits);
  const { month, year } = parseCardExpiry(expiry);
  const mmStr = month ? String(month).padStart(2, "0") : "";
  const yyStr = year ? String(year).slice(-2) : "";
  const normalizedExpiry = mmStr && yyStr ? `${mmStr}/${yyStr}` : String(expiry || "").trim();

  // ลายนิ้วมือบัตรแบบไม่เก็บเลขเต็ม เพื่อป้องกันการบันทึกบัตรใบเดิมซ้ำ
  const fingerprint = `${brand}-${first2}-${last4}-${normalizedExpiry}`;

  const existing = getUserSavedCards();
  const dupIndex = existing.findIndex(
    (c) => c.fingerprint === fingerprint || (c.last4 === last4 && c.card_type === brand && c.expiry === normalizedExpiry)
  );

  const shouldBeDefault = Boolean(isDefault) || existing.length === 0 || !existing.some((c) => c.is_default);

  if (dupIndex >= 0) {
    let updated = existing.map((c, idx) => {
      if (idx === dupIndex) {
        return {
          ...c,
          holder_name: String(holderName || c.holder_name || "").trim(),
          is_default: shouldBeDefault ? true : c.is_default,
          updated_at: new Date().toISOString(),
        };
      }
      return shouldBeDefault ? { ...c, is_default: false } : c;
    });
    setUserSavedCards(updated);
    return { card: updated[dupIndex], duplicated: true };
  }

  let next = shouldBeDefault ? existing.map((c) => ({ ...c, is_default: false })) : [...existing];
  const newCard = {
    id: `card_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    card_type: brand,
    card_no: maskedNo,
    last4,
    holder_name: String(holderName || "").trim(),
    exp_month: mmStr,
    exp_year: yyStr,
    expiry: normalizedExpiry,
    is_default: shouldBeDefault,
    fingerprint,
    created_at: new Date().toISOString(),
  };

  next = [...next, newCard];
  setUserSavedCards(next);
  return { card: newCard, duplicated: false };
}

export function deleteUserCard(cardId) {
  if (typeof window === "undefined" || !cardId) return [];
  const idStr = String(cardId);
  addDeletedServerCardId(idStr);
  const existing = getUserSavedCards();
  const remaining = existing.filter((c) => String(c.id) !== idStr);
  if (remaining.length > 0 && !remaining.some((c) => c.is_default)) {
    remaining[0] = { ...remaining[0], is_default: true };
  }
  setUserSavedCards(remaining);
  return remaining;
}

export function setDefaultUserCard(cardId) {
  if (typeof window === "undefined" || !cardId) return [];
  const idStr = String(cardId);
  const existing = getUserSavedCards();
  const updated = existing.map((c) => ({
    ...c,
    is_default: String(c.id) === idStr,
  }));
  setUserSavedCards(updated);
  return updated;
}

export function mergePaymentMethods(serverCards = []) {
  const deletedIds = new Set(getDeletedServerCardIds());
  const localCards = getUserSavedCards();
  const filteredServer = (Array.isArray(serverCards) ? serverCards : [])
    .filter((sc) => !deletedIds.has(String(sc.id)))
    .map((sc) => {
      const digits = String(sc.card_no || "").replace(/\D/g, "");
      const last4 = digits.slice(-4) || "0000";
      return {
        ...sc,
        card_no: `•••• •••• •••• ${last4}`,
        last4,
      };
    });

  const combined = [...localCards];
  for (const sc of filteredServer) {
    if (!combined.some((lc) => String(lc.id) === String(sc.id) || (lc.last4 === sc.last4 && lc.card_type === sc.card_type))) {
      combined.push(sc);
    }
  }

  if (combined.length > 0 && !combined.some((c) => c.is_default)) {
    combined[0] = { ...combined[0], is_default: true };
  }
  return combined;
}
