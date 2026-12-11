import React from "react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import { SandboxGuard } from "./sandboxBootstrap";
import RealHeaderBar from "./RealHeaderBar";
import ServiceBlogs from "@/components/common/Ui/serviceBlogs";
import ProductCard from "@/components/common/Ui/productCard";
import { useServiceGroups } from "@/components/feature/service/catalogGroups";
import { QA_MOCK_SERVICES } from "@/lib/qaMockData";
import { catalogToService } from "@/components/feature/service/catalogShared";
import { Container } from "@/components/ui";
import { Sparkles } from "lucide-react";

export default function PrtHeaderHomePreview() {
  const { i18n } = useTranslation();
  const groups = useServiceGroups(i18n.language);
  const featured = QA_MOCK_SERVICES.slice(0, 4).map(catalogToService);

  return (
    <SandboxGuard label="PRT Navbar & Homepage" includeToast>
      <div className="min-h-screen bg-surface pb-10">
        <RealHeaderBar currentPath="/" />

        <Container className="pt-5 space-y-6">
          {/* Unified Category Grid (ServiceBlogs) */}
          <section className="rounded-card border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-ink-900">หมวดหมู่บริการสุขภาพและความงาม</h2>
                  <p className="text-xs text-ink-500">Unified Category Grid — รูปแบบเดียวกันทั้งหน้าแรก /service /health และ /wellness</p>
                </div>
              </div>
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
                ServiceBlogs.jsx
              </span>
            </div>
            <ServiceBlogs data={groups.all.slice(0, 7)} layout="grid" />
          </section>

          {/* Compact 1-Row ProductCard Showcase */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-ink-900">บริการแนะนำและโปรโมชันคุ้มค่า</h2>
                <p className="text-xs text-ink-500">Compact ProductCard (แสดงส่วนลด Coral, ป้าย "ประหยัด ฿", คะแนนรีวิว และเปรียบเทียบ)</p>
              </div>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-ink-700 border border-slate-200">
                productCard.jsx · 1 แถว 4 การ์ด
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((service) => (
                <ProductCard key={service.id} service={service} showSavings />
              ))}
            </div>
          </section>
        </Container>
      </div>
    </SandboxGuard>
  );
}
