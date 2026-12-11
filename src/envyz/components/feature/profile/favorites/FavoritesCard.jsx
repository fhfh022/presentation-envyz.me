// FavoritesCard.jsx — การ์ดรายการโปรด (บริการ/คลินิก) — ข้อมูลจริงจาก GET /favorites · redesign 2026-10-12
import React, { useState } from "react";
import { MapPin, Heart, Store } from "lucide-react";
import "@/i18n/config";
import { useTranslation } from "react-i18next";
import { Badge, Price } from "@/components/ui";

const FavoritesCard = ({ imageUrl, title, subtitle, location, price, typeLabel, href, onRemove, showPrice = true }) => {
  const { t } = useTranslation();
  const [removing, setRemoving] = useState(false);

  const handleRemove = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onRemove || removing) return;
    setRemoving(true);
    try {
      await onRemove();
    } finally {
      setRemoving(false);
    }
  };

  return (
    <a href={href} className="card card-hover group flex flex-col overflow-hidden">
      <div className="relative aspect-4/3 overflow-hidden bg-slate-100">
        {imageUrl ? (
          <img src={imageUrl} alt={title || ""} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Store className="h-10 w-10 text-ink-300" aria-hidden="true" />
          </div>
        )}
        <button
          type="button"
          onClick={handleRemove}
          disabled={removing}
          aria-label={t("fav_remove", "นำออกจากรายการโปรด")}
          title={t("fav_remove", "นำออกจากรายการโปรด")}
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-sm transition-colors hover:bg-white disabled:opacity-60 sm:right-3 sm:top-3 sm:h-10 sm:w-10"
        >
          <Heart className="h-4 w-4 fill-coral-500 text-coral-500 sm:h-5 sm:w-5" aria-hidden="true" />
        </button>
        {typeLabel && (
          <span className="absolute left-2 top-2 sm:left-3 sm:top-3">
            <Badge tone="brand" className="bg-white/95">
              {typeLabel}
            </Badge>
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-0.5 p-2.5 sm:gap-1 sm:p-4">
        <h2 className="line-clamp-2 text-sm font-semibold text-ink-900 transition-colors group-hover:text-brand-700 sm:text-base">{title}</h2>
        {subtitle && <p className="truncate text-xs text-ink-500 sm:text-sm">{subtitle}</p>}
        {location && (
          <p className="flex items-center gap-1 text-xs text-ink-500 sm:text-sm">
            <MapPin className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="truncate">{location}</span>
          </p>
        )}
        {showPrice && price != null && (
          <div className="mt-auto pt-1.5 sm:pt-2">
            <Price value={price} className="text-base sm:text-lg" />
          </div>
        )}
      </div>
    </a>
  );
};

export default FavoritesCard;
