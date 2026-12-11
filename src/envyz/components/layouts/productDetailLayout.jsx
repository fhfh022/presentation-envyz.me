import React from "react";

// โครงหน้ารายละเอียดบริการ — h1 (ชื่อบริการ) อยู่ใน ProductDetail
function ProductDetailLayout({ children }) {
  return <div className="container-page py-4 pb-28 sm:py-8 lg:pb-12">{children}</div>;
}

export default ProductDetailLayout;
