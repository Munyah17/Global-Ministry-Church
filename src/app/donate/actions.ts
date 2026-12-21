"use server";

import { revalidatePath } from "next/cache";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

// Public action — lets a donor log the transaction reference of a direct
// transfer (EcoCash / InnBucks / bank) they already sent. Recorded as a
// pending donation so the office can reconcile it against proof of payment.
export async function submitTransferReference(formData: FormData) {
  // Honeypot — bots fill hidden fields, humans never see them.
  if (String(formData.get("website") ?? "")) return { ok: true };
  if (!serviceConfigured()) return { ok: false, error: "Giving records aren't available right now." };

  const reference = String(formData.get("reference") ?? "").trim();
  const amount = Number(formData.get("amount"));
  if (!reference) return { ok: false, error: "Please enter the transaction reference." };
  if (!Number.isFinite(amount) || amount <= 0)
    return { ok: false, error: "Please enter the amount sent." };

  const method = String(formData.get("method") ?? "other").trim().toLowerCase() || "other";
  const currency = String(formData.get("currency") ?? "USD").trim().toUpperCase() || "USD";

  const { error } = await createServiceSupabase().from("donations").insert({
    donor_name: String(formData.get("donor_name") ?? "").trim(),
    amount,
    currency,
    method,
    reference,
    status: "pending",
    note: "Self-reported via /donate — verify against proof of payment.",
  });
  if (error) return { ok: false, error: "Could not save — please send your proof via WhatsApp." };

  revalidatePath("/admin/donations");
  return { ok: true };
}
