// ปุ่ม "เข้าสู่ระบบด้วย LINE" — LIFF id token → POST /auth/loginline (envyz/api) · 2026-10-12
import React, { useState } from "react";
import liff from "@line/liff";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { LIFF_ID, lineRedirectUri, loginWithLineIdToken, loginErrorMessage } from "./socialLogin";

// redirectPath = ไม่มี ?redirect ให้กลับไปไหน ("" = หน้าแรก) · onError = แสดง error เอง (ไม่ส่ง = toast)
export default function LoginWithLine({ className = "", redirectPath = "", onError }) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);

  // ไม่ได้ตั้งค่า LIFF → ไม่แสดงปุ่ม (ดีกว่าปุ่มที่กดแล้วพัง)
  if (!LIFF_ID) return null;

  const handleClick = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await liff.init({ liffId: LIFF_ID });
      if (liff.isLoggedIn()) {
        const idToken = liff.getIDToken();
        if (idToken) {
          try {
            await loginWithLineIdToken(idToken, redirectPath || "/");
            return;
          } catch (err) {
            // id token เก่า/หมดอายุ → ล็อกเอาต์ LINE แล้วล็อกอินใหม่ · error อื่นแจ้งผู้ใช้
            if (err?.message !== "LINE token invalid") throw err;
            liff.logout();
          }
        }
      }
      liff.login({ redirectUri: lineRedirectUri(redirectPath) });
    } catch (err) {
      const msg = loginErrorMessage(err, t);
      if (onError) onError(msg);
      else toast.error(msg);
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className={`flex h-10 w-full items-center justify-center gap-2.5 rounded-full bg-[#06C755] px-5 text-sm font-medium text-white shadow-sm transition hover:bg-[#05b14c] disabled:opacity-60 ${className}`}
    >
      <img src="/images/line.png" alt="" aria-hidden="true" className="h-5 w-5 rounded-md bg-white p-0.5" />
      {loading ? t("auth_please_wait") : t("auth_login_with_line")}
    </button>
  );
}
