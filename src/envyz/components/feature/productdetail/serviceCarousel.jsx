import React, { useRef } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "@/components/common/Ui/productCard";

// แถบเลื่อนการ์ดบริการแนวนอน (เลื่อนด้วยนิ้ว/ทัชแพด หรือปุ่มลูกศรบนจอใหญ่) — services = catalogToService[]
const ServiceCarousel = ({ services = [], title, description }) => {
  const { t } = useTranslation();
  const ref = useRef(null);
  const scrollBy = (dir) => ref.current?.scrollBy({ left: dir * (ref.current.clientWidth * 0.8), behavior: "smooth" });
  if (!services.length) return null;

  const arrow =
    "flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink-700 shadow-card ring-1 ring-slate-100 transition hover:text-brand-700";

  return (
    <section className="mt-12">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          {title && <h2 className="text-xl font-semibold text-ink-900 sm:text-2xl">{title}</h2>}
          {description && <p className="mt-1 text-sm text-ink-500">{description}</p>}
        </div>
        <div className="hidden gap-2 sm:flex">
          <button type="button" onClick={() => scrollBy(-1)} aria-label={t("catalog_scrollLeft", "เลื่อนไปทางซ้าย")} className={arrow}>
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => scrollBy(1)} aria-label={t("catalog_scrollRight", "เลื่อนไปทางขวา")} className={arrow}>
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
      <ul ref={ref} className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 no-scrollbar sm:mx-0 sm:gap-4 sm:px-0">
        {services.map((service) => (
          <li key={service.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23.5%]">
            <ProductCard service={service} />
          </li>
        ))}
      </ul>
    </section>
  );
};

export default ServiceCarousel;
