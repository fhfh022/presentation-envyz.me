// recommendedServices.jsx — บริการแนะนำเฉพาะบุคคล (2026-10-12)
// GET /envyz/recommendations (ทั่วไป) หรือ /profile/recommendations (ล็อกอิน — รวมความสนใจที่ server เก็บไว้)
// ส่งความสนใจในเครื่อง (interestQuery) + ตำแหน่ง (GPS ที่อนุญาตแล้ว / จังหวัดที่เลือก) ทุกครั้ง
// ปิดการแนะนำในหน้า บัญชี → ความปลอดภัย = ใช้แค่ตำแหน่ง (เรียก API แบบทั่วไปเสมอ)
// variant "home" = ส่วนเต็มหน้าแรก + แถบตำแหน่ง · "detail" = แถบในหน้ารายละเอียด (ส่ง context = product_online_id)
// ไม่มีรายการ → ซ่อนทั้งส่วน (เรียก onEmpty ให้หน้าที่ใช้แสดงอย่างอื่นแทนได้)
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigation, MapPin, Sparkles, ArrowRight } from "lucide-react";
import api from "@/lib/api";
import { isLoggedIn } from "@/lib/auth";
import { interestQuery, isRecoEnabled } from "@/lib/interests";
import { getGrantedCoords, askCoords, getSavedProvince, setSavedProvince, clearCachedCoords } from "@/lib/location";
import { Container, Section, SectionHeader, Button, Badge, SelectField, cx } from "@/components/ui";
import ProductCard from "@/components/common/Ui/productCard";
import { ProductCardSkeleton } from "@/components/common/Ui/productCardSkeleton";
import { CAROUSEL_LIST, CAROUSEL_PRODUCT_ITEM, useCarouselScroll, CarouselArrows } from "@/components/common/Ui/carouselControls";
import { catalogToService, useCatalogRefs } from "@/components/feature/service/catalogShared";

const LIST = CAROUSEL_LIST;
const ITEM = CAROUSEL_PRODUCT_ITEM;

function ReasonChip({ item }) {
  const { t, i18n } = useTranslation();
  const en = i18n.language?.startsWith("en");
  const label = (en && item.reason_label_en) || item.reason_label || "";
  let text = "";
  let tone = "brand";
  switch (item.reason_type) {
    case "interest":
      text = label ? t("reco_reasonInterest", "เพราะคุณสนใจ{{label}}", { label }) : t("reco_reasonInterestGeneric", "ตรงกับที่คุณสนใจ");
      break;
    case "similar":
      text = t("reco_reasonSimilar", "คล้ายกับที่คุณดูอยู่");
      tone = "blue";
      break;
    case "nearby":
      text =
        typeof item.distance_km === "number"
          ? t("reco_reasonDistance", "ห่าง {{km}} กม.", { km: item.distance_km.toFixed(1) })
          : t("reco_reasonNearby", "ใกล้คุณ");
      tone = "green";
      break;
    default:
      text = t("reco_reasonPopular", "ยอดนิยม");
      tone = "amber";
  }
  return (
    <div className="mb-1.5 flex h-6 min-w-0 items-center">
      <Badge tone={tone} className="max-w-full truncate">
        <span className="truncate">{text}</span>
      </Badge>
    </div>
  );
}

function LocationBar({ source, province, provinces, onUseMyLocation, onProvince, locating }) {
  const { t } = useTranslation();
  const label =
    source === "gps"
      ? t("reco_locGps", "ใกล้ตำแหน่งของคุณ")
      : source === "ip"
        ? t("reco_locIp", "ใกล้ตำแหน่งโดยประมาณของคุณ")
        : source === "province" && province
          ? t("reco_locProvince", "จังหวัด{{province}}", { province })
          : t("reco_locAll", "ทั้งหมด");
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
      <span className="inline-flex items-center gap-1.5 text-ink-700">
        <MapPin className="h-4 w-4 text-brand-500" aria-hidden="true" />
        {label}
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {source !== "gps" && (
          <Button variant="outline" size="sm" onClick={onUseMyLocation} loading={locating}>
            {!locating && <Navigation className="h-4 w-4" aria-hidden="true" />}
            {t("catalog_useMyLocation", "ใช้ตำแหน่งของฉัน")}
          </Button>
        )}
        <label className="sr-only" htmlFor="reco-province">
          {t("reco_pickProvince", "เลือกจังหวัด")}
        </label>
        <SelectField
          id="reco-province"
          pill
          size="sm"
          className="max-w-48 truncate"
          value={source === "province" ? province : ""}
          onChange={(e) => onProvince(e.target.value)}
        >
          <option value="">{t("reco_pickProvince", "เลือกจังหวัด")}</option>
          {provinces.map((p) => (
            <option key={p.province} value={p.province}>
              {p.province}
            </option>
          ))}
        </SelectField>
      </div>
    </div>
  );
}

export default function RecommendedServices({ variant = "home", context, limit = 8, title, onEmpty }) {
  const { t } = useTranslation();
  const isHome = variant === "home";
  const { provinces } = useCatalogRefs();
  const [loc, setLoc] = useState(null); // {coords, province} — null = ยังหาไม่เสร็จ
  const [state, setState] = useState({ items: [], loading: true, personalized: false, source: "none", province: "" });
  const [locating, setLocating] = useState(false);
  const [rev, setRev] = useState(0);
  const listRef = useRef(null);

  // ตำแหน่งตั้งต้น: จังหวัดที่เคยเลือก > GPS ที่อนุญาตไว้แล้ว (ไม่เด้งถาม)
  useEffect(() => {
    let alive = true;
    const province = getSavedProvince();
    if (province) setLoc({ coords: null, province });
    else getGrantedCoords().then((coords) => alive && setLoc({ coords, province: "" }));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const bump = () => setRev((n) => n + 1);
    window.addEventListener("envyz:reco", bump);
    window.addEventListener("envyz:auth", bump);
    return () => {
      window.removeEventListener("envyz:reco", bump);
      window.removeEventListener("envyz:auth", bump);
    };
  }, []);

  useEffect(() => {
    if (!loc) return;
    let alive = true;
    const enabled = isRecoEnabled();
    const params = {
      limit,
      context: context || undefined,
      ...(loc.coords ? { lat: loc.coords.lat, lng: loc.coords.lng } : {}),
      ...(!loc.coords && loc.province ? { province: loc.province } : {}),
      ...(enabled ? interestQuery() : {}),
    };
    setState((s) => ({ ...s, loading: true }));
    const call =
      enabled && isLoggedIn()
        ? api.getMyRecommendations(params).catch(() => api.getRecommendations(params))
        : api.getRecommendations(params);
    call
      .then((data) => {
        if (!alive) return;
        const items = (data?.items || []).slice(0, limit);
        setState({
          items,
          loading: false,
          personalized: !!data?.personalized,
          source: data?.location_source || "none",
          province: data?.province || "",
        });
      })
      .catch(() => alive && setState((s) => ({ ...s, items: [], loading: false })));
    return () => {
      alive = false;
    };
  }, [loc, context, limit, rev]);

  const empty = !state.loading && state.items.length === 0;
  useEffect(() => {
    if (empty) onEmpty?.();
  }, [empty]);

  const useMyLocation = useCallback(async () => {
    setLocating(true);
    const coords = await askCoords();
    setLocating(false);
    if (coords) {
      setSavedProvince("");
      setLoc({ coords, province: "" });
    }
  }, []);

  const pickProvince = useCallback((province) => {
    setSavedProvince(province);
    clearCachedCoords();
    setLoc({ coords: null, province });
  }, []);

  const { canPrev, canNext, scrollBy } = useCarouselScroll(listRef, `${state.loading}-${state.items.length}`);

  if (empty) return null;

  const heading =
    title || (state.personalized || state.loading ? t("reco_title", "แนะนำสำหรับคุณ") : t("reco_titlePopular", "บริการยอดนิยมใกล้คุณ"));

  const list = (
    <ul ref={listRef} className={LIST} aria-busy={state.loading}>
      {state.loading
        ? Array.from({ length: Math.min(limit, 4) }).map((_, i) => (
            <li key={i} className={ITEM}>
              <div className="mb-1.5 h-6" />
              <ProductCardSkeleton />
            </li>
          ))
        : state.items.map((item) => (
            <li key={item.id} className={cx(ITEM, "flex flex-col")}>
              <ReasonChip item={item} />
              <div className="flex-1">
                <ProductCard service={catalogToService(item)} />
              </div>
            </li>
          ))}
    </ul>
  );

  if (!isHome) {
    return (
      <section className="mt-12">
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="flex items-center gap-2 text-xl font-semibold text-ink-900 sm:text-2xl">
            <Sparkles className="h-5 w-5 text-brand-500" aria-hidden="true" />
            {heading}
          </h2>
          <CarouselArrows
            className="hidden sm:inline-flex"
            canPrev={canPrev}
            canNext={canNext}
            onPrev={() => scrollBy(-1)}
            onNext={() => scrollBy(1)}
          />
        </div>
        {list}
      </section>
    );
  }

  return (
    <Section className="border-y border-slate-100 bg-white">
      <Container>
        <SectionHeader
          eyebrow={t("reco_eyebrow", "คัดมาให้คุณ")}
          title={heading}
          subtitle={
            state.personalized
              ? t("reco_subtitle", "จากบริการที่คุณดู ชอบ และจอง พร้อมคลินิกใกล้คุณ")
              : t("reco_subtitlePopular", "บริการที่ได้รับความนิยมและรีวิวดีในพื้นที่ของคุณ")
          }
          action={
            <div className="flex items-center gap-2">
              <CarouselArrows
                className="hidden lg:inline-flex"
                canPrev={canPrev}
                canNext={canNext}
                onPrev={() => scrollBy(-1)}
                onNext={() => scrollBy(1)}
              />
              <Button href="/service" variant="secondary" size="sm">
                {t("home_viewAll", "ดูทั้งหมด")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          }
        />
        <LocationBar
          source={state.source}
          province={state.province || loc?.province || ""}
          provinces={provinces}
          onUseMyLocation={useMyLocation}
          onProvince={pickProvince}
          locating={locating}
        />
        {list}
      </Container>
    </Section>
  );
}
