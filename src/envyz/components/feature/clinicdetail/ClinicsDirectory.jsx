// ClinicsDirectory.jsx — หน้า /clinics รวมคลินิกทั้งหมด + Map Toggle + กรองจังหวัด + A–Z Jump
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { Building2, Map as MapIcon, Navigation, Search, LayoutGrid } from "lucide-react";
import api from "@/lib/api";
import { Container, Button, SelectField, cx } from "@/components/ui";
import ClinicCard from "@/components/common/Ui/clinicCard";
import InteractiveClinicMap from "@/components/common/Ui/InteractiveClinicMap";
import NoProductsFound from "@/components/common/Ui/noProductsFound";
import { catalogToClinic, getUserLocation } from "@/components/feature/service/catalogShared";

const ALPHA_BAR = ["ทั้งหมด", "A", "E", "M", "P", "S", "T", "V", "ก-ฮ"];

export default function ClinicsDirectory() {
  const { t } = useTranslation();
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [province, setProvince] = useState("");
  const [alpha, setAlpha] = useState("ทั้งหมด");
  const [showMap, setShowMap] = useState(true);
  const [locating, setLocating] = useState(false);

  const load = async (coords = null) => {
    setLoading(true);
    try {
      const d = await api.browseShops({ per_page: 100, ...(coords || {}) });
      setClinics((d?.result_data || []).map(catalogToClinic));
    } catch {
      setClinics([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const provinces = useMemo(
    () => Array.from(new Set(clinics.map((c) => c.province).filter(Boolean))).sort(),
    [clinics]
  );

  const filtered = useMemo(() => {
    const qNorm = q.trim().toLowerCase();
    return clinics.filter((c) => {
      if (qNorm && !String(c.name || "").toLowerCase().includes(qNorm) && !String(c.area || "").toLowerCase().includes(qNorm)) {
        return false;
      }
      if (province && c.province !== province) return false;
      if (alpha !== "ทั้งหมด") {
        const first = String(c.name || "").trim().charAt(0).toUpperCase();
        if (alpha === "ก-ฮ") {
          if (!/[\u0E00-\u0E7F]/.test(first)) return false;
        } else if (first !== alpha) {
          return false;
        }
      }
      return true;
    });
  }, [clinics, q, province, alpha]);

  const useMyLocation = async () => {
    setLocating(true);
    const coords = await getUserLocation();
    setLocating(false);
    if (coords) load(coords);
  };

  return (
    <Container className="py-5 sm:py-8">
      <div className="relative mb-6 overflow-hidden rounded-card bg-linear-to-r from-brand-500 to-brand-400 px-5 py-6 text-white shadow-card sm:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t("clinics_eyebrow", "รายชื่อคลินิกพาร์ทเนอร์")}
            </span>
            <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">
              {t("clinics_title", "คลินิกและศูนย์สุขภาพทั้งหมด")}
            </h1>
            <p className="mt-1 text-sm text-white/90">
              {t("clinics_sub", "ค้นหาคลินิกใกล้บ้าน พร้อมดูโปรไฟล์ แพทย์ประจำคลินิก และบริการออนไลน์")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={useMyLocation} loading={locating} className="bg-white text-brand-700 hover:bg-brand-50">
              {!locating && <Navigation className="h-4 w-4" aria-hidden="true" />}
              {t("catalog_useMyLocation", "เรียงตามใกล้ฉัน")}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowMap((v) => !v)}
              className="border-white/40 bg-white/15 text-white hover:bg-white/25"
            >
              {showMap ? <LayoutGrid className="h-4 w-4" aria-hidden="true" /> : <MapIcon className="h-4 w-4" aria-hidden="true" />}
              {showMap ? t("clinics_hideMap", "ซ่อนแผนที่") : t("clinics_showMap", "แสดงแผนที่")}
            </Button>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card mb-5 space-y-3 p-4">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("clinics_searchPlaceholder", "ค้นหาชื่อคลินิก หรือย่าน...")}
              className="h-10 w-full rounded-full border border-slate-200 bg-surface pl-9 pr-3 text-sm text-ink-900 outline-none focus:border-brand-400 focus:bg-white"
            />
          </div>

          <SelectField pill size="compact" value={province} onChange={(e) => setProvince(e.target.value)} aria-label={t("catalog_province", "จังหวัด")}>
            <option value="">{t("promo_all_provinces", "ทุกจังหวัด")}</option>
            {provinces.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </SelectField>
        </div>

        {/* A-Z Jump Bar */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 pt-2.5">
          <span className="shrink-0 text-xs font-medium text-ink-500">{t("clinics_azJump", "ค้นหาตามตัวอักษร:")}</span>
          {ALPHA_BAR.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setAlpha(ch)}
              className={cx(
                "h-7 shrink-0 rounded-full px-2.5 text-xs font-semibold transition",
                alpha === ch ? "bg-brand-500 text-white" : "bg-surface text-ink-700 hover:bg-brand-50"
              )}
            >
              {ch}
            </button>
          ))}
        </div>
      </div>

      {showMap && !loading && filtered.length > 0 && (
        <div className="mb-6">
          <InteractiveClinicMap clinics={filtered} />
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <ClinicCard key={i} loading />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <ClinicCard key={c.id} clinic={c} />
          ))}
        </div>
      ) : (
        <NoProductsFound
          icon={Building2}
          title={t("clinics_empty", "ไม่พบคลินิกที่ตรงกับเงื่อนไข")}
          actionLabel={t("catalog_clearAll", "ล้างทั้งหมด")}
          Refresh={() => {
            setQ("");
            setProvince("");
            setAlpha("ทั้งหมด");
          }}
        />
      )}
    </Container>
  );
}
