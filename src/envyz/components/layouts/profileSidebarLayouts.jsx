// layout โซนบัญชีผู้ใช้ (/profile/**) — redesign 2026-10-12
// - desktop (lg+): sidebar ซ้าย = การ์ดผู้ใช้ (ชื่อ/ระดับสมาชิก) + เมนูจัดกลุ่ม · ขวา = เนื้อหา
// - มือถือ: แถบหัวกะทัดรัด (ลิงก์กลับเมนูบัญชี + ชื่อ) + แท็บเลื่อนแนวนอนของกลุ่มเมนูปัจจุบัน
// หน้าโปรไฟล์ต้องล็อกอิน: ไม่มี token/หมดอายุ → ไป /login?redirect=หน้านี้ (ไม่ต้องยิง API เพื่อเช็ค)
// ออกจากระบบ = ยืนยันก่อน แล้ว logout() (ล้าง token กลับหน้าแรก)
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import ModernAlertDialog from "@/components/common/Ui/modernAlertDialog";
import ProfileCard from "@/components/common/Ui/profileCard";
import { ChevronLeft, LogOut } from "lucide-react";
import { redirectToLogin } from "@/lib/auth";
import { hasValidToken, logout } from "@/components/common/Header/useAuthState";
import { PROFILE_NAV, findActiveNav } from "@/components/feature/profile/profileShared";
import { cx } from "@/components/ui";

export function ProfileNav({ currentPath, onLogout, className }) {
  const { t } = useTranslation();
  const active = findActiveNav(currentPath);
  return (
    <nav className={cx("space-y-5", className)} aria-label={t("pnav_aria", "เมนูบัญชีของฉัน")}>
      {PROFILE_NAV.map((group) => (
        <div key={group.id}>
          <p className="mb-1.5 px-3 text-xs font-medium uppercase tracking-wide text-ink-500">{t(...group.label)}</p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const isActive = active?.item.href === item.href;
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cx(
                      "flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors",
                      isActive ? "bg-brand-50 font-semibold text-brand-700" : "text-ink-700 hover:bg-slate-100 hover:text-ink-900"
                    )}
                  >
                    <Icon className={cx("h-4.5 w-4.5 shrink-0", isActive ? "text-brand-600" : "text-ink-500")} aria-hidden="true" />
                    <span className="truncate">{t(...item.label)}</span>
                    {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-500" aria-hidden="true" />}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {onLogout && (
        <div className="border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onLogout}
            className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm text-red-600 transition-colors hover:bg-red-50"
          >
            <LogOut className="h-4.5 w-4.5" aria-hidden="true" />
            {t("pnav_logout", "ออกจากระบบ")}
          </button>
        </div>
      )}
    </nav>
  );
}

const ProfileSidebarLayout = ({ children }) => {
  const { t } = useTranslation();
  const [currentPath, setCurrentPath] = useState("");
  const [hasMounted, setHasMounted] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    setHasMounted(true);
    setCurrentPath(window.location.pathname);
    const guard = () => {
      const ok = hasValidToken();
      setAuthed(ok);
      if (!ok) redirectToLogin();
    };
    guard();
    window.addEventListener("envyz:auth", guard);
    window.addEventListener("pageshow", guard);
    return () => {
      window.removeEventListener("envyz:auth", guard);
      window.removeEventListener("pageshow", guard);
    };
  }, []);

  if (hasMounted && !authed) {
    return <div className="min-h-[60vh]" />;
  }

  const active = hasMounted ? findActiveNav(currentPath) : null;
  const isHome = active?.item.href === "/profile";

  return (
    <div className="container-page py-4 sm:py-6 lg:py-8">
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[18rem_minmax(0,1fr)]">
        {/* Sidebar (desktop) */}
        <aside className="hidden lg:block">
          <div className="space-y-4">
            <ProfileCard />
            <div className="card p-3">{hasMounted && <ProfileNav currentPath={currentPath} onLogout={() => setConfirmOpen(true)} />}</div>
          </div>
        </aside>

        <div className="min-w-0">
          {/* แถบย้อนกลับสไตล์ Mobile App — ไม่แสดงแถบแท็บกลุ่มซ้อนกับ PillTabs ด้านในหน้า */}
          {hasMounted && active && !isHome && (
            <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4 lg:hidden">
              <a
                href="/profile"
                className="inline-flex h-8.5 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-ink-700 shadow-xs transition hover:border-brand-300 hover:text-brand-700 active:scale-95 sm:h-9 sm:px-3.5 sm:text-sm"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>{t("pnav_back_account", "บัญชีของฉัน")}</span>
              </a>
              <span className="truncate text-xs font-medium text-ink-400 sm:text-sm">
                {t(...active.group.label)}
              </span>
            </div>
          )}
          <main>{children}</main>
        </div>
      </div>

      <ModernAlertDialog
        isOpen={confirmOpen}
        item=""
        type="logout"
        title={t("pnav_logout", "ออกจากระบบ")}
        message={t("pnav_logout_confirm", "ต้องการออกจากระบบใช่หรือไม่")}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          logout();
        }}
      />
    </div>
  );
};

export default ProfileSidebarLayout;
