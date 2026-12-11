import React, { useState } from "react";
import "@/i18n/config";
import { SandboxGuard } from "./sandboxBootstrap";
import RealHeaderBar from "./RealHeaderBar";
import Herobar from "@/components/feature/home/Herobar";
import ConcernQuizSection from "@/components/feature/home/ConcernQuizSection";
import ClinicsDirectory from "@/components/feature/clinicdetail/ClinicsDirectory";
import { Container } from "@/components/ui";

export default function V2DiscoveryPreview() {
  const [tab, setTab] = useState("herobar"); // "herobar" | "quiz" | "clinics"

  return (
    <SandboxGuard label="v2 Discovery Preview" includeToast>
      <div className="min-h-screen bg-surface pb-10">
        <RealHeaderBar currentPath={tab === "clinics" ? "/clinics" : "/"} />

        <div className="border-b border-slate-200 bg-white/90">
          <Container className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "herobar", label: "1. Split Hero & Search Capsule (Herobar.jsx)" },
                { id: "quiz", label: "2. แบบสอบถามปัญหาที่กังวล (ConcernQuizSection.jsx)" },
                { id: "clinics", label: "3. แผนที่คลินิกใกล้ฉัน & /clinics (InteractiveClinicMap.jsx)" },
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
            <span className="text-xs text-ink-500">feat/ui-refresh-v2-prototype</span>
          </Container>
        </div>

        {tab === "herobar" && <Herobar />}
        {tab === "quiz" && <ConcernQuizSection />}
        {tab === "clinics" && <ClinicsDirectory />}
      </div>
    </SandboxGuard>
  );
}
