// เลือกคลินิกที่ดูข้อมูลอยู่ (คอร์ส/แต้ม/ผลแล็บ/บิล เป็นข้อมูลต่อคลินิก) — envyz/api · 2026-10-12
// รายชื่อจาก useClinicStore (GET /profile/clinics) รูปทรง {shop_id, shop_name, point, coin}
// เลือกแล้ว: setSelectClinic (หน้าอื่นอ่านจาก store) + เรียก onChange(clinic) ถ้าส่งมา — ไม่ต้องขอ token ใหม่/รีโหลดหน้า
import React, { useState, useEffect } from "react";
import { ChevronDown, CircleCheckBig, X, Sparkles, Store, Coins, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { useClinicStore } from "@/store/clinicStore";
import { hasValidToken } from "@/components/common/Header/useAuthState";
import { formatNumber } from "@/lib/format";
import { loginUrl } from "@/lib/auth";

const fmt = (n) => formatNumber(n);

const ClinicDropdown = ({ onChange }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  const clinicItems = useClinicStore((s) => s.clinicItems);
  const clinic = useClinicStore((s) => s.selectClinic);
  const isLoading = useClinicStore((s) => s.isLoading);
  const loaded = useClinicStore((s) => s.loaded);
  const error = useClinicStore((s) => s.error);
  const fetchClinics = useClinicStore((s) => s.fetchClinics);
  const setSelectClinic = useClinicStore((s) => s.setSelectClinic);

  // guest ไม่ยิง API · ล็อกอิน/ออกจากแท็บนี้หรือแท็บอื่น → โหลดรายชื่อใหม่
  useEffect(() => {
    const refresh = (force) => {
      const ok = hasValidToken();
      setLoggedIn(ok);
      fetchClinics(force);
    };
    refresh(false);
    const onAuth = () => refresh(true);
    window.addEventListener("envyz:auth", onAuth);
    return () => window.removeEventListener("envyz:auth", onAuth);
  }, [fetchClinics]);

  useEffect(() => {
    if (!isOpen) return;
    const scrollY = window.scrollY;
    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";
    return () => {
      document.body.style.overflow = "";
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.width = "";
      window.scrollTo(0, scrollY);
    };
  }, [isOpen]);

  const handleSelect = (selected) => {
    setSelectClinic(selected);
    if (typeof onChange === "function") onChange(selected);
    setIsOpen(false);
  };

  const noClinic = loaded && !isLoading && clinicItems.length === 0;

  const emptyMessage = () => {
    if (!loggedIn) return t("auth_clinic_login_required");
    if (error) return error;
    return t("auth_clinic_none");
  };

  return (
    <div className="w-full mx-auto">
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full relative overflow-hidden bg-white/5 backdrop-blur-xl rounded-lg p-4 text-left shadow-xl shadow-indigo-500/10 hover:shadow-2xl hover:shadow-indigo-500/20 border border-indigo-200/50 hover:border-indigo-200/50 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100/50 transition-all duration-300 ease-out group"
        >
          <div className="absolute inset-0 bg-linear-to-br from-indigo-50/50 via-purple-50/30 to-pink-50/50 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
          <div className="absolute -top-2 -right-2 w-12 h-12 bg-linear-to-br from-indigo-200/30 to-purple-200/30 rounded-full animate-pulse blur-xs"></div>

          <div className="flex items-center justify-between relative z-10">
            {clinic ? (
              <div className="flex items-center space-x-4 flex-1 min-w-0">
                <div className="w-12 h-12 bg-linear-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg shrink-0">
                  <Store className="w-6 h-6 text-white drop-shadow-xs" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-gray-800 flex items-center space-x-2">
                    <span className="truncate">{clinic.shop_name}</span>
                    <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse shrink-0" />
                  </div>
                  <div className="flex items-center gap-3 text-xs text-gray-600 mt-1">
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-400" />
                      {t("auth_clinic_points")} {fmt(clinic.point)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5 text-teal-500" />
                      {t("auth_clinic_coins")} {fmt(clinic.coin)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center space-x-4 min-w-0">
                <div className="w-12 h-12 bg-linear-to-br from-gray-100 to-gray-200 rounded-xl flex items-center justify-center shadow-inner shrink-0">
                  <Store className="w-6 h-6 text-gray-500" />
                </div>
                <p className="text-gray-700 font-medium text-sm">
                  {isLoading ? t("auth_please_wait") : noClinic ? emptyMessage() : t("auth_clinic_select")}
                </p>
              </div>
            )}

            <div className="shrink-0 ml-2">
              <ChevronDown
                className={`w-6 h-6 text-gray-500 transition-all duration-300 ${
                  isOpen ? "rotate-180 text-indigo-500" : "group-hover:text-indigo-400"
                }`}
              />
            </div>
          </div>
        </button>

        {isOpen && (
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4"
            onClick={() => setIsOpen(false)}
          >
            <div
              className="relative w-[95vw] md:w-[75vw] lg:w-[65vw] max-h-[90vh] bg-white/50 backdrop-blur-2xl rounded-xl shadow-2xl border border-white/20 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative p-4 bg-teal-500 backdrop-blur-xl overflow-hidden">
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-white/20 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-lg">
                      <Store className="w-7 h-7 text-white drop-shadow-xs" />
                    </div>
                    <div>
                      <h2 className="text-white text-xl font-medium tracking-wide drop-shadow-lg">
                        {clinic ? t("auth_clinic_change") : t("auth_clinic_select")}
                      </h2>
                      <p className="text-white/80 text-sm font-medium">{t("auth_clinic_select_hint")}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="text-white/80 hover:text-white hover:bg-white/5 p-2 rounded-full transition-all duration-300"
                    aria-label={t("Close", "ปิด")}
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>

              <div className="relative overflow-y-auto h-[65vh] bg-white">
                <div className="sticky top-0 z-10 p-2 bg-white shadow-md">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-muted">
                      <Sparkles className="w-5 h-5 text-yellow-400 animate-pulse" />
                      <span className="font-medium">{t("auth_clinic_all")}</span>
                      <span className="px-3 text-sm">{clinicItems?.length || 0}</span>
                    </div>
                    {clinic && (
                      <div className="text-sm text-gray-600 flex items-center space-x-2 min-w-0">
                        <CircleCheckBig className="w-4 h-4 text-green-500 shrink-0" />
                        <span className="truncate">{clinic.shop_name}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 pb-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 mt-2">
                  {isLoading ? (
                    Array.from({ length: 6 }).map((_, index) => (
                      <div key={index} className="p-4 bg-gray-100 rounded-lg animate-pulse">
                        <div className="h-4 bg-gray-200 rounded-sm mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded-sm w-2/3"></div>
                      </div>
                    ))
                  ) : clinicItems.length > 0 ? (
                    clinicItems.map((c) => {
                      const selected = clinic && clinic.shop_id === c.shop_id;
                      return (
                        <button
                          type="button"
                          key={c.shop_id}
                          onClick={() => handleSelect(c)}
                          className={`relative w-full text-left p-4 rounded-lg border transition-all hover:shadow-md ${
                            selected ? "border-teal-400 bg-teal-50" : "border-gray-200 bg-white"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-linear-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-xl flex items-center justify-center shrink-0">
                              <Store className="w-5 h-5 text-white" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-gray-800 truncate">{c.shop_name}</p>
                              <p className="text-xs text-gray-500 mt-1">
                                {t("auth_clinic_points")} {fmt(c.point)} · {t("auth_clinic_coins")} {fmt(c.coin)}
                              </p>
                            </div>
                            {selected && (
                              <CircleCheckBig strokeWidth={2.5} className="text-teal-500 w-6 h-6 shrink-0" />
                            )}
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <div className="col-span-full flex flex-col items-center justify-center py-16 text-gray-600">
                      <div className="w-24 h-24 bg-gray-50 rounded-3xl flex items-center justify-center shadow-sm mb-6">
                        <Store className="w-12 h-12 text-gray-400" />
                      </div>
                      <p className="text-center max-w-md leading-relaxed mb-4">{emptyMessage()}</p>
                      {loggedIn ? (
                        <a
                          href="/profile/account?tab=kyc"
                          className="py-2 px-6 bg-teal-500 text-white rounded-lg hover:bg-teal-600"
                        >
                          {t("auth_clinic_verify_citizen")}
                        </a>
                      ) : (
                        <a
                          href={loginUrl(typeof window !== "undefined" ? window.location.pathname : "/")}
                          className="py-2 px-6 bg-teal-500 text-white rounded-lg hover:bg-teal-600"
                        >
                          {t("Log In")}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClinicDropdown;
