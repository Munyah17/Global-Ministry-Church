import Link from "next/link";
import {
  createUserAccount,
  delegateUser,
  deleteUserAccount,
  recordAccessReview,
  resetUserPassword,
  setUserSuspended,
  updateUserAccount,
  updateUserKyc,
  updateUserPermissions,
  updateUserRole,
  updateUserStatus,
} from "@/app/admin/user-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
import { PermissionMatrix } from "@/components/admin/permission-matrix";
import { SubmitButton } from "@/components/admin/submit-button";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import {
  PERMISSION_GROUPS,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  USER_ROLES,
  isStaffRole,
  roleBasePermissions,
  type UserRole,
} from "@/lib/rbac";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";
const labelCls = "mb-1.5 block text-xs font-semibold uppercase tracking-wider text-navy-700";

const permissionGroups = PERMISSION_GROUPS.map((group) => ({
  key: group.key,
  label: group.label,
  permissions: group.permissions.map((permission) => ({
    key: permission.key,
    label: permission.label,
    description: permission.description,
  })),
}));

type Profile = {
  id: string;
  full_name?: string | null;
  email?: string | null;
  username?: string | null;
  phone?: string | null;
  role?: string | null;
  is_admin?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
  job_title?: string | null;
  department?: string | null;
  date_of_birth?: string | null;
  gender?: string | null;
  marital_status?: string | null;
  occupation?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  province?: string | null;
  country?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  membership_status?: string | null;
  account_status?: string | null;
  admin_notes?: string | null;
  delegated_to?: string | null;
  delegation_note?: string | null;
  access_expires_at?: string | null;
  kyc_status?: string | null;
  kyc_id_type?: string | null;
  kyc_reference?: string | null;
  kyc_submitted_at?: string | null;
  kyc_verified_at?: string | null;
  kyc_notes?: string | null;
  access_reviewed_at?: string | null;
  access_review_notes?: string | null;
};

type AuthUser = {
  id: string;
  banned_until?: string | null;
  last_sign_in_at?: string | null;
  email_confirmed_at?: string | null;
};

type OverrideRow = {
  user_id: string;
  permission: string;
  effect: "grant" | "revoke";
  reason?: string | null;
  expires_at?: string | null;
};

function value(value: string | null | undefined) {
  return value ?? "";
}

function displayRole(role: string | null | undefined) {
  return ROLE_LABELS[(role as keyof typeof ROLE_LABELS) || "member"] ?? role ?? "member";
}

function datetimeLocal(iso: string | null | undefined) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 16);
}

function serverNow() {
  return Date.now();
}

function badgeForStatus(status: string) {
  if (status === "active") return "bg-green-50 text-green-700";
  if (status === "suspended") return "bg-red-50 text-red-700";
  return "bg-navy-100 text-navy-700";
}

function badgeForKyc(status: string) {
  if (status === "verified") return "bg-green-50 text-green-700";
  if (status === "pending") return "bg-gold-100 text-gold-700";
  if (status === "rejected") return "bg-red-50 text-red-700";
  return "bg-navy-100 text-navy-700";
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      {children}
    </label>
  );
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const role = (await adminRole()) ?? "admin";
  return (
    <AdminGuard permission="users.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-700">Super admin security console</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-navy-950 sm:text-4xl">User management</h1>
          <p className="mt-2 text-sm leading-relaxed text-navy-700/80">
            Create accounts, control lifecycle status, assign roles, delegate oversight, manage KYC,
            review profiles and tune each person&apos;s access with {permissionGroups.reduce((n, g) => n + g.permissions.length, 0)} granular permissions.
          </p>
        </div>
        {params.msg && (
          <p className="mt-5 rounded-xl border border-green-600/30 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">{params.msg}</p>
        )}
        {params.err && (
          <p className="mt-5 rounded-xl border border-red-600/30 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{params.err}</p>
        )}
        {serviceConfigured() ? <Manager params={params} /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

async function Manager({ params }: { params: Record<string, string | undefined> }) {
  const sb = createServiceSupabase();
  const [profilesRes, usersRes, overridesRes, profileProbe, accessProbe] = await Promise.all([
    sb.from("profiles").select("*").order("created_at", { ascending: false }),
    sb.auth.admin.listUsers({ page: 1, perPage: 500 }).catch(() => ({ data: { users: [] as AuthUser[] } })),
    sb.from("user_permission_overrides").select("user_id, permission, effect, reason, expires_at"),
    sb.from("profiles").select("account_status").limit(1),
    sb.from("access_permissions").select("key").limit(1),
  ]);

  const migrationReady = !profileProbe.error && !accessProbe.error;
  const profiles = (profilesRes.data ?? []) as Profile[];
  const authUsers = ((usersRes as { data?: { users?: AuthUser[] } }).data?.users ?? []) as AuthUser[];
  const authById = new Map(authUsers.map((user) => [user.id, user]));
  const overrides = overridesRes.error ? [] : ((overridesRes.data ?? []) as OverrideRow[]);
  const now = serverNow();
  const overridesByUser = new Map<string, OverrideRow[]>();
  for (const override of overrides) {
    overridesByUser.set(override.user_id, [...(overridesByUser.get(override.user_id) ?? []), override]);
  }

  const enriched = profiles.map((profile) => {
    const auth = authById.get(profile.id);
    const banned = auth?.banned_until ? new Date(auth.banned_until).getTime() > now : false;
    const accountStatus = profile.account_status ?? (banned ? "suspended" : "active");
    return {
      ...profile,
      auth,
      banned,
      computedStatus: banned && accountStatus === "active" ? "suspended" : accountStatus,
    };
  });

  const q = (params.q ?? "").trim().toLowerCase();
  const roleFilter = params.role ?? "all";
  const statusFilter = params.status ?? "all";
  const kycFilter = params.kyc ?? "all";
  const filtered = enriched.filter((user) => {
    const text = [user.full_name, user.email, user.username, user.phone, user.job_title, user.department]
      .filter(Boolean).join(" ").toLowerCase();
    return (!q || text.includes(q))
      && (roleFilter === "all" || (user.role ?? "member") === roleFilter)
      && (statusFilter === "all" || user.computedStatus === statusFilter)
      && (kycFilter === "all" || (user.kyc_status ?? "unsubmitted") === kycFilter);
  });

  const selected = params.edit ? enriched.find((user) => user.id === params.edit) ?? null : null;
  const selectedOverrides = selected ? overridesByUser.get(selected.id) ?? [] : [];
  const activeOverrides = selectedOverrides.filter((row) => !row.expires_at || new Date(row.expires_at).getTime() > now);
  const selectedRole = (selected?.role && USER_ROLES.includes(selected.role as UserRole) ? selected.role : "member") as UserRole;
  const inherited = selected ? roleBasePermissions(selectedRole) : [];
  const grants = activeOverrides.filter((row) => row.effect === "grant").map((row) => row.permission);
  const revokes = activeOverrides.filter((row) => row.effect === "revoke").map((row) => row.permission);
  const staffCandidates = enriched.filter((user) => user.id !== selected?.id && user.role && isStaffRole(user.role));

  const hrefFor = (edit?: string) => {
    const next = new URLSearchParams();
    if (params.q) next.set("q", params.q);
    if (roleFilter !== "all") next.set("role", roleFilter);
    if (statusFilter !== "all") next.set("status", statusFilter);
    if (kycFilter !== "all") next.set("kyc", kycFilter);
    if (edit) next.set("edit", edit);
    const query = next.toString();
    return `/admin/users${query ? `?${query}` : ""}`;
  };

  const counts = {
    total: enriched.length,
    active: enriched.filter((user) => user.computedStatus === "active").length,
    suspended: enriched.filter((user) => user.computedStatus === "suspended").length,
    kycPending: enriched.filter((user) => (user.kyc_status ?? "unsubmitted") === "pending").length,
  };

  return (
    <div className="mt-8">
      {!migrationReady && (
        <div className="mb-6 rounded-2xl border border-gold-500/50 bg-gold-100/60 px-5 py-4 text-sm text-navy-900">
          <p className="font-bold">Schema v7 must be applied before the new controls can save.</p>
          <p className="mt-1 text-navy-800">
            Run the Schema v7 section from <code>supabase/schema.sql</code> in the Supabase SQL editor. The directory remains visible so you can verify the rollout safely.
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Total users", counts.total, "All portal and staff accounts"],
          ["Active", counts.active, "Allowed to sign in"],
          ["Suspended", counts.suspended, "Blocked or deactivated"],
          ["KYC pending", counts.kycPending, "Waiting for review"],
        ].map(([label, value, note]) => (
          <div key={label} className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-navy-600">{label}</p>
            <p className="mt-2 font-display text-3xl font-bold text-navy-950">{value}</p>
            <p className="mt-1 text-xs text-navy-700/70">{note}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[390px_minmax(0,1fr)]">
        <aside className="space-y-4 xl:sticky xl:top-24 xl:h-fit">
          <form method="get" className="card space-y-3 p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-navy-950">Directory</h2>
              <Link href="/admin/users" className="text-xs font-semibold text-gold-700 hover:underline">New user</Link>
            </div>
            <input name="q" defaultValue={params.q ?? ""} placeholder="Search name, email, phone…" className={inputCls} />
            <div className="grid grid-cols-2 gap-2">
              <select name="role" defaultValue={roleFilter} className={inputCls}>
                <option value="all">All roles</option>
                {USER_ROLES.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
              </select>
              <select name="status" defaultValue={statusFilter} className={inputCls}>
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="deactivated">Deactivated</option>
              </select>
            </div>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <select name="kyc" defaultValue={kycFilter} className={inputCls}>
                <option value="all">All KYC</option>
                <option value="unsubmitted">KYC unsubmitted</option>
                <option value="pending">KYC pending</option>
                <option value="verified">KYC verified</option>
                <option value="rejected">KYC rejected</option>
              </select>
              <button type="submit" className="btn-outline px-4">Filter</button>
            </div>
          </form>

          <div className="card max-h-[720px] divide-y divide-navy-100 overflow-y-auto">
            {filtered.length === 0 && <p className="p-6 text-center text-sm text-navy-700/75">No users match these filters.</p>}
            {filtered.map((user) => (
              <Link
                key={user.id}
                href={hrefFor(user.id)}
                className={`block px-4 py-3.5 transition-colors hover:bg-cream-50 ${selected?.id === user.id ? "bg-gold-100/45" : ""}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-950">{user.full_name || user.email || "Unnamed user"}</p>
                    <p className="mt-0.5 truncate text-xs text-navy-700/70">{user.email}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${badgeForStatus(user.computedStatus)}`}>
                    {user.computedStatus}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-navy-100 px-2 py-0.5 text-[11px] font-semibold text-navy-700">{displayRole(user.role)}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badgeForKyc(user.kyc_status ?? "unsubmitted")}`}>
                    KYC {user.kyc_status ?? "unsubmitted"}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </aside>

        <section className="min-w-0">
          {selected ? (
            <UserEditor
              user={selected}
              overrides={selectedOverrides}
              inherited={inherited}
              grants={grants}
              revokes={revokes}
              staffCandidates={staffCandidates}
              migrationReady={migrationReady}
            />
          ) : (
            <CreateUserCard migrationReady={migrationReady} />
          )}
        </section>
      </div>
    </div>
  );
}

function CreateUserCard({ migrationReady }: { migrationReady: boolean }) {
  return (
    <form action={createUserAccount} id="create-user" className="card scroll-mt-28 space-y-6 p-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-700">Create user</p>
        <h2 className="mt-1 font-display text-2xl font-bold text-navy-950">New account</h2>
        <p className="mt-2 text-sm text-navy-700/75">
          Choose the least-privileged role first. Additional exceptions can be granted after the account exists.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Full name"><input name="full_name" required className={inputCls} /></Field>
        <Field label="Email"><input name="email" type="email" required className={inputCls} /></Field>
        <Field label="Username"><input name="username" className={inputCls} /></Field>
        <Field label="Phone"><input name="phone" className={inputCls} /></Field>
        <Field label="Temporary password"><input name="password" type="password" required minLength={8} className={inputCls} /></Field>
        <Field label="Role">
          <select name="role" defaultValue="member" className={inputCls}>
            {USER_ROLES.filter((role) => role !== "super_admin").map((role) => (
              <option key={role} value={role}>{ROLE_LABELS[role]}</option>
            ))}
          </select>
        </Field>
        <Field label="Job title"><input name="job_title" className={inputCls} /></Field>
        <Field label="Department"><input name="department" className={inputCls} /></Field>
        <Field label="Membership status">
          <select name="membership_status" defaultValue="member" className={inputCls}>
            <option value="member">Member</option>
            <option value="visitor">Visitor</option>
            <option value="partner">Partner</option>
            <option value="volunteer">Volunteer</option>
            <option value="staff">Staff</option>
            <option value="inactive">Inactive</option>
          </select>
        </Field>
        <Field label="Initial KYC status">
          <select name="kyc_status" defaultValue="unsubmitted" className={inputCls}>
            <option value="unsubmitted">Unsubmitted</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
        </Field>
      </div>
      <div className="rounded-2xl border border-navy-100 bg-navy-50/60 p-4 text-sm text-navy-700/80">
        The user must change the temporary password on first sign-in. Super admin seats cannot be created here;
        they remain protected and require deliberate SQL.
      </div>
      <SubmitButton pendingLabel="Creating…" className="btn-primary w-full sm:w-auto">
        Create user account
      </SubmitButton>
      {!migrationReady && <p className="text-xs font-semibold text-red-700">Schema v7 is required before creation can save the extended profile.</p>}
    </form>
  );
}

type EnrichedProfile = Profile & {
  auth?: AuthUser;
  banned: boolean;
  computedStatus: string;
};

function UserEditor({
  user,
  overrides,
  inherited,
  grants,
  revokes,
  staffCandidates,
  migrationReady,
}: {
  user: EnrichedProfile;
  overrides: OverrideRow[];
  inherited: string[];
  grants: string[];
  revokes: string[];
  staffCandidates: EnrichedProfile[];
  migrationReady: boolean;
}) {
  const locked = user.role === "super_admin";
  const delegatedName = staffCandidates.find((candidate) => candidate.id === user.delegated_to)?.full_name
    ?? staffCandidates.find((candidate) => candidate.id === user.delegated_to)?.email;
  const expiredOverrides = overrides.filter((row) => row.expires_at && new Date(row.expires_at).getTime() <= serverNow());

  return (
    <div className="space-y-6">
      <div className="card overflow-hidden">
        <div className="border-b border-navy-100 bg-navy-950 px-6 py-5 text-white">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-300">User profile</p>
              <h2 className="mt-1 font-display text-2xl font-bold">{user.full_name || user.email}</h2>
              <p className="mt-1 text-sm text-white/70">{user.email}{user.username ? ` · @${user.username}` : ""}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">{displayRole(user.role)}</span>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badgeForStatus(user.computedStatus)}`}>{user.computedStatus}</span>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badgeForKyc(user.kyc_status ?? "unsubmitted")}`}>KYC {user.kyc_status ?? "unsubmitted"}</span>
            </div>
          </div>
        </div>
        <div className="grid gap-4 px-6 py-5 text-sm sm:grid-cols-2 xl:grid-cols-4">
          <div><p className="text-xs font-semibold text-navy-600">Joined</p><p className="mt-1 font-semibold text-navy-950">{user.created_at ? formatDate(user.created_at) : "—"}</p></div>
          <div><p className="text-xs font-semibold text-navy-600">Last sign-in</p><p className="mt-1 font-semibold text-navy-950">{user.auth?.last_sign_in_at ? formatDate(user.auth.last_sign_in_at) : "Never"}</p></div>
          <div><p className="text-xs font-semibold text-navy-600">Department</p><p className="mt-1 font-semibold text-navy-950">{user.department || "—"}</p></div>
          <div><p className="text-xs font-semibold text-navy-600">Delegated owner</p><p className="mt-1 font-semibold text-navy-950">{delegatedName || "—"}</p></div>
        </div>
      </div>

      {!migrationReady && (
        <div className="rounded-2xl border border-red-600/30 bg-red-50 px-5 py-4 text-sm font-medium text-red-800">
          Schema v7 is missing. Profile lifecycle, KYC and permission changes cannot persist until it is applied.
        </div>
      )}

      <details open className="card overflow-hidden">
        <summary className="cursor-pointer select-none border-b border-navy-100 px-6 py-4 font-display text-xl font-bold text-navy-950 marker:content-none">
          Profile details
        </summary>
        <form action={updateUserAccount} className="space-y-6 p-6">
          <input type="hidden" name="id" value={user.id} />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Field label="Full name"><input name="full_name" required defaultValue={value(user.full_name)} className={inputCls} /></Field>
            <Field label="Email"><input name="email" type="email" required defaultValue={value(user.email)} className={inputCls} /></Field>
            <Field label="Username"><input name="username" defaultValue={value(user.username)} className={inputCls} /></Field>
            <Field label="Phone"><input name="phone" defaultValue={value(user.phone)} className={inputCls} /></Field>
            <Field label="Job title"><input name="job_title" defaultValue={value(user.job_title)} className={inputCls} /></Field>
            <Field label="Department"><input name="department" defaultValue={value(user.department)} className={inputCls} /></Field>
            <Field label="Date of birth"><input name="date_of_birth" type="date" defaultValue={value(user.date_of_birth)} className={inputCls} /></Field>
            <Field label="Gender">
              <select name="gender" defaultValue={value(user.gender)} className={inputCls}>
                <option value="">Not specified</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option>
              </select>
            </Field>
            <Field label="Marital status">
              <select name="marital_status" defaultValue={value(user.marital_status)} className={inputCls}>
                <option value="">Not specified</option><option value="single">Single</option><option value="married">Married</option><option value="widowed">Widowed</option><option value="divorced">Divorced</option>
              </select>
            </Field>
            <Field label="Occupation"><input name="occupation" defaultValue={value(user.occupation)} className={inputCls} /></Field>
            <Field label="Membership status">
              <select name="membership_status" defaultValue={user.membership_status ?? "member"} className={inputCls}>
                <option value="member">Member</option><option value="visitor">Visitor</option><option value="partner">Partner</option><option value="volunteer">Volunteer</option><option value="staff">Staff</option><option value="inactive">Inactive</option>
              </select>
            </Field>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Address line 1"><input name="address_line1" defaultValue={value(user.address_line1)} className={inputCls} /></Field>
            <Field label="Address line 2"><input name="address_line2" defaultValue={value(user.address_line2)} className={inputCls} /></Field>
            <Field label="City"><input name="city" defaultValue={value(user.city)} className={inputCls} /></Field>
            <Field label="Province / State"><input name="province" defaultValue={value(user.province)} className={inputCls} /></Field>
            <Field label="Country"><input name="country" defaultValue={value(user.country)} className={inputCls} /></Field>
            <Field label="Emergency contact"><input name="emergency_contact_name" defaultValue={value(user.emergency_contact_name)} className={inputCls} /></Field>
            <Field label="Emergency phone"><input name="emergency_contact_phone" defaultValue={value(user.emergency_contact_phone)} className={inputCls} /></Field>
          </div>
          <Field label="Administrative notes">
            <textarea name="admin_notes" rows={4} defaultValue={value(user.admin_notes)} className={inputCls} />
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <SubmitButton pendingLabel="Saving profile…" className="btn-primary">Save all user details</SubmitButton>
            {locked && <p className="text-xs text-navy-700/70">Profile details may be edited, but the protected super admin role and lifecycle cannot.</p>}
          </div>
        </form>
      </details>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-6">
          <h3 className="font-display text-xl font-bold text-navy-950">Role assignment</h3>
          <p className="mt-1 text-sm text-navy-700/75">{ROLE_DESCRIPTIONS[(user.role as keyof typeof ROLE_DESCRIPTIONS) || "member"] ?? "Portal access role."}</p>
          <form action={updateUserRole} className="mt-5 space-y-4">
            <input type="hidden" name="id" value={user.id} />
            <Field label="User role">
              <select name="role" defaultValue={locked ? "admin" : user.role ?? "member"} disabled={locked} className={inputCls}>
                {USER_ROLES.filter((role) => role !== "super_admin").map((role) => (
                  <option key={role} value={role}>{ROLE_LABELS[role]} — {roleBasePermissions(role).length} permissions</option>
                ))}
              </select>
            </Field>
            {locked && <input type="hidden" name="role" value="super_admin" />}
            <SubmitButton pendingLabel="Assigning…" className="btn-primary">Assign role</SubmitButton>
            {locked && <p className="text-xs font-semibold text-gold-700">Protected SQL-controlled seat. Role assignment is disabled.</p>}
          </form>
          <div className="mt-5 rounded-2xl bg-navy-50/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-navy-600">Available roles</p>
            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
              {USER_ROLES.map((role) => (
                <div key={role} className="text-xs leading-relaxed text-navy-700">
                  <span className="font-semibold text-navy-950">{ROLE_LABELS[role]}</span> ({roleBasePermissions(role).length}) — {ROLE_DESCRIPTIONS[role]}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="font-display text-xl font-bold text-navy-950">Profile and account status</h3>
          <p className="mt-1 text-sm text-navy-700/75">Membership status describes the person; account status controls sign-in access.</p>
          <form action={updateUserStatus} className="mt-5 space-y-4">
            <input type="hidden" name="id" value={user.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Account status">
                <select name="account_status" defaultValue={user.account_status ?? user.computedStatus} disabled={locked} className={inputCls}>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                  <option value="deactivated">Deactivated</option>
                </select>
              </Field>
              <Field label="Membership status">
                <select name="membership_status" defaultValue={user.membership_status ?? "member"} className={inputCls}>
                  <option value="member">Member</option><option value="visitor">Visitor</option><option value="partner">Partner</option><option value="volunteer">Volunteer</option><option value="staff">Staff</option><option value="inactive">Inactive</option>
                </select>
              </Field>
            </div>
            <SubmitButton pendingLabel="Updating…" className="btn-primary">Update status</SubmitButton>
          </form>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-6">
          <h3 className="font-display text-xl font-bold text-navy-950">Delegation and access expiry</h3>
          <p className="mt-1 text-sm text-navy-700/75">
            Assign operational oversight to another staff member and optionally expire the user&apos;s access automatically.
          </p>
          <form action={delegateUser} className="mt-5 space-y-4">
            <input type="hidden" name="id" value={user.id} />
            <Field label="Delegated owner">
              <select name="delegated_to" defaultValue={value(user.delegated_to)} className={inputCls}>
                <option value="">No delegated owner</option>
                {staffCandidates.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.full_name || candidate.email} — {displayRole(candidate.role)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Access expires at">
              <input name="access_expires_at" type="datetime-local" defaultValue={datetimeLocal(user.access_expires_at)} className={inputCls} />
            </Field>
            <Field label="Delegation note">
              <textarea name="delegation_note" rows={3} defaultValue={value(user.delegation_note)} className={inputCls} />
            </Field>
            <SubmitButton pendingLabel="Saving delegation…" className="btn-primary">Save delegation</SubmitButton>
          </form>
        </div>

        <div className="card p-6">
          <h3 className="font-display text-xl font-bold text-navy-950">KYC verification</h3>
          <p className="mt-1 text-sm text-navy-700/75">
            Store only a reference or audit note here; do not paste full identity document numbers unless policy requires it.
          </p>
          <form action={updateUserKyc} className="mt-5 space-y-4">
            <input type="hidden" name="id" value={user.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="KYC status">
                <select name="kyc_status" defaultValue={user.kyc_status ?? "unsubmitted"} className={inputCls}>
                  <option value="unsubmitted">Unsubmitted</option>
                  <option value="pending">Pending review</option>
                  <option value="verified">Verified</option>
                  <option value="rejected">Rejected</option>
                </select>
              </Field>
              <Field label="ID type">
                <select name="kyc_id_type" defaultValue={value(user.kyc_id_type)} className={inputCls}>
                  <option value="">Not specified</option>
                  <option value="national_id">National ID</option>
                  <option value="passport">Passport</option>
                  <option value="drivers_licence">Driver&apos;s licence</option>
                  <option value="other">Other</option>
                </select>
              </Field>
            </div>
            <Field label="Verification reference">
              <input name="kyc_reference" defaultValue={value(user.kyc_reference)} placeholder="Reference, receipt or verification code" className={inputCls} />
            </Field>
            <Field label="KYC notes">
              <textarea name="kyc_notes" rows={3} defaultValue={value(user.kyc_notes)} className={inputCls} />
            </Field>
            <div className="text-xs text-navy-700/70">
              {user.kyc_submitted_at ? `Submitted ${formatDate(user.kyc_submitted_at)}` : "Not submitted"}
              {user.kyc_verified_at ? ` · verified ${formatDate(user.kyc_verified_at)}` : ""}
            </div>
            <SubmitButton pendingLabel="Updating KYC…" className="btn-primary">Update KYC</SubmitButton>
          </form>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-6">
          <h3 className="font-display text-xl font-bold text-navy-950">Security and lifecycle</h3>
          <p className="mt-1 text-sm text-navy-700/75">Reset credentials, suspend access, reactivate access or permanently remove unprotected accounts.</p>
          <div className="mt-5 space-y-5">
            <form action={resetUserPassword} className="rounded-2xl border border-navy-100 p-4">
              <input type="hidden" name="id" value={user.id} />
              <Field label="New temporary password">
                <input name="password" type="password" required minLength={8} className={inputCls} />
              </Field>
              <div className="mt-3">
                <ConfirmActionButton
                  title="Reset user password?"
                  message={`Reset the password for ${user.full_name || "this user"}? They must change it on next sign-in.`}
                  confirmLabel="Reset password"
                  className="text-sm font-semibold text-navy-700 hover:text-gold-700"
                >
                  Reset password
                </ConfirmActionButton>
              </div>
            </form>
            <div className="flex flex-wrap gap-3">
              {!locked && (
                <form action={setUserSuspended}>
                  <input type="hidden" name="id" value={user.id} />
                  <input type="hidden" name="suspend" value={user.computedStatus === "suspended" ? "0" : "1"} />
                  <ConfirmActionButton
                    title={user.computedStatus === "suspended" ? "Activate user?" : "Suspend user?"}
                    message={user.computedStatus === "suspended"
                      ? `Reactivate sign-in access for ${user.full_name || "this user"}?`
                      : `Suspend sign-in access for ${user.full_name || "this user"}?`}
                    confirmLabel={user.computedStatus === "suspended" ? "Activate" : "Suspend"}
                    className={`rounded-full px-4 py-2 text-sm font-semibold ${user.computedStatus === "suspended" ? "bg-green-600 text-white" : "bg-gold-600 text-white"}`}
                  >
                    {user.computedStatus === "suspended" ? "Activate user" : "Suspend user"}
                  </ConfirmActionButton>
                </form>
              )}
              {!locked && (
                <form action={deleteUserAccount}>
                  <input type="hidden" name="id" value={user.id} />
                  <ConfirmActionButton
                    title="Delete user permanently?"
                    message={`Permanently delete ${user.full_name || "this user"}? This removes the auth account and profile. This cannot be undone.`}
                    confirmLabel="Delete permanently"
                    className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white"
                  >
                    Delete user
                  </ConfirmActionButton>
                </form>
              )}
              {locked && <p className="rounded-xl bg-gold-100/70 px-4 py-3 text-xs font-semibold text-gold-800">The protected super admin cannot be suspended or deleted.</p>}
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="font-display text-xl font-bold text-navy-950">Access review</h3>
          <p className="mt-1 text-sm text-navy-700/75">Record periodic least-privilege review evidence for governance.</p>
          <div className="mt-4 rounded-2xl bg-navy-50/70 p-4 text-sm text-navy-700/80">
            Last review: {user.access_reviewed_at ? formatDate(user.access_reviewed_at) : "never"}
            {user.access_review_notes && <p className="mt-2 whitespace-pre-wrap text-xs">{user.access_review_notes}</p>}
          </div>
          <form action={recordAccessReview} className="mt-5 space-y-4">
            <input type="hidden" name="id" value={user.id} />
            <Field label="Review notes">
              <textarea name="access_review_notes" rows={4} defaultValue={value(user.access_review_notes)} className={inputCls} />
            </Field>
            <SubmitButton pendingLabel="Recording…" className="btn-primary">Record access review</SubmitButton>
          </form>
        </div>
      </div>

      <details open className="card overflow-hidden">
        <summary className="cursor-pointer select-none border-b border-navy-100 px-6 py-4 marker:content-none">
          <span className="font-display text-xl font-bold text-navy-950">Access rights and privileges</span>
          <span className="ml-3 rounded-full bg-navy-100 px-2.5 py-1 text-xs font-semibold text-navy-700">
            {inherited.length} inherited · {grants.length} granted · {revokes.length} revoked
          </span>
        </summary>
        <form action={updateUserPermissions} className="space-y-5 p-6">
          <input type="hidden" name="id" value={user.id} />
          <div className="rounded-2xl border border-navy-100 bg-navy-50/60 p-4 text-sm leading-relaxed text-navy-700/85">
            Role permissions are the default. Use <strong>Grant</strong> for an exception the role does not include,
            or <strong>Revoke</strong> to remove one role permission from this person only. Optional expiry applies
            to the saved overrides and supports temporary delegation.
          </div>
          <PermissionMatrix
            groups={permissionGroups}
            inherited={inherited}
            initialGrants={grants}
            initialRevokes={revokes}
            disabled={locked}
          />
          {expiredOverrides.length > 0 && (
            <p className="text-xs text-navy-700/70">{expiredOverrides.length} expired override{expiredOverrides.length === 1 ? "" : "s"} remain recorded for audit history but no longer affect access.</p>
          )}
          {locked ? (
            <p className="rounded-xl bg-gold-100/70 px-4 py-3 text-sm font-semibold text-gold-800">
              The protected super admin always retains all permissions and cannot be reduced through the application.
            </p>
          ) : (
            <SubmitButton pendingLabel="Saving permissions…" className="btn-primary">Save permission overrides</SubmitButton>
          )}
        </form>
      </details>
    </div>
  );
}
