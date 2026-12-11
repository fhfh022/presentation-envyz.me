// socialLogin.js — ตัวช่วยร่วมของปุ่มเข้าสู่ระบบด้วย LINE / Google (envyz/api เท่านั้น · 2026-10-12)
// เก็บแค่ access token ของ envyz/api (setToken) — ไม่เก็บโปรไฟล์ LINE/อีเมล/เบอร์ลง localStorage แล้ว
import api from "@/lib/api";
import { setToken, redirectAfterLogin, safeInternalPath } from "@/lib/auth";
import { syncGuestDataAfterLogin } from "@/components/feature/service/catalogShared";
import confirmDialog from "@/components/common/Ui/confirmDialog";
import i18n from "i18next";
import { formatDate, currentLang } from "@/lib/format";

export const LIFF_ID = import.meta.env.PUBLIC_LIFF_KEY || "";
export const GOOGLE_CLIENT_ID = import.meta.env.PUBLIC_GOOGLE_CLIENT_ID || "";

// ข้อความ error ที่ผู้ใช้อ่านเข้าใจ — email_in_use = อีเมลนี้มีบัญชีอยู่แล้ว (สมัครด้วยวิธีอื่น)
export function loginErrorMessage(err, t) {
  if (err?.code === "email_in_use") return t("auth_email_in_use");
  if (err?.code === "otp_locked") return err.message;
  if (err?.code === "restore_token_invalid") return t("acctdel_restore_invalid", "ลิงก์กู้คืนหมดอายุแล้ว กรุณาเข้าสู่ระบบอีกครั้งเพื่อกู้คืนบัญชี");
  if (err?.code === "restore_declined") return t("acctdel_restore_declined", "บัญชีนี้อยู่ระหว่างรอลบ เข้าสู่ระบบอีกครั้งเพื่อกู้คืนได้ก่อนวันลบถาวร");
  return err?.message || t("An error occurred, Please try again");
}

// รับผล {access_token} จาก api.login* → เก็บ token แล้วกลับหน้าที่ตั้งใจไว้ (?redirect=)
// fallback = ไม่มี ?redirect ให้ไปไหน (หน้า /login = "/" · modal ใน header = หน้าปัจจุบัน)
// ---------- บัญชีที่รออยู่ระหว่างลบ (2026-10-13) ----------
// login ทุกช่องทางผ่าน issueLoginToken ฝั่ง API — ถ้าบัญชีขอลบไว้ (ยังไม่ครบ 30 วัน) จะได้
// code "account_pending_deletion" + {restore_token, purge_after} แทนโทเคน
// รองรับทั้งแบบ status:false (ApiError.data = json ทั้งก้อน) และแบบ status:true ที่ data มี restore_token
function pendingDeletionInfo(errOrData, isError) {
  if (isError) {
    if (errOrData?.code !== "account_pending_deletion") return null;
    const json = errOrData.data || {};
    return { ...(json.data || {}), ...(json.restore_token ? json : {}) };
  }
  if (!errOrData || errOrData.access_token) return null;
  if (errOrData.code === "account_pending_deletion" || errOrData.restore_token) return errOrData;
  return null;
}

async function askRestore(info) {
  const when = info?.purge_after ? formatDate(info.purge_after, currentLang()) : "-";
  const ok = await confirmDialog({
    type: "info",
    title: i18n.t("acctdel_restore_title", "บัญชีนี้อยู่ระหว่างรอลบ"),
    message: i18n.t("acctdel_restore_message", {
      defaultValue: "บัญชีนี้อยู่ระหว่างรอลบ (จะลบถาวร {{date}}) ต้องการกู้คืนบัญชีหรือไม่",
      date: when,
    }),
  });
  if (!ok) {
    const e = new Error(i18n.t("acctdel_restore_declined", "บัญชีนี้อยู่ระหว่างรอลบ เข้าสู่ระบบอีกครั้งเพื่อกู้คืนได้ก่อนวันลบถาวร"));
    e.code = "restore_declined";
    throw e;
  }
  if (!info?.restore_token) throw new Error(i18n.t("acctdel_restore_failed", "กู้คืนบัญชีไม่สำเร็จ กรุณาเข้าสู่ระบบอีกครั้ง"));
  return api.restoreAccount(info.restore_token);
}

/** resolveLoginPayload — รอผล api.login* แล้วจัดการกรณีบัญชีรอลบ (ถามกู้คืน → ได้ payload ล็อกอินปกติ) */
export async function resolveLoginPayload(promise) {
  let data;
  try {
    data = await promise;
  } catch (err) {
    const info = pendingDeletionInfo(err, true);
    if (!info) throw err;
    return askRestore(info);
  }
  const info = pendingDeletionInfo(data, false);
  return info ? askRestore(info) : data;
}

export async function finishLogin(promise, fallback = "/") {
  const data = await resolveLoginPayload(promise);
  if (!data?.access_token) throw new Error("no access token");
  setToken(data.access_token);
  await syncGuestDataAfterLogin();
  redirectAfterLogin(fallback);
}

// path ปัจจุบัน (ใช้เป็น fallback ของ modal ล็อกอินใน header — ล็อกอินแล้วอยู่หน้าเดิม)
export const currentPath = () =>
  typeof window === "undefined" ? "/" : window.location.pathname + window.location.search;

// URL ที่ LINE จะพากลับมาหลังล็อกอิน — ต้องอยู่ใต้ Endpoint URL ของ LIFF app (หน้า /callback)
export function lineRedirectUri(fallbackPath = "") {
  const redirect = new URLSearchParams(window.location.search).get("redirect") || fallbackPath;
  const safe = safeInternalPath(redirect, "");
  return `${window.location.origin}/callback${safe ? `?redirect=${encodeURIComponent(safe)}` : ""}`;
}

export const loginWithLineIdToken = (idToken, fallback = "/") => finishLogin(api.loginLine(idToken), fallback);
export const loginWithGoogleCredential = (credential, fallback = "/") =>
  finishLogin(api.loginGoogle(credential), fallback);

// Facebook / Apple / passkey (2026-10-12) — ไม่ได้ตั้ง env = ไม่แสดงปุ่มนั้น (passkey แสดงเมื่อเบราว์เซอร์รองรับ)
export const FACEBOOK_APP_ID = import.meta.env.PUBLIC_FACEBOOK_APP_ID || "";
export const APPLE_CLIENT_ID = import.meta.env.PUBLIC_APPLE_CLIENT_ID || ""; // Services ID ของ Sign in with Apple
export const loginWithFacebookToken = (accessToken, fallback = "/") =>
  finishLogin(api.loginFacebook({ access_token: accessToken }), fallback);
export const loginWithAppleIdToken = (idToken, fallback = "/") => finishLogin(api.loginApple(idToken), fallback);

// โหลดสคริปต์ภายนอกครั้งเดียว (ใช้ร่วมทุกปุ่ม)
const scriptPromises = {};
export function loadScriptOnce(src) {
  if (!scriptPromises[src]) {
    scriptPromises[src] = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => {
        delete scriptPromises[src];
        reject(new Error("script load failed"));
      };
      document.head.appendChild(s);
    });
  }
  return scriptPromises[src];
}
