// เมนูหลักบน desktop (React island) — แสดงข้อความไทยตั้งแต่ render แรก (ไม่มี skeleton กระพริบ)
// แล้วค่อยแปลตามภาษาที่ผู้ใช้เลือกหลัง mount (กัน hydration mismatch)
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { NavigationList, isNavActive } from "./navigation.js";

const cx = (...c) => c.filter(Boolean).join(" ");

const HeaderNav = ({ currentPath = "/" }) => {
  const { t } = useTranslation();
  const [mounted, setMounted] = useState(false);
  const [pathname, setPathname] = useState(currentPath);

  useEffect(() => {
    setMounted(true);
    setPathname(window.location.pathname);
  }, []);

  return (
    <ul className="flex items-center justify-center gap-0.5 lg:gap-1.5 xl:gap-2">
      {NavigationList.links.map(({ text, label, href }) => {
        const active = isNavActive(pathname, href);
        return (
          <li key={href || "home"}>
            <a
              href={href ? `/${href}` : "/"}
              aria-current={active ? "page" : undefined}
              className={cx(
                "relative inline-flex h-9 items-center whitespace-nowrap rounded-full px-2.5 text-[13px] font-medium transition-colors duration-150 lg:px-4 lg:text-sm",
                active
                  ? "bg-brand-500 font-semibold text-white shadow-sm shadow-brand-500/25"
                  : "text-ink-700 hover:bg-brand-50 hover:text-brand-700"
              )}
            >
              {mounted ? t(text, label) : label}
            </a>
          </li>
        );
      })}
    </ul>
  );
};

export default HeaderNav;
