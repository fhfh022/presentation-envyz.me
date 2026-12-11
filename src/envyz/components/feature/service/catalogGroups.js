// catalogGroups.js — รวมหมวดหมู่บริการ "คงที่" (types/group.js) กับข้อมูลจริงจาก GET /envyz/groups
// กติกา: ไทล์คงที่แสดงเสมอ — API ใช้เติมจำนวนบริการ + ชื่อภาษาไทยจริง (เฉพาะเมื่อมีอักษรไทย)
// กลุ่มที่ API มีแต่รายการคงที่ไม่มี ต่อท้ายเป็น kind "other" พร้อมไอคอนกลาง (2026-10-12)
import { useMemo } from "react";
import { HealthServices, BeautyServices, groupDecor } from "@/types/group";
import { useCatalogRefs } from "@/components/feature/service/catalogShared";

const HAS_THAI = /[฀-๿]/;

export function buildServiceGroups(apiGroups = [], lang = "th") {
  const en = lang?.startsWith("en");
  const byId = new Map((apiGroups || []).map((g) => [Number(g.group_id), g]));
  const make = (g, kind) => {
    const real = byId.get(g.id);
    const nameTh = real?.group_name && HAS_THAI.test(real.group_name) ? real.group_name : g.pdog_name;
    const nameEn = g.pdog_name_en || real?.group_name_en || nameTh;
    return {
      id: g.id,
      kind,
      nameTh,
      nameEn,
      name: en ? nameEn : nameTh,
      image: g.image,
      count: real?.service_count || 0,
    };
  };
  const known = new Set([...HealthServices, ...BeautyServices].map((g) => g.id));
  const others = (apiGroups || [])
    .filter((g) => !known.has(Number(g.group_id)))
    .map((g) => {
      const nameTh = g.group_name || g.group_name_en || "";
      const nameEn = g.group_name_en || nameTh;
      return {
        id: Number(g.group_id),
        kind: "other",
        nameTh,
        nameEn,
        name: en ? nameEn : nameTh,
        image: groupDecor(g.group_id).image,
        count: g.service_count || 0,
      };
    })
    .filter((g) => g.name);
  return {
    health: HealthServices.map((g) => make(g, "health")),
    beauty: BeautyServices.map((g) => make(g, "beauty")),
    other: others,
  };
}

// คืน {health, beauty, other, all, loading} — health/beauty ไม่มีวันว่าง
export function useServiceGroups(lang) {
  const { groups, loading } = useCatalogRefs();
  return useMemo(() => {
    const s = buildServiceGroups(groups, lang);
    return { ...s, all: [...s.health, ...s.beauty, ...s.other], loading };
  }, [groups, lang, loading]);
}

// ลิงก์ของไทล์ตามประเภท — สุขภาพ → /health · ความงาม → /wellness · อื่น ๆ → /service
export function groupHref(tile) {
  const base = tile.kind === "health" ? "/health" : tile.kind === "beauty" ? "/wellness" : "/service";
  return `${base}?group=${tile.id}`;
}
