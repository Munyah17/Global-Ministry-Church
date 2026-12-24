import type { Metadata } from "next";
import { RedirectSuccessClient } from "./redirect-success-client";

export const metadata: Metadata = {
  title: "Redirect successful",
  robots: { index: false, follow: false },
};

export default function RedirectSuccessfulPage() {
  return <RedirectSuccessClient />;
}
