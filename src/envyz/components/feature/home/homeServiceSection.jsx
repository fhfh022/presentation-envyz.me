import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import { Container, Section, SectionHeader, Button } from "@/components/ui";
import ProductCard from "@/components/common/Ui/productCard";
import { ProductListSkeleton } from "@/components/common/Ui/productCardSkeleton";

const GRID = "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4";

// ส่วนแสดงบริการบนหน้าแรก (หัวข้อ + ปุ่มดูทั้งหมด + กริดการ์ด) — load() คืน Promise<service[]>
// (รูปทรง catalogToService) · ไม่มีข้อมูล: hideWhenEmpty = ซ่อนทั้งส่วน · ไม่งั้นแสดง emptyState (ถ้าส่งมา)
const HomeServiceSection = ({ eyebrow, title, subtitle, viewAllHref, load, deps = [], hideWhenEmpty = false, emptyState, limit = 8, className }) => {
  const { t } = useTranslation();
  const [state, setState] = useState({ items: [], loading: true });

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    load()
      .then((items) => alive && setState({ items: (items || []).slice(0, limit), loading: false }))
      .catch(() => alive && setState({ items: [], loading: false }));
    return () => {
      alive = false;
    };
  }, deps);

  const empty = !state.loading && state.items.length === 0;
  if (empty && (hideWhenEmpty || !emptyState)) return null;

  return (
    <Section className={className}>
      <Container>
        <SectionHeader
          eyebrow={eyebrow}
          title={title}
          subtitle={subtitle}
          action={
            viewAllHref && !empty ? (
              <Button href={viewAllHref} variant="secondary" size="sm">
                {t("home_viewAll", "ดูทั้งหมด")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : null
          }
        />
        {state.loading ? (
          <ProductListSkeleton count={4} className={GRID} />
        ) : empty ? (
          emptyState
        ) : (
          <div className={GRID}>
            {state.items.map((service) => (
              <ProductCard key={service.id} service={service} />
            ))}
          </div>
        )}
      </Container>
    </Section>
  );
};

export default HomeServiceSection;
