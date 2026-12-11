// useAuthState — สถานะล็อกอิน + โปรไฟล์ของผู้ใช้สำหรับ header/sidebar (envyz/api · 2026-10-12)
// - guest (ไม่มี token) = ไม่ยิง endpoint ที่ต้องใช้ access token เลย → เปิดหน้าแรกแล้วไม่โดนเด้งไป /login
// - token หมดอายุ (เช็ค exp ฝั่ง client) = ล้างทิ้งเงียบ ๆ ถือเป็น guest
// - โหลดโปรไฟล์ครั้งเดียวต่อหน้า แม้มีหลาย component เรียก (desktop + mobile header + sidebar)
// - ฟัง event "envyz:auth" (lib/auth.js ยิงตอน setToken/clearToken) และ storage (แท็บอื่นล็อกอิน/ออก)
import { useEffect, useState } from "react";
import { disableWebPush, refreshWebPush } from "@/lib/webPush";
import api from "@/lib/api";
import { isLoggedIn, getToken, getTokenClaims, clearToken } from "@/lib/auth";

// cache ผูกกับ token — token เปลี่ยน (ล็อกอินใหม่/ออก) = โหลดใหม่ ไม่ต้องให้ทุก component ล้างเอง
let profilePromise = null;
let profileToken = null;

export function hasValidToken() {
  if (!isLoggedIn()) return false;
  const claims = getTokenClaims();
  if (claims?.exp && claims.exp * 1000 < Date.now()) {
    clearToken();
    return false;
  }
  return true;
}

export function loadMyProfile(force = false) {
  if (!hasValidToken()) return Promise.resolve(null);
  const token = getToken();
  if (!profilePromise || force || profileToken !== token) {
    profileToken = token;
    profilePromise = api.getMyProfile({ silent: true }).catch((err) => {
      profilePromise = null;
      throw err;
    });
  }
  return profilePromise;
}

export function profileDisplayName(profile) {
  if (!profile) return "";
  const name = `${profile.co_fname || ""} ${profile.co_lname || ""}`.trim();
  return name || profile.co_email || profile.co_tel || "";
}

// ออกจากระบบ — ปิดเซสชันที่ server ก่อน (อุปกรณ์นี้หายจากรายการ "อุปกรณ์ที่เข้าสู่ระบบ") แล้วล้างโทเคน
// server ไม่ตอบภายใน 3 วิ / ล้มเหลว = ออกจากเครื่องนี้ต่อไปเลย (โทเคนหมดอายุเองตามเวลา)
export async function logout() {
  if (hasValidToken()) {
    try {
      // ถอด token แจ้งเตือนของเบราว์เซอร์นี้ก่อน (ต้องใช้โทเคนเข้าระบบ) — ไม่ให้คนถัดไปที่ใช้เครื่องนี้ได้แจ้งเตือนของบัญชีเดิม
      await Promise.race([disableWebPush(), new Promise((r) => setTimeout(r, 2000))]);
    } catch {
      /* ignore */
    }
    try {
      await Promise.race([api.logout(), new Promise((r) => setTimeout(r, 3000))]);
    } catch {
      /* ignore */
    }
  }
  profilePromise = null;
  profileToken = null;
  clearToken();
  window.location.replace("/");
}

export default function useAuthState() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      const ok = hasValidToken();
      setLoggedIn(ok);
      if (!ok) {
        setProfile(null);
        return;
      }
      setLoading(true);
      refreshWebPush(); // เคยเปิดแจ้งเตือนบนเบราว์เซอร์นี้ → ลงทะเบียน token ซ้ำเงียบ ๆ (token อาจเปลี่ยน)
      loadMyProfile()
        .then((p) => alive && setProfile(p))
        .catch(() => alive && setProfile(null))
        .finally(() => alive && setLoading(false));
    };
    const onAuth = () => refresh();
    const onStorage = (e) => {
      if (e.key === null || e.key === "token") onAuth();
    };
    const onPageShow = () => refresh();
    refresh();
    window.addEventListener("envyz:auth", onAuth);
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      alive = false;
      window.removeEventListener("envyz:auth", onAuth);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  return { loggedIn, profile, loading, displayName: profileDisplayName(profile) };
}
