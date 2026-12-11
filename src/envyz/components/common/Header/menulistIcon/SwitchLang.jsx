"use client";
import React, { useState, useEffect, useRef } from "react";
import i18n from "@/i18n/config";

const SwitchLang = ({ variant = "dropdown" }) => {
  const [currentPath, setCurrentPath] = useState("");
  const [dropdownVisible, setDropdownVisible] = useState(false);
  const dropdownRef = useRef(null);
  const [locale, setLocale] = useState("th"); // Default fallback
  const [mounted, setMounted] = useState(false);
  const [isClient, setIsClient] = useState(false);

  // Client-side mount detection
  useEffect(() => {
    setMounted(true);
    setIsClient(true);
  }, []);

  // Initialize client-side data after mount
  useEffect(() => {
    if (!mounted || !isClient) return;

    try {
      // Set current path
      if (typeof window !== "undefined") {
        setCurrentPath(window.location.pathname);
      }

      // Get locale from localStorage with fallback
      const savedLocale = localStorage.getItem("i18nextLng");
      if (savedLocale && savedLocale !== "callback") {
        setLocale(savedLocale);
      } else {
        setLocale("th"); // Default fallback
      }
    } catch (error) {
      console.warn("Error accessing localStorage:", error);
      setLocale("th"); // Fallback on error
    }
  }, [mounted, isClient]);

  // Click outside handler
  useEffect(() => {
    if (!mounted || !isClient) return;

    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownVisible(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [mounted, isClient]);

  const switchLanguage = (newLocale) => {
    if (!mounted || !isClient) return;

    try {
      // Update path with new locale
      const updatedPath = currentPath.replace(
        new RegExp(`^/${locale}`),
        `/${newLocale}`
      );

      // Save to localStorage
      localStorage.setItem("i18nextLng", newLocale);

      // Change i18n language
      i18n.changeLanguage(newLocale);

      // Navigate to new path
      if (typeof window !== "undefined") {
        window.location.href = updatedPath;
      }
    } catch (error) {
      console.error("Error switching language:", error);
    }
  };

  const toggleDropdown = () => {
    if (!mounted || !isClient) return;
    setDropdownVisible((prev) => !prev);
  };

  const flagMap = {
    en: "https://flagcdn.com/us.svg", // English (US flag)
    th: "https://flagcdn.com/th.svg", // Thai
  };

  // Ensure locale is valid
  const currentLocale = locale === "callback" || !locale ? "th" : locale;
  const currentFlag = flagMap[currentLocale] || flagMap.th;

  const labelMap = { th: "ไทย", en: "English" };
  const shortLabelMap = { th: "ไทย", en: "EN" };

  if (variant === "segmented") {
    return (
      <div
        role="group"
        aria-label="เปลี่ยนภาษา / Change language"
        className="inline-flex items-center gap-1 rounded-full bg-surface p-1 ring-1 ring-slate-200/80"
      >
        {["th", "en"].map((loc) => {
          const isActive = loc === currentLocale;
          return (
            <button
              key={loc}
              type="button"
              onClick={() => !isActive && switchLanguage(loc)}
              aria-pressed={isActive}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-500 ${
                isActive
                  ? "bg-brand-500 text-white shadow-xs"
                  : "text-ink-700 hover:bg-white hover:text-ink-900"
              }`}
            >
              <img src={flagMap[loc]} alt="" className="h-4 w-4 rounded-full object-cover ring-1 ring-black/10" loading="lazy" />
              <span>{shortLabelMap[loc]}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={toggleDropdown}
        type="button"
        className="inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-500"
        aria-haspopup="true"
        aria-expanded={dropdownVisible}
        aria-label="เปลี่ยนภาษา / Change language"
      >
        <img src={currentFlag} alt="" className="h-5 w-5 rounded-full object-cover ring-1 ring-slate-200" loading="lazy" />
        <span className="uppercase">{currentLocale}</span>
        <svg
          className={`h-4 w-4 text-ink-500 transition-transform duration-200 ${dropdownVisible ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {dropdownVisible && (
        <ul
          className="absolute right-0 z-50 mt-2 w-40 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1 shadow-[var(--shadow-card-hover)]"
          aria-label={i18n.t("header_language_options", "ตัวเลือกภาษา")}
        >
          {["th", "en"].map((loc) => {
            const isActive = loc === currentLocale;
            return (
              <li key={loc}>
                <button
                  onClick={() => switchLanguage(loc)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                    isActive ? "bg-brand-50 font-medium text-brand-700" : "text-ink-700 hover:bg-slate-50"
                  }`}
                  type="button"
                  aria-current={isActive ? "true" : undefined}
                >
                  <img src={flagMap[loc]} alt="" className="h-5 w-5 rounded-full object-cover" loading="lazy" />
                  <span>{labelMap[loc]}</span>
                  {isActive && (
                    <svg className="ml-auto h-4 w-4 text-brand-600" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default SwitchLang;
