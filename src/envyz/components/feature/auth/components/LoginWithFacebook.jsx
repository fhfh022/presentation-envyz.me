// ปุ่ม "เข้าสู่ระบบด้วย Facebook" (Facebook JS SDK) → POST /auth/loginfacebook · 2026-10-12
// ไม่ได้ตั้ง PUBLIC_FACEBOOK_APP_ID = ไม่แสดงปุ่ม · ยังไม่มีบัญชี = envyz/api สมัครให้อัตโนมัติ
import React, { useState } from "react";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { FACEBOOK_APP_ID, loadScriptOnce, loginWithFacebookToken, loginErrorMessage } from "./socialLogin";
import SocialButton from "./socialButton";

const FB_SDK = "https://connect.facebook.net/en_US/sdk.js";
let fbReady = null;
function initFacebook() {
  if (!fbReady) {
    fbReady = loadScriptOnce(FB_SDK).then(() => {
      window.FB.init({ appId: FACEBOOK_APP_ID, cookie: false, xfbml: false, version: "v21.0" });
    });
    fbReady.catch(() => {
      fbReady = null;
    });
  }
  return fbReady;
}

export default function LoginWithFacebook({ redirectPath = "", onError }) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  if (!FACEBOOK_APP_ID) return null;

  const fail = (msg) => (onError ? onError(msg) : toast.error(msg));
  const handleClick = async () => {
    setLoading(true);
    try {
      await initFacebook();
      const resp = await new Promise((resolve) => window.FB.login(resolve, { scope: "public_profile,email" }));
      const token = resp?.authResponse?.accessToken;
      if (!token) {
        setLoading(false); // ผู้ใช้ปิดหน้าต่าง/ไม่อนุญาต
        return;
      }
      await loginWithFacebookToken(token, redirectPath || "/");
    } catch (err) {
      fail(loginErrorMessage(err, t));
      setLoading(false);
    }
  };

  return (
    <SocialButton
      tone="facebook"
      onClick={handleClick}
      disabled={loading}
      icon={<img src="/images/facebook.png" alt="" aria-hidden="true" className="h-5 w-5 rounded-full bg-white" />}
      label={loading ? t("auth_please_wait") : t("auth_login_with_facebook", "เข้าสู่ระบบด้วย Facebook")}
    />
  );
}
