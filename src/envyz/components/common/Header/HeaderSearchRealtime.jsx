// Realtime Search Bar บน Header (Desktop & Tablet)
import React, { useState, useEffect, useRef, useCallback } from "react";
import { Search, Loader2, ArrowRight, Store, Sparkles, X } from "lucide-react";
import api from "@/lib/api";
import { useTranslation } from "react-i18next";
import "@/i18n/config";

const SEARCH_STORAGE_KEY = "envyz:header_search";

export default function HeaderSearchRealtime({ placeholder = "ค้นหาบริการหรือคลินิก" }) {
  const { t } = useTranslation();
  const resolvedPlaceholder = t("header_search_placeholder", placeholder);
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({ services: [], shops: [] });
  const containerRef = useRef(null);
  const debounceTimerRef = useRef(null);

  // โหลดค่าค้นหาจาก URL หรือ sessionStorage
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qFromUrl = (params.get("q") || params.get("pdo_name") || params.get("search") || "").trim();
    if (qFromUrl) {
      setQuery(qFromUrl);
    } else {
      try {
        const raw = sessionStorage.getItem(SEARCH_STORAGE_KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved.path === window.location.pathname.replace(/\/+$/, "") || "/") {
            setQuery(saved.q || "");
          }
        }
      } catch {}
    }
  }, []);

  const fetchResults = useCallback(async (q) => {
    const text = q.trim();
    if (!text || text.length < 2) {
      setResults({ services: [], shops: [] });
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const qNorm = text.toLowerCase();
      const [svcRes, shopRes] = await Promise.all([
        api.searchServices(text, { per_page: 5 }).catch(() => null),
        api.browseShops({ per_page: 30 }).catch(() => null),
      ]);

      const services = (svcRes?.result_data || []).slice(0, 5);
      const allShops = shopRes?.result_data || [];
      const shops = allShops
        .filter((sh) => {
          const nameTh = String(sh.shop_name || "").toLowerCase();
          const nameEn = String(sh.shop_name_en || "").toLowerCase();
          return nameTh.includes(qNorm) || nameEn.includes(qNorm);
        })
        .slice(0, 3);

      setResults({ services, shops });
    } catch {
      setResults({ services: [], shops: [] });
    } finally {
      setLoading(false);
    }
  }, []);

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    setIsOpen(true);

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      fetchResults(val);
    }, 250);
  };

  const handleClear = () => {
    setQuery("");
    setResults({ services: [], shops: [] });
    setIsOpen(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const val = query.trim();
    if (!val) return;
    try {
      sessionStorage.setItem(
        SEARCH_STORAGE_KEY,
        JSON.stringify({ path: "/service", q: val })
      );
    } catch {}
    window.location.href = `/service?q=${encodeURIComponent(val)}`;
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  const hasServices = results.services.length > 0;
  const hasShops = results.shops.length > 0;
  const hasAnyResults = hasServices || hasShops;
  const showDropdown = isOpen && query.trim().length >= 2;

  return (
    <div className="relative w-full max-w-md lg:max-w-xl" ref={containerRef}>
      <form onSubmit={handleSubmit} role="search" className="relative flex w-full items-center">
        <label htmlFor="header-search-input" className="sr-only">
          {resolvedPlaceholder}
        </label>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
        <input
          id="header-search-input"
          name="q"
          type="search"
          value={query}
          onChange={handleChange}
          onFocus={() => {
            if (query.trim().length >= 2) setIsOpen(true);
          }}
          placeholder={resolvedPlaceholder}
          autoComplete="off"
          className="h-10.5 w-full rounded-full border border-slate-200 bg-surface pl-10 pr-18 text-sm text-ink-900 placeholder:text-ink-500 transition focus:border-brand-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100 [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
        />

        {query && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-10 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-400 transition hover:bg-slate-200 hover:text-ink-700"
            aria-label={t("clear", "ล้างข้อความ")}
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <button
          type="submit"
          className="absolute right-1.5 top-1/2 inline-flex h-7.5 w-7.5 -translate-y-1/2 items-center justify-center rounded-full bg-brand-500 text-white transition hover:bg-brand-600 focus-visible:outline-2 focus-visible:outline-brand-500"
          aria-label={t("header_search", "ค้นหา")}
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
        </button>
      </form>

      {showDropdown && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          {loading && !hasAnyResults ? (
            <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-ink-500">
              <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
              <span>{t("searching", "กำลังค้นหา...")}</span>
            </div>
          ) : hasAnyResults ? (
            <div className="max-h-[70vh] overflow-y-auto p-2">
              {hasServices && (
                <div className="mb-2">
                  <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink-400">
                    {t("services", "บริการที่แนะนำ")}
                  </p>
                  <ul className="space-y-0.5">
                    {results.services.map((item) => (
                      <li key={`svc-${item.id || item.product_online_id}`}>
                        <a
                          href={`/productdetail/${item.id || item.product_online_id}`}
                          className="flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-brand-50/70"
                          onClick={() => setIsOpen(false)}
                        >
                          {item.image_snapshot || item.image || item.photo_url ? (
                            <img
                              src={item.image_snapshot || item.image || item.photo_url}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-lg object-cover"
                            />
                          ) : (
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                              <Sparkles className="h-5 w-5" />
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-1 text-sm font-medium text-ink-900">
                              {item.name || item.name_snapshot}
                            </p>
                            <p className="flex items-center gap-2 text-xs text-ink-500">
                              {item.shop_name && <span className="truncate">{item.shop_name}</span>}
                              {item.price != null && (
                                <span className="font-semibold text-brand-700">
                                  ฿{Number(item.price).toLocaleString("th-TH")}
                                </span>
                              )}
                            </p>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-ink-300" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {hasShops && (
                <div className="mb-2 border-t border-slate-100 pt-2">
                  <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink-400">
                    {t("clinics", "คลินิก")}
                  </p>
                  <ul className="space-y-0.5">
                    {results.shops.map((sh) => (
                      <li key={`shop-${sh.clinic_shop_id || sh.shop_id}`}>
                        <a
                          href={`/clinicdetail/${sh.clinic_shop_id || sh.shop_id}`}
                          className="flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-brand-50/70"
                          onClick={() => setIsOpen(false)}
                        >
                          {sh.shop_image || sh.image ? (
                            <img
                              src={sh.shop_image || sh.image}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-lg object-cover"
                            />
                          ) : (
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-ink-500">
                              <Store className="h-5 w-5" />
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-1 text-sm font-medium text-ink-900">{sh.shop_name}</p>
                            {(sh.shop_district || sh.shop_province) && (
                              <p className="text-xs text-ink-500">
                                {[sh.shop_district, sh.shop_province].filter(Boolean).join(", ")}
                              </p>
                            )}
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-ink-300" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="border-t border-slate-100 p-1">
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-brand-700 transition-colors hover:bg-brand-50"
                >
                  <span>
                    {t("search_all_results_for", "ดูผลการค้นหาทั้งหมดสำหรับ")} "{query.trim()}"
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="px-4 py-8 text-center text-sm text-ink-500">
              <p>{t("no_matching_search", "ไม่พบผลลัพธ์ที่ตรงกับคำค้นหา")}</p>
              <button
                type="button"
                onClick={handleSubmit}
                className="mt-2 text-xs font-medium text-brand-700 hover:underline"
              >
                {t("search_on_service_page", "ค้นหาในหน้าบริการทั้งหมด")}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
