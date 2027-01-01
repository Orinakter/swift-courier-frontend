import { Loader2 } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import TrackShipmentContent from "@/components/layout/public/Track/TrackShipmentContent";

export const metadata: Metadata = {
  title: "Track a Shipment | SwiftCourier",
  description:
    "Track your SwiftCourier parcel in real time using your shipment tracking number.",
};

export default function TrackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-[#e50914]" />
        </div>
      }
    >
      <TrackShipmentContent />
    </Suspense>
  );
}
