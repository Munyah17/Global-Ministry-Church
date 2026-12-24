import Link from "next/link";
import {
  createStaff,
  deleteStaff,
  demoteStaff,
  resetStaffPassword,
  setStaffSuspended,
  updateStaff,
} from "@/app/admin/actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
import { FilterPills } from "@/components/admin/filter-pills";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

const ROLE_BADGE: Record<string, string> = {
  super_admin: "bg-gold-100 text-gold-700",
  admin: "bg-gold-100 text-gold-700",
  editor: "bg-navy-100 text-navy-700",
};

export default async function AdminStaffPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; role?: string; status?: string; msg?: string; err?: string }>;
}) {
  const { edit, role: roleFilter, status, msg, err } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard min="super_admin">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Staff management</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          People who can sign in to the member portal with staff roles — editors manage
          content, admins also manage money and people. Only the super admin can create,
          edit or remove staff accounts, and the super admin account itself is protected.
        </p>
        {msg && (
          <p className="mt-5 rounded-xl border border-green-600/30 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
            {msg}
          </p>
        )}
        {err && (
          <p className="mt-5 rounded-xl border border-red-600/30 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {err}
          </p>
        )}
        {serviceConfigured() ? (
          <Manager
            edit={edit ?? ""}
            roleFilter={roleFilter ?? "all"}
            status={status === "suspended" ? "suspended" : "all"}
          />
        ) : (
          <SupabaseNotice />
        )}
      </div>
    </AdminGuard>
  );
}

type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: string;
  is_admin: boolean;
  created_at: string;
};

async function Manager({
  edit,
  roleFilter,
  status,
}: {
  edit: string;
  roleFilter: string;
  status: string;
}) {
  const sb = createServiceSupabase();
  const [{ data: profiles }, usersRes, { data: editing }] = await Promise.all([
    sb
      .from("profiles")
      .select("*")
      .in("role", ["editor", "admin", "super_admin"])
      .order("created_at", { ascending: true }),
    sb.auth.admin.listUsers({ page: 1, perPage: 200 }).catch(() => ({ data: { users: [] as never[] } })),
    edit
      ? sb.from("profiles").select("*").eq("id", edit).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  type AuthUser = { id: string; banned_until?: string | null; last_sign_in_at?: string | null };
  const authById = new Map<string, AuthUser>(
    ((usersRes as { data?: { users?: AuthUser[] } }).data?.users ?? []).map((u) => [u.id, u])
  );

  const e = editing as Profile | null;
  const canEditTarget = e && e.role !== "super_admin";

  const staff = ((profiles ?? []) as Profile[]).map((p) => {
    const au = authById.get(p.id);
    const suspended = au?.banned_until
      ? new Date(au.banned_until).getTime() > new Date().getTime()
      : false;
    return { ...p, suspended, lastSignIn: au?.last_sign_in_at ?? null };
  });

  const shown = staff.filter((s) =>
    (roleFilter === "all" || s.role === roleFilter) &&
    (status === "all" || s.suspended)
  );

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      {/* Create / edit form */}
      <form action={e && canEditTarget ? updateStaff : createStaff} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {e && canEditTarget ? `Edit — ${e.full_name}` : "Add staff member"}
        </h2>
        {e && canEditTarget && <input type="hidden" name="id" value={e.id} />}
        <input name="full_name" required placeholder="Full name" defaultValue={canEditTarget ? e.full_name : ""} className={inputCls} />
        {!e || !canEditTarget ? (
          <>
            <input name="email" type="email" required placeholder="Email (login)" className={inputCls} />
            <input name="password" type="password" required minLength={8} placeholder="Temporary password (8+ chars)" className={inputCls} />
          </>
        ) : (
          <p className="rounded-xl bg-navy-50 px-4 py-2.5 text-xs text-navy-700/75">
            {e.email} — use the account actions on the right to reset the password.
          </p>
        )}
        <input name="phone" placeholder="Phone (optional)" defaultValue={canEditTarget ? e.phone : ""} className={inputCls} />
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-navy-700">Staff role</p>
          <select name="role" required defaultValue={canEditTarget && e.role !== "super_admin" ? e.role : "editor"} className={inputCls}>
            <option value="editor">Editor — manage content only</option>
            <option value="admin">Admin — content, members &amp; finance</option>
          </select>
        </div>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1">
            {e && canEditTarget ? "Save changes" : "Create account"}
          </button>
          {e && <Link href="/admin/staff" className="btn-outline">Cancel</Link>}
        </div>
        {e && !canEditTarget && (
          <p className="text-xs text-navy-700/70">The super admin account is protected — it cannot be edited here.</p>
        )}
      </form>

      {/* Staff list */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <FilterPills
            base="/admin/staff"
            param="role"
            current={roleFilter}
            options={[["all", "All staff"], ["admin", "Admins"], ["editor", "Editors"], ["super_admin", "Super admin"]]}
          />
          <FilterPills
            base="/admin/staff"
            param="status"
            current={status}
            options={[["all", "Active + suspended"], ["suspended", "Suspended"]]}
          />
        </div>
        {shown.length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">
            No staff match this filter.
          </div>
        )}
        {shown.map((s) => {
          const locked = s.role === "super_admin";
          return (
            <div key={s.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-navy-950">{s.full_name || s.email}</p>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${ROLE_BADGE[s.role] ?? "bg-navy-100 text-navy-600"}`}>
                      {s.role.replace("_", " ")}
                    </span>
                    {s.suspended && (
                      <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
                        Suspended
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-navy-700/70">
                    {s.email}
                    {s.phone && ` · ${s.phone}`}
                  </p>
                  <p className="mt-0.5 text-xs text-navy-700/55">
                    Joined {formatDate(s.created_at)}
                    {s.lastSignIn ? ` · last sign-in ${formatDate(s.lastSignIn)}` : " · never signed in"}
                  </p>
                </div>
                {!locked && (
                  <Link href={`/admin/staff?edit=${s.id}#new`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                    Edit
                  </Link>
                )}
              </div>

              {!locked && (
                <details className="group mt-3 rounded-xl border border-navy-100">
                  <summary className="cursor-pointer select-none px-4 py-2.5 text-xs font-semibold text-navy-700 marker:content-none">
                    Manage account
                    <span className="ml-2 inline-block text-navy-400 transition-transform group-open:rotate-90">▸</span>
                  </summary>
                  <div className="space-y-3 border-t border-navy-100 px-4 py-4">
                    {/* Reset password */}
                    <form action={resetStaffPassword} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={s.id} />
                      <input name="password" type="password" required minLength={8} placeholder="New password (8+ chars)" className={`${inputCls} max-w-56`} />
                      <ConfirmActionButton
                        title="Reset staff password?"
                        message={`Reset the password for ${s.full_name || "this account"}? They will be required to change it on next sign-in.`}
                        confirmLabel="Reset password"
                        className="text-xs font-semibold text-navy-600 hover:text-gold-700"
                      >
                        Reset password
                      </ConfirmActionButton>
                    </form>
                    {/* Suspend / demote / delete */}
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold">
                      <form action={setStaffSuspended}>
                        <input type="hidden" name="id" value={s.id} />
                        <input type="hidden" name="suspend" value={s.suspended ? "0" : "1"} />
                        <ConfirmActionButton
                          title={s.suspended ? "Reactivate login?" : "Suspend login?"}
                          message={s.suspended
                            ? `Reactivate the login for ${s.full_name || "this account"}?`
                            : `Suspend the login for ${s.full_name || "this account"}? They will lose staff access until reactivated.`}
                          confirmLabel={s.suspended ? "Reactivate" : "Suspend"}
                          className={s.suspended ? "text-green-700 hover:underline" : "text-gold-700 hover:underline"}
                        >
                          {s.suspended ? "Reactivate login" : "Suspend login"}
                        </ConfirmActionButton>
                      </form>
                      <form action={demoteStaff}>
                        <input type="hidden" name="id" value={s.id} />
                        <ConfirmActionButton
                          title="Remove staff access?"
                          message={`Remove staff access for ${s.full_name || "this account"}? The member account will remain active.`}
                          confirmLabel="Remove access"
                          className="text-navy-600 hover:underline"
                        >
                          Remove staff access
                        </ConfirmActionButton>
                      </form>
                      <form action={deleteStaff}>
                        <input type="hidden" name="id" value={s.id} />
                        <ConfirmActionButton
                          title="Delete staff account?"
                          message={`Permanently delete the login and profile for ${s.full_name || "this account"}? This cannot be undone.`}
                          confirmLabel="Delete account"
                          className="text-red-600 hover:underline"
                        >
                          Delete account
                        </ConfirmActionButton>
                      </form>
                    </div>
                  </div>
                </details>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
