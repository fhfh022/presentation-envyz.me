// โครงโหลด (skeleton) ของการ์ดบริการ / รายการ / หน้ารายละเอียด — รูปทรงเดียวกับ ProductCard ใหม่ (2026-10-12)
import React from "react";
import { Skeleton, cx } from "@/components/ui";

export const PRODUCT_GRID = "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4";

export const ProductCardSkeleton = () => (
  <div className="card overflow-hidden" aria-hidden="true">
    <Skeleton className="aspect-4/3 w-full rounded-none" />
    <div className="space-y-2 p-3 sm:p-4">
      <Skeleton className="h-3 w-1/2" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-5 w-1/3" />
      <Skeleton className="mt-2 h-10 w-full rounded-full" />
    </div>
  </div>
);

export const ProductListSkeleton = ({ count = 8, className }) => (
  <div className={cx(className || PRODUCT_GRID)}>
    {Array.from({ length: count }).map((_, i) => (
      <ProductCardSkeleton key={i} />
    ))}
  </div>
);

export const ProductDetailSkeleton = () => (
  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8" aria-hidden="true">
    <div className="space-y-4">
      <Skeleton className="aspect-4/3 w-full rounded-card" />
      <div className="flex gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-16 rounded-2xl" />
        ))}
      </div>
      <div className="card space-y-3 p-5">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    </div>
    <div className="card h-fit space-y-4 p-5">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-7 w-full" />
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-12 w-full rounded-full" />
      <Skeleton className="h-12 w-full rounded-full" />
    </div>
  </div>
);
