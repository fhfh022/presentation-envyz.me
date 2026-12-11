import React from "react";
import "@/i18n/config";
import Herobar from "@/components/feature/home/Herobar";
import SmartRebookBanner from "@/components/feature/home/SmartRebookBanner";
import HealthBlog from "@/components/feature/home/healthBlog";
import PartnerClinicStrip from "@/components/feature/home/PartnerClinicStrip";
import Promotion from "@/components/feature/home/Promotion";
import ConcernQuizSection from "@/components/feature/home/ConcernQuizSection";
import Service from "@/components/feature/home/service";
import ApsxTrustBanner from "@/components/feature/home/ApsxTrustBanner";
import HowItWorks from "@/components/feature/home/howItWorks";
import NearbyClinics from "@/components/feature/home/nearbyClinics";
import CustomerReviews from "@/components/feature/home/customerReviews";
import ForClinics from "@/components/feature/home/forClinics";
import AppDownload from "@/components/feature/home/appDownload";
import RecommendedServices from "@/components/feature/recommend/recommendedServices";

export default function Home() {
  return (
    <>
      <Herobar />
      <SmartRebookBanner />
      <HealthBlog />
      <PartnerClinicStrip />
      <RecommendedServices variant="home" limit={12} />
      <Promotion />
      <ConcernQuizSection />
      <Service />
      <ApsxTrustBanner />
      <HowItWorks />
      <NearbyClinics />
      <CustomerReviews />
      <AppDownload />
      <ForClinics />
    </>
  );
}
