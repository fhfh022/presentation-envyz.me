// ปุ่ม "เข้าสู่ระบบด้วย Google" (Google Identity Services) → POST /auth/logingoogle · 2026-10-12
// ไม่ได้ตั้ง PUBLIC_GOOGLE_CLIENT_ID = ไม่แสดงปุ่ม
import React, { useEffect, useRef } from "react";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { GOOGLE_CLIENT_ID, loginWithGoogleCredential, loginErrorMessage } from "./socialLogin";

const GIS_SRC = "https://accounts.google.com/gsi/client";

function loadGis() {
  if (window.google?.accounts?.id) return Promise.resolve();
  return new Promise((resolve, reject) => {
    let script = document.querySelector(`script[src="${GIS_SRC}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = GIS_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", () => resolve());
    script.addEventListener("error", () => reject(new Error("gis load failed")));
  });
}

// redirectPath = ไม่มี ?redirect ให้กลับไปไหน ("" = หน้าแรก) · onError = แสดง error เอง (ไม่ส่ง = toast)
export default function LoginWithGoogle({ redirectPath = "", onError }) {
  const { t, i18n } = useTranslation();
  const boxRef = useRef(null);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    loadGis()
      .then(() => {
        if (cancelled || !boxRef.current) return;
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async (resp) => {
            try {
              await loginWithGoogleCredential(resp.credential, redirectPath || "/");
            } catch (err) {
              const msg = loginErrorMessage(err, t);
              if (onErrorRef.current) onErrorRef.current(msg);
              else toast.error(msg);
            }
          },
        });
        window.google.accounts.id.renderButton(boxRef.current, {
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          // เท่าความกว้างกล่อง (สูงสุด 400 ตามเพดานของ Google) ให้เท่าปุ่มอื่นใน SocialLoginButtons
          width: Math.min(400, boxRef.current.offsetWidth || 320),
          locale: i18n.language === "en" ? "en" : "th",
        });
      })
      .catch(() => {
        /* โหลดสคริปต์ Google ไม่ได้ (เช่น ถูกบล็อก) — ซ่อนปุ่มไปเฉย ๆ ยังใช้วิธีอื่นได้ */
      });
    return () => {
      cancelled = true;
    };
  }, [t, i18n.language, redirectPath]);

  if (!GOOGLE_CLIENT_ID) return null;
  return <div ref={boxRef} className="flex h-10 w-full justify-center overflow-hidden rounded-full" />;
}
