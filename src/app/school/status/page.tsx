import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { SchoolStatusForm } from "@/components/school-status-form";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Application Status",
  description: `Check the decision on your ${site.school.name} application.`,
};

export default function SchoolStatusPage() {
  return (
    <>
      <PageHeader
        eyebrow={site.school.shortName}
        title="Check your application."
        intro="Enter the email address you applied with and your application reference (e.g. GSOM-1A2B3C) to see the decision."
      />
      <section className="container-site py-14 sm:py-20">
        <SchoolStatusForm />
      </section>
    </>
  );
}
