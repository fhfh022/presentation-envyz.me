import React, { useState } from "react";
import "@/i18n/config";
import { SandboxGuard } from "./sandboxBootstrap";
import RealHeaderBar from "./RealHeaderBar";
import ComparePage from "@/components/feature/compare/ComparePage";
import ClinicDoctorsTab from "@/components/feature/clinicdetail/ClinicDoctorsTab";
import ClinicReviewsTab from "@/components/feature/clinicdetail/ClinicReviewsTab";
import SmartRebookBanner from "@/components/feature/home/SmartRebookBanner";
import FloatingConsultFab from "@/components/common/FloatingConsultFab";
import AiConciergeDrawer from "@/components/common/AiConciergeDrawer";
import { QA_MOCK_CLINICS } from "@/lib/qaMockData";
import { Container } from "@/components/ui";
import { Sparkles } from "lucide-react";

export default function V2ConversionCarePreview() {
  const [tab, setTab] = useState("compare"); // "compare" | "clinic" | "care"
  const [aiOpen, setAiOpen] = useState(false);

  return (
    <SandboxGuard label="v2 Conversion & Care Preview" includeToast>
      <div className="min-h-screen bg-surface pb-16">
        <RealHeaderBar currentPath={tab === "compare" ? "/compare" : "/clinicdetail/999002"} />

        <div className="border-b border-slate-200 bg-white/90">
          <Container className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "compare", label: "1. เปรียบเทียบแพ็กเกจ Side-by-Side (/compare)" },
                { id: "clinic", label: "2. แท็บทีมแพทย์ & รีวิวแนบรูปคลินิก" },
                { id: "care", label: "3. เตือนนัดซ้ำ (Smart Re-book) + ผู้ช่วย AI" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    tab === t.id ? "bg-brand-500 text-white shadow-xs" : "bg-slate-100 text-ink-700 hover:bg-slate-200"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 border border-brand-200 hover:bg-brand-100 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" /> เปิด envyz AI Concierge
            </button>
          </Container>
        </div>

        {tab === "compare" && <ComparePage />}

        {tab === "clinic" && (
          <Container className="py-6 space-y-6">
            <ClinicDoctorsTab slug="999002" clinic={QA_MOCK_CLINICS[0]} />
            <ClinicReviewsTab slug="999002" clinic={QA_MOCK_CLINICS[0]} />
          </Container>
        )}

        {tab === "care" && (
          <div className="py-4 space-y-5">
            <SmartRebookBanner />
            <Container>
              <div className="rounded-card border border-slate-200 bg-white p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-ink-900">ผู้ช่วยแนะนำแพ็กเกจ (envyz AI) &amp; ปุ่มปรึกษา LINE OA</h3>
                  <p className="text-xs text-ink-500 mt-1">
                    กดปุ่ม "เปิด envyz AI Concierge" ด้านขวา หรือปุ่มลอยมุมขวาล่าง (FloatingConsultFab) เพื่อทดลองใช้งานจริง
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAiOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 shadow-sm cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" /> ทดลองคุยกับ envyz AI
                </button>
              </div>
            </Container>
          </div>
        )}

        <FloatingConsultFab />
        <AiConciergeDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
      </div>
    </SandboxGuard>
  );
}
