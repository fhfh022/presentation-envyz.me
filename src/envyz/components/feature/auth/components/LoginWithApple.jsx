// ปุ่ม "เข้าสู่ระบบด้วย Apple" (Sign in with Apple JS · popup) → POST /auth/loginapple · 2026-10-12
// ไม่ได้ตั้ง PUBLIC_APPLE_CLIENT_ID (Services ID) = ไม่แสดงปุ่ม · ต้องลงทะเบียนโดเมน + redirect URI
// (https://www.envyz.me/login) ใน Apple Developer และ envyz/api ต้องตั้ง APPLE_CLIENT_ID เป็น Services ID เดียวกัน
import React, { useState } from "react";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { APPLE_CLIENT_ID, loadScriptOnce, loginWithAppleIdToken, loginErrorMessage } from "./socialLogin";
import SocialButton from "./socialButton";

const APPLE_JS = "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";

export default function LoginWithApple({ redirectPath = "", onError }) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  if (!APPLE_CLIENT_ID) return null;

  const fail = (msg) => (onError ? onError(msg) : toast.error(msg));
  const handleClick = async () => {
    setLoading(true);
    try {
      await loadScriptOnce(APPLE_JS);
      window.AppleID.auth.init({
        clientId: APPLE_CLIENT_ID,
        scope: "name email",
        redirectURI: import.meta.env.PUBLIC_APPLE_REDIRECT_URI || `${window.location.origin}/login`,
        usePopup: true,
      });
      const res = await window.AppleID.auth.signIn();
      const idToken = res?.authorization?.id_token;
      if (!idToken) throw new Error(t("An error occurred, Please try again"));
      await loginWithAppleIdToken(idToken, redirectPath || "/");
    } catch (err) {
      // ผู้ใช้ปิด popup = ไม่ต้องแจ้ง error
      if (err?.error !== "popup_closed_by_user" && err?.error !== "user_cancelled_authorize") fail(loginErrorMessage(err, t));
      setLoading(false);
    }
  };

  return (
    <SocialButton
      tone="dark"
      onClick={handleClick}
      disabled={loading}
      icon={
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
          <path d="M16.37 12.6c-.02-2.16 1.77-3.2 1.85-3.25-1.01-1.47-2.58-1.67-3.13-1.7-1.33-.13-2.6.79-3.28.79-.68 0-1.72-.77-2.83-.75-1.45.02-2.8.85-3.55 2.15-1.52 2.63-.39 6.52 1.09 8.66.72 1.04 1.58 2.22 2.71 2.17 1.09-.04 1.5-.7 2.82-.7 1.31 0 1.69.7 2.84.68 1.17-.02 1.91-1.06 2.63-2.11.83-1.21 1.17-2.38 1.19-2.44-.03-.01-2.28-.87-2.34-3.5ZM14.22 6.26c.6-.73 1.01-1.74.9-2.76-.87.04-1.92.58-2.54 1.31-.56.64-1.05 1.67-.92 2.66.97.07 1.96-.49 2.56-1.21Z" />
        </svg>
      }
      label={loading ? t("auth_please_wait") : t("auth_login_with_apple", "เข้าสู่ระบบด้วย Apple")}
    />
  );
}
