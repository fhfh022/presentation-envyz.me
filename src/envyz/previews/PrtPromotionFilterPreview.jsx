import React, { useState } from "react";
import "@/i18n/config";
import { SandboxGuard } from "./sandboxBootstrap";
import RealHeaderBar from "./RealHeaderBar";
import PromotionComponent from "@/components/feature/promotion/PromotionComponent";
import SideTabFilters from "@/components/common/Ui/SideTabFilters";
import { Container } from "@/components/ui";

export default function PrtPromotionFilterPreview() {
  const [view, setView] = useState("promotion"); // "promotion" | "catalog-filter"
  const [filters, setFilters] = useState({ min: 500, max: 15000 });
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  return (
    <SandboxGuard label="PRT Promotion & Filter" includeToast>
      <div className="min-h-screen bg-surface pb-10">
        <RealHeaderBar currentPath={view === "promotion" ? "/promotion" : "/service"} />

        <div className="border-b border-slate-200 bg-white/90">
          <Container className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setView("promotion")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  view === "promotion" ? "bg-brand-500 text-white shadow-xs" : "bg-slate-100 text-ink-700 hover:bg-slate-200"
                }`}
              >
                1. หน้าโปรโมชัน /promotion (Top Deals &amp; ชิปส่วนลด)
              </button>
              <button
                type="button"
                onClick={() => setView("catalog-filter")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  view === "catalog-filter" ? "bg-brand-500 text-white shadow-xs" : "bg-slate-100 text-ink-700 hover:bg-slate-200"
                }`}
              >
                2. ตัวกรอง Sidebar + Price Range Slider (SideTabFilters.jsx)
              </button>
            </div>
            <span className="text-xs text-ink-500">Branch: PRT · Production Components</span>
          </Container>
        </div>

        {view === "promotion" ? (
          <PromotionComponent />
        ) : (
          <Container className="py-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-[280px_1fr]">
              <SideTabFilters
                filters={filters}
                onApply={(next) => setFilters(next)}
                mobileOpen={mobileSheetOpen}
                onMobileOpenChange={setMobileSheetOpen}
              />
              <div className="rounded-card border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-ink-900">สถานะตัวกรองปัจจุบัน (Live Filter State)</h3>
                  <button
                    type="button"
                    onClick={() => setMobileSheetOpen(true)}
                    className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 md:hidden"
                  >
                    เปิด Bottom Sheet
                  </button>
                </div>
                <p className="text-xs text-ink-500">
                  ปรับช่วงราคา ฿0–฿50,000+ หรือเลือกหมวดหมู่/คะแนนดาวใน SideTabFilters ด้านซ้ายแล้วกด "แสดงผล" ได้ทันที
                </p>
                <pre className="rounded-xl bg-ink-900 p-4 text-xs text-emerald-300 overflow-x-auto">
                  {JSON.stringify(filters, null, 2)}
                </pre>
              </div>
            </div>
          </Container>
        )}
      </div>
    </SandboxGuard>
  );
}
