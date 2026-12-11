import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigation } from "lucide-react";
import api from "@/lib/api";
import { Container, Section, SectionHeader, Button } from "@/components/ui";
import ClinicCard from "@/components/common/Ui/clinicCard";
import { CAROUSEL_LIST, CAROUSEL_CLINIC_ITEM, useCarouselScroll, CarouselArrows } from "@/components/common/Ui/carouselControls";
import { catalogToClinic, getUserLocation } from "@/components/feature/service/catalogShared";

// คลินิกบน envyz (GET /envyz/shops) — ถ้าผู้ใช้กดอนุญาตตำแหน่ง ส่ง lat/lng ให้ API เรียงตามระยะทาง
// ยังไม่มีคลินิกเลย → ซ่อนทั้งส่วน (anchor #clinics ยังอยู่ให้ปุ่ม "ค้นหาคลินิก" ในส่วนหัว)
const NearbyClinics = () => {
  const { t } = useTranslation();
  const [state, setState] = useState({ items: [], loading: true, located: false });
  const [locating, setLocating] = useState(false);
  const listRef = useRef(null);

  const load = async (coords) => {
    setState((s) => ({ ...s, loading: true }));
    try {
      const data = await api.browseShops({ per_page: 12, ...(coords || {}) });
      setState({ items: (data?.result_data || []).map(catalogToClinic), loading: false, located: !!coords });
    } catch {
      setState({ items: [], loading: false, located: !!coords });
    }
  };

  useEffect(() => {
    load(null);
    // ขอตำแหน่งเฉพาะเมื่อเบราว์เซอร์อนุญาตไว้แล้ว — ไม่เด้งถามตอนเปิดหน้า
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((p) => {
        if (p.state === "granted") getUserLocation().then((c) => c && load(c));
      })
      .catch(() => {});
  }, []);

  const useMyLocation = async () => {
    setLocating(true);
    const c = await getUserLocation();
    setLocating(false);
    if (c) load(c);
  };

  const empty = !state.loading && state.items.length === 0;
  const isSingle = !state.loading && state.items.length === 1;
  const { canPrev, canNext, scrollBy } = useCarouselScroll(listRef, `${state.loading}-${state.items.length}`);

  return (
    <div id="clinics" className="scroll-mt-24">
      {!empty && (
        <Section className="border-y border-slate-200/70 bg-white">
          <Container>
            <SectionHeader
              eyebrow={t("home_clinicsEyebrow", "คลินิกที่เข้าร่วม")}
              title={state.located ? t("catalog_nearbyClinics", "คลินิกใกล้คุณ") : t("catalog_clinics", "คลินิกบน envyz.me")}
              subtitle={t("catalog_clinicsSub", "คลินิกที่เปิดให้จองบริการออนไลน์")}
              action={
                <div className="flex items-center gap-2">
                  {!isSingle ? (
                    <CarouselArrows
                      className="hidden lg:inline-flex"
                      canPrev={canPrev}
                      canNext={canNext}
                      onPrev={() => scrollBy(-1)}
                      onNext={() => scrollBy(1)}
                    />
                  ) : null}
                  {!state.located && (
                    <Button variant="outline" size="sm" onClick={useMyLocation} loading={locating}>
                      {!locating && <Navigation className="h-4 w-4" aria-hidden="true" />}
                      {t("catalog_useMyLocation", "ใช้ตำแหน่งของฉัน")}
                    </Button>
                  )}
                </div>
              }
            />
            <ul
              ref={listRef}
              className={isSingle ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" : CAROUSEL_LIST}
            >
              {state.loading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <li key={i} className={CAROUSEL_CLINIC_ITEM}>
                      <ClinicCard loading />
                    </li>
                  ))
                : state.items.map((c) => (
                    <li key={c.id} className={isSingle ? "" : CAROUSEL_CLINIC_ITEM}>
                      <ClinicCard clinic={c} />
                    </li>
                  ))}
            </ul>
          </Container>
        </Section>
      )}
    </div>
  );
};

export default NearbyClinics;
