import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { SchoolApplyForm } from "@/components/school-apply-form";
import { getSchoolIntakes, getSchoolProgrammes } from "@/lib/content";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Apply for Intake",
  description: `Apply to ${site.school.name} — Certificate and Diploma programmes.`,
};

export default async function SchoolApplyPage() {
  const [programmes, intakes] = await Promise.all([getSchoolProgrammes(), getSchoolIntakes()]);
  const openIntakes = intakes.filter((i) => i.status === "open");

  return (
    <>
      <PageHeader
        eyebrow={site.school.shortName}
        title="Apply for intake."
        intro="Tell us who you are and what you're applying for — the school office reviews every application and you'll receive a reference number to check your decision."
      />
      <section className="container-site py-14 sm:py-20">
        <SchoolApplyForm
          programmes={programmes.map((p) => ({ id: p.id, title: p.title, yearLabel: p.year_label }))}
          intakes={openIntakes.map((i) => ({ id: i.id, label: i.label }))}
        />
      </section>
    </>
  );
}
