// แท็บขีดเส้นใต้ (ใช้ในหน้าโปรไฟล์) — props เดิม: tabs [{label, value, count?}] · activeTab · setActiveTab
import React from "react";

function Sidetabs({ tabs = [], activeTab, setActiveTab }) {
  return (
    <div className="w-full border-b border-slate-200" role="tablist">
      <div className="-mb-px flex gap-1 overflow-x-auto no-scrollbar [&::-webkit-scrollbar]:hidden">
        {tabs.map((tab) => {
          const active = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.value)}
              className={`inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-medium transition-colors ${
                active ? "border-brand-500 text-brand-700" : "border-transparent text-ink-500 hover:text-ink-900"
              }`}
            >
              {tab.label}
              {tab.count != null && tab.count !== "" ? (
                <span className={`rounded-full px-1.5 text-xs tabular-nums ${active ? "bg-brand-50 text-brand-700" : "bg-slate-100 text-ink-500"}`}>{tab.count}</span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default Sidetabs;
