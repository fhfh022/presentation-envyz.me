import React from "react";
import ClinicServiceGrid from "./clinicServiceGrid";

// แท็บ "บริการทั้งหมด" ของคลินิก
const AllProducts = ({ slug }) => <ClinicServiceGrid slug={slug} mode="all" />;

export default AllProducts;
