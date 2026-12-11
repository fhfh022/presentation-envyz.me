// Cloudflare Turnstile (ยืนยันว่าไม่ใช่บอท) — หน้าสมัครสมาชิก envyz (2026-10-18)
// ดัดแปลงจาก clinic/ui_new/components/auth/TurnstileWidget.js · widget แยกของโดเมน envyz.me
// ได้ token → ส่งไปกับ POST /auth/registerenvy ในช่อง cf_turnstile_token (API ตรวจด้วย ENVYZ_TURNSTILE_SECRET_KEY)
// ไม่ตั้ง PUBLIC_TURNSTILE_SITE_KEY = ไม่แสดง (เครื่อง dev) · token ใช้ได้ครั้งเดียว → เปลี่ยน resetKey หลังยิงทุกครั้ง
// onWaiting(true/false) = กำลังรอ token → ปุ่มขึ้น "กำลังยืนยัน…" · สคริปต์โหลดไม่ขึ้น/error = ไม่รอ ให้ API ตัดสิน
import React, { useEffect, useRef, useState } from "react";

export const TURNSTILE_SITE_KEY = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY || "";
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export default function TurnstileWidget({ onToken, onWaiting, resetKey = 0, language = "th" }) {
  const boxRef = useRef(null);
  const widgetIdRef = useRef(null);
  const [loaded, setLoaded] = useState(typeof window !== "undefined" && !!window.turnstile);

  // โหลดสคริปต์ครั้งเดียว (Astro ไม่มี next/script) แล้วรอ window.turnstile
  useEffect(() => {
    if (loaded || !TURNSTILE_SITE_KEY) return;
    if (!document.querySelector(`script[src="${SCRIPT_SRC}"]`)) {
      const s = document.createElement("script");
      s.src = SCRIPT_SRC;
      s.async = true;
      s.defer = true;
      document.head.appendChild(s);
    }
    const t = setInterval(() => {
      if (window.turnstile) {
        setLoaded(true);
        clearInterval(t);
      }
    }, 300);
    return () => clearInterval(t);
  }, [loaded]);

  useEffect(() => {
    if (!loaded || !boxRef.current || !TURNSTILE_SITE_KEY || widgetIdRef.current !== null) return;
    onWaiting?.(true);
    widgetIdRef.current = window.turnstile.render(boxRef.current, {
      sitekey: TURNSTILE_SITE_KEY,
      language,
      appearance: "always",
      callback: (token) => {
        onToken?.(token);
        onWaiting?.(false);
      },
      "expired-callback": () => onToken?.(""),
      "error-callback": () => {
        onToken?.("");
        onWaiting?.(false);
      },
    });
    return () => {
      if (widgetIdRef.current !== null && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [loaded, language]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (resetKey && widgetIdRef.current !== null && window.turnstile) {
      onToken?.("");
      onWaiting?.(true);
      window.turnstile.reset(widgetIdRef.current);
    }
  }, [resetKey]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!TURNSTILE_SITE_KEY) return null;
  return <div ref={boxRef} className="flex justify-center my-2" />;
}
