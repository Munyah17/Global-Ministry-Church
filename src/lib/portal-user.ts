import { redirect } from "next/navigation";
import { mustChangePassword } from "@/lib/password-change";
import { createServerSupabase } from "@/lib/supabase";

export async function requirePortalUser() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/portal/login");
  if (mustChangePassword(user)) redirect("/portal/change-password");
  return { supabase, user };
}
