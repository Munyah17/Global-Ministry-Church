import { adminSession, type AdminSession } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

type AuditInput = {
  action: string;
  entity: string;
  entityId?: string | number | null;
  summary?: string;
  metadata?: Record<string, unknown>;
};

export async function logAdminAction(input: AuditInput, session?: AdminSession | null) {
  try {
    const actor = session ?? (await adminSession());
    if (!actor || !serviceConfigured()) return;
    const { error } = await createServiceSupabase().from("admin_audit_log").insert({
      actor_subject: actor.subject,
      actor_role: actor.role,
      action: input.action,
      entity: input.entity,
      entity_id: input.entityId == null ? "" : String(input.entityId),
      summary: input.summary ?? "",
      metadata: input.metadata ?? {},
    });
    if (error) console.error("Audit log write failed:", error.message);
  } catch (error) {
    console.error("Audit log write failed:", error);
  }
}
