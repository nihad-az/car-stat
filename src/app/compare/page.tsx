import type { Metadata } from "next";
import { Suspense } from "react";
import { CompareView } from "@/components/compare/CompareView";

export const metadata: Metadata = {
  title: "Compare cars",
  description:
    "Compare two to four cars on power, acceleration, economy, weight, space and more, with a weighted score and shareable link.",
  alternates: { canonical: "/compare" },
};

export default function ComparePage() {
  return (
    // useSearchParams needs a Suspense boundary for static rendering.
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <CompareView />
    </Suspense>
  );
}
