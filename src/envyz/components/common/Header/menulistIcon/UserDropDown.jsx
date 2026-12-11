// เมนูผู้ใช้ใน header — envyz/api (2026-10-12)
// guest: ปุ่ม "เข้าสู่ระบบ" เปิด modal ฟอร์มล็อกอิน (ไม่ยิง endpoint ที่ต้องใช้ access token)
// ล็อกอินแล้ว: ชื่อจาก GET /profile + เมนูโปรไฟล์ + ออกจากระบบ (clearToken แล้วกลับหน้าแรก)
// compact = ใช้บน header มือถือ (guest แสดงเป็นไอคอนแทนปุ่มข้อความ)
import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight, LogOut, LogIn, User, X } from "lucide-react";
import "@/i18n/config";
import { UserDropDownItems } from "@/types/userDropDownItems";
import ModernAlertDialog from "@/components/common/Ui/modernAlertDialog";
import LoginForm from "@/components/feature/auth/components/LoginForm";
import useAuthState, { logout } from "@/components/common/Header/useAuthState";
import { DROPDOWN_PANEL, ICON_BUTTON } from "@/components/common/Header/menulistIcon/NotificationDropdown";

const initialOf = (name) => (name || "").trim().charAt(0).toUpperCase();

const UserDropDown = ({ compact = false }) => {
  const { t } = useTranslation();
  const dropdownRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [currentPath, setCurrentPath] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { loggedIn, profile, displayName } = useAuthState();
  const [alert, setAlert] = useState({ isOpen: false, type: "error", title: "", message: "" });

  useEffect(() => {
    setCurrentPath(window.location.pathname);
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        setIsModalOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  // ล็อกอินสำเร็จจาก modal → ปิด modal (finishLogin จะพาไปหน้าที่ตั้งใจไว้อยู่แล้ว)
  useEffect(() => {
    if (loggedIn) setIsModalOpen(false);
  }, [loggedIn]);

  const handleLogout = () => {
    setIsOpen(false);
    setAlert({
      isOpen: true,
      type: "logout",
      title: t("Log Out"),
      message: t("Would you like to log out"),
    });
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {loggedIn ? (
        <>
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className="flex h-10 items-center gap-2 rounded-full p-1 pr-1 transition-colors hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-500 lg:pr-3"
            aria-label={displayName || t("My Account")}
            aria-haspopup="true"
            aria-expanded={isOpen}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500 text-sm font-semibold text-white">
              {initialOf(displayName) || <User className="h-4 w-4" aria-hidden="true" />}
            </span>
            {!compact && (
              <span className="hidden max-w-28 truncate text-sm font-medium text-ink-700 lg:block xl:max-w-36">
                {displayName || t("My Account")}
              </span>
            )}
          </button>

          {isOpen && (
            <div className={`${DROPDOWN_PANEL} overflow-hidden sm:w-80`}>
              <div className="border-b border-slate-100 bg-brand-50/60 px-5 py-4">
                <p className="truncate text-[15px] font-semibold text-ink-900">{displayName || t("My Account")}</p>
                {(profile?.co_email || profile?.co_tel) && (
                  <p className="truncate text-xs text-ink-500">{profile.co_email || profile.co_tel}</p>
                )}
              </div>
              <nav className="p-2">
                {UserDropDownItems.map((item) => {
                  const isActive = currentPath === item.link;
                  return (
                    <a
                      key={item.link}
                      href={item.link}
                      aria-current={isActive ? "page" : undefined}
                      className={`group flex min-h-11 items-center gap-3 rounded-2xl px-3 py-2 text-sm transition-colors ${
                        isActive ? "bg-brand-50 text-brand-700" : "text-ink-700 hover:bg-slate-50 hover:text-ink-900"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl [&>svg]:h-4 [&>svg]:w-4 ${
                          isActive ? "bg-brand-500 text-white" : "bg-slate-100 text-ink-500 group-hover:text-brand-700"
                        }`}
                      >
                        {item.icon}
                      </span>
                      <span className="flex-1 font-medium">{t(item.label, item.fallback)}</span>
                      <ChevronRight className="h-4 w-4 text-ink-300" aria-hidden="true" />
                    </a>
                  );
                })}
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-red-50">
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {t("Log Out")}
                </button>
              </nav>
            </div>
          )}
        </>
      ) : (
        <>
          {compact ? (
            <button type="button" onClick={() => setIsModalOpen(true)} className={ICON_BUTTON} aria-label={t("Log In")}>
              <User className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full bg-brand-500 px-3.5 text-xs font-medium text-white shadow-sm shadow-brand-500/30 transition-colors hover:bg-brand-600 lg:gap-2 lg:px-5 lg:text-sm"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {t("Log In")}
            </button>
          )}

          {isModalOpen && (
            <div
              className="fixed inset-0 z-80 flex items-center justify-center bg-ink-900/50 p-4"
              role="dialog"
              aria-modal="true"
              aria-labelledby="login-modal-title"
              onMouseDown={(e) => e.target === e.currentTarget && setIsModalOpen(false)}
            >
              <div className="flex max-h-[92vh] w-full max-w-md overflow-hidden rounded-card bg-white shadow-2xl md:max-w-4xl">
                <div className="relative hidden w-1/2 md:block">
                  <img src="/images/login/login-1.webp" alt="" className="h-full w-full object-cover" />
                </div>
                <div className="relative w-full overflow-y-auto p-6 sm:p-8 md:w-1/2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-500 hover:bg-slate-100 hover:text-ink-900"
                    aria-label={t("header_close", "ปิด")}
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <img src="/images/logo-test.png" alt="envyz.me" className="mx-auto mb-4 h-12 w-auto" />
                  <h2 id="login-modal-title" className="mb-1 text-center text-xl font-semibold text-ink-900">
                    {t("header_login_title", "เข้าสู่ระบบ envyz.me")}
                  </h2>
                  <p className="mb-5 text-center text-sm text-ink-500">
                    {t("header_login_subtitle", "จองและชำระค่าบริการคลินิกได้ในที่เดียว")}
                  </p>
                  <LoginForm stayOnPage />
                </div>
              </div>
            </div>
          )}
        </>
      )}
      <ModernAlertDialog
        isOpen={alert.isOpen}
        item=""
        type={alert.type}
        title={alert.title}
        message={alert.message}
        onClose={() => setAlert((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={() => {
          setAlert((prev) => ({ ...prev, isOpen: false }));
          logout();
        }}
      />
    </div>
  );
};

export default UserDropDown;
