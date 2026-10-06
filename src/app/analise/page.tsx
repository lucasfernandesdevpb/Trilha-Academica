import type { Metadata } from "next";
import { AnalysisView } from "@/features/analysis/analysis-view";

export const metadata: Metadata = {
  title: "Minha análise",
  robots: { index: false, follow: false },
};

export default function AnalysisPage() {
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <AnalysisView />
    </div>
  );
}
