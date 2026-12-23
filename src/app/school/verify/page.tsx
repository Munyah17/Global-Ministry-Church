import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { VerifyForm } from "@/app/school/verify/verify-form";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Verify a Certificate",
  description: `Confirm the authenticity of a ${site.school.name} certificate.`,
};

export default function SchoolVerifyPage() {
  return (
    <>
      <PageHeader
        eyebrow={site.school.shortName}
        title="Verify a certificate."
        intro="Enter the verify code or certificate number printed on a graduate's certificate to confirm it was genuinely issued by the school."
      />
      <section className="container-site py-14 sm:py-20">
        <VerifyForm />
      </section>
    </>
  );
}
