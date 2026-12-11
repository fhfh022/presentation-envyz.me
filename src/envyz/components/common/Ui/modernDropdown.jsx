import { useTranslation } from "react-i18next";
import "@/i18n/config";
import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

export const ModernDropdown = ({ tabs, activeTab, onTabChange }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // หา tab ที่ active อยู่
  const selectedTab = tabs.find((tab) => tab.id === activeTab) || tabs[0];

  // ปิด dropdown เมื่อคลิกข้างนอก
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleTabSelect = (tab) => {
    onTabChange?.(tab.id);
    setIsOpen(false);

    // ถ้าเป็น link ให้ navigate ไป
    if (tab.href) {
      window.location.href = tab.href;
    }
  };

  return (
    <div className="relative " ref={dropdownRef}>
      {/* Dropdown Trigger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="group w-full flex items-center justify-between gap-3 px-2 py-2 bg-white border border-gray-100 rounded-md shadow-xs hover:shadow-lg hover:border-blue-300 transition-all duration-200 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        <div className="flex items-center gap-1  overflow-hidden">
          {selectedTab?.icon && (
            <selectedTab.icon className="w-5 h-5 text-blue-600" />
          )}
          <span className="text-gray-900 truncate">
            {selectedTab?.label || t("dropdown_select_item", "เลือกรายการ")}
          </span>
        </div>
        <div>
          <ChevronDown
            className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute w-full min-w-56 top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-md shadow-xl z-50 overflow-hidden animate-in fade-in-0 zoom-in-95 duration-200">
          <div className="py-2 ">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabSelect(tab)}
                  className={`group w-full flex items-center gap-3 px-4 py-2 transition-all duration-200 ${
                    isActive
                      ? "bg-blue-50 text-blue-700 border-l-4 border-blue-600"
                      : "text-gray-700 hover:bg-gray-50 hover:text-blue-600"
                  }`}
                >
                  {Icon && (
                    <Icon
                      className={`w-5 h-5 ${
                        isActive
                          ? "text-blue-600"
                          : "text-gray-400 group-hover:text-blue-600"
                      }`}
                    />
                  )}
                  <div className="w-full flex-1 text-left">
                    <div
                      className={`font-medium truncate ${isActive ? "text-blue-700" : ""}`}
                    >
                      {tab.label}
                    </div>
                    {tab.description && (
                      <div className="text-xs text-gray-500 mt-1 truncate">
                        {tab.description}
                      </div>
                    )}
                  </div>
                  {isActive && (
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  )}
                  {!isActive && (
                    <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-blue-600 opacity-0 group-hover:opacity-100 transition-all duration-200" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
