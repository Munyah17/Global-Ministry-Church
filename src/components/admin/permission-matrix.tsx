"use client";

import { useMemo, useState } from "react";

type PermissionItem = { key: string; label: string; description: string };
type PermissionGroup = { key: string; label: string; permissions: PermissionItem[] };

type Props = {
  groups: PermissionGroup[];
  inherited: string[];
  initialGrants: string[];
  initialRevokes: string[];
  disabled?: boolean;
};

export function PermissionMatrix({ groups, inherited, initialGrants, initialRevokes, disabled }: Props) {
  const inheritedSet = useMemo(() => new Set(inherited), [inherited]);
  const [grants, setGrants] = useState(() => new Set(initialGrants));
  const [revokes, setRevokes] = useState(() => new Set(initialRevokes));
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((group) => ({
        ...group,
        permissions: group.permissions.filter((permission) =>
          `${permission.key} ${permission.label} ${permission.description}`.toLowerCase().includes(q)
        ),
      }))
      .filter((group) => group.permissions.length > 0);
  }, [groups, query]);

  function toggle(permission: string, effect: "grant" | "revoke") {
    if (disabled) return;
    if (effect === "grant") {
      setGrants((current) => {
        const next = new Set(current);
        if (next.has(permission)) next.delete(permission);
        else next.add(permission);
        return next;
      });
      setRevokes((current) => {
        const next = new Set(current);
        next.delete(permission);
        return next;
      });
    } else {
      setRevokes((current) => {
        const next = new Set(current);
        if (next.has(permission)) next.delete(permission);
        else next.add(permission);
        return next;
      });
      setGrants((current) => {
        const next = new Set(current);
        next.delete(permission);
        return next;
      });
    }
  }

  const effectiveCount = inheritedSet.size + [...grants].filter((p) => !inheritedSet.has(p)).length - revokes.size;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-2xl border border-navy-100 bg-navy-50/60 p-4 sm:grid-cols-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-600">Effective access</p>
          <p className="mt-1 font-display text-2xl font-bold text-navy-950">{Math.max(0, effectiveCount)}</p>
          <p className="text-xs text-navy-700/70">permissions after role and overrides</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-600">Extra grants</p>
          <p className="mt-1 font-display text-2xl font-bold text-green-700">{grants.size}</p>
          <p className="text-xs text-navy-700/70">permissions added beyond the role</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-600">Revoked</p>
          <p className="mt-1 font-display text-2xl font-bold text-red-700">{revokes.size}</p>
          <p className="text-xs text-navy-700/70">role permissions removed for this user</p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search permissions…"
          className="w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30"
        />
        <input
          name="expires_at"
          type="datetime-local"
          disabled={disabled}
          className="rounded-xl border border-navy-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-gold-500"
          title="Optional override expiry"
        />
        <input
          name="permission_reason"
          placeholder="Reason / ticket"
          disabled={disabled}
          className="rounded-xl border border-navy-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-gold-500"
        />
      </div>

      {[...grants].map((permission) => <input key={`g-${permission}`} type="hidden" name="grant" value={permission} />)}
      {[...revokes].map((permission) => <input key={`r-${permission}`} type="hidden" name="revoke" value={permission} />)}

      <div className="max-h-[560px] space-y-3 overflow-y-auto pr-1">
        {filtered.map((group) => (
          <details key={group.key} open={Boolean(query) || group.key === "system"} className="rounded-2xl border border-navy-100 bg-white">
            <summary className="flex cursor-pointer select-none items-center justify-between px-4 py-3 text-sm font-semibold text-navy-950 marker:content-none">
              {group.label}
              <span className="rounded-full bg-navy-50 px-2 py-0.5 text-xs text-navy-600">{group.permissions.length}</span>
            </summary>
            <div className="divide-y divide-navy-100 border-t border-navy-100">
              {group.permissions.map((permission) => {
                const isInherited = inheritedSet.has(permission.key);
                const grant = grants.has(permission.key);
                const revoke = revokes.has(permission.key);
                return (
                  <div key={permission.key} className="grid gap-3 px-4 py-3 md:grid-cols-[1fr_auto] md:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-navy-950">{permission.label}</p>
                        {isInherited && <span className="rounded-full bg-navy-100 px-2 py-0.5 text-[11px] font-semibold text-navy-700">role</span>}
                        {grant && <span className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-700">granted</span>}
                        {revoke && <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">revoked</span>}
                      </div>
                      <p className="mt-0.5 text-xs text-navy-700/70"><code>{permission.key}</code> — {permission.description}</p>
                    </div>
                    <div className="flex gap-2 text-xs font-semibold">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => toggle(permission.key, "grant")}
                        className={`rounded-full px-3 py-1.5 ${grant ? "bg-green-600 text-white" : "bg-navy-50 text-navy-700 hover:bg-green-50 hover:text-green-700"}`}
                      >
                        Grant
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => toggle(permission.key, "revoke")}
                        className={`rounded-full px-3 py-1.5 ${revoke ? "bg-red-600 text-white" : "bg-navy-50 text-navy-700 hover:bg-red-50 hover:text-red-700"}`}
                      >
                        Revoke
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
