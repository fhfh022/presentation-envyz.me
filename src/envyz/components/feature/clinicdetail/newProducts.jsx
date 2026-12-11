import React from "react";
import ClinicServiceGrid from "./clinicServiceGrid";

// แท็บ "มาใหม่" ของคลินิก — 20 รายการล่าสุด
const NewProducts = ({ slug }) => <ClinicServiceGrid slug={slug} mode="new" />;

export default NewProducts;
