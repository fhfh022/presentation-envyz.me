// กระดิ่งแจ้งเตือนใน header — GET /notifications (envyz/api · 2026-10-12)
// guest = ไม่ยิง API แสดงชวนล็อกอิน · คลิกรายการ = mark read · ปุ่มอ่านทั้งหมด · ดูทั้งหมด → /profile/notifications
// 2026-10-13: คลิกรายการที่มี link → ไปหน้านั้นด้วย (lib/notificationLinks) · ป้ายหมวดตาม category
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Bell, BellOff } from "lucide-react";
import "@/i18n/config";
import api from "@/lib/api";
import { hasValidToken } from "@/components/common/Header/useAuthState";
import { loginUrl } from "@/lib/auth";
import { notificationHref, notificationCategory } from "@/lib/notificationLinks";
import { NotificationIcon } from "@/components/feature/profile/notifications/notificationCard";

const PREVIEW_LIMIT = 5;

// ตำแหน่งแผงดรอปดาวน์: มือถือเต็มความกว้าง (เว้นขอบ) · จอใหญ่ชิดขวาของปุ่ม
export const DROPDOWN_PANEL =
  "fixed inset-x-3 top-19 z-50 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 rounded-card border border-slate-200 bg-white shadow-[var(--shadow-card-hover)]";
export const ICON_BUTTON =
  "relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-500";

function timeAgo(iso, t) {
  const ts = Date.parse(iso || "");
  if (!ts) return "";
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (sec < 60) return t("auth_noti_just_now");
  const min = Math.floor(sec / 60);
  if (min < 60) return t("auth_noti_minutes_ago", { count: min });
  const hour = Math.floor(min / 60);
  if (hour < 24) return t("auth_noti_hours_ago", { count: hour });
  return t("auth_noti_days_ago", { count: Math.floor(hour / 24) });
}

// เมนูแจ้งเตือนถูก mount 2 ที่ (desktop + mobile header) → ใช้คำขอเดียวร่วมกันเมื่อเรียกพร้อมกัน (2026-10-12)
let notificationsInflight = null;
function loadNotifications() {
  if (!notificationsInflight) {
    notificationsInflight = api.listNotifications({ silent: true }).finally(() => {
      notificationsInflight = null;
    });
  }
  return notificationsInflight;
}

const NotificationDropdown = () => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith("en");
  const [loggedIn, setLoggedIn] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const dropdownRef = useRef(null);

  const load = useCallback(() => {
    if (!hasValidToken()) {
      setLoggedIn(false);
      setItems([]);
      setUnread(0);
      return;
    }
    setLoggedIn(true);
    setLoading(true);
    setError("");
    loadNotifications()
      .then((data) => {
        setItems(data?.items || []);
        setUnread(data?.unread_count || 0);
      })
      .catch((err) => setError(err?.message || t("An error occurred, Please try again")))
      .finally(() => setLoading(false));
  }, [t]);

  useEffect(() => {
    load();
    window.addEventListener("envyz:auth", load);
    return () => window.removeEventListener("envyz:auth", load);
  }, [load]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    const onKey = (e) => e.key === "Escape" && setShowDropdown(false);
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const toggleDropdown = () => {
    const next = !showDropdown;
    setShowDropdown(next);
    if (next && loggedIn) load();
  };

  const openItem = async (n) => {
    const href = notificationHref(n.link);
    if (!n.is_read) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
      setUnread((c) => Math.max(0, c - 1));
      const req = api.markNotificationRead(n.id).catch(() => {});
      // มีหน้าปลายทาง → รอบันทึกก่อนเปลี่ยนหน้า (ไม่งั้นคำขออาจถูกยกเลิก)
      if (href) await req;
    }
    if (href) window.location.href = href;
  };

  const markAllRead = () => {
    setItems((prev) => prev.map((x) => ({ ...x, is_read: true })));
    setUnread(0);
    api.markAllNotificationsRead().catch(() => {});
  };

  const loginHref = () => loginUrl();

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={toggleDropdown}
        className={ICON_BUTTON}
        aria-label={t("header_notifications", "การแจ้งเตือน")}
        aria-haspopup="true"
        aria-expanded={showDropdown}
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 min-w-4.5 rounded-full bg-coral-500 px-1 text-center text-[10px] font-semibold leading-4.5 text-white ring-2 ring-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {showDropdown && (
        <div className={`${DROPDOWN_PANEL} sm:w-96`}>
          {loggedIn ? (
            <div>
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                <h2 className="text-base font-semibold text-ink-900">{t("Recently Received notification")}</h2>
                {unread > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="rounded-full px-2 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50"
                  >
                    {t("auth_noti_mark_all_read")}
                  </button>
                )}
              </div>
              {loading && items.length === 0 ? (
                <div className="space-y-3 p-5">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-100" />
                  ))}
                </div>
              ) : error ? (
                <p className="px-5 py-6 text-sm text-red-600">{error}</p>
              ) : items.length > 0 ? (
                <>
                  <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto overscroll-contain">
                    {items.slice(0, PREVIEW_LIMIT).map((item) => {
                      const cat = notificationCategory(item.category);
                      const isRead = !!item.is_read;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => openItem(item)}
                            className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors sm:px-5 ${
                              isRead ? "hover:bg-slate-50" : "bg-brand-50/50 hover:bg-brand-50/80"
                            }`}
                          >
                            <span
                              className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                                isRead ? "bg-slate-100 text-ink-300" : cat?.tone || "bg-brand-100 text-brand-700"
                              }`}
                            >
                              <NotificationIcon
                                category={item.category}
                                type={item.type}
                                link={item.link}
                                title={item.title}
                                body={item.body}
                              />
                              {!isRead && (
                                <span
                                  className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-coral-500 ring-2 ring-white"
                                  aria-hidden="true"
                                />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className={`block text-sm text-ink-900 ${isRead ? "font-medium" : "font-semibold"}`}>
                                {isEn ? item.title_en || item.title : item.title}
                              </span>
                              <span className="mt-0.5 block line-clamp-2 text-xs leading-relaxed text-ink-500">
                                {isEn ? item.body_en || item.body : item.body}
                              </span>
                              <span className="mt-1.5 block text-xs text-ink-500/80">
                                {cat && (
                                  <span className="mr-1.5 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-ink-700">
                                    {t(...cat.label)}
                                  </span>
                                )}
                                {timeAgo(item.created_at, t)}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <a
                    href="/profile/notifications"
                    className="block border-t border-slate-100 py-3 text-center text-sm font-medium text-brand-700 hover:bg-brand-50/60"
                  >
                    {t("View All")}
                  </a>
                </>
              ) : (
                <div className="flex flex-col items-center px-6 py-10 text-center">
                  <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                    <BellOff className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <p className="text-sm text-ink-500">{t("No notifications")}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center px-6 py-8 text-center">
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                <Bell className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="mb-5 text-sm text-ink-500">{t("Log in to view notifications")}</p>
              <div className="flex w-full gap-2">
                <a
                  href="/register"
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-full border border-slate-200 text-sm font-medium text-ink-700 hover:border-brand-400 hover:text-brand-700"
                >
                  {t("Sign Up")}
                </a>
                <a
                  href={loginHref()}
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-full bg-brand-500 text-sm font-medium text-white hover:bg-brand-600"
                >
                  {t("Sign In")}
                </a>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
