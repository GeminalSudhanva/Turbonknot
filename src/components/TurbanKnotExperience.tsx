"use client";

import { useState } from "react";
import {
  RentalPackage,
  suggestPackageForCount,
} from "@/lib/catalog";
import { Navbar } from "./Navbar";
import { HeroSection } from "./HeroSection";
import { CollectionSelector } from "./CollectionSelector";
import { PackagesSection } from "./PackagesSection";
import { PaymentTimeline } from "./PaymentTimeline";
import { BookingSection } from "./BookingSection";
import { FutureVisionFooter } from "./FutureVisionFooter";

export function TurbanKnotExperience() {
  const [orangeQty, setOrangeQty] = useState<number>(25);
  const [pinkQty, setPinkQty] = useState<number>(25);
  const [selectedPackageId, setSelectedPackageId] = useState<string>("mini-baraat");
  const [bookingTab, setBookingTab] = useState<"website" | "google-form">(
    "website"
  );

  const scrollToBook = () => {
    const el = document.getElementById("book");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleSplitChange = (orange: number, pink: number) => {
    setOrangeQty(orange);
    setPinkQty(pink);
    const total = orange + pink;
    if (total > 0) {
      setSelectedPackageId(suggestPackageForCount(total).id);
    }
  };

  const handleSelectPackage = (pkg: RentalPackage) => {
    setSelectedPackageId(pkg.id);
    setOrangeQty(pkg.defaultOrange);
    setPinkQty(pkg.defaultPink);
    setBookingTab("website");
    scrollToBook();
  };

  const handleOpenGoogleFormTab = () => {
    setBookingTab("google-form");
    scrollToBook();
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#231F20]">
      <Navbar />
      <main>
        <HeroSection onOpenGoogleFormTab={handleOpenGoogleFormTab} />
        <CollectionSelector
          orangeQty={orangeQty}
          pinkQty={pinkQty}
          onChangeSplit={handleSplitChange}
          onApplyToBooking={() => {
            setBookingTab("website");
            scrollToBook();
          }}
        />
        <PackagesSection
          selectedPackageId={selectedPackageId}
          onSelectPackage={handleSelectPackage}
        />
        <PaymentTimeline />
        <BookingSection
          activeTab={bookingTab}
          onTabChange={setBookingTab}
          selectedPackageId={selectedPackageId}
          onPackageChange={setSelectedPackageId}
          orangeQty={orangeQty}
          pinkQty={pinkQty}
          onSplitChange={handleSplitChange}
        />
      </main>
      <FutureVisionFooter />
    </div>
  );
}
