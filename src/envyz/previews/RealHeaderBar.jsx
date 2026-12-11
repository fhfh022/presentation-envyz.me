// RealHeaderBar.jsx — Direct React port of Header.astro (2-tier white header + logo-test.png + Realtime Search + Items + 7-link Subnav)
import React from "react";
import HeaderNav from "@/components/common/Header/Header.jsx";
import HeaderSearchRealtime from "@/components/common/Header/HeaderSearchRealtime.jsx";
import Items from "@/components/common/Header/menulistIcon/items.jsx";
import ItemsMobile from "@/components/common/Header/menulistIcon/itemsMobile.jsx";
import { Menu, Search } from "lucide-react";

export default function RealHeaderBar({ currentPath = "/", onOpenMobileSearch, onOpenSidebar }) {
  return (
    <header
      id="header"
      className="relative w-full border-b border-slate-200 bg-white shadow-[0_1px_3px_0_rgba(15,23,42,0.05)]"
    >
      {/* Tier 1: Logo · Realtime Search · Desktop Icons / Mobile Icons */}
      <div className="relative">
        <div className="container-page flex h-16 items-center justify-between gap-2 sm:h-18 sm:gap-3 lg:gap-4 xl:gap-6">
          <a
            href="/"
            className="flex shrink-0 items-center rounded-xl focus-visible:outline-2 focus-visible:outline-brand-500"
            aria-label="envyz.me หน้าแรก"
          >
            <img
              src="/images/logo-test.png"
              alt="envyz.me by APSTH"
              width="403"
              height="188"
              className="h-10 w-auto sm:h-11"
            />
          </a>

          <div className="hidden min-w-0 flex-1 items-center justify-center px-1 sm:flex md:px-3 lg:px-6">
            <HeaderSearchRealtime placeholder="ค้นหาบริการหรือคลินิก" />
          </div>

          <div className="hidden shrink-0 items-center gap-1 md:flex">
            <Items />
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:ml-0 sm:gap-1 md:hidden">
            <button
              type="button"
              onClick={onOpenMobileSearch}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-700 transition hover:bg-brand-50 hover:text-brand-700 sm:hidden"
              aria-label="ค้นหา"
            >
              <Search className="h-5 w-5" />
            </button>
            <ItemsMobile />
            <button
              type="button"
              onClick={onOpenSidebar}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-700 transition hover:bg-brand-50 hover:text-brand-700"
              aria-label="เปิดเมนู"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>

      {/* Tier 2: Desktop 7-item centered navigation */}
      <div className="hidden max-h-12 overflow-hidden border-t border-slate-100 bg-white md:block">
        <div className="container-page flex h-12 items-center justify-center">
          <nav aria-label="เมนูหลัก">
            <HeaderNav currentPath={currentPath} />
          </nav>
        </div>
      </div>
    </header>
  );
}
