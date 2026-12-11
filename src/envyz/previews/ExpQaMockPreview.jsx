import React, { useEffect, useState } from "react";
import "@/i18n/config";
import { SandboxGuard } from "./sandboxBootstrap";
import ENVYZMember from "@/components/feature/profile/envyzmember/envyzmember";
import QaMockBar from "@/components/common/QaMockBar";
import { getQaMockConfig, updateQaMockConfig } from "@/lib/qaMock";
import { FlaskConical } from "lucide-react";

const TIERS = [
  { id: "silver", label: "Silver (฿6k)" },
  { id: "gold", label: "Gold (฿20k)" },
  { id: "platinum", label: "Platinum (฿55k)" },
  { id: "diamond", label: "Diamond (฿95k)" },
];

export default function ExpQaMockPreview() {
  const [tier, setTier] = useState("gold");

  useEffect(() => {
    setTier(getQaMockConfig()?.tier || "gold");
    const sync = () => {
      setTier(getQaMockConfig()?.tier || "gold");
      window.dispatchEvent(new Event("envyz:points-updated"));
    };
    window.addEventListener("envyz:qa-mock-changed", sync);
    return () => window.removeEventListener("envyz:qa-mock-changed", sync);
  }, []);

  const chooseTier = (nextTier) => {
    updateQaMockConfig({ tier: nextTier });
    setTier(nextTier);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("envyz:points-updated"));
    }
  };

  return (
    <SandboxGuard label="QA Mock Studio & ENVYZ Member" includeToast>
      <div className="min-h-screen bg-surface pb-16">
        <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 bg-ink-900 px-4 py-2.5 text-white">
          <div className="flex items-center gap-2 text-xs">
            <FlaskConical className="h-4 w-4 text-brand-400" />
            <span className="font-semibold text-brand-300">QaMockBar (?qa_mock=1)</span>
            <span className="text-slate-400 hidden sm:inline">สลับ Tier ทันที:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TIERS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => chooseTier(t.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  tier === t.id ? "bg-brand-500 text-white" : "bg-white/10 text-slate-200 hover:bg-white/20"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4">
          <ENVYZMember />
        </div>
        <QaMockBar />
      </div>
    </SandboxGuard>
  );
}
