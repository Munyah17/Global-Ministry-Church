import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";

export async function AdminGuard({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/login");
  return <>{children}</>;
}
