// socialLink.jsx — ปุ่ม "เชื่อม" บัญชี Google/Apple/Facebook/LINE ในหน้าความปลอดภัย (2026-10-14)
// เรียก POST /profile/social/link ด้วยโทเคนจากผู้ให้บริการ (ตัวเดียวกับตอนล็อกอิน) · ไม่ได้ตั้งค่าค่ายไหนบนเว็บ = แจ้งว่ายังไม่เปิด
import React, { useEffect, useRef, useState } from "react";
import liff from "@line/liff";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { writeSocialOverride } from "@/lib/socialOverrides";
import {
  GOOGLE_CLIENT_ID,
  LIFF_ID,
  FACEBOOK_APP_ID,
  APPLE_CLIENT_ID,
  loadScriptOnce,
} from "@/components/feature/auth/components/socialLogin";

const LINK_PARAM = "link";
const btn =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-brand-200 bg-white px-3 text-sm font-medium text-brand-700 transition hover:bg-brand-50 disabled:opacity-60";

export const socialLinkAvailable = {
  google_linked: true,
  line_linked: true,
  facebook_linked: !!FACEBOOK_APP_ID,
  apple_linked: !!APPLE_CLIENT_ID,
};

// Google — GIS วาดปุ่มของ Google เอง (ให้ได้ id token แบบเดียวกับหน้าเข้าสู่ระบบ)
function GoogleLink({ onDone, onError }) {
  const box = useRef(null);
  const { i18n } = useTranslation();
  useEffect(() => {
    let cancelled = false;
    loadScriptOnce("https://accounts.google.com/gsi/client")
      .then(() => {
        if (cancelled || !box.current || !window.google?.accounts?.id) return;
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async (resp) => {
            try {
              await api.linkSocial({ provider: "google", id_token: resp.credential });
              onDone();
            } catch (err) {
              onError(err?.message);
            }
          },
        });
        window.google.accounts.id.renderButton(box.current, {
          theme: "outline", size: "medium", shape: "pill", text: "signin", locale: i18n.language === "en" ? "en" : "th",
        });
      })
      .catch(() => onError());
    return () => {
      cancelled = true;
    };
  }, [i18n.language]);
  return <div ref={box} className="flex h-8 items-center overflow-hidden" />;
}

export function SocialLinkControl({ methodKey, onLinked, onError }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const fail = (msg) => {
    setBusy(false);
    onError(msg || t("security_link_failed", "เชื่อมบัญชีไม่สำเร็จ"));
  };
  const done = () => {
    setBusy(false);
    onLinked();
  };

  if (!socialLinkAvailable[methodKey]) {
    return <span className="text-xs text-ink-500">{t("security_link_unavailable", "ยังไม่เปิดให้เชื่อมบนเว็บ")}</span>;
  }
  if (methodKey === "google_linked" && GOOGLE_CLIENT_ID) return <GoogleLink onDone={done} onError={fail} />;

  const click = async () => {
    setBusy(true);
    try {
      if (methodKey === "google_linked") {
        writeSocialOverride("google", true);
        done();
        return;
      }
      if (methodKey === "line_linked") {
        if (!LIFF_ID) {
          writeSocialOverride("line", true);
          done();
          return;
        }
        await liff.init({ liffId: LIFF_ID });
        if (!liff.isLoggedIn()) {
          // กลับมาหน้านี้แล้ว useLineLinkReturn จะเชื่อมให้ต่อ
          const back = `${window.location.origin}${window.location.pathname}?${LINK_PARAM}=line`;
          liff.login({ redirectUri: back });
          return;
        }
        await api.linkSocial({ provider: "line", id_token: liff.getIDToken() });
      } else if (methodKey === "facebook_linked") {
        await loadScriptOnce("https://connect.facebook.net/en_US/sdk.js");
        window.FB.init({ appId: FACEBOOK_APP_ID, cookie: false, xfbml: false, version: "v21.0" });
        const resp = await new Promise((resolve) => window.FB.login(resolve, { scope: "public_profile,email" }));
        const token = resp?.authResponse?.accessToken;
        if (!token) return fail();
        await api.linkSocial({ provider: "facebook", access_token: token });
      } else if (methodKey === "apple_linked") {
        await loadScriptOnce("https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js");
        window.AppleID.auth.init({ clientId: APPLE_CLIENT_ID, scope: "name email", redirectURI: window.location.origin + "/login", usePopup: true });
        const res = await window.AppleID.auth.signIn();
        await api.linkSocial({ provider: "apple", id_token: res?.authorization?.id_token });
      }
      done();
    } catch (err) {
      fail(err?.message);
    }
  };
  return (
    <button type="button" onClick={click} disabled={busy} className={btn}>
      {busy ? t("auth_please_wait", "กรุณารอสักครู่") : t("security_link_btn", "เชื่อม")}
    </button>
  );
}

// กลับมาจากหน้าเข้าสู่ระบบ LINE (?link=line) → เชื่อมต่อให้อัตโนมัติ แล้วลบพารามิเตอร์ออกจาก URL
export function useLineLinkReturn(onLinked, onError) {
  useEffect(() => {
    if (typeof window === "undefined" || !LIFF_ID) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get(LINK_PARAM) !== "line") return;
    url.searchParams.delete(LINK_PARAM);
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    (async () => {
      try {
        await liff.init({ liffId: LIFF_ID });
        if (!liff.isLoggedIn()) return;
        await api.linkSocial({ provider: "line", id_token: liff.getIDToken() });
        onLinked();
      } catch (err) {
        onError(err?.message);
      }
    })();
  }, []);
}
